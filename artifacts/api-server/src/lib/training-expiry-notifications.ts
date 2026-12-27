import { and, eq, inArray, isNotNull, isNull, or } from "drizzle-orm";
import {
  db,
  coursesTable,
  notificationsTable,
  progressTable,
  usersTable,
  type NotificationEmailDelivery,
} from "@workspace/db";
import { sql } from "drizzle-orm";
import { logger } from "./logger";
import {
  sendTrainingExpiryEmail,
  type EmailSendResult,
  type TrainingExpiryEmailParams,
} from "./email";
import {
  DEFAULT_EXPIRY_REMINDER_DAYS,
  getExpiryReminderDays,
} from "./training-expiry-reminder-settings";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOTIFICATION_TYPE = "training_expiry";
const SCHEDULE_INTERVAL_MS = 15 * 60 * 1000;
const SENDING_LEASE_MS = 10 * 60 * 1000;
const RETRY_DELAYS_MS = [
  60 * 1000,
  5 * 60 * 1000,
  30 * 60 * 1000,
  2 * 60 * 60 * 1000,
] as const;

type ReminderKind = "practical_review" | "official_renewal";
type ReminderPhase = "due_soon" | "overdue";
type EmailDeliveryState = NotificationEmailDelivery;
type PendingReminder = {
  kind: ReminderKind;
  phase: ReminderPhase;
  progressId: number;
  userId: number;
  courseId: number;
  workerName: string;
  courseTitle: string;
  dueDate: Date;
};
type ReminderMetadata = {
  reminderKey: string;
  kind: ReminderKind;
  progressId: number;
  dueDate: string | null;
  phase?: ReminderPhase;
  workerId?: number;
  courseId?: number;
  actionUrl?: string;
  emailDelivery?: EmailDeliveryState;
};
type ClaimedEmailJob = TrainingExpiryEmailParams & {
  notificationId: number;
  attempts: number;
};

function asReminderMetadata(metadata: unknown): ReminderMetadata | null {
  if (!isReminderMetadata(metadata)) return null;
  return metadata as ReminderMetadata;
}

function retryDue(delivery: EmailDeliveryState, now: Date): boolean {
  if (delivery.status === "queued") return true;
  if (delivery.status === "retryable_failure") {
    return !delivery.nextAttemptAt || new Date(delivery.nextAttemptAt).getTime() <= now.getTime();
  }
  return delivery.status === "sending"
    && !!delivery.claimedAt
    && new Date(delivery.claimedAt).getTime() + SENDING_LEASE_MS <= now.getTime();
}

function makeDeliveryResult(
  result: EmailSendResult,
  attempts: number,
  now: Date,
): EmailDeliveryState {
  if (result.status === "sent" || result.status === "skipped") {
    return { status: result.status, attempts, lastAttemptAt: now.toISOString() };
  }
  if (result.status === "retryable_failure" && attempts <= RETRY_DELAYS_MS.length) {
    const delay = RETRY_DELAYS_MS[attempts - 1];
    return {
      status: "retryable_failure",
      attempts,
      nextAttemptAt: new Date(now.getTime() + delay).toISOString(),
      lastAttemptAt: now.toISOString(),
      lastError: result.error.slice(0, 500),
    };
  }
  const failureMessage = "error" in result
    ? (result.status === "retryable_failure"
      ? `Retry limit reached: ${result.error}`
      : result.error)
    : "Unknown email delivery failure";
  return {
    status: "permanent_failure",
    attempts,
    lastAttemptAt: now.toISOString(),
    lastError: failureMessage.slice(0, 500),
  };
}

export function expiryReminderPhase(
  dueAt: Date | null,
  now: Date,
  reminderDays = DEFAULT_EXPIRY_REMINDER_DAYS,
): ReminderPhase | null {
  if (!dueAt) return null;
  if (dueAt.getTime() <= now.getTime()) return "overdue";
  if (dueAt.getTime() <= now.getTime() + reminderDays * DAY_MS) {
    return "due_soon";
  }
  return null;
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function makeReminderKey(
  kind: ReminderKind,
  progressId: number,
  dueDate: string,
  phase: ReminderPhase,
): string {
  return `${kind}:${progressId}:${dueDate}:${phase}`;
}

function makeActionUrl(userId: number, courseId: number, kind: ReminderKind): string {
  const evidence = kind === "practical_review" ? "competency" : "external";
  return `/training-matrix?userId=${userId}&courseId=${courseId}&evidence=${evidence}`;
}

export function makeTrainingExpiryEmailActionUrl(
  userId: number,
  courseId: number,
  kind: ReminderKind,
  appUrl = process.env.TRAINING_APP_URL,
): string {
  if (!appUrl) {
    throw new Error("TRAINING_APP_URL must be set to send training expiry email links");
  }

  const baseUrl = new URL(appUrl);
  if (
    baseUrl.protocol !== "https:"
    || baseUrl.username
    || baseUrl.password
    || baseUrl.pathname !== "/"
    || baseUrl.search
    || baseUrl.hash
  ) {
    throw new Error("TRAINING_APP_URL must be an HTTPS origin without a path or query");
  }

  return new URL(makeActionUrl(userId, courseId, kind), baseUrl).toString();
}

function reminderCopy(
  kind: ReminderKind,
  phase: ReminderPhase,
  workerName: string,
  courseTitle: string,
  dueDate: string,
) {
  if (kind === "practical_review") {
    return {
      title: phase === "overdue"
        ? "Practical assessment review overdue"
        : "Practical assessment review due soon",
      message: `${workerName} · ${courseTitle}: practical competence review is ${phase === "overdue" ? "overdue" : "due"} (${dueDate}).`,
    };
  }
  return {
    title: phase === "overdue"
      ? "Official training renewal overdue"
      : "Official training renewal due soon",
    message: `${workerName} · ${courseTitle}: external certificate renewal is ${phase === "overdue" ? "overdue" : "due"} (${dueDate}).`,
  };
}

function isReminderMetadata(
  metadata: unknown,
): metadata is {
  reminderKey: string;
  kind: ReminderKind;
  progressId: number;
  dueDate: string | null;
} {
  if (!metadata || typeof metadata !== "object") return false;
  const value = metadata as Record<string, unknown>;
  return typeof value.reminderKey === "string"
    && (value.kind === "practical_review" || value.kind === "official_renewal")
    && typeof value.progressId === "number"
    && (typeof value.dueDate === "string" || value.dueDate === null);
}

export async function runTrainingExpiryNotifications(
  now = new Date(),
  recipientScope?: number[],
): Promise<number> {
  const reminderDays = await getExpiryReminderDays();
  const result = await db.transaction(async (tx) => {
    // Multiple API instances may run this scheduled job at the same time. Serialize
    // each run so the read-before-insert deduplication remains race-safe.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(730241, 1)`);

    const admins = await tx
      .select({
        id: usersTable.id,
        name: usersTable.name,
        email: usersTable.email,
        emailNotifications: usersTable.emailNotifications,
      })
      .from(usersTable)
      .where(recipientScope
        ? and(eq(usersTable.role, "admin"), inArray(usersTable.id, recipientScope), isNull(usersTable.archivedAt))
        : and(eq(usersTable.role, "admin"), isNull(usersTable.archivedAt)));
    if (admins.length === 0) {
      return { count: 0, emailJobs: [] as ClaimedEmailJob[] };
    }
    const adminIds = admins.map(({ id }) => id);
    const adminById = new Map(admins.map((admin) => [admin.id, admin]));

    const records = await tx
      .select({
        progressId: progressTable.id,
        userId: progressTable.userId,
        courseId: progressTable.courseId,
        status: progressTable.status,
        completionSource: progressTable.completionSource,
        renewalDate: progressTable.renewalDate,
        competencyConfirmedAt: progressTable.competencyConfirmedAt,
        competencyExpiresAt: progressTable.competencyExpiresAt,
        workerName: usersTable.name,
        courseTitle: coursesTable.title,
        requiresCompetency: coursesTable.requiresCompetency,
        deliveryMode: coursesTable.deliveryMode,
      })
      .from(progressTable)
      .innerJoin(usersTable, eq(usersTable.id, progressTable.userId))
      .innerJoin(coursesTable, eq(coursesTable.id, progressTable.courseId))
      .where(and(
        eq(progressTable.status, "completed"),
        eq(coursesTable.status, "published"),
        or(
          eq(progressTable.completionSource, "external"),
          and(
            isNotNull(progressTable.competencyConfirmedAt),
            or(eq(coursesTable.requiresCompetency, true), eq(coursesTable.deliveryMode, "blended")),
          ),
        ),
      ));

    const reviewDates = new Map<string, Date | null>();
    const pending = new Map<string, PendingReminder>();

    for (const record of records) {
      const reminders: Array<{ kind: ReminderKind; dueDate: Date | null }> = [];
      if (record.completionSource === "external") {
        reminders.push({ kind: "official_renewal", dueDate: record.renewalDate });
      } else if (
        record.competencyConfirmedAt
        && (record.requiresCompetency || record.deliveryMode === "blended")
      ) {
        reminders.push({ kind: "practical_review", dueDate: record.competencyExpiresAt });
      }

      for (const reminder of reminders) {
        const recordKey = `${record.progressId}:${reminder.kind}`;
        reviewDates.set(recordKey, reminder.dueDate);
        if (!reminder.dueDate) continue;
        const phase = expiryReminderPhase(reminder.dueDate, now, reminderDays);
        if (!phase) continue;
        const dueDate = dateKey(reminder.dueDate);
        const reminderKey = makeReminderKey(reminder.kind, record.progressId, dueDate, phase);
        pending.set(reminderKey, {
          kind: reminder.kind,
          phase,
          progressId: record.progressId,
          userId: record.userId,
          courseId: record.courseId,
          workerName: record.workerName,
          courseTitle: record.courseTitle,
          dueDate: reminder.dueDate,
        });
      }
    }

    const existing = await tx
      .select({
        id: notificationsTable.id,
        userId: notificationsTable.userId,
        read: notificationsTable.read,
        metadata: notificationsTable.metadata,
      })
      .from(notificationsTable)
      .where(and(
        eq(notificationsTable.type, NOTIFICATION_TYPE),
        inArray(notificationsTable.userId, adminIds),
      ));

    const existingByKey = new Map<string, typeof existing[number]>();
    const staleUnreadIds: number[] = [];
    for (const notification of existing) {
      if (!isReminderMetadata(notification.metadata)) continue;
      const marker = notification.metadata;
      const currentDate = reviewDates.get(`${marker.progressId}:${marker.kind}`);
      const markerDate = marker.dueDate;
      if (
        !notification.read
        && (currentDate === undefined || (currentDate ? dateKey(currentDate) : null) !== markerDate)
      ) {
        staleUnreadIds.push(notification.id);
        continue;
      }
      existingByKey.set(`${notification.userId}:${marker.reminderKey}`, notification);
    }
    if (staleUnreadIds.length > 0) {
      await tx.delete(notificationsTable).where(inArray(notificationsTable.id, staleUnreadIds));
    }

    const rows = [];
    const emailJobs: ClaimedEmailJob[] = [];
    const makeEmailJob = (
      notificationId: number,
      adminId: number,
      reminder: PendingReminder,
      attempts: number,
    ): ClaimedEmailJob | null => {
      const admin = adminById.get(adminId);
      if (!admin) return null;
      let actionUrl: string;
      try {
        actionUrl = makeTrainingExpiryEmailActionUrl(
          reminder.userId,
          reminder.courseId,
          reminder.kind,
        );
      } catch (error) {
        logger.warn({ err: error }, "Skipping training expiry email because TRAINING_APP_URL is not configured");
        return null;
      }
      return {
        notificationId,
        userId: adminId,
        toEmail: admin.email,
        toName: admin.name,
        title: reminderCopy(
          reminder.kind,
          reminder.phase,
          reminder.workerName,
          reminder.courseTitle,
          dateKey(reminder.dueDate),
        ).title,
        message: reminderCopy(
          reminder.kind,
          reminder.phase,
          reminder.workerName,
          reminder.courseTitle,
          dateKey(reminder.dueDate),
        ).message,
        actionUrl,
        idempotencyKey: `training-expiry-${notificationId}`,
        attempts,
      };
    };

    for (const adminId of adminIds) {
      for (const [reminderKey, reminder] of pending) {
        const existingNotification = existingByKey.get(`${adminId}:${reminderKey}`);
        if (existingNotification) {
          const metadata = asReminderMetadata(existingNotification.metadata);
          const delivery = metadata?.emailDelivery;
          const admin = adminById.get(adminId);
          if (!delivery || delivery.status === "sent" || delivery.status === "permanent_failure") {
            continue;
          }
          if (!admin?.emailNotifications) {
            if (
              delivery.status === "queued"
              || delivery.status === "retryable_failure"
              || (delivery.status === "sending" && retryDue(delivery, now))
            ) {
              await tx.update(notificationsTable).set({
                metadata: {
                  ...metadata,
                  emailDelivery: {
                    status: "skipped",
                    attempts: delivery.attempts,
                    lastAttemptAt: now.toISOString(),
                  },
                },
              }).where(eq(notificationsTable.id, existingNotification.id));
            }
            continue;
          }
          if (!retryDue(delivery, now)) continue;

          const attempts = delivery.attempts + 1;
          await tx.update(notificationsTable).set({
            metadata: {
              ...metadata,
              emailDelivery: {
                status: "sending",
                attempts,
                claimedAt: now.toISOString(),
                lastAttemptAt: now.toISOString(),
              },
            },
          }).where(eq(notificationsTable.id, existingNotification.id));
          const job = makeEmailJob(existingNotification.id, adminId, reminder, attempts);
          if (job) emailJobs.push(job);
          continue;
        }

        const dueDate = dateKey(reminder.dueDate);
        const copy = reminderCopy(
          reminder.kind,
          reminder.phase,
          reminder.workerName,
          reminder.courseTitle,
          dueDate,
        );
        rows.push({
          userId: adminId,
          type: NOTIFICATION_TYPE,
          title: copy.title,
          message: copy.message,
          read: false,
          metadata: {
            reminderKey,
            kind: reminder.kind,
            phase: reminder.phase,
            progressId: reminder.progressId,
            workerId: reminder.userId,
            courseId: reminder.courseId,
            dueDate,
            actionUrl: makeActionUrl(reminder.userId, reminder.courseId, reminder.kind),
            emailDelivery: adminById.get(adminId)?.emailNotifications
              ? { status: "queued", attempts: 0, nextAttemptAt: now.toISOString() }
              : { status: "skipped", attempts: 0 },
          },
        });
      }
    }

    let insertedCount = 0;
    if (rows.length > 0) {
      const inserted = await tx.insert(notificationsTable).values(rows).returning({
        id: notificationsTable.id,
        userId: notificationsTable.userId,
        metadata: notificationsTable.metadata,
      });
      insertedCount = inserted.length;
      for (const notification of inserted) {
        const metadata = asReminderMetadata(notification.metadata);
        const admin = adminById.get(notification.userId);
        if (!metadata || !admin?.emailNotifications) continue;
        const reminder = pending.get(metadata.reminderKey);
        if (!reminder) continue;
        const attempts = 1;
        await tx.update(notificationsTable).set({
          metadata: {
            ...metadata,
            emailDelivery: {
              status: "sending",
              attempts,
              claimedAt: now.toISOString(),
              lastAttemptAt: now.toISOString(),
            },
          },
        }).where(eq(notificationsTable.id, notification.id));
        const job = makeEmailJob(notification.id, notification.userId, reminder, attempts);
        if (job) emailJobs.push(job);
      }
    }
    return { count: insertedCount, emailJobs };
  });

  // Claims are persisted before dispatch; the stable provider key also protects
  // retries if a process exits after Resend accepted a message.
  await Promise.all(result.emailJobs.map(async (email) => {
    let deliveryResult: EmailSendResult;
    const [currentRecipient] = await db
      .select({
        email: usersTable.email,
        name: usersTable.name,
      })
      .from(usersTable)
      .where(and(
        eq(usersTable.id, email.userId),
        eq(usersTable.role, "admin"),
        isNull(usersTable.archivedAt),
        eq(usersTable.emailNotifications, true),
      ))
      .limit(1);
    if (!currentRecipient) {
      deliveryResult = { status: "skipped" };
    } else {
      deliveryResult = await sendTrainingExpiryEmail({
        ...email,
        toEmail: currentRecipient.email,
        toName: currentRecipient.name,
      });
    }
    const metadata = await db
      .select({ metadata: notificationsTable.metadata })
      .from(notificationsTable)
      .where(eq(notificationsTable.id, email.notificationId))
      .limit(1);
    const existingMetadata = asReminderMetadata(metadata[0]?.metadata);
    if (!existingMetadata) return;
    await db.update(notificationsTable).set({
      metadata: {
        ...existingMetadata,
        emailDelivery: makeDeliveryResult(deliveryResult, email.attempts, now),
      },
    }).where(eq(notificationsTable.id, email.notificationId));
  }));
  return result.count;
}

export function startTrainingExpiryNotificationSchedule(): void {
  const run = () => {
    void runTrainingExpiryNotifications().catch((error: unknown) => {
      logger.error({ err: error }, "Scheduled training expiry notifications failed");
    });
  };

  run();
  const timer = setInterval(run, SCHEDULE_INTERVAL_MS);
  timer.unref();
}

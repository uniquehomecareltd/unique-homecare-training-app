import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable, announcementsTable, usersTable } from "@workspace/db";
import { eq, and, desc, inArray, isNull } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { z } from "zod/v4";
import { sendAnnouncementEmail } from "../lib/email";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const notifications = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, userId))
    .orderBy(desc(notificationsTable.createdAt));
  res.json(notifications);
});

router.delete("/read", requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const deleted = await db
    .delete(notificationsTable)
    .where(and(eq(notificationsTable.userId, userId), eq(notificationsTable.read, true)))
    .returning({ id: notificationsTable.id });

  res.json({ success: true, deletedCount: deleted.length });
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const userId = req.session.userId!;
  const [deleted] = await db
    .delete(notificationsTable)
    .where(and(eq(notificationsTable.id, id), eq(notificationsTable.userId, userId)))
    .returning({ id: notificationsTable.id });

  if (!deleted) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }
  res.sendStatus(204);
});

router.patch("/:id/read", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const userId = req.session.userId!;
  const [updated] = await db
    .update(notificationsTable)
    .set({ read: true })
    .where(and(eq(notificationsTable.id, id), eq(notificationsTable.userId, userId)))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }
  res.json(updated);
});

router.post("/read-all", requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  await db
    .update(notificationsTable)
    .set({ read: true })
    .where(and(eq(notificationsTable.userId, userId), eq(notificationsTable.read, false)));
  res.json({ success: true });
});

const announceSchema = z.object({
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(2000),
  recipientIds: z.array(z.int().positive()).min(1),
});

router.get("/announcements", requireAdmin, async (req, res) => {
  const senderId = req.session.userId!;
  const announcements = await db
    .select()
    .from(announcementsTable)
    .where(eq(announcementsTable.senderId, senderId))
    .orderBy(desc(announcementsTable.createdAt));
  res.json(announcements);
});

router.get("/announcements/:id/recipients", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const senderId = req.session.userId!;

  // Fetch the announcement, ensuring it belongs to this admin
  const [announcement] = await db
    .select({ recipientIds: announcementsTable.recipientIds })
    .from(announcementsTable)
    .where(and(eq(announcementsTable.id, id), eq(announcementsTable.senderId, senderId)))
    .limit(1);

  if (!announcement) {
    res.status(404).json({ error: "Announcement not found" });
    return;
  }

  const recipientIds = announcement.recipientIds;

  if (recipientIds.length === 0) {
    res.json({ recipients: [] });
    return;
  }

  // Keep archived recipients identifiable in history, but mark them inactive.
  const currentUsers = await db
    .select({ id: usersTable.id, name: usersTable.name, archivedAt: usersTable.archivedAt })
    .from(usersTable)
    .where(inArray(usersTable.id, recipientIds));

  const userMap = new Map(currentUsers.map((user) => [user.id, user]));

  const recipients = recipientIds.map((uid) => ({
    id: uid,
    name: userMap.get(uid)?.name ?? "Deleted staff member",
    active: !!userMap.get(uid) && !userMap.get(uid)?.archivedAt,
  }));

  res.json({ recipients });
});

router.post("/announce", requireAdmin, async (req, res) => {
  const parsed = announceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }
  const { title, message, recipientIds } = parsed.data;

  const uniqueIds = [...new Set(recipientIds)];

  if (uniqueIds.length === 0) {
    res.status(400).json({ error: "recipientIds must not be empty" });
    return;
  }
  const activeRecipients = await db.select({ id: usersTable.id }).from(usersTable)
    .where(and(inArray(usersTable.id, uniqueIds), isNull(usersTable.archivedAt)));
  if (activeRecipients.length !== uniqueIds.length) {
    res.status(409).json({ error: "One or more selected recipients are archived or no longer available." });
    return;
  }

  const senderId = req.session.userId!;
  const [sender] = await db
    .select({ name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.id, senderId))
    .limit(1);

  if (!sender) {
    res.status(500).json({ error: "Sender account not found" });
    return;
  }

  const rows = uniqueIds.map((userId) => ({
    userId,
    type: "announcement" as const,
    title,
    message,
    read: false,
    metadata: {
      senderId,
      senderName: sender.name,
    },
  }));

  await db.insert(notificationsTable).values(rows);

  await db.insert(announcementsTable).values({
    senderId,
    title,
    message,
    recipientCount: uniqueIds.length,
    recipientIds: uniqueIds,
  });

  const recipients = await db
    .select({ id: usersTable.id, name: usersTable.name, email: usersTable.email })
    .from(usersTable)
    .where(and(inArray(usersTable.id, uniqueIds), isNull(usersTable.archivedAt)));

  for (const recipient of recipients) {
    sendAnnouncementEmail({
      toEmail: recipient.email,
      toName: recipient.name,
      title,
      message,
    }).catch((err) => {
      req.log.error({ err, userId: recipient.id }, "Failed to send announcement email");
    });
  }

  res.json({ notifiedCount: uniqueIds.length });
});

export default router;

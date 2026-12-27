import { Router } from "express";
import { db } from "@workspace/db";
import {
  usersTable,
  coursesTable,
  progressTable,
  quizzesTable,
  quizRetakeFlagsTable,
  certificateIssueLogsTable,
  externalCertificateFilesTable,
} from "@workspace/db";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { ensureRetakeFlagTables } from "../lib/quiz-catalogue-integrity";
import {
  addMonths,
  ensureGovernanceSchema,
  formatUkDate,
} from "../lib/governance-schema";
import { ObjectNotFoundError, ObjectStorageService } from "../lib/objectStorage";

const router = Router();
const objectStorageService = new ObjectStorageService();

const ALLOWED_EXTERNAL_CERT_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);
const MAX_EXTERNAL_CERT_BYTES = 10 * 1024 * 1024; // 10 MB

const OUTDATED_QUIZ_TERMS: Array<{
  term: string;
  matches: (serialized: string) => boolean;
  guidance: string;
}> = [
  {
    term: "Local Safeguarding Children Board",
    matches: (serialized) => /local safeguarding children board/i.test(serialized),
    guidance: "Replaced by Local Safeguarding Partnerships (Safeguarding Partners) under Working Together to Safeguard Children (2018, updated 2023).",
  },
  {
    term: "LSCB",
    matches: (serialized) => /\bLSCB\b/.test(serialized),
    guidance: "Outdated abbreviation for Local Safeguarding Children Board; use Safeguarding Partners.",
  },
  {
    term: "Commission for Social Care Inspection",
    // Flag the full former regulator name always; flag bare "CSCI" only when the quiz
    // does not use it in its clinical palliative-care sense ("Continuous Subcutaneous Infusion").
    matches: (serialized) =>
      /commission for social care inspection/i.test(serialized) ||
      (/\bCSCI\b/i.test(serialized) && !/continuous subcutaneous infusion/i.test(serialized)),
    guidance: "Replaced by the Care Quality Commission (CQC) in 2009.",
  },
  {
    term: "General Social Care Council",
    matches: (serialized) => /general social care council|\bGSCC\b/i.test(serialized),
    guidance: "Abolished in 2012; social work regulation moved to Social Work England.",
  },
];

export function findOutdatedQuizTermIssues(
  questions: unknown[],
): Array<{ code: "outdated_term"; message: string }> {
  if (questions.length === 0) return [];
  const serialized = JSON.stringify(questions);
  const issues: Array<{ code: "outdated_term"; message: string }> = [];
  for (const check of OUTDATED_QUIZ_TERMS) {
    if (check.matches(serialized)) {
      issues.push({
        code: "outdated_term",
        message: `Contains outdated term "${check.term}". ${check.guidance}`,
      });
    }
  }
  return issues;
}

const CARE_CERTIFICATE_STANDARD_TITLES: Record<number, string> = {
  1: "Understand Your Role",
  2: "Your Personal Development",
  3: "Duty of Care",
  4: "Equality and Diversity",
  5: "Work in a Person-Centred Way",
  6: "Communication",
  7: "Privacy and Dignity",
  8: "Fluids and Nutrition",
  9: "Awareness of Mental Health, Dementia and Learning Disabilities",
  10: "Safeguarding Adults",
  11: "Safeguarding Children",
  12: "Basic Life Support",
  13: "Health and Safety",
  14: "Handling Information",
  15: "Infection Prevention and Control",
  16: "Awareness of Learning Disability and Autism",
};

function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function buildMatrixExportRows() {
  await Promise.all([ensureGovernanceSchema(), ensureRetakeFlagTables()]);

  const [activeStaff, allUsers, publishedCourses, allProgress, allFlags] = await Promise.all([
    db
      .select({
        id: usersTable.id,
        name: usersTable.name,
        role: usersTable.role,
        jobTitle: usersTable.jobTitle,
      })
      .from(usersTable)
      .where(isNull(usersTable.archivedAt)),
    db
      .select({ id: usersTable.id, name: usersTable.name })
      .from(usersTable),
    db
      .select({
        id: coursesTable.id,
        title: coursesTable.title,
        category: coursesTable.category,
        deliveryMode: coursesTable.deliveryMode,
        requiresCompetency: coursesTable.requiresCompetency,
        renewalMonths: coursesTable.renewalMonths,
      })
      .from(coursesTable)
      .where(eq(coursesTable.status, "published")),
    db.select().from(progressTable),
    db.select().from(quizRetakeFlagsTable),
  ]);

  const userNameById = new Map(allUsers.map((u) => [u.id, u.name]));
  const progressByKey = new Map(allProgress.map((p) => [`${p.userId}:${p.courseId}`, p]));
  const flagByProgressId = new Map(allFlags.map((f) => [f.progressId, f]));

  const sortedStaff = [...activeStaff].sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
  const sortedCourses = [...publishedCourses].sort((a, b) => a.title.localeCompare(b.title, "en-GB"));

  const rows: Array<{
    staffId: number;
    staffName: string;
    role: string;
    courseId: number;
    courseTitle: string;
    status: "Completed" | "Retake Required" | "In Progress" | "Not Started" | "External";
    knowledgeCompletionDate: string;
    practicalSignOffDate: string;
    practicalAssessor: string;
    retakeRequired: boolean;
    renewalExpiryDate: string;
  }> = [];

  for (const staff of sortedStaff) {
    const roleLabel = staff.jobTitle?.trim()
      ? staff.jobTitle.trim()
      : staff.role === "admin"
        ? "Manager / Admin"
        : "Care Worker";

    for (const course of sortedCourses) {
      const p = progressByKey.get(`${staff.id}:${course.id}`);
      const flag = p ? flagByProgressId.get(p.id) : undefined;
      const retakeRequired = Boolean(flag && !flag.clearedAt);

      let status: "Completed" | "Retake Required" | "In Progress" | "Not Started" | "External";
      if (!p) {
        status = "Not Started";
      } else if (retakeRequired) {
        status = "Retake Required";
      } else if (p.completionSource === "external" && p.status === "completed") {
        status = "External";
      } else if (p.status === "completed") {
        status = "Completed";
      } else if (p.status === "in_progress" || (p.progressPercent ?? 0) > 0) {
        status = "In Progress";
      } else {
        status = "Not Started";
      }

      const practicalAssessor = p?.competencyRecordedBy
        ? (userNameById.get(p.competencyRecordedBy) ?? `User #${p.competencyRecordedBy}`)
        : "";

      // Use existing stored renewal_date or competency_expires_at verbatim (never recompute/overwrite).
      const effectiveExpiry = p?.renewalDate ?? p?.competencyExpiresAt ?? null;

      rows.push({
        staffId: staff.id,
        staffName: staff.name,
        role: roleLabel,
        courseId: course.id,
        courseTitle: course.title,
        status,
        knowledgeCompletionDate: formatUkDate(p?.completedAt),
        practicalSignOffDate: formatUkDate(p?.competencyConfirmedAt),
        practicalAssessor,
        retakeRequired,
        renewalExpiryDate: formatUkDate(effectiveExpiry),
      });
    }
  }

  return {
    organisation: "Unique Homecare Services Ltd",
    exportedAt: formatUkDate(new Date()),
    staffCount: sortedStaff.length,
    courseCount: sortedCourses.length,
    rows,
  };
}

// 1. Full Training Matrix export (JSON for printable PDF + CSV download) — admin-only
router.get("/training-matrix/export-data", requireAdmin, async (_req, res) => {
  const payload = await buildMatrixExportRows();
  res.json(payload);
});

router.get("/training-matrix/export.csv", requireAdmin, async (_req, res) => {
  const payload = await buildMatrixExportRows();
  const headers = [
    "Staff Name",
    "Role",
    "Course Title",
    "Status",
    "Knowledge Completion Date",
    "Practical Sign-Off Date",
    "Practical Assessor",
    "Retake Required",
    "Renewal / Expiry Date",
  ];
  const lines = [
    headers.map(csvEscape).join(","),
    ...payload.rows.map((row) =>
      [
        row.staffName,
        row.role,
        row.courseTitle,
        row.status,
        row.knowledgeCompletionDate,
        row.practicalSignOffDate,
        row.practicalAssessor,
        row.retakeRequired ? "Yes" : "No",
        row.renewalExpiryDate,
      ]
        .map(csvEscape)
        .join(","),
    ),
  ];

  const todayIso = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="unique-homecare-training-matrix-${todayIso}.csv"`,
  );
  res.send("\uFEFF" + lines.join("\r\n"));
});

// 2. Read-only "Expiring Soon / Expired" panel data — admin-only, sends NO emails/notifications
router.get("/expiring-training", requireAdmin, async (_req, res) => {
  await ensureGovernanceSchema();

  const [activeStaff, publishedCourses, allProgress] = await Promise.all([
    db
      .select({
        id: usersTable.id,
        name: usersTable.name,
        role: usersTable.role,
        jobTitle: usersTable.jobTitle,
      })
      .from(usersTable)
      .where(isNull(usersTable.archivedAt)),
    db
      .select({
        id: coursesTable.id,
        title: coursesTable.title,
        renewalMonths: coursesTable.renewalMonths,
      })
      .from(coursesTable)
      .where(eq(coursesTable.status, "published")),
    db.select().from(progressTable),
  ]);

  const staffMap = new Map(activeStaff.map((s) => [s.id, s]));
  const courseMap = new Map(publishedCourses.map((c) => [c.id, c]));

  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const in30Days = new Date(startOfToday.getTime() + 30 * 24 * 60 * 60 * 1000);

  const items: Array<{
    progressId: number;
    staffId: number;
    staffName: string;
    courseId: number;
    courseTitle: string;
    expiryType: "Course Renewal" | "Practical Competency" | "Estimated Renewal";
    expiryDate: string;
    expiryDateFormatted: string;
    daysRemaining: number;
    urgency: "expired" | "expiring_soon";
  }> = [];

  for (const p of allProgress) {
    const staff = staffMap.get(p.userId);
    const course = courseMap.get(p.courseId);
    if (!staff || !course) continue;

    // Candidate 1: Saved renewalDate (always preferred verbatim)
    if (p.renewalDate) {
      const due = new Date(p.renewalDate);
      if (due <= in30Days) {
        const daysRemaining = Math.floor((due.getTime() - startOfToday.getTime()) / (24 * 60 * 60 * 1000));
        items.push({
          progressId: p.id,
          staffId: staff.id,
          staffName: staff.name,
          courseId: course.id,
          courseTitle: course.title,
          expiryType: "Course Renewal",
          expiryDate: due.toISOString(),
          expiryDateFormatted: formatUkDate(due),
          daysRemaining,
          urgency: daysRemaining < 0 ? "expired" : "expiring_soon",
        });
      }
    } else if (p.status === "completed" && p.completedAt && course.renewalMonths && course.renewalMonths > 0) {
      // Display-only fallback when no saved renewal_date exists
      const estimated = addMonths(new Date(p.completedAt), course.renewalMonths);
      if (estimated <= in30Days) {
        const daysRemaining = Math.floor((estimated.getTime() - startOfToday.getTime()) / (24 * 60 * 60 * 1000));
        items.push({
          progressId: p.id,
          staffId: staff.id,
          staffName: staff.name,
          courseId: course.id,
          courseTitle: course.title,
          expiryType: "Estimated Renewal",
          expiryDate: estimated.toISOString(),
          expiryDateFormatted: formatUkDate(estimated),
          daysRemaining,
          urgency: daysRemaining < 0 ? "expired" : "expiring_soon",
        });
      }
    }

    // Candidate 2: Saved practical competency expiry
    if (p.competencyConfirmedAt && p.competencyExpiresAt) {
      const due = new Date(p.competencyExpiresAt);
      if (due <= in30Days) {
        const daysRemaining = Math.floor((due.getTime() - startOfToday.getTime()) / (24 * 60 * 60 * 1000));
        items.push({
          progressId: p.id,
          staffId: staff.id,
          staffName: staff.name,
          courseId: course.id,
          courseTitle: course.title,
          expiryType: "Practical Competency",
          expiryDate: due.toISOString(),
          expiryDateFormatted: formatUkDate(due),
          daysRemaining,
          urgency: daysRemaining < 0 ? "expired" : "expiring_soon",
        });
      }
    }
  }

  items.sort((a, b) => a.daysRemaining - b.daysRemaining || a.staffName.localeCompare(b.staffName, "en-GB"));

  res.json({
    asOf: formatUkDate(now),
    expiredCount: items.filter((i) => i.urgency === "expired").length,
    expiringSoonCount: items.filter((i) => i.urgency === "expiring_soon").length,
    items,
  });
});

// 3. Care Certificate Standards 1-16 Tracker — admin-only
router.get("/care-certificate", requireAdmin, async (_req, res) => {
  await Promise.all([ensureGovernanceSchema(), ensureRetakeFlagTables()]);

  const [allCourses, activeTrainees, allProgress, allFlags] = await Promise.all([
    db
      .select({
        id: coursesTable.id,
        title: coursesTable.title,
        status: coursesTable.status,
        seedKey: coursesTable.seedKey,
        requiresCompetency: coursesTable.requiresCompetency,
        deliveryMode: coursesTable.deliveryMode,
      })
      .from(coursesTable)
      .where(isNull(coursesTable.clientId)),
    db
      .select({
        id: usersTable.id,
        name: usersTable.name,
        role: usersTable.role,
        jobTitle: usersTable.jobTitle,
      })
      .from(usersTable)
      .where(and(isNull(usersTable.archivedAt), eq(usersTable.role, "trainee"))),
    db.select().from(progressTable),
    db.select().from(quizRetakeFlagsTable),
  ]);

  const progressByKey = new Map(allProgress.map((p) => [`${p.userId}:${p.courseId}`, p]));
  const flagByProgressId = new Map(allFlags.map((f) => [f.progressId, f]));

  const standards = Array.from({ length: 16 }, (_, idx) => {
    const standardNumber = idx + 1;
    const titleRegex = new RegExp(`^Care Certificate Standard ${standardNumber}\\b`, "i");
    const matchedCourse =
      allCourses.find((c) => titleRegex.test(c.title)) ??
      (standardNumber === 16
        ? allCourses.find((c) => c.seedKey === "curriculum:care-certificate-16")
        : undefined);

    return {
      standardNumber,
      label: CARE_CERTIFICATE_STANDARD_TITLES[standardNumber],
      courseId: matchedCourse?.id ?? null,
      courseTitle: matchedCourse?.title ?? null,
      courseStatus: (matchedCourse?.status as "published" | "draft" | "archived" | undefined) ?? "missing",
      requiresCompetency: matchedCourse?.requiresCompetency ?? false,
    };
  });

  const sortedTrainees = [...activeTrainees].sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
  const publishedStandardsCount = standards.filter((s) => s.courseStatus === "published").length;

  const trainees = sortedTrainees.map((trainee) => {
    let completedCount = 0;
    let knowledgeCompletedCount = 0;
    let practicalSignedOffCount = 0;

    const standardProgress = standards.map((std) => {
      if (!std.courseId || std.courseStatus !== "published") {
        return {
          standardNumber: std.standardNumber,
          courseId: std.courseId,
          courseStatus: std.courseStatus,
          knowledgeComplete: false,
          knowledgeCompletedAt: null as string | null,
          practicalComplete: false,
          practicalSignedOffAt: null as string | null,
          retakeRequired: false,
          fullyComplete: false,
        };
      }

      const p = progressByKey.get(`${trainee.id}:${std.courseId}`);
      const flag = p ? flagByProgressId.get(p.id) : undefined;
      const retakeRequired = Boolean(flag && !flag.clearedAt);
      const knowledgeComplete = Boolean(p && p.status === "completed" && !retakeRequired);
      const practicalComplete = Boolean(p?.competencyConfirmedAt);
      const fullyComplete = std.requiresCompetency
        ? knowledgeComplete && practicalComplete
        : knowledgeComplete;

      if (knowledgeComplete) knowledgeCompletedCount += 1;
      if (practicalComplete) practicalSignedOffCount += 1;
      if (fullyComplete) completedCount += 1;

      return {
        standardNumber: std.standardNumber,
        courseId: std.courseId,
        courseStatus: std.courseStatus,
        knowledgeComplete,
        knowledgeCompletedAt: p?.completedAt ? formatUkDate(p.completedAt) : null,
        practicalComplete,
        practicalSignedOffAt: p?.competencyConfirmedAt ? formatUkDate(p.competencyConfirmedAt) : null,
        retakeRequired,
        fullyComplete,
      };
    });

    return {
      userId: trainee.id,
      name: trainee.name,
      jobTitle: trainee.jobTitle ?? "Care Worker",
      completedCount,
      knowledgeCompletedCount,
      practicalSignedOffCount,
      percentCompleteOf16: Math.round((completedCount / 16) * 100),
      percentCompleteOfPublished:
        publishedStandardsCount > 0
          ? Math.round((completedCount / publishedStandardsCount) * 100)
          : 0,
      standards: standardProgress,
    };
  });

  res.json({
    standards,
    publishedStandardsCount,
    totalStandardsCount: 16,
    trainees,
  });
});

// 4a. Issued Certificate Audit Log
router.post("/certificates/log", requireAuth, async (req, res) => {
  await ensureGovernanceSchema();
  const { staffUserId, courseId, quizScore, completedAt, certificateType } = req.body as {
    staffUserId?: unknown;
    courseId?: unknown;
    quizScore?: unknown;
    completedAt?: unknown;
    certificateType?: unknown;
  };

  const targetStaffId = typeof staffUserId === "number" && Number.isInteger(staffUserId) && staffUserId > 0
    ? staffUserId
    : req.session.userId!;
  if (req.session.role !== "admin" && targetStaffId !== req.session.userId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  if (typeof courseId !== "number" || !Number.isInteger(courseId) || courseId <= 0) {
    res.status(400).json({ error: "Valid courseId is required" });
    return;
  }

  const parsedCompletedAt =
    typeof completedAt === "string" && !Number.isNaN(Date.parse(completedAt))
      ? new Date(completedAt)
      : null;

  const [entry] = await db
    .insert(certificateIssueLogsTable)
    .values({
      staffUserId: targetStaffId,
      courseId,
      issuedByUserId: req.session.userId!,
      certificateType:
        typeof certificateType === "string" && certificateType.trim().length > 0
          ? certificateType.trim().slice(0, 64)
          : "knowledge_pdf",
      quizScore: typeof quizScore === "number" && Number.isFinite(quizScore) ? Math.round(quizScore) : null,
      completedAt: parsedCompletedAt,
    })
    .returning();

  res.status(201).json(entry);
});

router.get("/certificates/log", requireAdmin, async (_req, res) => {
  await ensureGovernanceSchema();

  const [logs, users, courses] = await Promise.all([
    db
      .select()
      .from(certificateIssueLogsTable)
      .orderBy(desc(certificateIssueLogsTable.issuedAt))
      .limit(500),
    db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable),
    db.select({ id: coursesTable.id, title: coursesTable.title }).from(coursesTable),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u.name]));
  const courseMap = new Map(courses.map((c) => [c.id, c.title]));

  res.json(
    logs.map((log) => ({
      id: log.id,
      staffUserId: log.staffUserId,
      staffName: userMap.get(log.staffUserId) ?? `User #${log.staffUserId}`,
      courseId: log.courseId,
      courseTitle: courseMap.get(log.courseId) ?? `Course #${log.courseId}`,
      issuedByUserId: log.issuedByUserId,
      issuedByName: userMap.get(log.issuedByUserId) ?? `User #${log.issuedByUserId}`,
      certificateType: log.certificateType,
      quizScore: log.quizScore,
      completedAt: log.completedAt,
      completedAtFormatted: formatUkDate(log.completedAt),
      issuedAt: log.issuedAt,
      issuedAtFormatted: formatUkDate(log.issuedAt),
    })),
  );
});

// 4b. External Certificate File Evidence (Private App Storage, strictly admin-only)
router.post("/external-certificates/upload-url", requireAdmin, async (req, res) => {
  await ensureGovernanceSchema();
  const { fileName, contentType, sizeBytes } = req.body as {
    fileName?: unknown;
    contentType?: unknown;
    sizeBytes?: unknown;
  };

  if (typeof fileName !== "string" || fileName.trim().length === 0 || fileName.length > 200) {
    res.status(400).json({ error: "A valid file name is required." });
    return;
  }
  if (typeof contentType !== "string" || !ALLOWED_EXTERNAL_CERT_MIME_TYPES.has(contentType)) {
    res.status(400).json({ error: "Only PDF, JPG, and PNG certificate files are allowed." });
    return;
  }
  if (typeof sizeBytes !== "number" || !Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_EXTERNAL_CERT_BYTES) {
    res.status(400).json({ error: "Certificate file must be between 1 byte and 10 MB." });
    return;
  }

  try {
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
    res.json({ uploadURL, objectPath });
  } catch (err) {
    req.log.error({ err }, "Failed to generate external certificate upload URL");
    res.status(500).json({ error: "Could not prepare secure certificate upload." });
  }
});

router.post("/external-certificates", requireAdmin, async (req, res) => {
  await ensureGovernanceSchema();
  const { progressId, userId, courseId, fileName, contentType, sizeBytes, objectPath } = req.body as {
    progressId?: unknown;
    userId?: unknown;
    courseId?: unknown;
    fileName?: unknown;
    contentType?: unknown;
    sizeBytes?: unknown;
    objectPath?: unknown;
  };

  if (typeof fileName !== "string" || fileName.trim().length === 0 || fileName.length > 200) {
    res.status(400).json({ error: "Valid fileName is required." });
    return;
  }
  if (typeof contentType !== "string" || !ALLOWED_EXTERNAL_CERT_MIME_TYPES.has(contentType)) {
    res.status(400).json({ error: "Only PDF, JPG, and PNG files are allowed." });
    return;
  }
  if (typeof sizeBytes !== "number" || !Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_EXTERNAL_CERT_BYTES) {
    res.status(400).json({ error: "File size must be 10 MB or smaller." });
    return;
  }
  if (typeof objectPath !== "string" || !objectPath.startsWith("/objects/")) {
    res.status(400).json({ error: "Invalid private storage objectPath." });
    return;
  }

  let resolvedProgress: { id: number; userId: number; courseId: number } | undefined;
  if (typeof progressId === "number" && Number.isInteger(progressId) && progressId > 0) {
    const [row] = await db
      .select({ id: progressTable.id, userId: progressTable.userId, courseId: progressTable.courseId })
      .from(progressTable)
      .where(eq(progressTable.id, progressId));
    resolvedProgress = row;
  } else if (
    typeof userId === "number" && Number.isInteger(userId) && userId > 0 &&
    typeof courseId === "number" && Number.isInteger(courseId) && courseId > 0
  ) {
    const [row] = await db
      .select({ id: progressTable.id, userId: progressTable.userId, courseId: progressTable.courseId })
      .from(progressTable)
      .where(and(eq(progressTable.userId, userId), eq(progressTable.courseId, courseId)));
    resolvedProgress = row;
  }

  if (!resolvedProgress) {
    res.status(404).json({ error: "Training progress record not found. Record the completion first before attaching a file." });
    return;
  }

  const [created] = await db
    .insert(externalCertificateFilesTable)
    .values({
      progressId: resolvedProgress.id,
      userId: resolvedProgress.userId,
      courseId: resolvedProgress.courseId,
      fileName: fileName.trim(),
      contentType,
      sizeBytes: Math.round(sizeBytes),
      objectPath,
      uploadedByUserId: req.session.userId!,
    })
    .returning();

  res.status(201).json(created);
});

router.get("/external-certificates", requireAdmin, async (req, res) => {
  await ensureGovernanceSchema();
  const progressIdParam = req.query.progressId ? Number(req.query.progressId) : null;
  const userIdParam = req.query.userId ? Number(req.query.userId) : null;

  const [files, users, courses] = await Promise.all([
    progressIdParam && Number.isInteger(progressIdParam)
      ? db
          .select()
          .from(externalCertificateFilesTable)
          .where(eq(externalCertificateFilesTable.progressId, progressIdParam))
          .orderBy(desc(externalCertificateFilesTable.uploadedAt))
      : userIdParam && Number.isInteger(userIdParam)
        ? db
            .select()
            .from(externalCertificateFilesTable)
            .where(eq(externalCertificateFilesTable.userId, userIdParam))
            .orderBy(desc(externalCertificateFilesTable.uploadedAt))
        : db
            .select()
            .from(externalCertificateFilesTable)
            .orderBy(desc(externalCertificateFilesTable.uploadedAt))
            .limit(500),
    db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable),
    db.select({ id: coursesTable.id, title: coursesTable.title }).from(coursesTable),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u.name]));
  const courseMap = new Map(courses.map((c) => [c.id, c.title]));

  res.json(
    files.map((f) => ({
      id: f.id,
      progressId: f.progressId,
      userId: f.userId,
      staffName: userMap.get(f.userId) ?? `User #${f.userId}`,
      courseId: f.courseId,
      courseTitle: courseMap.get(f.courseId) ?? `Course #${f.courseId}`,
      fileName: f.fileName,
      contentType: f.contentType,
      sizeBytes: f.sizeBytes,
      uploadedByUserId: f.uploadedByUserId,
      uploadedByName: userMap.get(f.uploadedByUserId) ?? `User #${f.uploadedByUserId}`,
      uploadedAt: f.uploadedAt,
      uploadedAtFormatted: formatUkDate(f.uploadedAt),
      downloadUrl: `/api/governance/external-certificates/${f.id}/download`,
    })),
  );
});

router.get("/external-certificates/:id/download", requireAdmin, async (req, res) => {
  await ensureGovernanceSchema();
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid certificate id" });
    return;
  }

  const [record] = await db
    .select()
    .from(externalCertificateFilesTable)
    .where(eq(externalCertificateFilesTable.id, id));
  if (!record) {
    res.status(404).json({ error: "Certificate file not found" });
    return;
  }

  try {
    const objectFile = await objectStorageService.getObjectEntityFile(record.objectPath);
    const response = await objectStorageService.downloadObject(objectFile, 0);
    const safeFileName = record.fileName.replace(/["\\\r\n]/g, "_");

    res.status(response.status);
    res.setHeader("Content-Type", record.contentType);
    res.setHeader("Content-Disposition", `inline; filename="${safeFileName}"`);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");

    if (response.body) {
      const reader = response.body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
      } finally {
        reader.releaseLock();
      }
      res.end();
    } else {
      res.end();
    }
  } catch (err) {
    if (err instanceof ObjectNotFoundError) {
      res.status(404).json({ error: "Stored certificate file could not be found." });
      return;
    }
    req.log.error({ err, id }, "Failed to stream external certificate file");
    res.status(500).json({ error: "Failed to retrieve certificate file." });
  }
});

// 5a. Strictly Read-Only Admin Quiz Integrity Check
router.get("/quiz-integrity-check", requireAdmin, async (_req, res) => {
  const [courses, quizzes] = await Promise.all([
    db
      .select({
        id: coursesTable.id,
        title: coursesTable.title,
        status: coursesTable.status,
        deliveryMode: coursesTable.deliveryMode,
        category: coursesTable.category,
      })
      .from(coursesTable),
    db
      .select({
        id: quizzesTable.id,
        courseId: quizzesTable.courseId,
        questions: quizzesTable.questions,
      })
      .from(quizzesTable),
  ]);

  const quizByCourseId = new Map(quizzes.map((q) => [q.courseId, q]));

  const findings: Array<{
    courseId: number;
    courseTitle: string;
    courseStatus: string;
    deliveryMode: string;
    questionCount: number;
    issues: Array<{ code: "missing_quiz" | "low_question_count" | "outdated_term"; message: string }>;
  }> = [];

  for (const course of [...courses].sort((a, b) => a.title.localeCompare(b.title, "en-GB"))) {
    if (course.status === "archived") continue;
    const quiz = quizByCourseId.get(course.id);
    const questions = Array.isArray(quiz?.questions) ? quiz.questions : [];
    const issues: Array<{ code: "missing_quiz" | "low_question_count" | "outdated_term"; message: string }> = [];

    if (course.deliveryMode !== "external") {
      if (!quiz || questions.length === 0) {
        issues.push({
          code: "missing_quiz",
          message: "No final assessment quiz is configured for this course.",
        });
      } else if (questions.length < 5) {
        issues.push({
          code: "low_question_count",
          message: `Only ${questions.length} question${questions.length === 1 ? "" : "s"} configured (recommended minimum: 5).`,
        });
      }
    }

    if (questions.length > 0) {
      issues.push(...findOutdatedQuizTermIssues(questions));
    }

    if (issues.length > 0) {
      findings.push({
        courseId: course.id,
        courseTitle: course.title,
        courseStatus: course.status,
        deliveryMode: course.deliveryMode,
        questionCount: questions.length,
        issues,
      });
    }
  }

  res.json({
    checkedAt: formatUkDate(new Date()),
    totalCoursesScanned: courses.filter((c) => c.status !== "archived").length,
    flaggedCourseCount: findings.length,
    findings,
  });
});

// 6. Manager-only Quiz Retake Flag Sign-Off (individual + bulk Safeguarding Courses 13, 31, 37)
const SAFEGUARDING_RETAKE_COURSE_IDS = [13, 31, 37] as const;
const MANAGER_SIGN_OFF_NOTE = "Signed off as complete by Registered Manager";

router.get("/retake-flags", requireAdmin, async (_req, res) => {
  await Promise.all([ensureGovernanceSchema(), ensureRetakeFlagTables()]);

  const [flags, users, courses, allProgress] = await Promise.all([
    db.select().from(quizRetakeFlagsTable),
    db
      .select({
        id: usersTable.id,
        name: usersTable.name,
        role: usersTable.role,
        jobTitle: usersTable.jobTitle,
        archivedAt: usersTable.archivedAt,
      })
      .from(usersTable),
    db
      .select({
        id: coursesTable.id,
        title: coursesTable.title,
        status: coursesTable.status,
      })
      .from(coursesTable),
    db
      .select({
        id: progressTable.id,
        quizScore: progressTable.quizScore,
        completedAt: progressTable.completedAt,
      })
      .from(progressTable),
  ]);

  const userById = new Map(users.map((u) => [u.id, u]));
  const courseById = new Map(courses.map((c) => [c.id, c]));
  const progressById = new Map(allProgress.map((p) => [p.id, p]));
  const safeguardingSet = new Set<number>(SAFEGUARDING_RETAKE_COURSE_IDS);

  const enriched = flags
    .map((f) => {
      const user = userById.get(f.userId);
      const course = courseById.get(f.courseId);
      const prog = progressById.get(f.progressId);
      const originalQuizScore = f.originalQuizScore ?? prog?.quizScore ?? null;
      const originalCompletedAt = f.originalCompletedAt ?? prog?.completedAt ?? null;
      const resolution: "open" | "manager_sign_off" | "retake_passed" = !f.clearedAt
        ? "open"
        : f.signedOffBy
          ? "manager_sign_off"
          : "retake_passed";

      return {
        id: f.id,
        progressId: f.progressId,
        userId: f.userId,
        staffName: user?.name ?? `User #${f.userId}`,
        staffRole: user?.jobTitle?.trim() || (user?.role === "admin" ? "Manager / Admin" : "Care Worker"),
        isArchived: Boolean(user?.archivedAt),
        archivedAtFormatted: formatUkDate(user?.archivedAt),
        courseId: f.courseId,
        courseTitle: course?.title ?? `Course #${f.courseId}`,
        courseStatus: course?.status ?? "unknown",
        reason: f.reason,
        flaggedAt: f.flaggedAt,
        flaggedAtFormatted: formatUkDate(f.flaggedAt),
        originalQuizScore,
        originalCompletedAt,
        originalCompletedAtFormatted: formatUkDate(originalCompletedAt),
        clearedAt: f.clearedAt,
        clearedAtFormatted: formatUkDate(f.clearedAt),
        retakeQuizScore: f.retakeQuizScore,
        signedOffBy: f.signedOffBy,
        signedOffByUserId: f.signedOffByUserId,
        signOffNote: f.signOffNote,
        resolution,
      };
    })
    .sort((a, b) => {
      // Open flags first, then by courseId and staff name; cleared history newest-first
      if ((a.clearedAt === null) !== (b.clearedAt === null)) {
        return a.clearedAt === null ? -1 : 1;
      }
      if (a.clearedAt === null) {
        return a.courseId - b.courseId || a.staffName.localeCompare(b.staffName, "en-GB");
      }
      const aTime = new Date(a.clearedAt).getTime();
      const bTime = new Date(b.clearedAt!).getTime();
      return bTime - aTime || a.staffName.localeCompare(b.staffName, "en-GB");
    });

  const openFlags = enriched.filter((f) => f.resolution === "open");
  const openSafeguardingCount = openFlags.filter((f) => safeguardingSet.has(f.courseId)).length;
  const signedOffCount = enriched.filter((f) => f.resolution === "manager_sign_off").length;
  const retakenCount = enriched.filter((f) => f.resolution === "retake_passed").length;

  res.json({
    safeguardingCourseIds: [...SAFEGUARDING_RETAKE_COURSE_IDS],
    openCount: openFlags.length,
    openSafeguardingCount,
    signedOffCount,
    retakenCount,
    flags: enriched,
  });
});

router.post("/retake-flags/sign-off-safeguarding", requireAdmin, async (req, res) => {
  await Promise.all([ensureGovernanceSchema(), ensureRetakeFlagTables()]);

  const adminUserId = req.session.userId!;
  const [adminUser] = await db
    .select({ name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.id, adminUserId));
  const signedOffByName = adminUser?.name?.trim() || "Registered Manager";
  const now = new Date();

  const updated = await db.transaction(async (tx) => {
    return tx
      .update(quizRetakeFlagsTable)
      .set({
        clearedAt: now,
        signedOffBy: signedOffByName,
        signedOffByUserId: adminUserId,
        signOffNote: MANAGER_SIGN_OFF_NOTE,
      })
      .where(
        and(
          inArray(quizRetakeFlagsTable.courseId, [...SAFEGUARDING_RETAKE_COURSE_IDS]),
          isNull(quizRetakeFlagsTable.clearedAt),
        ),
      )
      .returning({
        id: quizRetakeFlagsTable.id,
        courseId: quizRetakeFlagsTable.courseId,
        userId: quizRetakeFlagsTable.userId,
      });
  });

  req.log.info(
    { adminUserId, signedOffByName, signedOffCount: updated.length, courseIds: SAFEGUARDING_RETAKE_COURSE_IDS },
    "Registered Manager bulk signed off open Safeguarding retake flags",
  );

  res.json({
    signedOffCount: updated.length,
    courseIds: [...SAFEGUARDING_RETAKE_COURSE_IDS],
    signedOffBy: signedOffByName,
    signedOffByUserId: adminUserId,
    clearedAt: now.toISOString(),
    clearedAtFormatted: formatUkDate(now),
    note: MANAGER_SIGN_OFF_NOTE,
  });
});

router.post("/retake-flags/:id/sign-off", requireAdmin, async (req, res) => {
  await Promise.all([ensureGovernanceSchema(), ensureRetakeFlagTables()]);

  const flagId = Number(req.params.id);
  if (!Number.isInteger(flagId) || flagId <= 0) {
    res.status(400).json({ error: "Invalid retake flag id" });
    return;
  }

  const adminUserId = req.session.userId!;
  const [adminUser] = await db
    .select({ name: usersTable.name })
    .from(usersTable)
    .where(eq(usersTable.id, adminUserId));
  const signedOffByName = adminUser?.name?.trim() || "Registered Manager";
  const now = new Date();

  const result = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(quizRetakeFlagsTable)
      .where(eq(quizRetakeFlagsTable.id, flagId))
      .for("update");

    if (!existing) {
      return { status: "not_found" as const };
    }

    if (existing.clearedAt) {
      return { status: "already_cleared" as const, flag: existing };
    }

    const [updated] = await tx
      .update(quizRetakeFlagsTable)
      .set({
        clearedAt: now,
        signedOffBy: signedOffByName,
        signedOffByUserId: adminUserId,
        signOffNote: MANAGER_SIGN_OFF_NOTE,
      })
      .where(and(eq(quizRetakeFlagsTable.id, flagId), isNull(quizRetakeFlagsTable.clearedAt)))
      .returning();

    return { status: "signed_off" as const, flag: updated };
  });

  if (result.status === "not_found") {
    res.status(404).json({ error: "Retake flag not found" });
    return;
  }

  if (result.status === "already_cleared") {
    res.json({
      signedOffCount: 0,
      alreadyCleared: true,
      flag: result.flag,
    });
    return;
  }

  req.log.info(
    { adminUserId, signedOffByName, flagId, courseId: result.flag.courseId, userId: result.flag.userId },
    "Registered Manager signed off retake flag",
  );

  res.json({
    signedOffCount: 1,
    alreadyCleared: false,
    signedOffBy: signedOffByName,
    signedOffByUserId: adminUserId,
    clearedAt: now.toISOString(),
    clearedAtFormatted: formatUkDate(now),
    note: MANAGER_SIGN_OFF_NOTE,
    flag: result.flag,
  });
});

export default router;

import { Router } from "express";
import { db } from "@workspace/db";
import { clientsTable, clientDocumentsTable, documentVersionsTable, coursesTable, lessonsTable, clientStaffAssignmentsTable, usersTable, notificationsTable } from "@workspace/db";
import { eq, asc, desc, inArray, and, isNull, notInArray, max } from "drizzle-orm";
import { requireAdmin } from "../middleware/auth";
import { anthropic, isAnthropicConfigured } from "@workspace/integrations-anthropic-ai";
import { z } from "zod/v4";
import {
  UpdateDocumentVersionBody,
  UpdateDocumentVersionParams,
  UpdateDocumentVersionResponse,
} from "@workspace/api-zod";
import { sendClientAssignmentEmail } from "../lib/email";
import { getMaxDocumentVersions } from "../lib/document-version-retention";

const router = Router();

async function saveVersionWithTrim(
  docId: number,
  clientId: number,
  content: string,
  label: string,
  savedAt: Date,
  versionLabel?: string,
) {
  const [lastVersion] = await db
    .select({ content: documentVersionsTable.content })
    .from(documentVersionsTable)
    .where(eq(documentVersionsTable.documentId, docId))
    .orderBy(
      desc(documentVersionsTable.savedAt),
      desc(documentVersionsTable.id),
    )
    .limit(1);

  if (lastVersion && lastVersion.content === content && !versionLabel?.trim()) {
    return;
  }

  await db.insert(documentVersionsTable).values({
    documentId: docId,
    clientId,
    content,
    label: versionLabel?.trim() || label,
    savedAt,
  });

  const maxDocumentVersions = await getMaxDocumentVersions();
  const toKeep = await db
    .select({ id: documentVersionsTable.id })
    .from(documentVersionsTable)
    .where(eq(documentVersionsTable.documentId, docId))
    .orderBy(
      desc(documentVersionsTable.savedAt),
      desc(documentVersionsTable.id),
    )
    .limit(maxDocumentVersions);

  if (toKeep.length === maxDocumentVersions) {
    const keepIds = toKeep.map((v) => v.id);
    await db
      .delete(documentVersionsTable)
      .where(and(eq(documentVersionsTable.documentId, docId), notInArray(documentVersionsTable.id, keepIds)));
  }
}

const ClientInputSchema = z.object({
  name: z.string().min(1),
  dateOfBirth: z.string().optional(),
  notes: z.string().optional(),
});

const ClientUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  dateOfBirth: z.string().optional(),
  notes: z.string().optional(),
  stalenessThresholdDays: z.union([
    z.literal(30),
    z.literal(60),
    z.literal(90),
    z.literal(180),
  ]).nullable().optional(),
});

const ClientDocumentInputSchema = z.object({
  documentType: z.enum(["care_plan", "risk_assessment"]),
  label: z.string().min(1),
  content: z.string().default(""),
  orderIndex: z.number().int().default(0),
});

const ClientDocumentUpdateSchema = z.object({
  label: z.string().min(1).optional(),
  content: z.string().optional(),
  orderIndex: z.number().int().optional(),
  versionLabel: z.string().trim().max(200).optional(),
});

router.get("/", requireAdmin, async (req, res) => {
  const clients = await db
    .select({
      id: clientsTable.id,
      name: clientsTable.name,
      dateOfBirth: clientsTable.dateOfBirth,
      notes: clientsTable.notes,
      stalenessThresholdDays: clientsTable.stalenessThresholdDays,
      createdAt: clientsTable.createdAt,
      updatedAt: clientsTable.updatedAt,
      lastDocumentUpdatedAt: max(clientDocumentsTable.updatedAt),
    })
    .from(clientsTable)
    .leftJoin(clientDocumentsTable, eq(clientDocumentsTable.clientId, clientsTable.id))
    .groupBy(clientsTable.id)
    .orderBy(asc(clientsTable.name));
  res.json(clients);
});

router.post("/", requireAdmin, async (req, res) => {
  const body = ClientInputSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const now = new Date();
  const [client] = await db
    .insert(clientsTable)
    .values({ ...body.data, updatedAt: now })
    .returning();
  res.status(201).json(client);
});

router.get("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [client] = await db.select().from(clientsTable).where(eq(clientsTable.id, id));
  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  const documents = await db
    .select()
    .from(clientDocumentsTable)
    .where(eq(clientDocumentsTable.clientId, id))
    .orderBy(asc(clientDocumentsTable.orderIndex));
  res.json({ ...client, documents });
});

router.patch("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const body = ClientUpdateSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [updated] = await db
    .update(clientsTable)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(clientsTable.id, id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  res.json(updated);
});

router.delete("/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(clientDocumentsTable).where(eq(clientDocumentsTable.clientId, id));
  await db.delete(clientStaffAssignmentsTable).where(eq(clientStaffAssignmentsTable.clientId, id));
  await db.delete(clientsTable).where(eq(clientsTable.id, id));
  res.status(204).send();
});

router.get("/assignments/all", requireAdmin, async (_req, res) => {
  const assignments = await db
    .select({ clientId: clientStaffAssignmentsTable.clientId, userId: clientStaffAssignmentsTable.userId })
    .from(clientStaffAssignmentsTable);
  res.json(assignments);
});

router.get("/:id/assignments", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [client] = await db.select({ id: clientsTable.id }).from(clientsTable).where(eq(clientsTable.id, id));
  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  const assignments = await db
    .select({ userId: clientStaffAssignmentsTable.userId })
    .from(clientStaffAssignmentsTable)
    .where(eq(clientStaffAssignmentsTable.clientId, id));
  const userIds = assignments.map((a) => a.userId);
  if (userIds.length === 0) {
    res.json([]);
    return;
  }
  const users = await db
    .select({ id: usersTable.id, name: usersTable.name, role: usersTable.role, jobTitle: usersTable.jobTitle, avatarUrl: usersTable.avatarUrl })
    .from(usersTable)
    .where(and(inArray(usersTable.id, userIds), isNull(usersTable.archivedAt)))
    .orderBy(asc(usersTable.name));
  res.json(users);
});

const SetAssignmentsSchema = z.object({
  userIds: z.array(z.number().int().positive()),
});

router.put("/:id/assignments", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [client] = await db.select({ id: clientsTable.id, name: clientsTable.name }).from(clientsTable).where(eq(clientsTable.id, id));
  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  const body = SetAssignmentsSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const uniqueUserIds = [...new Set(body.data.userIds)];
  if (uniqueUserIds.length > 0) {
    const existingUsers = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(and(inArray(usersTable.id, uniqueUserIds), isNull(usersTable.archivedAt)));
    if (existingUsers.length !== uniqueUserIds.length) {
      res.status(400).json({ error: "One or more user IDs do not exist or are archived" });
      return;
    }
  }

  const previousAssignments = await db
    .select({ userId: clientStaffAssignmentsTable.userId })
    .from(clientStaffAssignmentsTable)
    .where(eq(clientStaffAssignmentsTable.clientId, id));
  const previousUserIds = new Set(previousAssignments.map((a) => a.userId));
  const newlyAssignedUserIds = uniqueUserIds.filter((uid) => !previousUserIds.has(uid));

  await db.delete(clientStaffAssignmentsTable).where(eq(clientStaffAssignmentsTable.clientId, id));
  if (uniqueUserIds.length > 0) {
    await db.insert(clientStaffAssignmentsTable).values(
      uniqueUserIds.map((userId) => ({ clientId: id, userId }))
    );
  }

  let notifiedCount = 0;
  if (newlyAssignedUserIds.length > 0) {
    await db.insert(notificationsTable).values(
      newlyAssignedUserIds.map((userId) => ({
        userId,
        type: "client_assignment",
        title: `New client assignment: ${client.name}`,
        message: `You have been assigned to care for ${client.name}. Please complete the required training before your first visit.`,
        metadata: { clientId: id, clientName: client.name },
      }))
    );
    notifiedCount = newlyAssignedUserIds.length;

    const newlyAssignedUsers = await db
      .select({ id: usersTable.id, name: usersTable.name, email: usersTable.email })
      .from(usersTable)
      .where(inArray(usersTable.id, newlyAssignedUserIds));

    const proto = req.headers["x-forwarded-proto"] ?? req.protocol ?? "https";
    const host = req.headers["x-forwarded-host"] ?? req.headers.host ?? "";
    const appUrl = `${proto}://${host}`;

    for (const user of newlyAssignedUsers) {
      sendClientAssignmentEmail({
        toEmail: user.email,
        toName: user.name,
        clientName: client.name,
        appUrl,
      }).catch((err) => {
        req.log.error({ err, userId: user.id }, "Failed to send assignment email");
      });
    }
  }

  res.json({ clientId: id, userIds: uniqueUserIds, notifiedCount });
});

router.post("/:id/documents", requireAdmin, async (req, res) => {
  const clientId = Number(req.params.id);
  if (!Number.isInteger(clientId) || clientId <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [client] = await db.select().from(clientsTable).where(eq(clientsTable.id, clientId));
  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  const body = ClientDocumentInputSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const now = new Date();
  const [doc] = await db
    .insert(clientDocumentsTable)
    .values({ ...body.data, clientId, updatedAt: now })
    .returning();
  res.status(201).json(doc);
});

router.patch("/:id/documents/:docId", requireAdmin, async (req, res) => {
  const clientId = Number(req.params.id);
  const docId = Number(req.params.docId);
  if (!Number.isInteger(clientId) || clientId <= 0 || !Number.isInteger(docId) || docId <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const body = ClientDocumentUpdateSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [existing] = await db
    .select()
    .from(clientDocumentsTable)
    .where(eq(clientDocumentsTable.id, docId));
  if (!existing || existing.clientId !== clientId) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  const { versionLabel, ...documentUpdates } = body.data;
  await saveVersionWithTrim(docId, clientId, existing.content, existing.label, existing.updatedAt, versionLabel);
  const [updated] = await db
    .update(clientDocumentsTable)
    .set({ ...documentUpdates, updatedAt: new Date() })
    .where(eq(clientDocumentsTable.id, docId))
    .returning();
  res.json(updated);
});

router.get("/:id/documents/:docId/versions", requireAdmin, async (req, res) => {
  const clientId = Number(req.params.id);
  const docId = Number(req.params.docId);
  if (!Number.isInteger(clientId) || clientId <= 0 || !Number.isInteger(docId) || docId <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [doc] = await db
    .select({ id: clientDocumentsTable.id })
    .from(clientDocumentsTable)
    .where(eq(clientDocumentsTable.id, docId));
  if (!doc) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  const versions = await db
    .select({
      id: documentVersionsTable.id,
      documentId: documentVersionsTable.documentId,
      clientId: documentVersionsTable.clientId,
      label: documentVersionsTable.label,
      savedAt: documentVersionsTable.savedAt,
    })
    .from(documentVersionsTable)
    .where(eq(documentVersionsTable.documentId, docId))
    .orderBy(
      desc(documentVersionsTable.savedAt),
      desc(documentVersionsTable.id),
    );
  res.json(versions);
});

router.get("/:id/documents/:docId/versions/:versionId", requireAdmin, async (req, res) => {
  const clientId = Number(req.params.id);
  const docId = Number(req.params.docId);
  const versionId = Number(req.params.versionId);
  if (
    !Number.isInteger(clientId) || clientId <= 0 ||
    !Number.isInteger(docId) || docId <= 0 ||
    !Number.isInteger(versionId) || versionId <= 0
  ) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [version] = await db
    .select()
    .from(documentVersionsTable)
    .where(eq(documentVersionsTable.id, versionId));
  if (!version || version.documentId !== docId || version.clientId !== clientId) {
    res.status(404).json({ error: "Version not found" });
    return;
  }
  res.json(version);
});

router.patch("/:id/documents/:docId/versions/:versionId", requireAdmin, async (req, res) => {
  const params = UpdateDocumentVersionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const body = UpdateDocumentVersionBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const label = body.data.label.trim();
  if (!label) {
    res.status(400).json({ error: "Version note cannot be blank" });
    return;
  }

  const { id: clientId, docId, versionId } = params.data;
  if (
    !Number.isInteger(clientId) || clientId <= 0 ||
    !Number.isInteger(docId) || docId <= 0 ||
    !Number.isInteger(versionId) || versionId <= 0
  ) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [version] = await db
    .update(documentVersionsTable)
    .set({ label })
    .where(and(
      eq(documentVersionsTable.id, versionId),
      eq(documentVersionsTable.documentId, docId),
      eq(documentVersionsTable.clientId, clientId),
    ))
    .returning();
  if (!version) {
    res.status(404).json({ error: "Version not found" });
    return;
  }

  res.json(UpdateDocumentVersionResponse.parse(version));
});

router.post("/:id/documents/:docId/versions/:versionId/restore", requireAdmin, async (req, res) => {
  const clientId = Number(req.params.id);
  const docId = Number(req.params.docId);
  const versionId = Number(req.params.versionId);
  if (
    !Number.isInteger(clientId) || clientId <= 0 ||
    !Number.isInteger(docId) || docId <= 0 ||
    !Number.isInteger(versionId) || versionId <= 0
  ) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [version] = await db
    .select()
    .from(documentVersionsTable)
    .where(eq(documentVersionsTable.id, versionId));
  if (!version || version.documentId !== docId || version.clientId !== clientId) {
    res.status(404).json({ error: "Version not found" });
    return;
  }
  const [existing] = await db
    .select()
    .from(clientDocumentsTable)
    .where(eq(clientDocumentsTable.id, docId));
  if (!existing || existing.clientId !== clientId) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  await saveVersionWithTrim(docId, clientId, existing.content, existing.label, existing.updatedAt);
  const [updated] = await db
    .update(clientDocumentsTable)
    .set({ content: version.content, label: version.label, updatedAt: new Date() })
    .where(eq(clientDocumentsTable.id, docId))
    .returning();
  res.json(updated);
});

router.delete("/:id/documents/:docId", requireAdmin, async (req, res) => {
  const clientId = Number(req.params.id);
  const docId = Number(req.params.docId);
  if (!Number.isInteger(clientId) || clientId <= 0 || !Number.isInteger(docId) || docId <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [doc] = await db.select().from(clientDocumentsTable).where(eq(clientDocumentsTable.id, docId));
  if (!doc || doc.clientId !== clientId) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  await db.delete(clientDocumentsTable).where(eq(clientDocumentsTable.id, docId));
  res.status(204).send();
});

const GeneratedLessonSchema = z.object({
  title: z.string(),
  guideContent: z.string(),
  workbookPrompts: z.array(z.string()),
  knowledgeCheckQuestions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()),
      correctIndex: z.number().int(),
      explanation: z.string(),
    })
  ),
});

const GeneratedCourseSchema = z.object({
  courseTitle: z.string(),
  courseDescription: z.string(),
  lessons: z.array(GeneratedLessonSchema),
});

router.post("/:id/generate-training", requireAdmin, async (req, res) => {
  const clientId = Number(req.params.id);
  if (!Number.isInteger(clientId) || clientId <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [client] = await db.select().from(clientsTable).where(eq(clientsTable.id, clientId));
  if (!client) {
    res.status(404).json({ error: "Client not found" });
    return;
  }
  const documents = await db
    .select()
    .from(clientDocumentsTable)
    .where(eq(clientDocumentsTable.clientId, clientId))
    .orderBy(asc(clientDocumentsTable.orderIndex));

  if (!isAnthropicConfigured() || !anthropic) {
    res.status(503).json({ error: "AI course generation is unavailable until an Anthropic API key is configured." });
    return;
  }

  if (documents.length === 0) {
    res.status(400).json({ error: "Client has no documents. Please add a care plan or risk assessments before generating training." });
    return;
  }

  const carePlan = documents.find((d) => d.documentType === "care_plan");
  const riskAssessments = documents.filter((d) => d.documentType === "risk_assessment");

  const documentSections = documents
    .map((d) => {
      const typeLabel = d.documentType === "care_plan" ? "Care Plan" : `Risk Assessment: ${d.label}`;
      return `=== ${typeLabel} ===\n${d.content || "(No content provided)"}`;
    })
    .join("\n\n");

  const prompt = `You are a training content specialist for a home care organisation. Based on the following documents for a service user named "${client.name}", generate a structured training course that care staff must complete before working with this client.

CLIENT DOCUMENTS:
${documentSections}

Generate a JSON response with the following structure. Include:
- One "Introduction to ${client.name}" lesson derived from the care plan${carePlan ? "" : " (even though no explicit care plan was provided, use any available information)"}
- One lesson per risk assessment (${riskAssessments.length > 0 ? riskAssessments.map((r) => `"${r.label}"`).join(", ") : "no risk assessments provided - include a general safety awareness lesson"})
- Each lesson must have a Training Guide section (detailed instructional content in markdown), a Learner Workbook with 3-5 reflection prompts (open-ended questions for the carer to answer), and 3-5 knowledge check questions (multiple choice with 4 options each)

Response format (valid JSON only, no markdown code blocks):
{
  "courseTitle": "Client Briefing: [Client Name]",
  "courseDescription": "Brief description of this client briefing course",
  "lessons": [
    {
      "title": "Introduction to [Client Name]",
      "guideContent": "Detailed markdown training guide content...",
      "workbookPrompts": ["Prompt 1...", "Prompt 2...", "Prompt 3..."],
      "knowledgeCheckQuestions": [
        {
          "question": "Question text?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctIndex": 0,
          "explanation": "Why this is correct..."
        }
      ]
    }
  ]
}`;

  let generatedText: string;
  try {
    const message = await anthropic!.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
    });
    const block = message.content[0];
    if (block.type !== "text") {
      throw new Error("Unexpected response type from AI");
    }
    generatedText = block.text;
  } catch (err) {
    req.log.error({ err }, "AI generation failed");
    res.status(500).json({ error: "AI generation failed. Please try again." });
    return;
  }

  let parsedCourse: z.infer<typeof GeneratedCourseSchema>;
  try {
    const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found in response");
    const parsed = JSON.parse(jsonMatch[0]);
    const result = GeneratedCourseSchema.safeParse(parsed);
    if (!result.success) throw new Error(result.error.message);
    parsedCourse = result.data;
  } catch (err) {
    req.log.error({ err, generatedText }, "Failed to parse AI response");
    res.status(500).json({ error: "AI returned an invalid response. Please try again." });
    return;
  }

  const totalDuration = parsedCourse.lessons.length * 15;

  const [course] = await db
    .insert(coursesTable)
    .values({
      title: parsedCourse.courseTitle,
      description: parsedCourse.courseDescription,
      category: "Client Briefing",
      status: "draft",
      durationMinutes: totalDuration,
      clientId: clientId,
    })
    .returning();

  for (let i = 0; i < parsedCourse.lessons.length; i++) {
    const lesson = parsedCourse.lessons[i];

    const workbookContent = lesson.workbookPrompts
      .map((prompt: string, idx: number) => `### Reflection ${idx + 1}\n${prompt}\n\n___\n\n___\n\n___`)
      .join("\n\n");

    const lessonQuestions = lesson.knowledgeCheckQuestions.map((q: z.infer<typeof GeneratedLessonSchema>["knowledgeCheckQuestions"][number]) => ({
      question: q.question,
      options: q.options,
      correctAnswer: q.correctIndex,
      explanation: q.explanation,
    }));

    await db.insert(lessonsTable).values({
      courseId: course.id,
      title: lesson.title,
      content: lesson.guideContent,
      contentType: "text",
      orderIndex: i,
      durationMinutes: 15,
      workbook: workbookContent,
      lessonQuestions: lessonQuestions,
    });
  }

  res.status(201).json({ courseId: course.id });
});

export default router;

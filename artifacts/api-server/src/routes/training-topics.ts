import { Router } from "express";
import { and, eq } from "drizzle-orm";
import { db, coursesTable, courseTopicMappingsTable } from "@workspace/db";
import { SaveTopicMappingBody } from "@workspace/api-zod";
import { requireAdmin, requireAuth } from "../middleware/auth";
import { canAccessCourse } from "../lib/course-access";
import { TRAINING_TOPICS } from "../lib/training-topic-definitions";
import { buildTopicCoverage, contentFacts, courseInventory } from "../lib/training-coverage";

const router = Router();
router.get("/", requireAuth, async (req, res) => {
  const inventory = await courseInventory();
  const visible = new Set<number>();
  for (const course of inventory.courses) {
    if (course.clientId == null && await canAccessCourse(req, course)) visible.add(course.id);
  }
  res.json(buildTopicCoverage(inventory, visible, req.session.role === "admin"));
});
router.put("/:topicId/courses/:courseId", requireAdmin, async (req, res) => {
  const topic = TRAINING_TOPICS.find(t => t.id === req.params.topicId);
  const courseId = Number(req.params.courseId);
  const parsed = SaveTopicMappingBody.safeParse(req.body);
  if (!topic || !Number.isSafeInteger(courseId) || courseId <= 0 || !parsed.success || parsed.data.evidence.trim().length < 20) {
    res.status(400).json({ error: "Select a topic and course and describe the specific lessons and outcomes reviewed (at least 20 characters)." }); return;
  }
  const inventory = await courseInventory();
  const course = inventory.courses.find(c => c.id === courseId && c.clientId == null);
  if (!course) { res.status(404).json({ error: "Global course not found" }); return; }
  if (topic.audience === "managers" && course.audience !== "managers") {
    res.status(400).json({ error: "Manager-development topics must use a course allocated to people who manage carers." }); return;
  }
  const facts = contentFacts(inventory, course);
  if (parsed.data.expectedContentHash !== facts.contentHash) {
    res.status(409).json({ error: "The course changed. Reload and review its latest content before saving." }); return;
  }
  if (topic.delivery === "external" && (course.deliveryMode !== "external" || !course.externalUrl)) {
    res.status(400).json({ error: "Official Oliver McGowan stages must map to an external delivery record, not a local course." }); return;
  }
  if (parsed.data.approve && course.deliveryMode !== "external" && facts.guideCharacters < 1000 && facts.questionCount < 3) {
    res.status(400).json({ error: "Review requires at least 1000 characters of guide content or three knowledge questions, not a title or empty course." }); return;
  }
  // Requirements are additive; removing a mapping must not silently waive an assessed skill.
  if (topic.delivery === "blended" && !course.requiresCompetency) {
    res.status(400).json({ error: "This topic requires a course with a separately assessed competency requirement. Use its prepared blended course." }); return;
  }
  const values = { coverage: parsed.data.coverage, evidence: parsed.data.evidence.trim(), active: true,
    reviewedHash: parsed.data.approve ? facts.contentHash : null,
    reviewedBy: parsed.data.approve ? req.session.userId! : null,
    reviewedAt: parsed.data.approve ? new Date() : null };
  await db.insert(courseTopicMappingsTable).values({ topicId: topic.id, courseId, ...values })
    .onConflictDoUpdate({ target: [courseTopicMappingsTable.courseId, courseTopicMappingsTable.topicId], set: values });
  req.log.info({ courseId, topicId: topic.id, approved: parsed.data.approve, adminId: req.session.userId }, "Training coverage review saved");
  res.status(204).send();
});
router.delete("/:topicId/courses/:courseId", requireAdmin, async (req, res) => {
  const courseId = Number(req.params.courseId);
  if (!TRAINING_TOPICS.some(t => t.id === req.params.topicId) || !Number.isSafeInteger(courseId) || courseId < 1) {
    res.status(400).json({ error: "Invalid mapping" }); return;
  }
  await db.update(courseTopicMappingsTable).set({ active: false }).where(and(
    eq(courseTopicMappingsTable.topicId, String(req.params.topicId)), eq(courseTopicMappingsTable.courseId, courseId)));
  res.status(204).send();
});
export default router;

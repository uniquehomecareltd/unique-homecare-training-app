import { createHash } from "node:crypto";
import { db, coursesTable, lessonsTable, quizzesTable, courseTopicMappingsTable, type Course } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { TRAINING_TOPICS, type Topic } from "./training-topic-definitions";

export async function courseInventory() {
  const [courses, lessons, quizzes, mappings] = await Promise.all([
    db.select().from(coursesTable), db.select().from(lessonsTable),
    db.select().from(quizzesTable), db.select().from(courseTopicMappingsTable),
  ]);
  return { courses, lessons, quizzes, mappings };
}
export type Inventory = Awaited<ReturnType<typeof courseInventory>>;

export function contentFacts(inventory: Inventory, course: Course) {
  const lessons = inventory.lessons.filter(l => l.courseId === course.id).sort((a, b) => a.id - b.id);
  const quizzes = inventory.quizzes.filter(q => q.courseId === course.id).sort((a, b) => a.id - b.id);
  const assessedText = lessons.map(l => `${l.content ?? ""}\n${l.workbook ?? ""}\n${JSON.stringify(l.lessonQuestions ?? [])}`).join("\n");
  const questionCount = lessons.reduce((n, l) => n + (Array.isArray(l.lessonQuestions) ? l.lessonQuestions.length : 0), 0)
    + quizzes.reduce((n, q) => n + (Array.isArray(q.questions) ? q.questions.length : 0), 0);
  const contentHash = createHash("sha256").update(JSON.stringify({
    title: course.title, description: course.description, audience: course.audience, deliveryMode: course.deliveryMode,
    requiresCompetency: course.requiresCompetency, externalUrl: course.externalUrl,
    lessons: lessons.map(l => ({ title: l.title, order: l.orderIndex, content: l.content, workbook: l.workbook, questions: l.lessonQuestions, videoUrl: l.videoUrl })),
    quizzes: quizzes.map(q => ({ passingScore: q.passingScore, questions: q.questions })),
  })).digest("hex");
  return { contentHash, assessedText, questionCount, lessonCount: lessons.length,
    guideCharacters: lessons.reduce((n, l) => n + (l.content?.length ?? 0), 0), lessons };
}
export function auditSignals(topic: Topic, text: string) {
  const matched = topic.signals.map((signal, index) => ({ outcome: topic.outcomes[index], matched: new RegExp(signal, "i").test(text) }));
  return matched;
}
export function courseMetadata(inventory: Inventory, course: Course, admin = false) {
  return { ...course, topicIds: inventory.mappings.filter(m => m.active && m.courseId === course.id).map(m => m.topicId),
    // The review fingerprint includes secret answer keys; do not expose a brute-force oracle to learners.
    contentHash: admin ? contentFacts(inventory, course).contentHash : "" };
}
export function buildTopicCoverage(inventory: Inventory, visibleCourseIds: Set<number>, admin: boolean) {
  return TRAINING_TOPICS.map(topic => {
    const { courseTitles: _titles, signals: _signals, ...definition } = topic;
    const mappings = inventory.mappings.filter(m => m.active && m.topicId === topic.id && visibleCourseIds.has(m.courseId)).flatMap(m => {
      const course = inventory.courses.find(c => c.id === m.courseId);
      if (!course) return [];
      const facts = contentFacts(inventory, course);
      const reviewStatus = m.reviewedHash ? m.reviewedHash === facts.contentHash ? "reviewed" as const : "changed" as const : "pending" as const;
      return [{
        courseId: course.id, title: course.title, status: course.status, coverage: m.coverage as "substantive" | "partial",
        evidence: m.evidence, reviewStatus, contentHash: admin ? facts.contentHash : "",
        reviewedAt: m.reviewedAt, deliveryMode: course.deliveryMode, requiresCompetency: course.requiresCompetency,
        lessonCount: facts.lessonCount, questionCount: facts.questionCount, guideCharacters: facts.guideCharacters,
      }];
    });
    const hiddenDraftPrepared = !admin && inventory.mappings.some(m => m.active && m.topicId === topic.id &&
      inventory.courses.some(c => c.id === m.courseId && c.clientId == null && c.status === "draft"));
    const coverageStatus = topic.delivery === "external" ? "external" : mappings.some(m => m.coverage === "substantive" && m.reviewStatus === "reviewed") ? "reviewed"
      : mappings.some(m => m.coverage === "substantive") || hiddenDraftPrepared ? "pending_review" : mappings.length ? "partial" : "gap";
    return { ...definition, mappings, coverageStatus };
  });
}

export async function canPublishCourse(courseId: number) {
  const inventory = await courseInventory();
  const course = inventory.courses.find(c => c.id === courseId);
  if (!course) return false;
  const mappings = inventory.mappings.filter(m => m.active && m.courseId === courseId);
  const hash = contentFacts(inventory, course).contentHash;
  // Unmapped legacy/custom courses retain their existing publishing flow.
  return mappings.every(m => m.reviewedHash === hash && m.coverage === "substantive");
}

export async function markMappingsUnreviewed(courseId: number) {
  await db.update(courseTopicMappingsTable).set({ reviewedHash: null, reviewedAt: null, reviewedBy: null })
    .where(and(eq(courseTopicMappingsTable.courseId, courseId), eq(courseTopicMappingsTable.active, true)));
}

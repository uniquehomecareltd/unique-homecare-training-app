import assert from "node:assert/strict";
import { test } from "node:test";
import { TRAINING_TOPICS, CATEGORY_NAMES, CHECKED_ON } from "../src/lib/training-topic-definitions";
import { CURRICULUM_DRAFTS, workbookFor, guideFor, questionForLesson } from "../src/lib/curriculum/seed-curriculum";
import { assuranceFor } from "../src/lib/training-assurance";
import { buildTopicCoverage, contentFacts, type Inventory } from "../src/lib/training-coverage";
import { workbookChoiceGroups } from "../../homecare-training/src/components/workbook-choices";
import { validateCourseAssessment } from "../src/lib/quiz-catalogue-integrity";
import { lessonCheckRevision, lessonCheckIsCurrent } from "../src/lib/lesson-completion";

test("exactly 47 unique topics match the five requested category counts", () => {
  assert.equal(TRAINING_TOPICS.length, 47);
  assert.equal(new Set(TRAINING_TOPICS.map(t => t.id)).size, 47);
  assert.deepEqual(CATEGORY_NAMES.map(category => TRAINING_TOPICS.filter(t => t.category === category).length), [16, 7, 7, 12, 5]);
  for (const topic of TRAINING_TOPICS) {
    assert.equal(topic.outcomes.length, 3);
    assert.equal(topic.signals.length, 3);
    assert.ok(topic.requirement && topic.renewalGuidance && topic.applicability);
    assert.ok(topic.sources.length >= 2);
    for (const source of topic.sources) {
      assert.equal(new URL(source.url).protocol, "https:");
      assert.equal(source.checkedOn, CHECKED_ON);
    }
  }
});
test("new drafts have substantive guides, selectable private practice, feedback and a separate assessment", () => {
  const correctPositions = new Set<number>();
  for (const draft of CURRICULUM_DRAFTS) {
    assert.ok(draft.topics.every(id => TRAINING_TOPICS.some(t => t.id === id)), draft.key);
    assert.ok(draft.units.length >= 2);
    assert.ok(draft.units.reduce((n, u) => n + u.guide.length, 0) >= 1800, draft.key);
    const assessments = [...draft.units.map(u => u.check), draft.assessment];
    assert.ok(assessments.length >= 3);
    for (const unit of draft.units) {
      const guide = guideFor(unit, TRAINING_TOPICS.filter(t => draft.topics.includes(t.id)));
      assert.match(guide, /^## /);
      assert.doesNotMatch(guide, /<h[123]>|<p>/);
      const stored = questionForLesson(unit.check);
      assert.ok(stored.question);
      assert.equal(stored.correctIndex, unit.check.correctAnswer);
      assert.equal(stored.options[stored.correctIndex], unit.check.options[unit.check.correctAnswer]);
      const workbook = workbookFor(unit);
      assert.equal(workbookChoiceGroups(workbook).length, 2);
      assert.match(workbook, /Learning feedback/);
      assert.doesNotMatch(workbook, /_____/);
      assert.notEqual(unit.practice.questionText, unit.check.questionText);
      assert.ok(unit.practice.explanation.length > 20);
    }
    for (const question of assessments) {
      assert.ok(question.options.length >= 3);
      assert.ok(question.correctAnswer >= 0 && question.correctAnswer < question.options.length);
      correctPositions.add(question.correctAnswer);
    }
  }
  assert.equal(correctPositions.size, 3, "do not make every correct answer the same option");
});
test("Care Certificate updates and official Oliver McGowan delivery remain distinct", () => {
  const standard16 = CURRICULUM_DRAFTS.find(d => d.key === "care-certificate-16")!;
  assert.ok(standard16);
  assert.deepEqual(standard16.topics, ["autism", "learning-disability"]);
  assert.match(standard16.units.map(u => u.guide).join(" "), /diagnostic overshadowing/i);
  assert.ok(CURRICULUM_DRAFTS.some(d => d.key === "equality-2025"));
  assert.ok(CURRICULUM_DRAFTS.some(d => d.key === "care-certificate-9-update"));
  assert.equal(TRAINING_TOPICS.filter(t => t.delivery === "external").length, 3);
  assert.ok(!CURRICULUM_DRAFTS.some(d => d.topics.some(id => id.startsWith("oliver-"))));
  assert.match(TRAINING_TOPICS.find(t => t.id === "oliver-tier-2")!.requirement, /Tier 1 attendance is not a prerequisite/);
  assert.equal(TRAINING_TOPICS.find(t => t.id === "digital-leadership")!.audience, "managers");
  assert.equal(TRAINING_TOPICS.find(t => t.id === "leadership")!.audience, "managers");
  assert.match(TRAINING_TOPICS.find(t => t.id === "medication")!.renewalGuidance, /annual review/);
});
test("startup integrity accepts external routes without fabricating quizzes and allows unfinished drafts", () => {
  assert.doesNotThrow(() => validateCourseAssessment({ courseTitle: "Official route", status: "published", deliveryMode: "external", quizId: null, questions: null }));
  assert.doesNotThrow(() => validateCourseAssessment({ courseTitle: "Draft under review", status: "draft", deliveryMode: "online", quizId: null, questions: null }));
  assert.doesNotThrow(() => validateCourseAssessment({ courseTitle: "Custom reviewed reading", status: "published", deliveryMode: "online", quizId: null, questions: null, assessmentRequired: false }));
  assert.throws(() => validateCourseAssessment({ courseTitle: "Published missing assessment", status: "published", deliveryMode: "online", quizId: null, questions: null }), /no final assessment/);
  assert.throws(() => validateCourseAssessment({ courseTitle: "Invalid assessment", status: "published", deliveryMode: "online", quizId: 1, questions: [] }), /valid questions/);
});
const now = new Date("2026-11-18T10:00:00Z");
const completed = { status: "completed", completionSource: null, competencyConfirmedAt: null,
  competencyExpiresAt: null, renewalDate: null } as const;
test("knowledge, assessed competence, external evidence and expiry cannot be conflated", () => {
  assert.deepEqual(assuranceFor(completed, { requiresCompetency: false, deliveryMode: "online" }, now),
    { requirementsMet: true, requirementStatus: "knowledge_only" });
  const blended = { requiresCompetency: true, deliveryMode: "blended" };
  assert.equal(assuranceFor(completed, blended, now).requirementsMet, false);
  const observed = { ...completed, competencyConfirmedAt: new Date("2026-11-17") };
  assert.equal(assuranceFor(observed, blended, now).requirementStatus, "verified");
  assert.equal(assuranceFor({ ...observed, competencyExpiresAt: new Date("2026-11-17") }, blended, now).requirementsMet, false);
  const external = { requiresCompetency: false, deliveryMode: "external" };
  assert.equal(assuranceFor(completed, external, now).requirementsMet, false);
  assert.equal(assuranceFor({ ...completed, completionSource: "external" }, external, now).requirementsMet, true);
  assert.equal(assuranceFor({ ...completed, renewalDate: new Date("2026-11-17") }, external, now).requirementsMet, false);
  assert.equal(assuranceFor({ ...observed, status: "in_progress" }, blended, now).requirementsMet, false);
});
function fixture(): Inventory {
  return { courses: [{ id: 123, title: "Private prepared draft", status: "draft", description: "Example", category: CATEGORY_NAMES[0],
    audience: "all", deliveryMode: "online", requiresCompetency: false, externalUrl: null, clientId: null }],
    lessons: [{ id: 456, courseId: 123, title: "Actual guide", content: "Original content", workbook: "Original workbook", lessonQuestions: [] }],
    quizzes: [{ id: 789, courseId: 123, passingScore: 80, questions: [] }],
    mappings: [{ courseId: 123, topicId: "duty", active: true, coverage: "substantive", evidence: "Actual guide", reviewedHash: null }],
  } as Inventory;
}
test("a passed lesson stays tied to its actual material without erasing historical course completion", () => {
  const lesson = fixture().lessons[0];
  const progress = { status: "in_progress", completedLessonChecks: { [String(lesson.id)]: lessonCheckRevision(lesson) } };
  assert.equal(lessonCheckIsCurrent(progress, lesson), true);
  assert.equal(lessonCheckIsCurrent(progress, { ...lesson, content: "Revised material" }), false);
  assert.equal(lessonCheckIsCurrent({ ...progress, status: "completed" }, lesson), true);
});
test("review hashes change with actual material, not publication status; staff cannot see draft material", () => {
  const inventory = fixture();
  const original = contentFacts(inventory, inventory.courses[0]).contentHash;
  inventory.courses[0].status = "published";
  assert.equal(contentFacts(inventory, inventory.courses[0]).contentHash, original);
  inventory.mappings[0].reviewedHash = original;
  assert.equal(buildTopicCoverage(inventory, new Set([123]), true).find(t => t.id === "duty")!.mappings[0].reviewStatus, "reviewed");
  inventory.lessons[0].workbook = "Edited workbook";
  assert.notEqual(contentFacts(inventory, inventory.courses[0]).contentHash, original);
  assert.equal(buildTopicCoverage(inventory, new Set([123]), true).find(t => t.id === "duty")!.mappings[0].reviewStatus, "changed");
  inventory.courses[0].status = "draft";
  const staff = buildTopicCoverage(inventory, new Set(), false);
  assert.equal(staff.length, 47);
  assert.equal(staff.find(t => t.id === "duty")!.coverageStatus, "pending_review");
  assert.doesNotMatch(JSON.stringify(staff), /Private prepared draft|Original content|Edited workbook/);
});

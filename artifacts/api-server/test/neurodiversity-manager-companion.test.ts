import assert from "node:assert/strict";
import { test } from "node:test";
import { insertQuizSchema } from "@workspace/db/schema";
import {
  MANAGER_TITLE,
  managerFinalQuiz,
  managerLessons,
} from "../src/lib/seed-neurodiversity-at-work.js";

test("manager companion is a short, complete course with a deliverable workbook and knowledge checks", () => {
  assert.match(MANAGER_TITLE, /Manager Companion/);
  assert.equal(managerLessons.length, 2);
  for (const lesson of managerLessons) {
    assert.ok(lesson.content.length > 300);
    assert.match(lesson.workbook, /scenario workbook/i);
    assert.match(lesson.workbook, /no written answers to enter or save/i);
    assert.doesNotMatch(lesson.workbook, /_{2,}/, "No free-text answer fields should be rendered or stored locally");
    assert.ok(lesson.lessonQuestions.length >= 2);
    for (const question of lesson.lessonQuestions) {
      assert.ok(question.options[question.correctIndex]);
    }
  }
});

test("manager final assessment covers care, review, privacy and individual response", () => {
  assert.ok(managerFinalQuiz.length >= 5);
  const text = managerFinalQuiz.map(q => q.questionText).join(" ");
  for (const topic of [/private/i, /cover/i, /review/i, /workbook/i]) {
    assert.match(text, topic);
  }
  const result = insertQuizSchema.safeParse({
    courseId: 1,
    passingScore: 75,
    questions: managerFinalQuiz,
  });
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.error.issues));
  for (const question of managerFinalQuiz) {
    assert.ok(question.options[question.correctAnswer]);
  }
});
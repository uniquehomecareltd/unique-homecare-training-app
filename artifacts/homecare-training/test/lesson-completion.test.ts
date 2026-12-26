import assert from "node:assert/strict";
import { test } from "node:test";
import { isLessonDone, allLessonsDone } from "../src/lib/lesson-completion";
import type { Lesson } from "@workspace/api-client-react";

const base = { courseId: 1, contentType: "text", orderIndex: 1, createdAt: "", workbookRevision: "r", workbookCompleted: false } as const;
const lesson = (id: number, extra: Record<string, unknown> = {}) => ({ ...base, id, title: `L${id}`, ...extra }) as unknown as Lesson;

test("opening, closing or submitting a workbook never marks a lesson done", () => {
  assert.equal(isLessonDone(lesson(1), false), false);
  assert.equal(isLessonDone(lesson(1, { workbookCompleted: true, knowledgeCheckCompleted: false }), false), false);
});

test("only a server-confirmed knowledge check or historical course completion counts", () => {
  assert.equal(isLessonDone(lesson(1, { knowledgeCheckCompleted: true }), false), true);
  assert.equal(isLessonDone(lesson(1), true), true);
});

test("final assessment unlocks only when every lesson is confirmed", () => {
  assert.equal(allLessonsDone([lesson(1, { knowledgeCheckCompleted: true }), lesson(2)], false), false);
  assert.equal(allLessonsDone([lesson(1, { knowledgeCheckCompleted: true }), lesson(2, { knowledgeCheckCompleted: true })], false), true);
  assert.equal(allLessonsDone([], false), false);
  assert.equal(allLessonsDone([lesson(1)], true), true);
});

import type { Lesson } from "@workspace/api-client-react";

/** A lesson counts as done only on a server-confirmed knowledge check pass, or a historically completed course. */
export function isLessonDone(lesson: Lesson, courseCompleted: boolean): boolean {
  return courseCompleted || lesson.knowledgeCheckCompleted === true;
}

export function allLessonsDone(lessons: Lesson[] | undefined, courseCompleted: boolean): boolean {
  if (courseCompleted) return true;
  return !!lessons && lessons.length > 0 && lessons.every((l) => isLessonDone(l, false));
}

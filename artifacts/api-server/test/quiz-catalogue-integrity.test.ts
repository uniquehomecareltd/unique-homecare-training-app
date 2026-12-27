import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import { coursesTable, db, pool, quizzesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { isNull } from "drizzle-orm";
import {
  QUIZ_CORRECTIONS,
  type QuizCorrection,
  validateAuditedQuizCatalogue,
} from "../src/lib/quiz-catalogue-integrity";
import { COURSE_QUIZZES } from "../src/lib/seed-lesson-content";

const validQuestions = Array.from({ length: 5 }, (_, index) => ({
  questionText: `Question ${index + 1}`,
  options: ["First answer", "Second answer"],
  correctAnswer: 0,
}));

function catalogueEntry(title: string): QuizCorrection {
  return { title, questions: validQuestions };
}

describe("audited global final-assessment catalogue", () => {
  after(async () => {
    await pool.end();
  });

  test("every seeded assessment resolves to one exact global course title and has five valid questions", async () => {
    const globalCourses = await db
      .select({ title: coursesTable.title })
      .from(coursesTable)
      .where(isNull(coursesTable.clientId));

    assert.doesNotThrow(() =>
      validateAuditedQuizCatalogue(
        COURSE_QUIZZES.map(({ courseTitle, questions }) => ({
          title: courseTitle,
          questions,
        })),
        globalCourses.map(({ title }) => title),
      ),
    );
  });

  test("palliative assessments contain palliative content, not moving-and-handling content", async () => {
    const catalogue = await db
      .select({
        title: coursesTable.title,
        questions: quizzesTable.questions,
      })
      .from(coursesTable)
      .innerJoin(quizzesTable, eq(quizzesTable.courseId, coursesTable.id))
      .where(isNull(coursesTable.clientId));

    const palliativeAssessments = catalogue.filter(({ title }) => {
      const normalizedTitle = title.toLocaleLowerCase("en-GB");
      return normalizedTitle.includes("palliative") || normalizedTitle.includes("end of life");
    });

    assert.equal(
      palliativeAssessments.length,
      2,
      "Expected both palliative-care courses to have a final assessment",
    );

    for (const assessment of palliativeAssessments) {
      const questionText = JSON.stringify(assessment.questions).toLocaleLowerCase("en-GB");

      assert.match(
        questionText,
        /palliative|end.of.life|comfort|dying|bereav/,
        `"${assessment.title}" has no recognisable palliative-care content`,
      );
      assert.doesNotMatch(
        questionText,
        /moving\s*&?\s*handling|manual handling|hoist|slide sheet|transfer belt/,
        `"${assessment.title}" contains moving-and-handling content`,
      );
    }
  });

  test("both palliative courses are protected by the production startup repair", () => {
    const palliativeCorrections = QUIZ_CORRECTIONS.filter(({ title }) => {
      const normalizedTitle = title.toLocaleLowerCase("en-GB");
      return normalizedTitle.includes("palliative") || normalizedTitle.includes("end of life");
    });

    assert.deepEqual(
      palliativeCorrections.map(({ title }) => title).sort(),
      [
        "End of Life Care & Palliative Support",
        "End-of-Life & Palliative Care",
      ],
    );

    for (const correction of palliativeCorrections) {
      const questionText = JSON.stringify(correction.questions).toLocaleLowerCase("en-GB");
      assert.doesNotMatch(
        questionText,
        /moving\s*&?\s*handling|manual handling|hoist|slide sheet|transfer belt/,
        `"${correction.title}" production repair contains moving-and-handling content`,
      );
    }
  });

  test("fails clearly when an assessment title is missing", () => {
    assert.throws(
      () =>
        validateAuditedQuizCatalogue(
          [{ ...catalogueEntry("Medication Safety"), title: " " }],
          ["Medication Safety"],
        ),
      /Global final assessment catalogue contains a blank course title/,
    );
  });

  test("fails clearly when an assessment title does not exactly match its global course", () => {
    assert.throws(
      () =>
        validateAuditedQuizCatalogue(
          [catalogueEntry("Medication safety")],
          ["Medication Safety"],
        ),
      /Final assessment for "Medication safety" does not match any global course title/,
    );
  });

  test("fails clearly when a global course title is duplicated", () => {
    assert.throws(
      () =>
        validateAuditedQuizCatalogue(
          [catalogueEntry("Medication Safety")],
          ["Medication Safety", "Medication Safety"],
        ),
      /Final assessment for "Medication Safety" matches 2 global courses; expected exactly one/,
    );
  });

  test("fails clearly when the audited catalogue repeats a course title", () => {
    assert.throws(
      () =>
        validateAuditedQuizCatalogue(
          [
            catalogueEntry("Medication Safety"),
            catalogueEntry("Medication Safety"),
          ],
          ["Medication Safety"],
        ),
      /Global final assessment catalogue contains a duplicate course title: "Medication Safety"/,
    );
  });

  test("fails clearly when an audited final assessment has fewer than five questions", () => {
    assert.throws(
      () =>
        validateAuditedQuizCatalogue(
          [
            {
              ...catalogueEntry("Medication Safety"),
              questions: validQuestions.slice(0, 4),
            },
          ],
          ["Medication Safety"],
        ),
      /Final assessment for "Medication Safety" must have at least 5 valid questions/,
    );
  });
});
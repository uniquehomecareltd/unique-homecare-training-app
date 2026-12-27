/**
 * Validates that every specialist-seeder quiz insert is compatible with the
 * current quiz database schema.  The check runs offline — no database
 * connection is required — so it catches field renames / removals before
 * they reach a release pipeline.
 *
 * Covered seeders:
 *   seed-clinical-moving      → MED_QUIZ, SKIN_QUIZ, MOB_QUIZ, IPC_QUIZ
 *   seed-communication-dementia → COMM_QUIZ, DEM_QUIZ, MCA_QUIZ
 *   seed-personal-nutrition   → PC_QUIZ, NH_QUIZ
 *   seed-safeguarding-specialist → SG_QUIZ, EOL_QUIZ, RK_QUIZ, SC_QUIZ
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { z } from "zod/v4";

// Import schema without triggering a DB connection.
import { insertQuizSchema } from "@workspace/db/schema";

// ── Specialist-seeder quiz arrays ────────────────────────────────────────────
import {
  IPC_QUIZ,
  MED_QUIZ,
  MOB_QUIZ,
  SKIN_QUIZ,
} from "../src/lib/seed-clinical-moving.js";
import {
  COMM_QUIZ,
  DEM_QUIZ,
  MCA_QUIZ,
} from "../src/lib/seed-communication-dementia.js";
import { NH_QUIZ, PC_QUIZ } from "../src/lib/seed-personal-nutrition.js";
import {
  EOL_QUIZ,
  RK_QUIZ,
  SC_QUIZ,
  SG_QUIZ,
} from "../src/lib/seed-safeguarding-specialist.js";

// ── Question shape expected by the application ───────────────────────────────
const questionSchema = z.object({
  questionText: z.string().min(1),
  options: z.array(z.string().min(1)).min(2),
  correctAnswer: z.number().int().min(0),
});

type QuizEntry = { courseTitle: string; questions: unknown[] };

// Each entry mirrors the values passed to db.insert(quizzesTable).values(...)
// A dummy courseId satisfies the notNull constraint for offline validation.
const DUMMY_COURSE_ID = 1;
const PASSING_SCORE = 70;

function makeInsert(questions: unknown[]) {
  return {
    courseId: DUMMY_COURSE_ID,
    passingScore: PASSING_SCORE,
    questions,
  };
}

const SEEDER_QUIZZES: QuizEntry[] = [
  // seed-clinical-moving
  { courseTitle: "Medication & Health Monitoring", questions: MED_QUIZ },
  { courseTitle: "Skin Integrity & Pressure Care", questions: SKIN_QUIZ },
  { courseTitle: "Mobility & Manual Handling", questions: MOB_QUIZ },
  { courseTitle: "Infection Prevention & Control", questions: IPC_QUIZ },

  // seed-communication-dementia
  { courseTitle: "Communication & Person-Centred Care", questions: COMM_QUIZ },
  { courseTitle: "Dementia & Cognitive Support", questions: DEM_QUIZ },
  { courseTitle: "Mental Capacity & Consent", questions: MCA_QUIZ },

  // seed-personal-nutrition
  { courseTitle: "Personal Care & Daily Living Support", questions: PC_QUIZ },
  { courseTitle: "Nutrition & Hydration", questions: NH_QUIZ },

  // seed-safeguarding-specialist
  { courseTitle: "Safeguarding & Professional Boundaries", questions: SG_QUIZ },
  { courseTitle: "End-of-Life & Palliative Care", questions: EOL_QUIZ },
  { courseTitle: "Record Keeping & Documentation", questions: RK_QUIZ },
  { courseTitle: "Specialist Conditions", questions: SC_QUIZ },
];

// ── Tests ─────────────────────────────────────────────────────────────────────
describe("specialist seeder quiz inserts — schema compatibility", () => {
  for (const { courseTitle, questions } of SEEDER_QUIZZES) {
    test(`"${courseTitle}" insert is valid against insertQuizSchema`, () => {
      const result = insertQuizSchema.safeParse(makeInsert(questions));
      assert.ok(
        result.success,
        `"${courseTitle}" quiz insert failed schema validation:\n${
          result.success ? "" : JSON.stringify(result.error.issues, null, 2)
        }`,
      );
    });

    test(`"${courseTitle}" has at least 5 questions`, () => {
      assert.ok(
        questions.length >= 5,
        `"${courseTitle}" only has ${questions.length} question(s); expected at least 5`,
      );
    });

    test(`"${courseTitle}" every question has the required fields`, () => {
      for (let i = 0; i < questions.length; i++) {
        const result = questionSchema.safeParse(questions[i]);
        assert.ok(
          result.success,
          `"${courseTitle}" question ${i + 1} failed shape validation:\n${
            result.success
              ? ""
              : JSON.stringify(result.error.issues, null, 2)
          }`,
        );
      }
    });

    test(`"${courseTitle}" every correctAnswer is a valid option index`, () => {
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i] as {
          options?: unknown[];
          correctAnswer?: unknown;
        };
        const optCount = Array.isArray(q.options) ? q.options.length : 0;
        const ca = q.correctAnswer;
        assert.ok(
          typeof ca === "number" && Number.isInteger(ca) && ca >= 0 && ca < optCount,
          `"${courseTitle}" question ${i + 1}: correctAnswer (${ca}) is out of range for ${optCount} option(s)`,
        );
      }
    });
  }
});

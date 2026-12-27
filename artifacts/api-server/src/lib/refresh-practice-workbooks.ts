import { createHash } from "node:crypto";
import { db, coursesTable, lessonsTable } from "@workspace/db";
import { and, eq, isNull } from "drizzle-orm";
import { logger } from "./logger";
import { medicationWorkbookAdditions } from "./medication-workbook-additions";
import { originalNewLessonWorkbooks, originalLessonUpdateWorkbooks } from "./seed-lesson-content";
import { originalClinicalMovingWorkbooks } from "./seed-clinical-moving";
import { originalCommunicationDementiaWorkbooks } from "./seed-communication-dementia";
import { originalSafeguardingSpecialistWorkbooks } from "./seed-safeguarding-specialist";
import { workbookPracticeCore } from "./workbook-practice-core";
import { workbookPracticeReplacements } from "./workbook-practice-clinical";
import { workbookPracticeOriginals, workbookPracticeSpecialist } from "./workbook-practice-specialist";
import { getWorkbookPracticeOriginalRecords, workbookPracticeRemaining } from "./workbook-practice-remaining";
import { workbookPracticeLegacy } from "./workbook-practice-legacy";

type Original = { courseTitle: string; lessonTitle: string; workbook: string };
type Replacement = { courseTitle: string; lessonTitle: string; workbook: string };
type Candidate = { original: string; replacement: string };

// Exact hashes of the workbooks in the one-off legacy scripts. Those scripts
// execute their database writes when imported, so their source text must not
// be imported into the API server. Indices refer to the authored legacy list.
const legacyById: Record<number, [string, number]> = {
  1: ["f44275d7c0fa66f7ff8832b88cd37480", 35],
  2: ["cdb516e358be3620bbdbf39f6a39bf38", 36],
  3: ["6890db93736f1055fd0c2168d19a8246", 0],
  4: ["1de104fa5f13b6c14266a8fff474884a", 1],
  5: ["1e155b3851a72055fb59d2be3c59162b", 2],
  6: ["ee111bda74d4a1ebde6efaadb7e73200", 37],
  7: ["45b668fad3c9b05a8b01618e696bfe19", 3],
  8: ["5176ba88f051f019827112fb8f26783e", 4],
  9: ["9d2e920275211e55b28644b287e9c10f", 5],
  10: ["9747a6720d4da4ae09adb015a82282d8", 6],
  11: ["cf8bdce65f621dc6f8cd54d740c4e051", 7],
  12: ["2df213bfbbe352158455c9a978c08595", 8],
  13: ["fd2386117674a190de756a0a4b2f232f", 9],
  14: ["fed25435378980814da8ff0f375a4c5b", 10],
  15: ["17d803ca62964cbab8286f3e699b6634", 11],
  16: ["f859d38df5a6f0edcf1d38b687a88c8a", 12],
  17: ["57bbf64e391a8a99622dd8118d7b3564", 13],
  18: ["6909d91ebaa4ae7e699d5f8c5cb89ba1", 14],
  19: ["e9eb9ba35695bd913a82a08d87db4948", 15],
  20: ["d08748c12193d0d2c02f67d00484eefe", 16],
  21: ["971fff37434fb3e80cc3b39014edfb32", 17],
  22: ["ac304fc600de292fa040b3dd5b182ee3", 18],
};
const legacyByTitle: Record<string, string> = {
  "Mental Health Conditions and Learning Disabilities in Care": "a460967095261f94bbef105f77321709",
  "Child Safeguarding: Recognition, Reporting and Your Responsibilities": "24beace8466491d1c8629b824162036c",
  "Your Role and Responsibilities in Care": "f74084cb1c8af711219716a9e1a866e3",
  "Legislation, Rights and Advocacy in Care": "0e26ec972fd04db63f0b08e6eb712764",
  "Continuing Professional Development in Care": "e593ce99c96ddde516d72e397e818297",
  "Duty of Care and Managing Dilemmas": "fcfc5ca675ba72e8ecc3983c84682c52",
  "Equality, Diversity and Inclusive Care Practice": "262aea30c0c2a48167e674e71cab1b5d",
  "Person-Centred Values and Active Participation": "47e1b636e6ca106e8b62fd5ac2898867",
  "Effective Communication and Record Keeping in Care": "eeedac2eaf5a7678d257cd268435624c",
  "Respecting Privacy and Dignity in Care": "85352aba94af99a60e2b36b973484509",
  "Nutrition, Hydration and Malnutrition in Home Care": "a26f5e9ee5c58bca3a30f04e3611929a",
  "Types of Abuse, Recognition and Reporting": "06d6fdc8a8831862b478ae713fe785ed",
  "CPR, Choking and Emergency Response": "2f112239d77002627aa2134aa01c3040",
  "Health and Safety Legislation and Risk Assessment": "4e400a057c50307ee2b5e77cac10a891",
  "Data Protection, GDPR and Secure Information Handling": "765a220d3fff070e7df429d183b6161a",
  "Infection Prevention and Standard Precautions": "1a1560186b7f1298503abad3a4a50995",
};

const key = (courseTitle: string, lessonTitle: string) => `${courseTitle}\0${lessonTitle}`;

/**
 * Keep the original seed text as an exact-match allowlist. A changed copy, even
 * one changed by a single character, belongs to the admin and is never rewritten.
 * This also handles the original one-time seeders and freshly seeded courses.
 */
export function practiceWorkbookOriginals(): Original[] {
  return [
    ...originalNewLessonWorkbooks.filter((entry): entry is Original => !!entry.courseTitle),
    ...originalClinicalMovingWorkbooks,
    ...originalCommunicationDementiaWorkbooks,
    ...originalSafeguardingSpecialistWorkbooks,
    ...workbookPracticeOriginals,
    ...getWorkbookPracticeOriginalRecords(),
  ];
}

export function practiceWorkbookCandidates(): {
  byTitle: Map<string, Candidate[]>;
  byLegacyId: Map<number, Candidate[]>;
} {
  const byTitle = new Map<string, Candidate[]>();
  const byLegacyId = new Map<number, Candidate[]>();
  const add = <T extends string | number>(map: Map<T, Candidate[]>, id: T, original: string, replacement: string) => {
    const candidates = map.get(id) ?? [];
    if (!candidates.some((candidate) => candidate.original === original && candidate.replacement === replacement)) {
      candidates.push({ original, replacement });
    }
    map.set(id, candidates);
  };

  const originalRecords = practiceWorkbookOriginals();
  const replacements: Replacement[] = [
    ...workbookPracticeReplacements,
    ...workbookPracticeSpecialist.filter((entry): entry is Replacement => !!entry.workbook),
    ...workbookPracticeRemaining,
  ];
  const replacementByTitle = new Map(replacements.map((entry) => [
    key(entry.courseTitle, entry.lessonTitle), entry.workbook,
  ]));

  for (const original of originalRecords) {
    if (original.courseTitle === "Personal Care & Daily Living Support") continue;
    const id = key(original.courseTitle, original.lessonTitle);
    const replacement = replacementByTitle.get(id) ?? workbookPracticeCore[original.lessonTitle];
    if (!replacement) continue;
    add(byTitle, id, original.workbook, replacement);
    // The medication workbook was expanded in an earlier release. Both the
    // initial text and that exact expanded version are eligible for upgrade.
    const addition = medicationWorkbookAdditions.find((item) =>
      item.courseTitle === original.courseTitle && item.lessonTitle === original.lessonTitle &&
      createHash("md5").update(original.workbook).digest("hex") === item.originalHash);
    if (addition) add(byTitle, id, original.workbook + addition.addition, replacement);
  }
  for (const { id, workbook } of originalLessonUpdateWorkbooks) {
    const replacement = workbookPracticeCore[`update:${id}`];
    if (!replacement) continue;
    add(byLegacyId, id, workbook, replacement);
    const lessonTitle = ({ 55: "Medication prompts vs administration", 56: "MAR chart accuracy", 57: "Side-effect awareness" } as Record<number, string>)[id];
    const addition = medicationWorkbookAdditions.find((item) =>
      item.courseTitle === "Medication & Health Monitoring" && item.lessonTitle === lessonTitle &&
      createHash("md5").update(workbook).digest("hex") === item.originalHash);
    if (addition) add(byLegacyId, id, workbook + addition.addition, replacement);
  }
  return { byTitle, byLegacyId };
}

export async function refreshPracticeWorkbooks(): Promise<void> {
  const { byTitle, byLegacyId } = practiceWorkbookCandidates();
  const courses = await db.select({ id: coursesTable.id, title: coursesTable.title })
    .from(coursesTable).where(isNull(coursesTable.clientId));
  const courseTitles = new Map(courses.map((course) => [course.id, course.title]));
  const lessons = await db.select({
    id: lessonsTable.id, courseId: lessonsTable.courseId,
    title: lessonsTable.title, workbook: lessonsTable.workbook,
  }).from(lessonsTable);
  let updated = 0;
  let edited = 0;
  for (const lesson of lessons) {
    const courseTitle = courseTitles.get(lesson.courseId);
    if (!courseTitle || courseTitle === "Personal Care & Daily Living Support") continue;
    const candidates = [
      ...(byTitle.get(key(courseTitle, lesson.title)) ?? []),
      ...(byLegacyId.get(lesson.id) ?? []),
    ];
    if (!lesson.workbook) continue;
    const hash = createHash("md5").update(lesson.workbook).digest("hex");
    const idEntry = legacyById[lesson.id];
    if (idEntry && hash === idEntry[0]) {
      const replacement = workbookPracticeLegacy[idEntry[1]]?.workbook;
      if (replacement) candidates.push({ original: lesson.workbook, replacement });
    }
    const titleHash = legacyByTitle[lesson.title];
    if (titleHash === hash) {
      const replacement = workbookPracticeLegacy.find((item) => item.lessonTitle === lesson.title)?.workbook;
      if (replacement) candidates.push({ original: lesson.workbook, replacement });
    }
    if (!candidates.length) continue;
    const candidate = candidates.find(({ original }) => original === lesson.workbook);
    if (!candidate) {
      if (!candidates.some(({ replacement }) => replacement === lesson.workbook)) edited++;
      continue;
    }
    const changed = await db.update(lessonsTable).set({ workbook: candidate.replacement })
      .where(and(eq(lessonsTable.id, lesson.id), eq(lessonsTable.workbook, candidate.original)))
      .returning({ id: lessonsTable.id });
    updated += changed.length;
  }
  logger.info({ updated, edited }, "Practice workbook refresh complete; edited content preserved");
}
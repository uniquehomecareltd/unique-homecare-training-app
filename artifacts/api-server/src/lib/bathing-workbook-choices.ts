import { db, coursesTable, lessonsTable } from "@workspace/db";
import { and, eq, isNull } from "drizzle-orm";
import { createHash } from "node:crypto";
import { logger } from "./logger";

export const bathingWorkbookChoices = `## Learner Workbook — Bathing, Washing and Grooming

Choose ONE answer for each question. Select an option rather than typing into a blank. Your lesson Knowledge Check follows this practice workbook.

### Activity 1 — Dignity in Personal Care

**1.1** Before helping someone bathe, what should you do to protect their privacy?

◯ Close the door and curtains, and ask others to knock before entering
◯ Leave the door open so you can hear colleagues
◯ Keep the curtains open for better light

**1.2** How should you protect dignity while washing the person?

◯ Uncover their whole body to finish quickly
◯ Keep them covered except for the area being washed
◯ Ask someone else to hold the towel while you leave

**1.3** The person prefers a shower rather than a bath. What should you do?

◯ Follow your usual routine regardless of their wishes
◯ Ask about their preference and follow their care plan and choice
◯ Tell them showers are not possible because baths are quicker

**1.4** How can the person remain involved in their own care?

◯ Encourage them to do what they can safely do themselves
◯ Do everything for them without asking
◯ Only offer choices when a manager is present

### Activity 2 — Safe Practice

**2.1** Which temperature range does this lesson recommend for bath water?

◯ 25–27°C
◯ 37–38°C
◯ 45–50°C

**2.2** How should you check the water before the person gets in?

◯ Assume the tap setting is safe
◯ Ask the person to test very hot water with their feet
◯ Check with a thermometer or your elbow, and confirm comfort with the person

**2.3** Why must you not leave someone unattended in a bath?

◯ There may be a risk of slipping, falling or another sudden safety concern
◯ Because towels need to be kept out of the bathroom
◯ It is fine to leave if the visit is running late

### Activity 3 — Person-Centred Grooming

**3.1** The person tells you how they like their hair styled and which makeup they prefer. What is the best response?

◯ Use your usual style instead
◯ Ask what they want and support their preferred routine within the care plan
◯ Tell them grooming is not part of personal care

**3.2** The person looks uncomfortable while you are washing them. What should you do?

◯ Slow down, check how they feel and explain what you are doing
◯ Carry on without speaking to save time
◯ Tell them there is no reason to feel uncomfortable`;

// Both initial seed paths shipped distinct Bathing workbooks. Only those exact
// versions may be replaced; an administrator's changes must survive startup.
const ORIGINAL_HASHES = new Set([
  "94545f5a86cfd4a042920f81854acd77", // seed-lesson-content
  "fe50ae1db817cebd1b1f266c4d82afd9", // seed-personal-nutrition
]);
export function isUneditedBathingWorkbook(workbook: string | null): boolean {
  return typeof workbook === "string" &&
    ORIGINAL_HASHES.has(createHash("md5").update(workbook).digest("hex"));
}
const COURSE = "Personal Care & Daily Living Support";
const LESSON = "Bathing, washing, grooming";

// The original course seeder is one-time only. Replace its unedited workbook
// without overwriting any workbook a manager has subsequently customised.
export async function refreshBathingWorkbook(): Promise<void> {
  const [course] = await db.select({ id: coursesTable.id }).from(coursesTable)
    .where(and(eq(coursesTable.title, COURSE), isNull(coursesTable.clientId))).limit(1);
  if (!course) return;
  const [lesson] = await db.select({ id: lessonsTable.id, workbook: lessonsTable.workbook })
    .from(lessonsTable)
    .where(and(eq(lessonsTable.courseId, course.id), eq(lessonsTable.title, LESSON))).limit(1);
  if (!lesson || lesson.workbook === bathingWorkbookChoices) return;
  if (!isUneditedBathingWorkbook(lesson.workbook)) {
    logger.warn("Bathing workbook differs from the original; leaving edited content unchanged");
    return;
  }
  const originalWorkbook = lesson.workbook;
  if (originalWorkbook === null) return;
  const changed = await db.update(lessonsTable)
    .set({ workbook: bathingWorkbookChoices })
    .where(and(eq(lessonsTable.id, lesson.id), eq(lessonsTable.workbook, originalWorkbook)))
    .returning({ id: lessonsTable.id });
  logger.info({ updated: changed.length }, "Bathing workbook choices refreshed");
}
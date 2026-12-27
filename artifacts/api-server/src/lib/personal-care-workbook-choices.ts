import { db, coursesTable, lessonsTable } from "@workspace/db";
import { and, eq, isNull } from "drizzle-orm";
import { logger } from "./logger";

// These are practice activities, not graded assessments. The lessonQuestions
// stored alongside each lesson remain the authoritative Knowledge Check.
export const personalCareWorkbookChoices: Record<string, string> = {
  "Oral care": `## Learner Workbook — Oral Care

Choose ONE answer for each practice question. Your lesson Knowledge Check follows this workbook.

### Activity 1 — Daily Care

**1.1** Which routine best supports oral health?

◯ Brush twice daily with fluoride toothpaste and support the person's preferred routine
◯ Brush only when the person complains of pain
◯ Use mouthwash instead of brushing every day

**1.2** What should you use to clean dentures?

◯ Regular toothpaste and boiling water
◯ A denture brush and denture cleaner, followed by soaking as directed
◯ A dry cloth only

### Activity 2 — Responding to the Person

**2.1** The person becomes distressed and refuses oral care. What should you do?

◯ Force the toothbrush into their mouth
◯ Pause, offer a different approach or time, and document and report ongoing refusal
◯ Stop offering oral care permanently

**2.2** You notice persistent white patches in the person's mouth. What should you do?

◯ Ignore them unless the person mentions pain
◯ Document and report them so a healthcare professional can assess them
◯ Scrub them off with a hard brush`,

  "Continence care": `## Learner Workbook — Continence Care

Choose ONE answer for each practice question. Your lesson Knowledge Check follows this workbook.

### Activity 1 — Dignity and Support

**1.1** Before helping someone change a pad, what is the best first step?

◯ Gather supplies, explain what you will do and ensure privacy
◯ Leave the door open and fetch supplies halfway through
◯ Change the pad without asking so the visit is quicker

**1.2** The person asks to use the toilet rather than a pad. What should you do?

◯ Support them promptly in line with their care plan
◯ Tell them the pad is easier for staff
◯ Reduce their fluids so they need the toilet less

**1.3** Which language preserves dignity?

◯ "You've wet yourself again"
◯ "I'll help you change your pad now, if that's okay"
◯ "Stop fidgeting while I sort you out"

### Activity 2 — Safe Practice

**2.1** How should you clean skin during continence care?

◯ From back to front, then leave the wet pad in place
◯ Gently from front to back and change soiled pads promptly
◯ Use strong soap and scrub until the skin is dry

**2.2** Which change should be reported promptly?

◯ New burning when passing urine or blood in the urine
◯ A request to use the toilet at the usual time
◯ The person's choice of clean clothing`,

  "Dressing and undressing": `## Learner Workbook — Dressing and Undressing

Choose ONE answer for each practice question. Your lesson Knowledge Check follows this workbook.

### Activity 1 — Independence

**1.1** The person takes time to fasten their buttons. How should you help?

◯ Take over immediately to keep to the rota
◯ Give them time, offer verbal prompts and ask before providing hands-on help
◯ Replace their chosen clothes without asking

**1.2** Why should the person choose their clothes where possible?

◯ Clothing choices support identity, dignity and control
◯ Staff should always choose the quickest outfit
◯ Clothes do not affect wellbeing

### Activity 2 — Safe Dressing

**2.1** Someone has weakness on their right side after a stroke. Which side do you dress first?

◯ The stronger left side
◯ The weaker right side, following the care plan
◯ Whichever side is nearest to you

**2.2** How can you reduce falls risk when helping with trousers or shoes?

◯ Ask the person to stand on one leg
◯ Support them to sit safely and follow their moving and handling plan
◯ Hold them up without checking the plan`,

  "Supporting sexuality, dignity and privacy": `## Learner Workbook — Supporting Sexuality, Dignity and Privacy

Choose ONE answer for each practice question. Your lesson Knowledge Check follows this workbook.

### Activity 1 — Privacy and Respect

**1.1** The person's partner is visiting when you arrive. What should you do?

◯ Enter without knocking because you have a scheduled visit
◯ Knock, wait and ask whether it is a convenient time
◯ Ask the partner to leave immediately

**1.2** The person asks you to use a different name and pronouns. What should you do?

◯ Use their requested name and pronouns and ensure their preferences are respected
◯ Keep using the name you know from older records
◯ Ask colleagues to decide what to call them

### Activity 2 — Professional Boundaries

**2.1** A person makes an unwanted advance. What is an appropriate response?

◯ Calmly set a professional boundary and seek guidance if needed
◯ Respond with physical intimacy
◯ Shame the person in front of others

**2.2** Which approach respects the person's relationships?

◯ Treat every person as though they have no need for intimacy
◯ Offer privacy without judgement while maintaining professional boundaries
◯ Discuss their private life with other service users`,

  "Supporting people with cultural or religious personal-care needs": `## Learner Workbook — Cultural and Religious Personal-Care Needs

Choose ONE answer for each practice question. Your lesson Knowledge Check follows this workbook.

### Activity 1 — Individual Preferences

**1.1** How do you find out what matters to a person during personal care?

◯ Ask them respectfully and check their care plan rather than assuming
◯ Assume everyone from the same faith has identical preferences
◯ Wait until a mistake has been made before asking

**1.2** A Sikh person keeps their hair uncut for religious reasons. What should you do?

◯ Cut it to make washing easier
◯ Respect their wishes and follow their documented hair-care preferences
◯ Ask a colleague to cut it when they are not looking

### Activity 2 — Responding to Needs

**2.1** A person requests a same-gender carer for intimate care but none is available today. What should you do?

◯ Ignore the request and proceed without consent
◯ Respect their choice, do not impose care and contact your manager to arrange appropriate support
◯ Tell them their faith does not matter at work

**2.2** A person asks for care to be timed around prayer. What is the best response?

◯ Discuss a suitable time and record the agreed preference in the care plan
◯ Say the rota can never be discussed
◯ Assume their prayer time based on their background`,
};

export function personalCareWorkbook(title: string, original: string): string {
  return personalCareWorkbookChoices[title] ?? original;
}

// Only exact, previously shipped seed text qualifies. This deliberately
// excludes modified copies, even when the modification is a small edit.
export async function refreshPersonalCareWorkbooks(
  originals: Array<{ title: string; workbook: string }>,
): Promise<void> {
  const [course] = await db.select({ id: coursesTable.id }).from(coursesTable)
    .where(and(eq(coursesTable.title, "Personal Care & Daily Living Support"), isNull(coursesTable.clientId)))
    .limit(1);
  if (!course) return;
  const lessons = await db.select({ id: lessonsTable.id, title: lessonsTable.title, workbook: lessonsTable.workbook })
    .from(lessonsTable).where(eq(lessonsTable.courseId, course.id));
  for (const lesson of lessons) {
    const replacement = personalCareWorkbookChoices[lesson.title];
    const previousWorkbook = lesson.workbook;
    if (!replacement || previousWorkbook === replacement) continue;
    if (typeof previousWorkbook !== "string" ||
      !originals.some((entry) => entry.title === lesson.title && entry.workbook === previousWorkbook)) {
      logger.warn({ lessonId: lesson.id }, "Personal care workbook differs from original; leaving edited content unchanged");
      continue;
    }
    const changed = await db.update(lessonsTable).set({ workbook: replacement })
      .where(and(eq(lessonsTable.id, lesson.id), eq(lessonsTable.workbook, previousWorkbook)))
      .returning({ id: lessonsTable.id });
    logger.info({ lessonId: lesson.id, updated: changed.length }, "Personal care workbook choices refreshed");
  }
}
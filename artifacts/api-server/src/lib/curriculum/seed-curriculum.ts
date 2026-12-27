import { db, coursesTable, lessonsTable, quizzesTable, courseTopicMappingsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { createHash } from "node:crypto";
import { TRAINING_TOPICS, SOURCES, type Topic } from "../training-topic-definitions";
import { auditSignals, contentFacts, courseInventory } from "../training-coverage";
import { logger } from "../logger";
import { careDrafts } from "./care-content";
import { safetyDrafts } from "./safety-content";
import { digitalDrafts } from "./digital-content";
import { conditionsDrafts } from "./conditions-content";
import { developmentDrafts } from "./development-content";
import type { Question, Unit, DraftCourse } from "./content-types";

export const CURRICULUM_DRAFTS = [...careDrafts, ...safetyDrafts, ...digitalDrafts, ...conditionsDrafts, ...developmentDrafts];
export const seedKey = (key: string) => `curriculum:${key}`;
const unchangedSeedGuideHashes: Record<string, string> = {
  "liberty/Recognising deprivation of liberty at home": "ed1a2ac3f5eeed7808919e402fce1fc622fc59bc1ff165d3c654b38e41546cdc",
};
const html = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const sourcesFor = (topics: Topic[]) => [...new Map(topics.flatMap(t => t.sources).map(source => [source.url, source])).values()];

export function guideFor(unit: Unit, topics: Topic[]) {
  const sources = sourcesFor(topics);
  return `## ${unit.title}

${unit.guide}

### Learning outcomes
${topics.flatMap(t => t.outcomes).map(o => `- ${o}`).join("\n")}

### Delivery and limits
${topics.map(t => t.requirement).join("\n\n")}

### Renewal and review
${topics[0]!.renewalGuidance}

### Sources checked ${sources[0]?.checkedOn}
${sources.map(s => `- ${s.label}: ${s.url}`).join("\n")}

These references support the draft; they are not accreditation or a claim of guaranteed regulatory compliance. Human review and local policy checks are required before publication.`;
}
// Exact initial seed text only, never a length/presence heuristic or an admin-edit overwrite.
function legacyHtmlGuide(unit: Unit, topics: Topic[]) {
  const sources = sourcesFor(topics);
  return `<h2>${html(unit.title)}</h2>${unit.guide.split("\n\n").map(p => `<p>${html(p)}</p>`).join("\n")}
<h3>Learning outcomes</h3><ul>${topics.flatMap(t => t.outcomes).map(o => `<li>${html(o)}</li>`).join("")}</ul>
<h3>Delivery and limits</h3><p>${topics.map(t => html(t.requirement)).join(" ")}</p>
<h3>Renewal and review</h3><p>${html(topics[0]!.renewalGuidance)}</p>
<h3>Sources checked ${sources[0]?.checkedOn}</h3><ul>${sources.map(s => `<li><a href="${html(s.url)}" target="_blank" rel="noreferrer">${html(s.label)}</a></li>`).join("")}</ul>
<p>These references support the draft; they are not accreditation or a claim of guaranteed regulatory compliance. Human review and local policy checks are required before publication.</p>`;
}

export function workbookFor(unit: Unit) {
  const practice = unit.practice;
  return `## Learner Workbook

Use this fictional scenario to practise; do not enter anyone's health information. Selections stay on this device and are not sent to the manager. Completion records the workbook revision, not a graded practical assessment.

**1.1** ${practice.questionText}
${practice.options.map(option => `◯ ${option}`).join("\n")}

**Learning feedback**
${practice.explanation}

**1.2** A colleague says this online module is permission to undertake every related task. What is the safest response?
◯ Work only within the individual plan, authorisation and assessed competence, and seek supervision where needed.
◯ Treat the quiz result as permission for any specialist task.
◯ Let the colleague decide without checking the plan.

**Learning feedback**
Knowledge completion does not replace local policy, professional advice, role boundaries or observed practical competence.

### Read and consider
Consider how you would find the approved plan and seek help in this scenario. No written disclosure or personal case example is required.
`;
}
export function questionForLesson(question: Question) {
  return { question: question.questionText, options: question.options, correctIndex: question.correctAnswer, explanation: question.explanation };
}
export async function seedCurriculum(drafts: DraftCourse[] = CURRICULUM_DRAFTS) {
  let created = 0;
  for (const draft of drafts) {
    const topics = TRAINING_TOPICS.filter(t => draft.topics.includes(t.id));
    if (!topics.length) throw new Error(`No topic definition for ${draft.key}`);
    const originalDescription = `Draft pending competent human review. ${topics.flatMap(t => t.outcomes).join(". ")}. Online learning is knowledge only; see requirements and source references.`;
    const description = `${topics.flatMap(t => t.outcomes).join(". ")}. Online learning is knowledge only; see requirements and source references.`;
    await db.transaction(async tx => {
      const [course] = await tx.insert(coursesTable).values({
        seedKey: seedKey(draft.key), title: draft.title,
        description,
        category: topics[0]!.category, status: "draft", audience: draft.manager ? "managers" : "all",
        durationMinutes: 30, dueDate: null, deliveryMode: draft.practical ? "blended" : "online",
        requiresCompetency: !!draft.practical,
      }).onConflictDoNothing({ target: coursesTable.seedKey }).returning();
      if (!course) {
        const [existing] = await tx.select().from(coursesTable).where(eq(coursesTable.seedKey, seedKey(draft.key)));
        if (existing.description === originalDescription) {
          await tx.update(coursesTable).set({ description }).where(and(
            eq(coursesTable.id, existing.id), eq(coursesTable.description, originalDescription)));
        }
        const lessons = await tx.select().from(lessonsTable).where(eq(lessonsTable.courseId, existing.id));
        for (const unit of draft.units) {
          const lesson = lessons.find(l => l.title === unit.title);
          if (!lesson) continue;
          const originalHtml = legacyHtmlGuide(unit, topics);
          const guideUpgradeKey = `${draft.key}/${unit.title}`;
          const savedGuideHash = lesson.content ? createHash("sha256").update(lesson.content).digest("hex") : "";
          if (lesson.content === originalHtml || savedGuideHash === unchangedSeedGuideHashes[guideUpgradeKey]) {
            await tx.update(lessonsTable).set({ content: guideFor(unit, topics) })
              .where(and(eq(lessonsTable.id, lesson.id), eq(lessonsTable.content, lesson.content ?? "")));
          }
          const legacy = Array.isArray(lesson.lessonQuestions) && lesson.lessonQuestions.length === 1 ? lesson.lessonQuestions[0] : null;
          const expected = { ...unit.check, id: 1 };
          if (legacy && typeof legacy === "object" && Object.keys(legacy).sort().join(",") === Object.keys(expected).sort().join(",") &&
            Object.entries(expected).every(([key, value]) => JSON.stringify(legacy[key]) === JSON.stringify(value))) {
            await tx.update(lessonsTable).set({ lessonQuestions: [questionForLesson(unit.check)] })
              .where(and(eq(lessonsTable.id, lesson.id), eq(lessonsTable.lessonQuestions, lesson.lessonQuestions)));
          }
        }
        return; // All other admin content, titles and workbooks are left intact, including an empty workbook.
      }
      for (const [orderIndex, unit] of draft.units.entries()) {
        const content = guideFor(unit, topics);
        await tx.insert(lessonsTable).values({ courseId: course.id, title: unit.title, orderIndex,
          content, contentType: "text", durationMinutes: 15, workbook: workbookFor(unit),
          lessonQuestions: [questionForLesson(unit.check)] });
      }
      const questions = [...draft.units.map(unit => unit.check), draft.assessment].map((question, index) => ({ ...question, id: index + 1 }));
      await tx.insert(quizzesTable).values({ courseId: course.id, passingScore: 80, questions });
      created++;
    });
  }
  for (const topic of TRAINING_TOPICS.filter(t => t.delivery === "external")) {
    await db.insert(coursesTable).values({
      seedKey: seedKey(topic.id), title: topic.name, description: `External evidence route, not locally delivered training. ${topic.requirement}`,
      category: topic.category, status: "draft", audience: "all", durationMinutes: 0,
      deliveryMode: "external", requiresCompetency: false, externalUrl: SOURCES.omDelivery.url, dueDate: null,
    }).onConflictDoNothing({ target: coursesTable.seedKey });
  }

  let inventory = await courseInventory();
  for (const topic of TRAINING_TOPICS) {
    const candidates = inventory.courses.filter(c => c.clientId == null && (
      topic.courseTitles.includes(c.title) ||
      drafts.some(d => d.topics.includes(topic.id) && c.seedKey === seedKey(d.key)) ||
      (topic.delivery === "external" && c.seedKey === seedKey(topic.id))
    ));
    for (let course of candidates) {
      // Add assurance requirements without rewriting historical courses or completions.
      if (topic.delivery === "blended" && !course.requiresCompetency) {
        [course] = await db.update(coursesTable).set({ requiresCompetency: true, deliveryMode: "blended" })
          .where(eq(coursesTable.id, course.id)).returning() as [typeof course];
        const index = inventory.courses.findIndex(c => c.id === course.id);
        inventory.courses[index] = course;
      }
      const facts = contentFacts(inventory, course);
      const signals = auditSignals(topic, facts.assessedText);
      const authored = drafts.some(d => cMatches(d.key, course.seedKey));
      const substantive = topic.delivery === "external" || (facts.guideCharacters >= 1000 && facts.questionCount >= 3 &&
        (authored || signals.every(s => s.matched)));
      const specificEvidence = facts.lessons.map(l => `“${l.title}”`).join("; ");
      const legacy = course.title.startsWith("Care Certificate Standard 9 —") ? " Legacy Standard 9 must be reviewed against its 2025 mental-health/dementia scope and separate Standard 16." : "";
      await db.insert(courseTopicMappingsTable).values({
        courseId: course.id, topicId: topic.id, coverage: substantive ? "substantive" : "partial",
        evidence: topic.delivery === "external"
          ? `${topic.requirement} Official programme source: ${SOURCES.omDelivery.url}. Verify the correct stage and provider before publishing this route.`
          : `Unapproved content audit: ${facts.guideCharacters} guide characters, ${facts.questionCount} knowledge questions. Lessons: ${specificEvidence}. Outcome signals ${signals.filter(s => s.matched).length}/${signals.length}; ${authored ? "purpose-written draft" : "automated signals only, not a judgement of accuracy or sufficient depth"}. Manager must inspect the actual content against every outcome and current source.${legacy}`,
      }).onConflictDoNothing({ target: [courseTopicMappingsTable.courseId, courseTopicMappingsTable.topicId] });
    }
  }
  logger.info({ created, topics: TRAINING_TOPICS.length }, "Curriculum drafts and initial unapproved topic mappings prepared");
}
function cMatches(key: string, actual: string | null) { return actual === seedKey(key); }

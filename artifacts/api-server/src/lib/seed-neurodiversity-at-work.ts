import { db, coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { and, eq, isNull } from "drizzle-orm";
import { logger } from "./logger";

const TITLE = "Working in Care with ADHD or Autism";
export const MANAGER_TITLE = "Manager Companion: Supporting Carers with ADHD or Autism";
type LessonQuestion = { question: string; options: string[]; correctIndex: number; explanation: string };
type FinalQuestion = { questionText: string; options: string[]; correctAnswer: number };
type Lesson = { title: string; content: string; workbook: string; lessonQuestions: LessonQuestion[] };

const lessons: Lesson[] = [
  {
    title: "Understanding your working style",
    content: `## Understanding your working style

ADHD and autism are forms of neurodivergence, not measures of commitment, intelligence or suitability for care work. People with the same diagnosis can have very different strengths and support needs. Some people have both; others have neither and still benefit from the strategies in this course. This training is about work, not diagnosing yourself or anyone else.

## What might affect a shift?

Some workers notice difficulty with switching between tasks, remembering verbal instructions, estimating travel time or sustaining attention during repetitive paperwork. Others find unexpected changes, noisy environments, ambiguous instructions or sensory demands exhausting. Many also bring strengths such as careful observation, direct communication, creativity, focus on detail or empathy. These are possibilities, not assumptions about any individual.

Ask yourself three practical questions: **Which work situation is difficult? What happens when it is difficult? What helps me do it safely and reliably?** A useful answer names a situation and a workable support, rather than treating a label as the whole explanation.

For example: "When a visit changes at short notice, I need the updated care plan in writing and a minute to check the new instructions." This is more useful than "I have ADHD, so I can't do changes." Equally, do not pretend a task is safe if it is not.

## Privacy and respect

You do not need to share a diagnosis with service users or colleagues. If you want support at work, speak privately with your manager or the appropriate workplace contact about the effect on the task and the adjustments that may help. You can ask how information will be recorded and shared. Do not enter your own or anyone else's diagnosis or health history in this workbook.

**Key point:** Understanding yourself is a way to plan safe care and get support, not a test of whether you are "trying hard enough."`,
    workbook: `## Learner Workbook — Understanding Your Working Style

Use fictional examples below. Do not write your diagnosis, medical history or a colleague's personal information in this workbook.

### Activity 1 — From label to practical need

**1.1** A fictional care worker says, "I can't cope with changes." Rewrite this as a specific work situation, its effect on a visit, and one support to discuss.

Situation: __________________________________________
Effect on work: __________________________________________
Possible support: __________________________________________

**1.2** Give two examples of strengths a worker might use in home care. Why should a manager still ask the individual rather than assume these strengths?

__________________________________________

### Activity 2 — Privacy

**2.1** A colleague asks whether another carer is autistic. How could you respond while respecting privacy and keeping the focus on safe work?

__________________________________________

**2.2** What could you say privately to a manager to explain a work difficulty without having to share medical details with the whole team?

__________________________________________`,
    lessonQuestions: [
      { question: "What is the most useful way to discuss a work difficulty?", options: ["Assume everyone with ADHD has the same difficulty", "Name the task, its impact and a support that might help", "Avoid saying anything until a mistake happens", "Share a colleague's diagnosis with the team"], correctIndex: 1, explanation: "Specific examples and possible supports help the worker and manager make a practical plan without stereotyping." },
      { question: "Which statement about autism and ADHD is most accurate?", options: ["Each diagnosis tells you exactly which tasks someone can do", "People with the same diagnosis may have different strengths and needs", "Neurodivergent people cannot work alone", "A person must tell every service user their diagnosis"], correctIndex: 1, explanation: "Needs and strengths vary. Assess each person's work and support needs individually." },
      { question: "What should a worker put in this workbook?", options: ["A colleague's medical history", "Their full diagnostic report", "A fictional work scenario and a practical response", "Private details about a service user"], correctIndex: 2, explanation: "Use fictional examples. Personal health information should be discussed through appropriate private channels, not recorded in training exercises." },
    ],
  },
  {
    title: "Planning a reliable care shift",
    content: `## Planning a reliable care shift

Care work has time-sensitive tasks: arriving for visits, checking a current care plan, following medication authorisation, recording what happened and handing over concerns. A personal system can make these tasks more reliable, but it must fit your employer's procedures.

## Before a visit

Check the rota, address, travel time and any updates in the approved system. Review the current care plan and risk information. If instructions are unclear, ask before performing a task. Use approved reminders or a checklist, not private notes containing service-user information or unapproved apps. Never put identifiable care details in a personal calendar, phone reminder or this workbook.

## During and after a visit

Use the care plan as your reference; pause and re-check after an interruption. Complete required records promptly and factually in the approved system. A checklist can prompt you to check the MAR, care notes and check-out, but it cannot replace doing or recording those tasks. Never sign for care or medicine you have not provided.

## When plans change

Ask for the changed instruction in an accessible form, repeat back what you understand and confirm priorities. If running late or you cannot safely complete a time-sensitive task, contact the office promptly so cover or clinical advice can be arranged. Do not silently skip the task, rush unsafely or assume the next worker will notice.

**Try it:** "I have two visits close together and the first has changed. Which task is the priority, and can you send the revised instructions through the approved system?"`,
    workbook: `## Learner Workbook — Planning a Reliable Care Shift

Use fictional details only. Do not copy a real rota, address or care plan into this workbook.

### Activity 1 — Build a routine

**1.1** Design a three-stage checklist for a fictional shift: before leaving, at a visit, and before closing the visit. Include care-plan changes, documentation and the office check-in.

Before leaving: __________________________________________
At the visit: __________________________________________
Before closing: __________________________________________

**1.2** Which information must stay in your employer's approved systems rather than a personal reminder app? Give two examples.

__________________________________________

### Activity 2 — Interrupted task

**2.1** A phone call interrupts you before a time-sensitive record is completed. What steps would you take to check what has actually happened and make an accurate record without guessing?

__________________________________________

**2.2** Your schedule changes and you may be late for a medicine visit. What would you tell the office, and what must you not do to save time?

__________________________________________`,
    lessonQuestions: [
      { question: "What should a checklist do in a care visit?", options: ["Replace the current care plan", "Prompt required checks while the approved care plan and records remain the source of truth", "Store service-user details on a private phone", "Allow a MAR entry to be signed in advance"], correctIndex: 1, explanation: "Checklists support memory; they do not replace authorisation, the care plan or accurate recording." },
      { question: "A worker may miss a time-sensitive visit after a rota change. What should they do?", options: ["Keep quiet and hope to catch up", "Contact the office promptly so priorities and safe cover can be arranged", "Skip the visit and record it as complete", "Ask the service user to change their own medication"], correctIndex: 1, explanation: "Early escalation gives the team time to protect the person's care." },
      { question: "Where should identifiable service-user information be recorded?", options: ["In the employer's approved care systems", "In a private phone calendar", "In an unapproved notes app", "In a training workbook"], correctIndex: 0, explanation: "Use only approved systems and follow your organisation's information-governance policy." },
    ],
  },
  {
    title: "Managing sensory demands and communication",
    content: `## Managing sensory demands and communication

A busy home, multiple people speaking, strong smells or sudden changes may make it harder for some workers to concentrate. Other workers may find vague or indirect instructions difficult. These experiences are individual; ask what works rather than assuming.

## Practical approaches

- Ask for one instruction at a time, or a written summary in the approved system.
- Repeat back a task in your own words: "I will complete the personal care first, then document and call about the concern. Is that right?"
- After an interruption, pause to verify the last completed step instead of relying on memory.
- Where safe and agreed, plan brief recovery time between visits or reduce avoidable noise while reading a care plan.
- If a service user's communication or needs require a different approach, follow their care plan and ask for training or support. A worker's preference never overrides the person's dignity or safety.

## Handling a misunderstanding

Be specific and respectful. "I heard the handover differently. Can we check the updated care plan together?" is better than silently acting on an uncertain instruction. Do not rely on informal messages for changes to authorised tasks.

If the environment is immediately unsafe or prevents you from completing essential care safely, tell the office or manager at once and follow the escalation plan. Do not leave a person without necessary care unless immediate danger requires you to get to safety and summon help.`,
    workbook: `## Learner Workbook — Sensory Demands and Communication

### Activity 1 — Clear instructions

**1.1** A fictional worker receives three verbal instructions while the television is loud. Write a respectful sentence requesting a clearer handover, and a way to confirm the current care plan.

__________________________________________

**1.2** What might you do after an interruption to make sure you have not missed or repeated a care task?

__________________________________________

### Activity 2 — Balancing needs

**2.1** A noisy home makes it hard for a worker to focus on a required record. Suggest a safe adjustment that respects the service user's preferences and keeps the record in the approved system.

__________________________________________

**2.2** A service user prefers conversation during care, while the worker needs clear steps to follow. How could the worker support both the person's dignity and accurate care?

__________________________________________`,
    lessonQuestions: [
      { question: "Instructions for a care task are unclear. What is the safest response?", options: ["Guess based on a previous visit", "Ask for clarification and confirm against the current care plan", "Wait until the end of the shift", "Ask the family to authorise an unplanned task"], correctIndex: 1, explanation: "Clarify changes before acting and use the approved care plan as the reference." },
      { question: "Which adjustment could help without overriding the service user's needs?", options: ["Stop speaking to the service user altogether", "Agree a quieter place or moment to check instructions while continuing person-centred care", "Ignore the care plan", "Leave the visit without telling anyone"], correctIndex: 1, explanation: "Workable adjustments support the worker and preserve safe, respectful care." },
      { question: "After an interruption during a care task, the worker should:", options: ["Assume they remember exactly where they stopped", "Verify the last completed step before continuing", "Sign the record to save time", "Ask a colleague to guess"], correctIndex: 1, explanation: "Checking prevents accidental omissions or repetition." },
    ],
  },
  {
    title: "Asking for support and reasonable adjustments",
    content: `## Asking for support and reasonable adjustments

In the UK, the Equality Act 2010 may protect a worker whose condition meets the legal definition of disability. An employer may have a duty to make reasonable adjustments. Support can also be discussed without assuming every person has the same legal status or needs. This lesson is general workplace guidance, not legal or medical advice.

## A practical conversation

Speak privately with your manager, HR or another designated contact. Explain a specific barrier, its effect on work and an adjustment you want to try. Examples may include written instructions, predictable handovers, a consistent checklist, advance notice of rota changes where possible, or agreed breaks and training. Ask when the plan will be reviewed.

An adjustment must work in real visits. Agree who provides it, how you will know it is working, and what happens if the situation changes. An occupational health assessment may help where appropriate, but your manager should not try to diagnose you. Sharing medical details with the wider team is not the default.

## Equal support and safe care

A diagnosis should not automatically rule a carer out of tasks. Nor should a worker be told to perform care they cannot currently do safely. Managers should consider training, supervision, equipment, adjustments or alternative allocation, while ensuring essential care is covered. A carer should report a barrier early; the manager is responsible for arranging a safe plan, not the carer alone.

If a proposed adjustment is not working, report specific examples and revisit the plan. Do not treat one unsuccessful arrangement as proof that support is impossible.`,
    workbook: `## Learner Workbook — Asking for Support

Use a fictional worker and situation; do not disclose a personal diagnosis here.

### Activity 1 — Adjustment conversation

**1.1** A fictional worker finds last-minute verbal rota changes hard to track. Write a request naming the barrier, one adjustment to trial and how to review whether it helps.

Barrier: __________________________________________
Adjustment to trial: __________________________________________
Review: __________________________________________

**1.2** Who could the worker speak to privately, and how should health information be handled?

__________________________________________

### Activity 2 — Does the plan work?

**2.1** A written handover helps, but changes are sometimes made after it is sent. What could the worker and manager agree so changes are safely confirmed?

__________________________________________

**2.2** Why should neither a diagnosis nor a single difficult shift decide someone's ability to do every care task?

__________________________________________`,
    lessonQuestions: [
      { question: "What makes an adjustment request most useful?", options: ["A diagnosis shared with every colleague", "A specific barrier, a possible support and a review plan", "A promise never to ask for help again", "An assumption that all carers need the same support"], correctIndex: 1, explanation: "Specific and reviewable arrangements can be put into practice and improved." },
      { question: "Who is responsible for arranging a safe response to a task a carer cannot currently complete?", options: ["The carer alone, without telling anyone", "The manager and service, after the carer raises the issue promptly", "The service user", "No one if the worker has a diagnosis"], correctIndex: 1, explanation: "The worker should report the issue early; management must plan safe cover, support and any appropriate adjustment." },
      { question: "If a proposed adjustment is not working, what should happen?", options: ["Assume no adjustments can work", "Review the real examples with the manager and revise the plan", "Silently stop doing the task", "Share the worker's health details with all clients"], correctIndex: 1, explanation: "Adjustments should be reviewed and changed when needed, while care remains covered." },
    ],
  },
  {
    title: "When a task feels impossible or unsafe",
    content: `## When a task feels impossible or unsafe

There is a difference between a task being uncomfortable, a task needing support, and a task that cannot currently be done safely. ADHD or autism does not automatically decide which is true. The practical question is: **What is the barrier today, what support might make the task safe, and who will make sure the service user still gets care?**

## Use a four-step response

1. **Pause and identify the task.** Is it authorised in the current care plan? Do you have the required training and equipment? Is there an immediate risk to anyone?
2. **Explain the specific barrier.** For example: "I have not been trained to give this injection" or "I cannot safely follow this changed instruction without clarification."
3. **Contact the office or manager promptly.** Ask for clarification, support, supervision or another trained worker. If there is immediate danger, follow emergency and safeguarding procedures.
4. **Agree and document the plan.** Confirm who will do the care, by when, and what should be recorded in the approved system. Do not mark a task as complete if it was not done.

## Example: "I can't do this because I have ADHD"

A manager should not dismiss that statement or assume it explains everything. A constructive response is: "Which part is difficult or unsafe? What would help? Let's make sure this visit is covered while we work out a plan." The worker should give as much task-specific information as they can and take part in an agreed plan. Support and accountability work together.

## Reflection after a difficult visit

Once immediate care is safe, review what happened without blame: Was the plan clear? Was training needed? Was the adjustment available? Does the allocation need changing? A worker's limits deserve respect, and a service user's essential needs must not be left unmet.`,
    workbook: `## Learner Workbook — Responding When a Task Is Difficult

Do not use a real person's name, diagnosis, address or care details.

### Activity 1 — Describe the barrier

**1.1** A fictional carer says, "I can't do this visit because I am autistic." The changed visit includes an unfamiliar task. Write three questions the manager could ask without dismissing the worker or demanding a diagnosis.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**1.2** Write one task-specific statement the carer could use to ask for help while making clear that the person's care still needs covering.

__________________________________________

### Activity 2 — Make a safe plan

**2.1** A carer has not been trained for an injection scheduled on their visit. Explain what they should do now, who must arrange safe cover and what they must not record as completed.

__________________________________________

**2.2** A task is difficult but might be possible with written steps and supervision. What short trial could the carer and manager agree, and when should they review it?

__________________________________________

### Activity 3 — Handover

**3.1** Write a fictional, factual handover that states an authorised task could not be completed, who was informed, and who agreed to cover it. Avoid personal health information.

__________________________________________`,
    lessonQuestions: [
      { question: "A carer says a task is unsafe for them today. What is the first useful response?", options: ["Assume they are making an excuse", "Identify the specific task and risk, then arrange support or safe cover promptly", "Tell them to record the task as done", "Share their diagnosis with the service user"], correctIndex: 1, explanation: "Take the concern seriously, understand the practical barrier and protect the person's care." },
      { question: "An untrained worker is asked to give an injection. What should they do?", options: ["Give it if the family asks", "Decline the unauthorised task and contact the manager immediately for an appropriately trained worker", "Leave without informing anyone", "Sign the record and ask someone else later"], correctIndex: 1, explanation: "Never act outside training or authorisation. Escalate immediately so care is covered." },
      { question: "How should an incomplete task be recorded?", options: ["As completed so the visit looks finished", "Factually in the approved system, including actions and who was informed", "Only in a personal phone note", "Not at all if a diagnosis was mentioned"], correctIndex: 1, explanation: "Accurate records protect the service user and help the team follow through." },
    ],
  },
];

const finalQuiz: FinalQuestion[] = [
  { questionText: "Why is a specific description of a work barrier more useful than a diagnostic label alone?", options: ["It helps identify practical support and a safe plan", "It means the worker must share all medical records", "It removes the need for training", "It proves the worker cannot do care work"], correctAnswer: 0 },
  { questionText: "What is true of two carers who both have ADHD?", options: ["They need identical adjustments", "They cannot undertake time-sensitive work", "Their strengths and support needs may differ", "They must disclose their diagnosis to clients"], correctAnswer: 2 },
  { questionText: "A carer has trouble remembering several verbal instructions. What could they ask for?", options: ["Permission to skip the tasks", "Written instructions in the approved system and a chance to confirm priorities", "A colleague's login details", "Permission to record client details on a personal phone"], correctAnswer: 1 },
  { questionText: "Where should identifiable care information be kept?", options: ["In the approved care system", "In this workbook", "In a personal calendar", "In an unapproved messaging group"], correctAnswer: 0 },
  { questionText: "A worker may be late for a time-sensitive visit. What should they do?", options: ["Wait until the end of the shift", "Record the visit as completed", "Contact the office promptly so safe cover can be arranged", "Ask the client to choose a new medicine time"], correctAnswer: 2 },
  { questionText: "What makes a reasonable-adjustment discussion practical?", options: ["A task-specific barrier, proposed support and a review date", "A demand for the worker to disclose to all clients", "A guarantee that no care plans will ever change", "Avoiding the manager entirely"], correctAnswer: 0 },
  { questionText: "A written handover is not always updated after a rota change. What should happen?", options: ["Assume the old plan still applies", "Agree how changes will be confirmed and review the arrangement", "Ignore further changes", "Ask the service user to write the rota"], correctAnswer: 1 },
  { questionText: "An untrained worker is asked to give an injection. What is the safe response?", options: ["Give it once as an exception", "Contact the manager immediately so an authorised worker can cover it", "Sign as completed without giving it", "Wait until tomorrow to mention it"], correctAnswer: 1 },
  { questionText: "A carer says they cannot safely do a changed task. What should the manager do?", options: ["Dismiss the concern because of the diagnosis", "Demand disclosure to every colleague", "Clarify the task and barrier, and arrange safe support or cover", "Assume no care can be provided"], correctAnswer: 2 },
  { questionText: "How should an unfinished task be documented?", options: ["As completed to avoid confusion", "Factually in the approved system, with the escalation and agreed plan", "Only on a private phone", "Not at all"], correctAnswer: 1 },
];

// This is a separate, short manager-facing course. The scenario workbook has no
// answer blanks: the lesson viewer would otherwise save free text in localStorage.
// Only workbook completion and multiple-choice scores are recorded.
export const managerLessons: Lesson[] = [
  {
    title: "A private, practical conversation",
    content: `## Manager companion — start with the work, not a label

Read alongside "Working in Care with ADHD or Autism", especially "Asking for support and reasonable adjustments" and "When a task feels impossible or unsafe". This guide is for managers and office leads responding to a carer who needs help with a task. It is general UK workplace guidance, not a medical or legal assessment.

Arrange a private conversation, away from service users and colleagues. Thank the carer for raising the concern. Ask: "Which part of the task is difficult or unsafe today? What happens in practice? What might help you do it safely?" Listen before suggesting solutions. Do not demand a diagnosis, diagnostic report or medical history as a condition of having the conversation. If the worker volunteers an ADHD or autism disclosure, acknowledge it without assuming what they can or cannot do: people with the same diagnosis differ. Ask how they would prefer to receive instructions and what can be shared with the rota team to implement support.

Agree a task-specific trial: for example, a written change to the care plan in the approved system, a check-back call, training or supervised practice. Check whether it works for the worker *and* the service user. A diagnosis does not automatically exclude someone from visits; nor does a request for support authorise a task outside competence. Seek HR or occupational health advice through the appropriate confidential channel where needed, following workplace policy. Keep medical details out of training workbooks, rota notes and general care records. Share only the operational information necessary to arrange care; use the employer's restricted personnel process for any necessary sensitive employment information.`,
    workbook: `## Manager scenario workbook — Private conversation

**Read and consider; there are no written answers to enter or save. Use only fictional scenarios. Do not enter real names, diagnoses, health history or service-user details into training records.**

### Scenario 1 — A change of plan

A fictional carer says, "I have ADHD and cannot cope with last-minute changes." A visit now includes unfamiliar instructions.

**Consider:** How would you invite a private discussion? Which task-specific questions would establish what is unclear and what might help, without demanding medical details or assuming all people with ADHD respond alike?

**Example response:** "Thank you for telling me. Let's speak privately. Which changed instruction needs clarification? Would an updated written handover and a check-back help? I will also check the visit is safely covered."

**Consider:** What operational detail, if any, does the rota team need? What should stay within a restricted personnel process rather than this workbook?

**Example response:** Share an agreed written-handover requirement where necessary, not the worker's diagnosis. Discuss confidentiality and who needs to know with the carer.`,
    lessonQuestions: [
      { question: "A carer privately discloses autism and asks for help with changed instructions. What should a manager do first?", options: ["Assume they cannot handle any changes", "Ask about the changed task and practical support in private", "Ask for their diagnostic report in the workbook", "Tell the whole rota team their diagnosis"], correctIndex: 1, explanation: "Listen privately and discuss the task-specific barrier and support without stereotyping or collecting health details in training records." },
      { question: "What should the rota team be told to implement an agreed adjustment?", options: ["The worker's full health history", "Only the practical handover or allocation instruction they need", "Every detail of the private conversation", "Nothing even if cover needs arranging"], correctIndex: 1, explanation: "Limit sharing to necessary operational information and use a restricted personnel process for any sensitive employment information." },
    ],
  },
  {
    title: "Cover essential care, then review support",
    content: `## Protect care immediately

If a carer says they cannot safely perform a task today, establish which task is due, whether it is authorised in the current care plan, its timing, required training, equipment and immediate risk. Do not pressure an untrained worker to perform an unauthorised task. Contact the office and arrange a competent, authorised worker, supervision or other safe alternative promptly. Confirm who is covering the essential visit and by when; escalate delays, clinical concerns or safeguarding risks under local procedures. Do not leave a person without essential care or mark undone care as complete. Record the factual care outcome, escalation and handover in the approved care system, without the carer's diagnosis.

## Follow through fairly

Once care is safe, meet privately to agree a specific, proportionate support trial, who will provide it, when it starts, how the worker will confirm instructions and a review date. Check the service user's needs and the worker's feedback. At review, ask what worked, what did not, and whether training, equipment, supervision, handover or allocation needs changing. Document only the agreed operational steps in the appropriate work system and manage any sensitive employment information through restricted HR processes. Do not treat one unsuccessful trial as proof no adjustment can work. Hold the worker accountable for reporting difficulties promptly while taking management responsibility for safe cover and follow-up.`,
    workbook: `## Manager scenario workbook — Safe cover and review

**Read and consider; there are no written answers to enter or save. Use fictional scenarios only. Never include real care details or health information in training records.**

### Scenario 2 — Essential visit

A fictional carer says they are not trained for an injection newly added to a time-sensitive visit. They have also mentioned being autistic.

**Consider:** What must you check immediately? Who arranges competent cover, how is it confirmed, and where is an unfinished task recorded? Does the disclosure change the requirement for authorisation?

**Example response:** Check the current care plan, authorisation, timing and risk. The manager arranges an appropriately trained, authorised worker promptly, confirms the handover and follows escalation procedures if delayed. The care record states only what occurred and who was contacted; it never falsely marks the injection as done. Diagnosis is not a substitute for training or authorisation.

### Scenario 3 — Review the trial

A written handover helped a fictional worker, but a later rota change was only given verbally and the worker missed an update.

**Consider:** What should the manager change now and when should they review it? How can they be fair to the worker while protecting visits?

**Example response:** Confirm current visits are covered; agree that changes are entered in the approved system and acknowledged by check-back. Identify who sends updates and set a near-term review with the worker. Revise the trial based on evidence, not assumptions about a diagnosis.`,
    lessonQuestions: [
      { question: "A time-sensitive task is outside a carer's training. What must the manager do?", options: ["Tell the carer to attempt it once", "Arrange competent, authorised cover promptly and confirm the handover", "Wait for the next shift", "Record the task as completed"], correctIndex: 1, explanation: "Management must arrange safe cover, escalate risk or delay and ensure the care record is factual." },
      { question: "An agreed written handover fails after a later verbal change. What is the fair response?", options: ["Conclude no support will ever work", "Silently remove all of the worker's visits", "Secure today's visits, revise the change-confirmation process and review the trial", "Put the worker's diagnosis on the rota"], correctIndex: 2, explanation: "Protect immediate care, identify what failed operationally, adapt support and set a review rather than stereotype or abandon the plan." },
    ],
  },
];

export const neurodiversityOriginalWorkbooks = [
  ...lessons.map((lesson) => ({
    courseTitle: TITLE,
    lessonTitle: lesson.title,
    workbook: lesson.workbook,
  })),
  ...managerLessons.map((lesson) => ({
    courseTitle: MANAGER_TITLE,
    lessonTitle: lesson.title,
    workbook: lesson.workbook,
  })),
];

export const managerFinalQuiz: FinalQuestion[] = [
  { questionText: "A carer says privately that an unfamiliar visit task is difficult and mentions ADHD. What is the best first response?", options: ["Ask about the task and practical barrier privately, then check immediate care needs", "Request a diagnostic report before discussing support", "Remove them permanently from all visits", "Tell the service user their diagnosis"], correctAnswer: 0 },
  { questionText: "Who must arrange safe cover when a carer reports they cannot safely complete an essential visit?", options: ["The manager or office, after the carer raises the issue promptly", "The carer alone without contacting anyone", "The service user", "No one until the next review"], correctAnswer: 0 },
  { questionText: "An injection is outside the carer's training. What should the manager arrange?", options: ["A one-off exception for the carer", "A competent, authorised worker and a confirmed handover", "A completed record without care", "A colleague's login"], correctAnswer: 1 },
  { questionText: "What belongs in a training workbook after an autism disclosure?", options: ["The worker's medical history", "A copy of their diagnostic report", "Only fictional scenario reasoning; no real health details", "The worker's name and diagnosis"], correctAnswer: 2 },
  { questionText: "What should a rota team receive to implement a support plan?", options: ["The full private conversation", "Only necessary practical handover instructions", "A medical report", "A list of every colleague's diagnosis"], correctAnswer: 1 },
  { questionText: "A written handover trial fails after a verbal change. What should the manager do?", options: ["Assume the worker cannot do any visits", "Ensure immediate cover, improve change confirmation and review the trial", "Do nothing until an incident occurs", "Blame the worker in a shared training record"], correctAnswer: 1 },
  { questionText: "How should an essential task that was not done be recorded?", options: ["As completed", "Factually in the approved care system, with escalation and cover", "In a personal phone note", "Only in a training workbook"], correctAnswer: 1 },
  { questionText: "What should a manager agree when trialling support and planning its review?", options: ["A practical step, an owner and a review date", "A guarantee that visits never change", "A diagnosis-based ban on visits", "No review even if the support fails"], correctAnswer: 0 },
];

export async function seedNeurodiversityManagerCompanion(): Promise<void> {
  // Stable seed identity after the first upgrade; never authorize by title/category.
  const [keyed] = await db.select({ id: coursesTable.id })
    .from(coursesTable).where(eq(coursesTable.seedKey, "neurodiversity-manager-companion")).limit(1);
  if (keyed) return;
  const [existing] = await db.select({ id: coursesTable.id })
    .from(coursesTable)
    .where(and(eq(coursesTable.title, MANAGER_TITLE), isNull(coursesTable.clientId)))
    .limit(1);
  if (existing) {
    await db.update(coursesTable)
      .set({ audience: "managers", seedKey: "neurodiversity-manager-companion" })
      .where(eq(coursesTable.id, existing.id));
    logger.info(`seed: "${MANAGER_TITLE}" restricted to managers`);
    return;
  }
  await db.transaction(async (tx) => {
    const [course] = await tx.insert(coursesTable).values({
      title: MANAGER_TITLE,
      description: "A short companion to Working in Care with ADHD or Autism for managers and office leads: private support conversations, safe visit cover, review and confidentiality.",
      category: "Manager Development",
      status: "published",
      audience: "managers",
      seedKey: "neurodiversity-manager-companion",
      durationMinutes: 25,
    }).returning({ id: coursesTable.id });
    if (!course) throw new Error(`Could not create "${MANAGER_TITLE}"`);
    for (const [index, lesson] of managerLessons.entries()) {
      await tx.insert(lessonsTable).values({
        courseId: course.id,
        title: lesson.title,
        content: lesson.content,
        contentType: "text",
        workbook: lesson.workbook,
        lessonQuestions: lesson.lessonQuestions,
        orderIndex: index + 1,
        durationMinutes: index === 0 ? 10 : 15,
      });
    }
    await tx.insert(quizzesTable).values({
      courseId: course.id,
      passingScore: 75,
      questions: managerFinalQuiz,
    });
  });
  logger.info(`seed: "${MANAGER_TITLE}" created with ${managerLessons.length} lessons`);
}

export async function seedNeurodiversityAtWorkCourse(): Promise<void> {
  const [existing] = await db.select({ id: coursesTable.id })
    .from(coursesTable)
    .where(and(eq(coursesTable.title, TITLE), isNull(coursesTable.clientId)))
    .limit(1);
  if (existing) {
    logger.info(`seed: "${TITLE}" already exists — leaving admin edits intact`);
    return;
  }

  await db.transaction(async (tx) => {
    const [course] = await tx.insert(coursesTable).values({
      title: TITLE,
      description: "A practical course for carers on understanding ADHD and autism at work, planning reliable visits, requesting support, and responding safely when a task is difficult.",
      category: "Professional Development",
      status: "published",
      durationMinutes: 75,
    }).returning({ id: coursesTable.id });
    if (!course) throw new Error(`Could not create "${TITLE}"`);

    for (const [index, lesson] of lessons.entries()) {
      await tx.insert(lessonsTable).values({
        courseId: course.id,
        title: lesson.title,
        content: lesson.content,
        contentType: "text",
        workbook: lesson.workbook,
        lessonQuestions: lesson.lessonQuestions,
        orderIndex: index + 1,
        durationMinutes: 15,
      });
    }
    await tx.insert(quizzesTable).values({
      courseId: course.id,
      passingScore: 70,
      questions: finalQuiz,
    });
  });
  logger.info(`seed: "${TITLE}" created with ${lessons.length} lessons`);
}
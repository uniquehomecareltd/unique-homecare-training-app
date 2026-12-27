import { foodHygieneOriginalWorkbooks } from "./seed-food-hygiene";
import { kloeScenariosOriginalWorkbooks } from "./seed-kloe-scenarios";
import { loneWorkerOriginalWorkbooks } from "./seed-lone-worker";
import { neurodiversityOriginalWorkbooks } from "./seed-neurodiversity-at-work";
import { personalNutritionOriginalWorkbooks } from "./seed-personal-nutrition";

type PracticeQuestion = { prompt: string; choices: [string, string, string] };
type PracticeWorkbook = {
  courseTitle: string;
  lessonTitle: string;
  instruction: string;
  questions?: PracticeQuestion[];
  consider?: string[];
};

const practice: PracticeWorkbook[] = [
  {
    courseTitle: "Food Hygiene Level 2 — Homecare",
    lessonTitle: "Food Safety Law & CQC Regulations",
    instruction: "Choose the best action or explanation for each fictional work situation.",
    questions: [
      { prompt: "A food-handling practice appears unsafe during a home visit. Which response best reflects a care worker's duty?", choices: ["Correct the immediate risk where safe, then report and record the concern through the proper route", "Wait for an inspection before mentioning it", "Assume food law applies only to commercial kitchens"] },
      { prompt: "A colleague asks why food safety is part of person-centred care. Which explanation is strongest?", choices: ["It protects health while helping meet nutrition needs in a safe, dignified way", "It matters only when food is prepared in a service office", "It replaces the need to follow the person's care plan"] },
    ],
  },
  {
    courseTitle: "Food Hygiene Level 2 — Homecare",
    lessonTitle: "Your Clients' Dietary & Health Needs",
    instruction: "Select the response that follows the care plan and recognises when to escalate.",
    questions: [
      { prompt: "A current care plan specifies a texture-modified meal, but the available food does not match. What is the safe response?", choices: ["Pause and contact the manager for guidance before serving", "Serve it if the person appears hungry", "Change the texture yourself and document it later"] },
      { prompt: "You notice a fictional client is eating much less than usual and seems unusually confused. What should you do?", choices: ["Record objective observations and promptly inform the manager", "Wait several weeks to see whether appetite returns", "Assume this is a normal preference change and take no action"] },
    ],
  },
  {
    courseTitle: "Food Hygiene Level 2 — Homecare",
    lessonTitle: "Food Poisoning Bacteria & High-Risk Foods",
    instruction: "Choose the safer handling decision for each fictional kitchen situation.",
    questions: [
      { prompt: "Raw poultry has been prepared on a board needed for ready-to-eat food. What is the next safe step?", choices: ["Wash and disinfect the board and utensils before using them for ready-to-eat food", "Wipe the board with a dry towel and continue", "Use the board immediately if the next food will be cooked"] },
      { prompt: "Cooked rice has been left at room temperature for several hours. What should happen?", choices: ["Discard it; reheating may not remove toxins that formed", "Reheat it twice until it looks steaming", "Mix it with freshly cooked rice to cool it"] },
    ],
  },
  {
    courseTitle: "Food Hygiene Level 2 — Homecare",
    lessonTitle: "Personal Hygiene & Preventing Cross-Contamination",
    instruction: "Choose the action that prevents contamination between care tasks and food handling.",
    questions: [
      { prompt: "After completing personal care while wearing gloves, you are asked to prepare a snack. What should you do first?", choices: ["Remove gloves and wash hands thoroughly with soap and water", "Put a new pair of gloves over the used pair", "Use hand gel only, regardless of visible soiling"] },
      { prompt: "Raw meat needs to be stored in a crowded fridge. Where should it go?", choices: ["Covered on the bottom shelf, below ready-to-eat food", "Uncovered on the top shelf so it is easy to find", "Beside prepared salad if both are in the fridge"] },
    ],
  },
  {
    courseTitle: "Food Hygiene Level 2 — Homecare",
    lessonTitle: "Safe Storage, Temperature Control & the Fridge",
    instruction: "Apply safe storage principles to each fictional example.",
    questions: [
      { prompt: "A fridge temperature check is above the safe target and contains cooked food. What should you do?", choices: ["Do not serve food that may be unsafe; report the fault and follow local guidance", "Turn the dial colder and serve the food immediately", "Smell the food and serve it if there is no odour"] },
      { prompt: "You find a high-risk item past its use-by date. Which decision is appropriate?", choices: ["Do not use it; follow safe disposal and reporting procedures", "Use it if its appearance is unchanged", "Cook it for longer to extend its use-by date"] },
    ],
  },
  {
    courseTitle: "Food Hygiene Level 2 — Homecare",
    lessonTitle: "Safe Cooking & Reheating in a Client's Home",
    instruction: "Select safe preparation actions; follow the client's current plan and package instructions.",
    questions: [
      { prompt: "A microwave meal has heated unevenly. What should you do before serving?", choices: ["Stir as instructed, allow standing time, and check it is hot throughout", "Serve the hot edges and leave the centre untouched", "Reheat repeatedly without checking the centre"] },
      { prompt: "A meal requires a specific texture and you are unsure how to prepare it. What is the safest response?", choices: ["Check the care plan and contact the manager for clarification before serving", "Guess which texture seems closest", "Serve a regular texture and ask the client to eat slowly"] },
    ],
  },
  {
    courseTitle: "Food Hygiene Level 2 — Homecare",
    lessonTitle: "Cleaning & Kitchen Hygiene",
    instruction: "Choose the sequence or action that makes cleaning effective and safe.",
    questions: [
      { prompt: "A work surface has visible food residue before disinfection. What should happen first?", choices: ["Clean away the residue, then apply disinfectant as directed", "Spray disinfectant over the residue and immediately wipe it", "Cover the residue with a clean cloth"] },
      { prompt: "You are using a cleaning product in a client's kitchen. Which practice is safest?", choices: ["Follow the label and workplace instructions, keeping chemicals away from food", "Mix products to make them work faster", "Transfer it to an unlabelled drink bottle for convenience"] },
    ],
  },
  {
    courseTitle: "Food Hygiene Level 2 — Homecare",
    lessonTitle: "Special Diets, Allergies & Cultural Considerations",
    instruction: "Choose a respectful and safe response to each fictional dietary need.",
    questions: [
      { prompt: "A food label is unclear and the care plan identifies a serious allergy. What should you do?", choices: ["Do not serve it until ingredients and suitability are confirmed", "Offer a small amount to see whether there is a reaction", "Remove the visible ingredient and serve the rest"] },
      { prompt: "A person's cultural food preference is unfamiliar to you. What is the best approach?", choices: ["Ask respectfully about their preference and follow the agreed care plan", "Replace it with a familiar meal without asking", "Assume family members should choose instead"] },
    ],
  },
  {
    courseTitle: "Care Scenarios: KLOE in Practice",
    lessonTitle: "Introduction to CQC KLOE",
    instruction: "Use the CQC domains to identify sound practice in these fictional examples.",
    questions: [
      { prompt: "A worker notices a new safety risk, records the facts and promptly escalates it. Which domain is most directly demonstrated?", choices: ["Safe", "Responsive", "Well-led"] },
      { prompt: "A service reviews feedback and changes its visit arrangements to better fit people's needs. Which domain is most directly demonstrated?", choices: ["Responsive", "Safe", "Effective"] },
    ],
  },
  {
    courseTitle: "Care Scenarios: KLOE in Practice",
    lessonTitle: "Safe — Scenarios in practice",
    instruction: "Choose a safe response to the fictional scenarios described in the lesson.",
    questions: [
      { prompt: "A medication record and the remaining medicine do not agree. What should the worker do?", choices: ["Pause administration, check the record and promptly follow the manager's medication procedure", "Give another dose to avoid a missed dose", "Ask an unapproved visitor to decide"] },
      { prompt: "A worker notices an unexplained injury alongside another safeguarding concern. What is appropriate?", choices: ["Record observations factually and report promptly through safeguarding procedures", "Investigate by confronting the person they suspect", "Wait for certainty before telling anyone"] },
    ],
  },
  {
    courseTitle: "Care Scenarios: KLOE in Practice",
    lessonTitle: "Effective — Scenarios in practice",
    instruction: "Select the action that supports effective, safe care in each fictional scenario.",
    questions: [
      { prompt: "A familiar person's care instructions may have changed since the last visit. What should the worker do?", choices: ["Review the current care plan before providing care", "Rely on memory because the routine is familiar", "Ask the person to repeat every clinical instruction"] },
      { prompt: "A person is noticeably more drowsy and confused than usual. What is the priority?", choices: ["Report the observed change promptly and document it factually", "Wait until the next visit to compare", "Assume it is simply tiredness"] },
    ],
  },
  {
    courseTitle: "Care Scenarios: KLOE in Practice",
    lessonTitle: "Caring — Scenarios in practice",
    instruction: "Choose the response that demonstrates dignity, compassion and involvement.",
    questions: [
      { prompt: "A person communicates without speech during personal care. How should the worker maintain involvement?", choices: ["Explain each step, attend to non-verbal cues and offer meaningful choices", "Assume silence means agreement", "Complete care quickly without explaining"] },
      { prompt: "A person shares that they feel distressed. What should a caring worker do?", choices: ["Listen without minimising, acknowledge their feelings and follow reporting guidance", "Change the subject to avoid upsetting them", "Promise to keep everything secret regardless of safety"] },
    ],
  },
  {
    courseTitle: "Care Scenarios: KLOE in Practice",
    lessonTitle: "Responsive — Scenarios in practice",
    instruction: "Choose a response that adapts appropriately while keeping care safe.",
    questions: [
      { prompt: "A person asks to adjust a routine today. How should the worker respond?", choices: ["Listen, adapt where safe, and document and communicate the change", "Insist that the usual routine cannot ever change", "Leave without discussing another option"] },
      { prompt: "A worker notices a need outside the planned tasks. What is appropriate?", choices: ["Record the observation and contact the manager so the need can be reviewed", "Promise to provide new services without approval", "Ignore it because it is not listed on today's rota"] },
    ],
  },
  {
    courseTitle: "Care Scenarios: KLOE in Practice",
    lessonTitle: "Well-led — Scenarios in practice",
    instruction: "Choose actions that support openness, accountability and organisational learning.",
    questions: [
      { prompt: "A worker observes a repeated care concern involving a colleague. What is the appropriate first response?", choices: ["Raise factual observations through the manager or approved speaking-up route", "Keep quiet to protect the working relationship", "Post the allegation in a group chat"] },
      { prompt: "After reporting an incident, a worker has not heard about relevant changes. What is constructive?", choices: ["Ask the manager for appropriate feedback and updated instructions", "Assume no learning or changes were needed", "Change the care approach independently"] },
    ],
  },
  {
    courseTitle: "Lone Worker Safety",
    lessonTitle: "What is lone working and why does it matter?",
    instruction: "Choose the response that recognises lone-working responsibilities.",
    questions: [
      { prompt: "Why is a check-in arrangement important when visiting alone?", choices: ["It helps someone notice promptly if the worker may need help", "It replaces reading risk information", "It is only needed for unfamiliar service users"] },
      { prompt: "You discover that required safety information is missing before a visit. What should you do?", choices: ["Contact the manager before attending", "Attend and work it out alone", "Ask the service user to complete the risk assessment"] },
    ],
  },
  {
    courseTitle: "Lone Worker Safety",
    lessonTitle: "Risk assessment before the visit",
    instruction: "Use dynamic risk assessment principles in these fictional situations.",
    questions: [
      { prompt: "An unexpected agitated person answers the door and the expected service user is not visible. What is the priority?", choices: ["Stay outside at a safe distance and contact the manager", "Enter quickly to find the service user", "Continue inside while asking questions"] },
      { prompt: "A known property access hazard has changed since the last visit. What should happen?", choices: ["Pause and reassess; report the change and agree a safe plan", "Ignore it if it was not on the original assessment", "Ask another worker to take the risk instead"] },
    ],
  },
  {
    courseTitle: "Lone Worker Safety",
    lessonTitle: "Personal safety during visits",
    instruction: "Select actions that preserve a safe exit and reduce escalation.",
    questions: [
      { prompt: "A person begins to raise their voice and appears increasingly agitated. Which response is safest?", choices: ["Stay calm, give space and move towards a safe exit if risk increases", "Move closer and argue your point", "Block the exit to keep the person engaged"] },
      { prompt: "You feel seriously unsafe during a visit. What should you do?", choices: ["Leave for safety, contact the manager and follow incident procedures", "Stay until every planned task is complete", "Wait alone until the situation settles"] },
    ],
  },
  {
    courseTitle: "Lone Worker Safety",
    lessonTitle: "Check-in and communication protocols",
    instruction: "Choose the actions that keep the agreed check-in system reliable.",
    questions: [
      { prompt: "A visit is running late and you will miss the agreed check-out. What should you do?", choices: ["Contact the office promptly with an updated expected time", "Check out as if the visit ended on time", "Wait until your next break to mention it"] },
      { prompt: "Your phone loses charge before you can check out. What should you do?", choices: ["Use an appropriate available way to contact the office before leaving", "Leave without checking in and explain tomorrow", "Ask the service user to keep the incident secret"] },
    ],
  },
  {
    courseTitle: "Lone Worker Safety",
    lessonTitle: "Responding to emergencies",
    instruction: "Choose the first response that best protects people and enables help.",
    questions: [
      { prompt: "You find a person unresponsive during a visit. What should happen first?", choices: ["Check the scene for danger, then call 999 without delay", "Finish the remaining care tasks first", "Call the office and wait for instructions before seeking emergency help"] },
      { prompt: "A threatening person makes it unsafe to remain in the property. What should you do?", choices: ["Get to safety and call emergency services if there is immediate danger", "Attempt physical restraint", "Stay to complete documentation before leaving"] },
    ],
  },
  {
    courseTitle: "Working in Care with ADHD or Autism",
    lessonTitle: "Understanding your working style",
    instruction: "Read and consider only. These are fictional examples; do not enter or share real diagnoses, health history or workplace disclosures in training records.",
    consider: [
      "A fictional worker finds sudden changes difficult. Consider how a specific task barrier and a practical support could be discussed privately without treating a diagnosis as a complete explanation.",
      "A colleague asks about another worker's health. Consider how to protect privacy while keeping any necessary discussion focused on safe work arrangements.",
    ],
  },
  {
    courseTitle: "Working in Care with ADHD or Autism",
    lessonTitle: "Planning a reliable care shift",
    instruction: "Read and consider only. Use fictional work examples; never add real care details or health information to a workbook.",
    consider: [
      "A fictional rota changes shortly before a time-sensitive visit. Consider how an approved written update, confirmation and safe cover could be arranged.",
      "A record is interrupted. Consider how a worker can verify what has actually happened before making an accurate entry in the approved system.",
    ],
  },
  {
    courseTitle: "Working in Care with ADHD or Autism",
    lessonTitle: "Managing sensory demands and communication",
    instruction: "Read and consider only. These fictional scenarios are not an invitation to disclose personal health or employment information.",
    consider: [
      "A fictional worker receives several instructions in a noisy setting. Consider a respectful way to request a clear handover and confirm the current care plan.",
      "A worker needs quiet to check a record while a service user prefers conversation. Consider how to accommodate both needs without compromising dignity or accurate care.",
    ],
  },
  {
    courseTitle: "Working in Care with ADHD or Autism",
    lessonTitle: "Asking for support and reasonable adjustments",
    instruction: "Read and consider only. Discuss only fictional situations here; any real employment or health matter belongs in an appropriate private channel.",
    consider: [
      "A fictional worker finds verbal rota changes hard to track. Consider a private, task-focused adjustment conversation and how the trial could be reviewed.",
      "A support arrangement is not working consistently. Consider how to revise the process without making assumptions about a diagnosis or sharing sensitive information widely.",
    ],
  },
  {
    courseTitle: "Working in Care with ADHD or Autism",
    lessonTitle: "When a task feels impossible or unsafe",
    instruction: "Read and consider only. Use no real names, diagnoses, health history, addresses or care details.",
    consider: [
      "A fictional worker has not been trained for a newly added task. Consider the immediate safe-cover steps, who must arrange them and what an accurate record should say.",
      "A task may become manageable with written steps and supervision. Consider how a safe trial can be agreed and reviewed while essential care remains covered.",
    ],
  },
  {
    courseTitle: "Manager Companion: Supporting Carers with ADHD or Autism",
    lessonTitle: "A private, practical conversation",
    instruction: "Read and consider only. Use fictional employment scenarios. Never request, record or share real diagnoses or health details in training records.",
    consider: [
      "A fictional carer mentions ADHD while asking for help with a changed instruction. Consider how to invite a private, task-focused discussion without demanding medical details or making assumptions.",
      "A practical handover adjustment is agreed. Consider what minimum operational information colleagues need and what sensitive information should remain in an appropriate restricted process.",
    ],
  },
  {
    courseTitle: "Manager Companion: Supporting Carers with ADHD or Autism",
    lessonTitle: "Cover essential care, then review support",
    instruction: "Read and consider only. Scenarios are fictional; do not enter real health, employment or service-user details into training records.",
    consider: [
      "A fictional carer is not authorised or trained for a time-sensitive task. Consider how a manager arranges competent cover, confirms the handover and ensures the record is factual.",
      "A written handover helped, but a later change was communicated only verbally. Consider how to protect today's visits, improve confirmation and set a fair review of the support trial.",
    ],
  },
  {
    courseTitle: "Nutrition & Hydration",
    lessonTitle: "Safe eating and drinking",
    instruction: "Choose the safest person-centred action for each fictional mealtime.",
    questions: [
      { prompt: "A person has a care-plan instruction to sit upright while eating but has slid down in the chair. What should happen?", choices: ["Support a safe upright position before continuing the meal", "Continue feeding while they are reclined", "Ask them to eat faster before repositioning"] },
      { prompt: "A person begins coughing repeatedly and their voice sounds wet during a meal. What is the appropriate response?", choices: ["Stop the meal, support a safe position and report promptly", "Offer more food to clear the throat", "Continue slowly and mention it at the next routine review"] },
    ],
  },
  {
    courseTitle: "Nutrition & Hydration",
    lessonTitle: "Choking awareness",
    instruction: "Choose the response that matches the signs and urgency described.",
    questions: [
      { prompt: "An adult is coughing forcefully and can speak. What should you encourage?", choices: ["Keep coughing while you stay with them and monitor closely", "Give a blind finger sweep", "Offer water immediately"] },
      { prompt: "A conscious adult cannot cough, speak or breathe. Which action belongs in the emergency response?", choices: ["Call 999 and follow your choking-response training", "Leave them alone to find food packaging", "Wait to see whether the blockage clears on its own"] },
    ],
  },
  {
    courseTitle: "Nutrition & Hydration",
    lessonTitle: "Fortified diets",
    instruction: "Choose the action that follows the agreed nutrition plan and keeps records accurate.",
    questions: [
      { prompt: "A family member asks you to stop a care-planned fortification step. What should you do?", choices: ["Follow the current plan and raise the request with your manager", "Stop immediately based only on the request", "Change the amount to a compromise without authorisation"] },
      { prompt: "A person repeatedly leaves most of a fortified meal. What is useful to do?", choices: ["Record intake factually and report the pattern for review", "Record that the whole meal was eaten to avoid concern", "Remove fortification without consulting anyone"] },
    ],
  },
  {
    courseTitle: "Nutrition & Hydration",
    lessonTitle: "Thickened fluids",
    instruction: "Use the person's current instructions; do not guess or change a prescribed fluid level.",
    questions: [
      { prompt: "The prescribed thickener amount is unclear. What is the safe response?", choices: ["Check the care plan and contact the manager for clarification before preparing it", "Estimate an amount based on appearance", "Use ordinary fluid until someone checks later"] },
      { prompt: "A person refuses a prescribed thickened drink. What should you do?", choices: ["Respect the refusal, document it and report it for appropriate review", "Force the drink because it is prescribed", "Replace it with thin fluid without advice"] },
    ],
  },
  {
    courseTitle: "Nutrition & Hydration",
    lessonTitle: "Malnutrition and dehydration signs",
    instruction: "Choose the action that supports early recognition, accurate records and timely escalation.",
    questions: [
      { prompt: "A fictional person is eating less over time and their clothes appear looser. What is appropriate?", choices: ["Document what you observe and report the change to the manager", "Wait until a scheduled annual review", "Assume the change is intentional without asking or reporting"] },
      { prompt: "A person appears unusually confused and has very little urine output. What should happen?", choices: ["Treat it as a concern and promptly seek guidance through the escalation route", "Offer a large drink regardless of the care plan and leave", "Record no concern unless they report feeling thirsty"] },
    ],
  },
];

function renderWorkbook(entry: PracticeWorkbook): string {
  const sections = [
    `## Practice Workbook — ${entry.lessonTitle}`,
    `**${entry.instruction}**`,
    "",
  ];
  if (entry.questions) {
    entry.questions.forEach((question, index) => {
      sections.push(`**1.${index + 1}** ${question.prompt}`, "");
      question.choices.forEach((choice) => sections.push(`◯ ${choice}`));
      sections.push("");
    });
  }
  if (entry.consider) {
    entry.consider.forEach((scenario, index) => {
      sections.push(`**1.${index + 1}** ${scenario}`, "");
      sections.push("**Consider:** What response protects dignity, privacy and safe practice?", "");
    });
  }
  return sections.join("\n").trim();
}

export const workbookPracticeRemaining = practice.map((entry) => ({
  courseTitle: entry.courseTitle,
  lessonTitle: entry.lessonTitle,
  workbook: renderWorkbook(entry),
}));

export function getWorkbookPracticeOriginalRecords() {
  return [
    ...foodHygieneOriginalWorkbooks,
    ...kloeScenariosOriginalWorkbooks,
    ...loneWorkerOriginalWorkbooks,
    ...neurodiversityOriginalWorkbooks,
    ...personalNutritionOriginalWorkbooks,
  ];
}
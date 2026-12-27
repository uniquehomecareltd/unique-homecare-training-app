export type LegacyWorkbookPracticeRecord = {
  courseTitle: string;
  lessonTitle: string;
  workbook: string;
};

function practice(
  title: string,
  prompt: string,
  choices: [string, string, string],
  readAndConsider?: string,
): string {
  return `## Learner Practice — ${title}

Select one response for this ungraded practice activity. Use it to reflect on the lesson; it is separate from the graded Knowledge Check.

${readAndConsider ? `### Read and consider

${readAndConsider}

` : ""}### Activity 1 — Practice

**1.1** ${prompt}

◯ ${choices[0]}
◯ ${choices[1]}
◯ ${choices[2]}`;
}

/**
 * Practice replacements for legacy global workbook lessons seeded by
 * scripts/update-remaining-lessons.ts and scripts/seed-care-cert.ts.
 * The original scripts are one-time writers; their exact workbook hashes are
 * checked in the API refresh without importing and re-running those scripts.
 */
export const workbookPracticeLegacy: LegacyWorkbookPracticeRecord[] = [
  {
    courseTitle: "Dementia & Cognitive Support",
    lessonTitle: "Managing Behaviour Changes",
    workbook: practice("Managing Responsive Behaviours", "A fictional person becomes distressed during a familiar task. What is the most person-centred first response?", [
      "Pause if safe, consider pain or another unmet need, and respond calmly",
      "Continue the task more quickly so it is over sooner",
      "Describe the person as difficult and leave without telling anyone",
    ], "Responsive behaviour may communicate pain, fear, confusion or an unmet need. Consider what could have happened just before the distress and which safe, least restrictive response may help."),
  },
  {
    courseTitle: "Dementia & Cognitive Support",
    lessonTitle: "Supporting Daily Living",
    workbook: practice("Supporting Daily Living with Dementia", "A fictional person can complete part of a familiar daily task when given extra time. What should the worker do?", [
      "Encourage the person to do the parts they can safely manage, offering only needed support",
      "Take over the whole task to keep the visit on schedule",
      "Withdraw support without checking whether the person is safe",
    ]),
  },
  {
    courseTitle: "Dementia & Cognitive Support",
    lessonTitle: "Dementia Integration",
    workbook: practice("Dementia Care: Assessment and Integration", "A fictional person with dementia has a new change in their usual presentation. Which response best supports safe, person-centred care?", [
      "Record the change factually and promptly report it through the agreed route",
      "Assume it is an inevitable part of dementia and take no action",
      "Change the person's care plan independently",
    ]),
  },
  {
    courseTitle: "End-of-Life & Palliative Care",
    lessonTitle: "Comfort and Palliative Care",
    workbook: practice("Comfort and Palliative Care", "A fictional person receiving comfort-focused care appears uncomfortable. What should the care worker do?", [
      "Offer reassurance and promptly report the observed symptoms to the responsible team",
      "Change prescribed treatment without authorisation",
      "Assume discomfort is unavoidable and leave it undocumented",
    ], "Comfort-focused care aims to relieve distress while respecting the person's wishes. Care workers observe, provide support within their role, and promptly report concerns."),
  },
  {
    courseTitle: "End-of-Life & Palliative Care",
    lessonTitle: "Emotional & Spiritual Support",
    workbook: practice("Emotional and Spiritual Support at End of Life", "A fictional person nearing the end of life wishes to talk about what matters to them. What response is most supportive?", [
      "Listen without judgement and follow their wishes about further support",
      "Change the subject because the topic may be upsetting",
      "Promise a particular medical outcome",
    ]),
  },
  {
    courseTitle: "End-of-Life & Palliative Care",
    lessonTitle: "Communicating with Families",
    workbook: practice("Communicating with Families at End of Life", "A fictional family member asks a care worker for an update outside the worker's authority to share. What should the worker do?", [
      "Respond compassionately and refer them to the appropriate authorised contact",
      "Share all details from the care record to reassure them",
      "Avoid the family member and tell no one about the request",
    ], "End-of-life situations can be emotionally difficult for families. Consider how to acknowledge concern while protecting confidentiality and following the agreed communication plan."),
  },
  {
    courseTitle: "End-of-Life & Palliative Care",
    lessonTitle: "Documentation & Reporting",
    workbook: practice("Documentation and Reporting in End of Life Care", "After noticing a change in a fictional person's comfort or condition, what should be recorded?", [
      "Objective observations, the time, action taken and who was informed",
      "A personal judgement without examples or timings",
      "Nothing unless a clinician has already confirmed the cause",
    ]),
  },
  {
    courseTitle: "PEG Feeding & Enteral Nutrition",
    lessonTitle: "PEG Tube Overview",
    workbook: practice("PEG Tube Overview", "A fictional person's PEG site looks different from its usual appearance. What should the care worker do?", [
      "Record what is observed and promptly report it to the manager or clinical team",
      "Apply an unprescribed product and wait to see what happens",
      "Adjust the tube position without training or authorisation",
    ]),
  },
  {
    courseTitle: "PEG Feeding & Enteral Nutrition",
    lessonTitle: "Safe Feeding Procedure",
    workbook: practice("Safe PEG Feeding Procedure", "Before supporting a fictional person with a planned PEG feed, what is the safest approach?", [
      "Follow the current care plan and do only tasks for which trained and authorised",
      "Change the feed rate if the person seems hungry",
      "Use the procedure a colleague remembers, even if it differs from the plan",
    ]),
  },
  {
    courseTitle: "PEG Feeding & Enteral Nutrition",
    lessonTitle: "Tube Care & Maintenance",
    workbook: practice("PEG Tube Care and Maintenance", "A fictional person's care plan specifies a routine check after PEG support. What should the worker do?", [
      "Complete the authorised checks, document them and report concerns",
      "Remove the tube to clean it more thoroughly",
      "Skip documentation if the person appears comfortable",
    ]),
  },
  {
    courseTitle: "PEG Feeding & Enteral Nutrition",
    lessonTitle: "Troubleshooting and Emergencies in PEG Feeding",
    workbook: practice("Troubleshooting and Emergencies in PEG Feeding", "A fictional person's PEG becomes displaced. What is the appropriate response?", [
      "Stop the relevant task and seek urgent clinical guidance through the agreed escalation plan",
      "Push the tube back into place",
      "Continue feeding slowly and mention it at the next visit",
    ]),
  },
  {
    courseTitle: "Nutrition & Hydration",
    lessonTitle: "Principles of Good Nutrition",
    workbook: practice("Principles of Good Nutrition", "A fictional person has a nutrition plan reflecting their preferences and health needs. What should the worker do?", [
      "Support the plan and report concerns about intake or changes",
      "Replace planned meals with foods the worker prefers",
      "Restrict food choices without asking or consulting the team",
    ]),
  },
  {
    courseTitle: "Nutrition & Hydration",
    lessonTitle: "Hydration in Home Care",
    workbook: practice("Hydration in Home Care", "A fictional person has taken much less fluid than usual during several visits. What is the best action?", [
      "Record the pattern and promptly inform the manager using the agreed process",
      "Wait until the person appears severely unwell",
      "Limit drinks to reduce the need for support with toileting",
    ]),
  },
  {
    courseTitle: "Nutrition & Hydration",
    lessonTitle: "Special Diets & Restrictions",
    workbook: practice("Special Diets and Allergens", "A food label is unclear and a fictional person's plan identifies an allergy. What should the worker do?", [
      "Do not serve it until suitability has been confirmed",
      "Offer a small amount to check whether there is a reaction",
      "Remove the visible ingredient and serve the rest",
    ]),
  },
  {
    courseTitle: "Nutrition & Hydration",
    lessonTitle: "Dysphagia Awareness",
    workbook: practice("Dysphagia Awareness", "A fictional person's plan specifies a particular food texture, but the meal available does not match. What is the safest response?", [
      "Pause and seek guidance before serving food that does not meet the plan",
      "Serve it if the person says they are hungry",
      "Change the texture yourself and document it later",
    ]),
  },
  {
    courseTitle: "Mobility & Manual Handling",
    lessonTitle: "Moving & Handling Principles",
    workbook: practice("Moving and Handling Principles", "A fictional person's assessed plan specifies equipment and two workers for a transfer, but only one worker is present. What should happen?", [
      "Do not proceed alone; follow the plan and arrange the required support",
      "Attempt a manual lift to avoid delay",
      "Ask the person to hold onto the worker's neck",
    ]),
  },
  {
    courseTitle: "Mobility & Manual Handling",
    lessonTitle: "Using Hoists & Equipment",
    workbook: practice("Using Hoists and Equipment", "Before a planned hoist transfer for a fictional person, which action is essential?", [
      "Check the equipment and correct sling, follow the plan and use the required staff",
      "Use any sling that appears close enough in size",
      "Proceed alone even if the plan requires a second trained worker",
    ]),
  },
  {
    courseTitle: "Mobility & Manual Handling",
    lessonTitle: "Manual Handling Techniques",
    workbook: practice("Manual Handling Techniques", "A worker needs to move an item during a fictional care visit. Which technique is safer?", [
      "Keep the load close and avoid twisting",
      "Reach forward with a rounded back",
      "Twist while lifting to change direction",
    ]),
  },
  {
    courseTitle: "Mobility & Manual Handling",
    lessonTitle: "Fall Prevention",
    workbook: practice("Falls Prevention", "A new trip hazard is found on a fictional person's usual route. What should the worker do?", [
      "Reduce immediate risk where safe and report it under the agreed procedure",
      "Leave it because the person already knows about the route",
      "Move the person's mobility aid out of the way",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 9 — Mental Health, Dementia & Learning Disability Awareness",
    lessonTitle: "Mental Health Conditions and Learning Disabilities in Care",
    workbook: practice("Mental Health and Learning Disabilities in Care", "A fictional person seems withdrawn and says daily routines feel difficult. What is a supportive response?", [
      "Listen without judgement and follow the agreed support and escalation plan",
      "Dismiss the concern as attention-seeking",
      "Promise the difficulty will quickly disappear",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 11 — Safeguarding Children",
    lessonTitle: "Child Safeguarding: Recognition, Reporting and Your Responsibilities",
    workbook: practice("Child Safeguarding", "In a fictional training scenario, a worker notices a child may be at risk. What is the appropriate action?", [
      "Record objective observations and promptly report the concern through safeguarding procedures",
      "Investigate by questioning the family until the facts are certain",
      "Promise to keep the concern secret",
    ], "This is a fictional learning scenario, not a request to disclose personal experience. Consider how to pass on concerns safely without investigating or confronting anyone."),
  },
  {
    courseTitle: "Care Certificate Standard 1 — Understanding Your Role",
    lessonTitle: "Your Role and Responsibilities in Care",
    workbook: practice("Your Role and Responsibilities in Care", "A fictional task falls outside a worker's training and authorisation. What should they do?", [
      "Explain the limit, seek guidance and arrange authorised support",
      "Attempt it because the person has asked",
      "Ask an untrained colleague to do it instead",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 1 — Understanding Your Role",
    lessonTitle: "Legislation, Rights and Advocacy in Care",
    workbook: practice("Legislation, Rights and Advocacy in Care", "A fictional person wants support to express a care preference. What should the worker do?", [
      "Listen, provide accessible information and follow the agreed advocacy route if needed",
      "Choose for them to avoid delay",
      "Ask a relative to decide without involving the person",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 2 — Your Personal Development",
    lessonTitle: "Continuing Professional Development in Care",
    workbook: practice("Continuing Professional Development in Care", "A worker identifies a gap in their knowledge after a fictional practice situation. What is a constructive next step?", [
      "Discuss learning needs in supervision and agree development actions",
      "Hide the gap and avoid similar tasks",
      "Rely on informal advice instead of required training",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 3 — Duty of Care",
    lessonTitle: "Duty of Care and Managing Dilemmas",
    workbook: practice("Duty of Care and Managing Dilemmas", "A fictional person declines support that a worker believes would be helpful. What should the worker do?", [
      "Respect the person's choice, check for immediate risk and report or record as required",
      "Force the support because it is in the person's best interests",
      "Leave without recording the decision",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 4 — Equality and Diversity",
    lessonTitle: "Equality, Diversity and Inclusive Care Practice",
    workbook: practice("Equality, Diversity and Inclusive Care Practice", "A fictional person asks for a reasonable adjustment to how information is shared. What is the best response?", [
      "Ask what would help and make reasonable adjustments where possible",
      "Use the same approach for everyone regardless of need",
      "Ask another person to speak on their behalf without consent",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 5 — Person-Centred Care",
    lessonTitle: "Person-Centred Values and Active Participation",
    workbook: practice("Person-Centred Values and Active Participation", "A fictional person can take part in a task when given time and a choice. What should the worker do?", [
      "Offer choices and support the person's active participation",
      "Complete the task without involving them",
      "Give only the option that is quickest for staff",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 6 — Communication",
    lessonTitle: "Effective Communication and Record Keeping in Care",
    workbook: practice("Effective Communication and Record Keeping in Care", "A worker needs to hand over a relevant change in a fictional person's care. What makes the handover useful?", [
      "Share a factual, timely update with the authorised people who need it",
      "Share every personal detail with anyone on shift",
      "Wait until the next scheduled review",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 7 — Privacy and Dignity",
    lessonTitle: "Respecting Privacy and Dignity in Care",
    workbook: practice("Respecting Privacy and Dignity in Care", "Before entering a fictional person's private space, what should the worker do?", [
      "Knock, identify themselves and wait for permission where possible",
      "Enter without warning because the visit is scheduled",
      "Discuss the person's care in a shared area",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 8 — Fluids and Nutrition",
    lessonTitle: "Nutrition, Hydration and Malnutrition in Home Care",
    workbook: practice("Nutrition, Hydration and Malnutrition in Home Care", "A fictional person has eaten and drunk much less than usual over several visits. What should the worker do?", [
      "Record the change and promptly report it for appropriate follow-up",
      "Wait for visible weight loss before mentioning it",
      "Withhold drinks to reduce toileting needs",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 10 — Safeguarding Adults",
    lessonTitle: "Types of Abuse, Recognition and Reporting",
    workbook: practice("Types of Abuse, Recognition and Reporting", "A worker notices an unexplained change that raises concern about a fictional adult's safety. What is the appropriate response?", [
      "Record the facts and report promptly through safeguarding procedures",
      "Investigate privately until they have proof",
      "Confront the person they suspect before telling a manager",
    ], "The scenario is fictional. Consider how to recognise a concern and pass it on without conducting an investigation or making assumptions."),
  },
  {
    courseTitle: "Care Certificate Standard 12 — Basic Life Support",
    lessonTitle: "CPR, Choking and Emergency Response",
    workbook: practice("CPR, Choking and Emergency Response", "In a fictional scenario, an adult is unresponsive and not breathing normally. What should a trained worker do?", [
      "Call 999, start CPR and use an AED if available, following training",
      "Offer a drink and wait for them to recover",
      "Leave them alone while completing routine notes",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 13 — Health and Safety",
    lessonTitle: "Health and Safety Legislation and Risk Assessment",
    workbook: practice("Health and Safety Legislation and Risk Assessment", "A new hazard is noticed during a fictional home visit. What should the worker do?", [
      "Reduce immediate risk where safe and report it through the agreed process",
      "Ignore it if it is not listed in the current assessment",
      "Attempt a repair outside their competence",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 14 — Handling Information",
    lessonTitle: "Data Protection, GDPR and Secure Information Handling",
    workbook: practice("Data Protection and Secure Information Handling", "A worker finds a fictional person's care record left visible to visitors. What should they do?", [
      "Secure it promptly and report the incident through the appropriate route",
      "Photograph it on a personal phone to preserve evidence",
      "Leave it because no one has complained",
    ]),
  },
  {
    courseTitle: "Care Certificate Standard 15 — Infection Prevention and Control",
    lessonTitle: "Infection Prevention and Standard Precautions",
    workbook: practice("Infection Prevention and Standard Precautions", "Which routine action helps reduce infection transmission between care tasks?", [
      "Perform hand hygiene at the appropriate moments",
      "Wear the same gloves for multiple tasks",
      "Leave used equipment for the next visit",
    ]),
  },
  {
    courseTitle: "Dementia & Cognitive Support",
    lessonTitle: "Introduction to Dementia",
    workbook: practice("Introduction to Dementia", "A fictional person has a dementia diagnosis. What should a care worker assume about their decision-making ability?", [
      "Presume capacity unless it is established otherwise for the specific decision",
      "Assume they lack capacity for every decision",
      "Let relatives decide automatically",
    ]),
  },
  {
    courseTitle: "Dementia & Cognitive Support",
    lessonTitle: "Communication Strategies",
    workbook: practice("Communication Strategies", "A fictional person with dementia is struggling to find a word. What can the worker do?", [
      "Give them time and listen without finishing their sentence unless invited",
      "Repeat the question loudly until they answer",
      "Answer for them immediately",
    ]),
  },
  {
    courseTitle: "End-of-Life & Palliative Care",
    lessonTitle: "Understanding End of Life Care",
    workbook: practice("Understanding End of Life Care", "A fictional person has an advance care plan. What should a care worker do?", [
      "Know the relevant instructions, follow the plan and report any change in wishes",
      "Replace the plan with the family's preference",
      "Ignore it unless a clinician is present",
    ]),
  },
];

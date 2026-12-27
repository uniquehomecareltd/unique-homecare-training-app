import { inductionWorkbookOriginals } from "./seed-induction";
import { epilepsyWorkbookOriginals } from "./seed-epilepsy";
import { dataSecurityWorkbookOriginals } from "./seed-data-security";
import { dspManagersWorkbookOriginals } from "./seed-dsp-managers";
import { infectionControlWorkbookOriginals } from "./seed-infection-control";
import { syringeDriverWorkbookOriginals } from "./seed-syringe-driver";

export type WorkbookOriginal = {
  courseTitle: string;
  lessonTitle: string;
  workbook: string;
};

export const workbookPracticeOriginals: WorkbookOriginal[] = [
  ...inductionWorkbookOriginals,
  ...epilepsyWorkbookOriginals,
  ...dataSecurityWorkbookOriginals,
  ...dspManagersWorkbookOriginals,
  ...infectionControlWorkbookOriginals,
  ...syringeDriverWorkbookOriginals,
];

function practiceWorkbook(
  lessonTitle: string,
  question: string,
  options: [string, string, string],
  readAndConsider?: string,
): string {
  return `## Learner Workbook — ${lessonTitle}

Select one response for this ungraded practice activity. Use it to reflect on the lesson; it is separate from the graded Knowledge Check.

${readAndConsider ? `### Read and consider\n\n${readAndConsider}\n\n` : ""}### Activity 1 — Practice

**1.1** ${question}

◯ ${options[0]}
◯ ${options[1]}
◯ ${options[2]}`;
}

const courseTitles = {
  induction: "Unique Homecare Induction",
  epilepsy: "Epilepsy Awareness in Home Care",
  dataSecurity: "Data Security & Confidentiality",
  dspManagers: "DSP Toolkit Compliance for Managers",
  infectionControl: "Infection Control in Practice",
  syringeDriver: "Syringe Driver Awareness",
} as const;

const workbookPracticeChoices: Record<string, string> = {
  [`${courseTitles.induction}::Welcome to Unique Homecare`]: practiceWorkbook(
    "Welcome to Unique Homecare",
    "A person asks for more time to do a familiar task independently. Which response best reflects our values?",
    ["Allow time and offer support only where wanted or needed", "Take over so the visit finishes faster", "Tell them their routine is less important than the rota"],
  ),
  [`${courseTitles.induction}::Your Employment with Us`]: practiceWorkbook(
    "Your Employment with Us",
    "You wake unwell before an early visit. What is the appropriate first step?",
    ["Call the office before the first visit and speak to a manager if possible", "Text a colleague and wait for them to arrange cover", "Attend the visit and explain after providing care"],
  ),
  [`${courseTitles.induction}::Key Policies and Your Responsibilities`]: practiceWorkbook(
    "Key Policies and Your Responsibilities",
    "A person offers you money as a thank-you. What should you do?",
    ["Thank them, explain the boundary kindly, and report the offer to your manager", "Accept it privately because the person offered freely", "Ask another staff member to hold it for you"],
    "A gift offer can come from gratitude and may feel awkward to decline. Consider how you can respond warmly while protecting the person and maintaining professional boundaries.",
  ),
  [`${courseTitles.induction}::Health, Safety and Risk`]: practiceWorkbook(
    "Health, Safety and Risk",
    "You notice a loose carpet creating a trip hazard that is not in the risk assessment. What should you do?",
    ["Report it promptly to your manager and record the concern as required", "Attempt a repair yourself before mentioning it", "Leave it for the next worker to discover"],
  ),
  [`${courseTitles.induction}::Safeguarding Adults`]: practiceWorkbook(
    "Safeguarding Adults",
    "A person tells you something that makes you suspect they may be at risk of abuse. What is the best response?",
    ["Listen calmly, reassure them, and report the concern promptly through safeguarding procedures", "Promise to keep it secret unless they give permission", "Question the suspected person yourself before informing anyone"],
    "Disclosures about abuse or neglect can be distressing. Consider how to listen without blame, avoid promising secrecy, and share the concern only through the appropriate safeguarding route.",
  ),
  [`${courseTitles.induction}::Information Governance and GDPR`]: practiceWorkbook(
    "Information Governance and GDPR",
    "A relative asks you for an update, but you cannot confirm they are authorised to receive information. What should you do?",
    ["Check the care plan and seek manager guidance before sharing", "Give a brief update because they are a relative", "Share details but ask them not to repeat them"],
    "Family involvement may be important, but relationships and permissions differ. Consider how to respect the person's wishes and privacy while directing the request appropriately.",
  ),
  [`${courseTitles.induction}::Equality, Diversity and Inclusion`]: practiceWorkbook(
    "Equality, Diversity and Inclusion",
    "A person explains a cultural or faith preference that differs from your own experience. What should you do?",
    ["Ask respectfully what matters to them and support their preference within the care plan", "Assume other people from the same background want the same thing", "Avoid discussing it and follow your usual routine"],
    "Personal identity and beliefs can be deeply important. Consider how to ask with respect and avoid making assumptions or placing the person under pressure.",
  ),
  [`${courseTitles.induction}::Person-Centred Care`]: practiceWorkbook(
    "Person-Centred Care",
    "A person chooses a different order for their morning routine, and it is safe to do so. What is the best response?",
    ["Respect their choice and adapt support to their routine", "Insist on the usual order because it is more convenient", "Ask their family to choose instead"],
  ),
  [`${courseTitles.induction}::Communication in Care`]: practiceWorkbook(
    "Communication in Care",
    "A person is struggling to explain what they need. What is a helpful approach?",
    ["Give them time, use clear language, and check your understanding", "Finish their sentences and move on quickly", "Ask someone else to answer without involving them"],
  ),
  [`${courseTitles.induction}::Medication Awareness`]: practiceWorkbook(
    "Medication Awareness",
    "A person with capacity declines a dose of their prescribed medication. What should you do?",
    ["Respect the decision, record the refusal accurately, and report it as required", "Give it anyway because it is prescribed", "Leave the dose unrecorded and try again next visit"],
    "Medication refusal can involve worry, discomfort, or a person's right to decide. Consider how to respond without pressure and how to communicate the refusal safely.",
  ),

  [`${courseTitles.epilepsy}::Understanding Epilepsy`]: practiceWorkbook(
    "Understanding Epilepsy",
    "A colleague describes epilepsy as a mental illness. Which response is most accurate?",
    ["Epilepsy is a neurological condition, and seizure experiences vary between people", "All epilepsy is caused by stress and presents in the same way", "People with epilepsy cannot live independently"],
  ),
  [`${courseTitles.epilepsy}::Types of Seizures`]: practiceWorkbook(
    "Types of Seizures",
    "A person briefly stops responding and makes repetitive hand movements, then seems confused. What is a useful next step?",
    ["Stay with them, protect them from immediate danger, note what you observe, and report it", "Restrain their hands to stop the movements", "Assume they are choosing not to respond and leave them alone"],
    "A seizure may look unfamiliar or concerning to witness. Consider how to support the person's safety and dignity without restraint or judgement.",
  ),
  [`${courseTitles.epilepsy}::First Aid for Seizures`]: practiceWorkbook(
    "First Aid for Seizures",
    "During a tonic-clonic seizure, which action best protects the person?",
    ["Clear nearby hazards, cushion the head, time the seizure, and stay with them", "Hold the person down and place an object in their mouth", "Offer water while the movements continue"],
    "Witnessing a seizure can be frightening. Read and consider which calm, practical actions protect the person, and remember not to restrain them or put anything in their mouth.",
  ),
  [`${courseTitles.epilepsy}::Epilepsy Medication and Rescue Therapy`]: practiceWorkbook(
    "Epilepsy Medication and Rescue Therapy",
    "You discover that an epilepsy medicine dose may have been missed. What is the safest response?",
    ["Record and report the missed dose promptly; do not change or double a dose yourself", "Advise the person to take two doses next time", "Ignore it if the person feels well"],
  ),
  [`${courseTitles.epilepsy}::Living with Epilepsy — Triggers and Safety`]: practiceWorkbook(
    "Living with Epilepsy — Triggers and Safety",
    "A person shares that a possible seizure trigger affects their daily routine. What should you do?",
    ["Listen without judgement, record relevant observations, and discuss support through the care team", "Tell them to stop the activity without asking what matters to them", "Dismiss the concern unless a seizure happens during your visit"],
    "People may feel anxious or restricted when discussing seizure risks. Consider how to support their choices and independence while following individual safety guidance.",
  ),
  [`${courseTitles.epilepsy}::Seizure Recording, Care Planning and Communication`]: practiceWorkbook(
    "Seizure Recording, Care Planning and Communication",
    "After observing a seizure, which record is most useful to the care team?",
    ["A factual account of timing, observed signs, recovery, and actions taken", "A guess about the cause written as a confirmed fact", "A note that says only 'seizure happened'"],
  ),

  [`${courseTitles.dataSecurity}::UK GDPR and Your Responsibilities`]: practiceWorkbook(
    "UK GDPR and Your Responsibilities",
    "You notice that a printed care plan has been left visible to an unauthorised visitor. What should you do?",
    ["Secure it if safe to do so and report the possible disclosure promptly", "Assume no breach occurred unless the visitor admits reading it", "Take a photo on your personal phone to keep evidence"],
    "A privacy incident can be accidental and still matter. Consider how to limit further exposure, report it promptly, and avoid copying sensitive information to personal devices.",
  ),
  [`${courseTitles.dataSecurity}::Confidentiality and the Caldicott Principles`]: practiceWorkbook(
    "Confidentiality and the Caldicott Principles",
    "You suspect a person may be experiencing neglect, but they ask you not to tell anyone. What should you do?",
    ["Explain that you may need to share a concern to help keep them safe, then follow safeguarding procedures", "Promise absolute secrecy and take no further action", "Tell neighbours so they can monitor the situation"],
    "A request for privacy deserves sensitivity, while a safeguarding concern may need to be shared. Consider how to explain this honestly and involve the right people without unnecessary disclosure.",
  ),
  [`${courseTitles.dataSecurity}::Handling Care Records Safely`]: practiceWorkbook(
    "Handling Care Records Safely",
    "A colleague asks you to send a photo of a person's MAR chart using personal messaging. What should you do?",
    ["Do not send it that way; use only approved secure processes and raise any access problem", "Send it if the chat is private", "Crop out the person's name and send the rest"],
  ),
  [`${courseTitles.dataSecurity}::Recognising and Reporting Data Breaches`]: practiceWorkbook(
    "Recognising and Reporting Data Breaches",
    "You realise you sent personal information to the wrong recipient. What should you do first?",
    ["Report it immediately through your organisation's incident process", "Wait to see whether the recipient replies", "Delete your sent message and assume the issue is resolved"],
    "Accidental disclosures can feel worrying or embarrassing. Consider how prompt reporting helps the organisation assess risk and support affected people; do not delay while trying to investigate alone.",
  ),
  [`${courseTitles.dataSecurity}::Cyber Security in Your Daily Work`]: practiceWorkbook(
    "Cyber Security in Your Daily Work",
    "An unexpected message urges you to click a link and reset your work password immediately. What is safest?",
    ["Do not click; verify using a trusted route and report the suspicious message", "Click the link because the message sounds urgent", "Forward it to colleagues so they can test whether it is genuine"],
  ),

  [`${courseTitles.dspManagers}::The 10 NDG Data Security Standards`]: practiceWorkbook(
    "The 10 NDG Data Security Standards",
    "An audit finds that annual data security training records are incomplete. What is the most useful management response?",
    ["Identify the gaps, arrange appropriate training, and retain evidence of completion", "Mark all staff as trained to complete the submission", "Wait until an inspection asks for records"],
  ),
  [`${courseTitles.dspManagers}::Data Flows, Legal Basis and Privacy Notices`]: practiceWorkbook(
    "Data Flows, Legal Basis and Privacy Notices",
    "A team proposes a new system that will process health information at scale. What should happen before it goes live?",
    ["Assess the processing and complete a DPIA with DPO involvement as required", "Start using it and document risks after launch", "Rely on a general privacy notice without reviewing the risks"],
  ),
  [`${courseTitles.dspManagers}::Managing Staff Access and Data Minimisation`]: practiceWorkbook(
    "Managing Staff Access and Data Minimisation",
    "A staff member changes roles but retains access to their previous caseload. What is the appropriate action?",
    ["Review and promptly adjust access to match their current role, recording the change", "Leave access unchanged in case they need it later", "Ask the staff member to promise not to open old records"],
  ),
  [`${courseTitles.dspManagers}::Responding to Data Security Incidents`]: practiceWorkbook(
    "Responding to Data Security Incidents",
    "A member of staff reports that a work device containing care information is missing. What should the response prioritise?",
    ["Escalate immediately through the incident process so access can be secured and risk assessed", "Wait until the device is confirmed stolen", "Ask the staff member to search for it for several days before reporting"],
    "A missing device can put sensitive information at risk and may be distressing for staff. Consider a supportive, no-delay response focused on limiting exposure rather than blame.",
  ),
  [`${courseTitles.dspManagers}::Cyber Essentials and Technical Controls`]: practiceWorkbook(
    "Cyber Essentials and Technical Controls",
    "A critical work application is no longer supported by its vendor. What should the organisation do?",
    ["Assess and manage the risk, then replace or remediate it through an approved plan", "Continue using it indefinitely if it still opens", "Disable security updates to avoid compatibility problems"],
  ),
  [`${courseTitles.dspManagers}::Supplier Management and Data Sharing Agreements`]: practiceWorkbook(
    "Supplier Management and Data Sharing Agreements",
    "A supplier will process personal data on the organisation's behalf. What should be in place?",
    ["Appropriate due diligence and a compliant data processing agreement before processing", "A verbal promise that the supplier will keep information safe", "A data sharing agreement that leaves responsibilities undefined"],
  ),

  [`${courseTitles.infectionControl}::The Chain of Infection`]: practiceWorkbook(
    "The Chain of Infection",
    "You are leaving a visit where a person has vomiting and diarrhoea before going to another home. Which action best interrupts transmission?",
    ["Use the required PPE and wash hands thoroughly with soap and water before the next visit", "Use alcohol gel only and keep the same gloves on", "Rely on the next person's standard precautions"],
  ),
  [`${courseTitles.infectionControl}::Hand Hygiene in Depth`]: practiceWorkbook(
    "Hand Hygiene in Depth",
    "After supporting someone with suspected norovirus, which hand hygiene method should you use?",
    ["Wash with soap and water, covering all hand surfaces and drying thoroughly", "Use alcohol hand rub only", "Wipe hands on a clean towel"],
  ),
  [`${courseTitles.infectionControl}::PPE — Selection, Donning and Doffing`]: practiceWorkbook(
    "PPE — Selection, Donning and Doffing",
    "After personal care, which sequence reduces the chance of spreading contamination?",
    ["Remove gloves first, remove the apron safely, then perform hand hygiene", "Remove the apron first and use the same gloves for notes", "Keep PPE on for the next task to avoid waste"],
  ),
  [`${courseTitles.infectionControl}::Sharps and Clinical Waste`]: practiceWorkbook(
    "Sharps and Clinical Waste",
    "You find an uncapped used needle in a person's home. What should you do?",
    ["Do not handle it; keep people away and contact your manager for safe arrangements", "Pick it up carefully and put it in household rubbish", "Recap it by hand and leave it on a high shelf"],
    "Finding a discarded sharp can be alarming and may put others at risk. Consider how to keep the area safe without touching or trying to dispose of it yourself.",
  ),
  [`${courseTitles.infectionControl}::Outbreak Management`]: practiceWorkbook(
    "Outbreak Management",
    "Several people on a service report similar new vomiting and diarrhoea symptoms. What is the appropriate response?",
    ["Report promptly, follow outbreak instructions, and use the specified infection precautions", "Wait for a formal diagnosis before telling anyone", "Continue visits as usual without informing the office"],
  ),
  [`${courseTitles.infectionControl}::Cleaning and Decontamination`]: practiceWorkbook(
    "Cleaning and Decontamination",
    "A body-fluid spill needs cleaning and disinfection. Which approach is safest?",
    ["Use appropriate PPE, clean first, then disinfect with the approved product as directed", "Apply any available chemicals together to make them stronger", "Cover the spill with a cloth and return to it later"],
  ),

  [`${courseTitles.syringeDriver}::What Is a Syringe Driver and Why Is It Used?`]: practiceWorkbook(
    "What Is a Syringe Driver and Why Is It Used?",
    "A family member asks whether the syringe driver means their relative is dying. What is an appropriate response?",
    ["Acknowledge their concern, avoid assumptions, and offer to contact the nurse for a conversation", "Tell them the device always means death is imminent", "Give a clinical explanation beyond your role to reassure them"],
    "This question may arise during a frightening and emotional time. Consider how to respond with compassion, avoid making promises or predictions, and connect the family with the clinical team.",
  ),
  [`${courseTitles.syringeDriver}::Types of Syringe Driver`]: practiceWorkbook(
    "Types of Syringe Driver",
    "You are unsure which syringe driver is in use and notice an alarm. What should you do?",
    ["Stay with the person and contact the district nurse; do not touch settings or attempt a reset", "Press buttons until the alarm stops", "Disconnect the line and reconnect it to check whether the alarm clears"],
  ),
  [`${courseTitles.syringeDriver}::The Care Worker's Role — Observation and Boundaries`]: practiceWorkbook(
    "The Care Worker's Role — Observation and Boundaries",
    "A relative asks you to increase the driver's rate because the person looks uncomfortable. How should you respond?",
    ["Decline kindly, offer comfort, and contact the district nurse promptly", "Make a small adjustment because the relative knows the person", "Ask the relative to change the setting while you supervise"],
    "A request to relieve discomfort can feel urgent, and the person and family may be distressed. Consider how to listen compassionately while staying within your role and escalating the concern.",
  ),
  [`${courseTitles.syringeDriver}::Recognising and Reporting Problems`]: practiceWorkbook(
    "Recognising and Reporting Problems",
    "You see redness and swelling around the infusion site. What should you do?",
    ["Record what you observe and contact the district nurse; do not alter the site or device", "Remove the cannula and apply a new dressing", "Wait until the next visit to see whether it settles"],
  ),
  [`${courseTitles.syringeDriver}::Communication, Documentation and Dignity`]: practiceWorkbook(
    "Communication, Documentation and Dignity",
    "A person receiving end-of-life care appears unresponsive. Which approach best preserves dignity?",
    ["Continue speaking calmly to them, offer respectful care, and report changes as directed", "Speak only to family because the person cannot hear", "Discuss their condition openly in front of visitors"],
    "End-of-life care can be emotionally difficult for the person, family, and staff. Consider how respectful communication and privacy can continue even when the person cannot respond.",
  ),
};

export const workbookPracticeSpecialist = workbookPracticeOriginals.map(({ courseTitle, lessonTitle }) => ({
  courseTitle,
  lessonTitle,
  workbook: workbookPracticeChoices[`${courseTitle}::${lessonTitle}`],
}));
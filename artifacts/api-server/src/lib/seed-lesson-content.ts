import { db } from "@workspace/db";
import { coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { and, eq, isNull } from "drizzle-orm";
import { createHash } from "node:crypto";
import { logger } from "./logger";
import { expandMedicationWorkbook, medicationWorkbookAdditions } from "./medication-workbook-additions";
import { bathingWorkbookChoices } from "./bathing-workbook-choices";
import {
  QUIZ_CORRECTIONS,
  validateAuditedQuizCatalogue,
} from "./quiz-catalogue-integrity";
import { personalCareWorkbook } from "./personal-care-workbook-choices";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };
type QQ = { questionText: string; options: string[]; correctAnswer: number };

// ─── NEW LESSONS FOR COURSES 12–22 (currently 0 lessons each) ──────────────

const NEW_LESSONS: Array<{
  courseId: number; title: string; orderIndex: number;
  content: string; workbook: string; lessonQuestions: LQ[];
}> = [

  // ══ COURSE 12: Medication Administration & Safety ══════════════════════════

  {
    courseId: 12, title: "Medication types, routes and safe storage", orderIndex: 1,
    content: `## Medication Types, Routes and Safe Storage

Safe medication practice is one of the highest-risk areas in home care. Errors can cause serious harm or death. This lesson covers what care workers need to know about medication types, how medicines are given, and how they must be stored.

**CQC KLOE:** S2 (Are medicines managed safely?). **Regulation 12** — Safe Care and Treatment.

## Types of Medication

- **Prescription medicines** — prescribed by a GP or nurse prescriber; dispensed by pharmacy; named to a specific person
- **Over-the-counter (OTC) medicines** — bought without prescription (paracetamol, antihistamines); must still be documented in the care plan
- **Controlled drugs (CDs)** — covered by the Misuse of Drugs Act 1971; high abuse potential; must be stored in a locked, fixed cabinet with a CD register (examples: morphine, oxycodone)

## Routes of Administration

| Route | Example | Key point |
| Oral | Tablets, liquid | Check swallowing ability; some must not be crushed |
| Topical | Patches, cream | Apply to correct site; wear gloves |
| Inhalation | Inhalers | Technique is critical |
| Sublingual | GTN spray | Under the tongue; fast-acting |

## Safe Storage Rules

- Store in original packaging with pharmacy label
- Fridge medicines: 2–8°C; never freeze
- Controlled drugs: locked, fixed cabinet
- Keep out of reach of children
- Check expiry dates; report expired medicines

## Your Authorised Role

Your role depends on your training and employer policy:
- **Prompting only**: remind the person; they self-administer
- **Supporting self-administration**: handing the person their blister pack
- **Administration**: only if trained, assessed competent, and authorised
- **Covert medication**: only lawful following a mental capacity assessment and Best Interest decision`,
    workbook: `## Learner Workbook — Medication Types, Routes and Safe Storage

### Activity 1 — Types of Medication

**1.1** Give TWO examples of prescription medicines you might encounter during home care visits.

1. __________________________________________
2. __________________________________________

**1.2** Why must controlled drugs be stored in a separate locked cabinet?

__________________________________________
__________________________________________

### Activity 2 — Routes of Administration

**2.1** A service user has a skin patch that must be changed weekly. What type of route is this, and TWO things you should check before applying the new patch?

Route: __________________________________________
Check 1: __________________________________________
Check 2: __________________________________________

### Activity 3 — Your Role

**3.1** Describe the difference between "prompting" and "administering" medication.

__________________________________________
__________________________________________

**3.2** A colleague asks you to give a service user their insulin because they are running late. You have not been trained or assessed in insulin administration. What do you do?

__________________________________________
__________________________________________

### Reflection

Describe your current authorised role with medication. What would you do if asked to go beyond that role?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Which legislation governs the storage and administration of controlled drugs such as morphine?", options: ["The Care Act 2014", "The Misuse of Drugs Act 1971 and Regulations 2001", "The Mental Capacity Act 2005", "The Health and Safety at Work Act 1974"], correctIndex: 1, explanation: "The Misuse of Drugs Act 1971 and the Misuse of Drugs Regulations 2001 govern controlled drugs. Any setting handling controlled drugs must maintain a CD register and store them in an approved locked, wall-fixed cabinet." },
      { question: "At what temperature must fridge-stored medicines such as insulin be kept?", options: ["0–2°C", "2–8°C", "8–15°C", "Room temperature"], correctIndex: 1, explanation: "Fridge medicines must be stored at 2–8°C. Freezing them can destroy their effectiveness. Fridge temperatures should be checked and recorded regularly." },
      { question: "A care worker is asked to crush a tablet and hide it in a service user's food without a mental capacity assessment. What should they do?", options: ["Crush it as the person needs the medicine", "Refuse and report the request to their manager immediately", "Ask a colleague to do it instead", "Do it once and document it"], correctIndex: 1, explanation: "Covert medication is only lawful following a formal mental capacity assessment and a Best Interest decision involving the prescriber and pharmacist. Doing it without authorisation is unlawful and a safeguarding concern." },
      { question: "Which statement best describes the 'prompting' role in medication?", options: ["Physically placing a tablet in the service user's mouth", "Reminding the person it is time for their medicine while they self-administer", "Drawing up and giving an injection", "Deciding when PRN pain relief is needed"], correctIndex: 1, explanation: "Prompting means reminding the person that it is time to take their medicine. The person then takes it themselves. Administration — physically giving the medicine — requires additional training and competency assessment." },
    ],
  },

  {
    courseId: 12, title: "The MAR chart and accurate recording", orderIndex: 2,
    content: `## The MAR Chart and Accurate Recording

The Medication Administration Record (MAR) chart is the legal record of every medicine given, refused, or omitted. Inaccurate MAR charts are a leading cause of medication errors and are regularly cited in CQC enforcement actions.

**Regulation 17** — Good Governance. Record keeping is a statutory requirement.

## What the MAR Chart Contains

- Service user's name, date of birth and address
- Each medicine with name, dose, route and frequency
- Scheduled administration times
- Recording codes for each outcome
- Care worker's signature/initials for each entry
- Known allergies

## Recording Codes

| Code | Meaning |
| ✓ or initials | Administered as prescribed |
| R | Refused by service user |
| NH | Not at home |
| U | Unavailable (not in stock) |
| S | Self-administered |

Always sign **after** giving the medicine — never in advance. Use black or blue pen. Draw a single line through errors; write "error", sign and date. Never use correction fluid.

## The 5 Rights Check

Before giving any medicine, check:
1. **Right person** — name and date of birth match the MAR
2. **Right medicine** — label matches the MAR
3. **Right dose** — amount matches the MAR
4. **Right route** — oral, topical, etc.
5. **Right time** — correct administration window`,
    workbook: `## Learner Workbook — The MAR Chart

### Activity 1 — Understanding the MAR Chart

**1.1** List FOUR pieces of information that should appear on every MAR chart.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**1.2** What code do you use on the MAR chart when a service user refuses their medicine, and what else should you do?

Code: _______   Action: __________________________________________

### Activity 2 — Accurate Recording

**2.1** You make a writing error on the MAR chart. What is the correct way to correct it?

__________________________________________
__________________________________________

**2.2** Why must you sign the MAR chart immediately after giving a medicine, not before?

__________________________________________
__________________________________________

### Activity 3 — The 5 Rights

**3.1** Complete the 5 Rights check below.

Right 1: Right __________ (check name and date of birth)
Right 2: Right __________ (label matches MAR)
Right 3: Right __________ (amount matches MAR)
Right 4: Right __________ (oral? topical?)
Right 5: Right __________ (correct time?)

### Reflection

Signing a MAR chart before giving a medicine is falsification of a legal document. Why is this considered so serious?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "When should you sign the MAR chart after giving a medicine?", options: ["Before giving the medicine to save time", "Immediately after giving the medicine", "At the end of the visit", "At the end of your shift"], correctIndex: 1, explanation: "You must sign the MAR chart immediately after giving each medicine — never before. Signing in advance is falsification. Signing later risks errors about which medicines were actually given." },
      { question: "A service user is away from home when you arrive for the medication visit. Which MAR code should you record?", options: ["R (Refused)", "D (Dose omitted)", "NH (Not at home)", "U (Unavailable)"], correctIndex: 2, explanation: "NH (Not at home) is the correct code. You must also document this in the care notes and inform your manager." },
      { question: "What is the correct way to deal with a written error on a MAR chart?", options: ["Use correction fluid to cover the mistake", "Write over it in heavier ink", "Draw a single line through it, write 'error', sign and date", "Remove and restart the page"], correctIndex: 2, explanation: "Correction fluid must never be used on a legal record. A single line through the error, 'error' written beside it, then your signature and date keeps the original visible and maintains document integrity." },
      { question: "You notice a colleague has signed the MAR chart for a medicine they did not give. What should you do?", options: ["Ignore it — not your responsibility", "Add a correction next to their entry", "Report it to your manager immediately", "Ask the colleague to correct it themselves"], correctIndex: 2, explanation: "Falsification of a MAR chart is a serious professional and potentially criminal matter. You have a duty to report this to your manager. Never attempt to alter another person's entry." },
    ],
  },

  {
    courseId: 12, title: "Medication errors and reporting", orderIndex: 3,
    content: `## Medication Errors and Reporting

A medication error is any deviation from the prescriber's instructions that reaches or could reach a service user. What matters most is how errors are identified, reported, and learned from. Concealing an error is always more serious than the error itself.

**Regulation 20** — Duty of Candour. **Regulation 16** — Receiving and Acting on Complaints.

## Types of Medication Error

- **Wrong person** — medicine given to the wrong service user
- **Wrong medicine** — different medicine given (often similar packaging)
- **Wrong dose** — too much or too little
- **Wrong time** — given significantly early, late, or at wrong frequency
- **Wrong route** — given via the wrong method
- **Omission** — prescribed medicine not given without clinical justification
- **Near miss** — caught before reaching the person; must still be reported

## What to Do If an Error Occurs

1. **Assess the person immediately** — check for adverse reactions
2. **Stay with the person** if there is any safety concern
3. **Call your manager immediately** — do not wait until end of shift
4. **Call 999 or 111** if there are signs of medical emergency or clinical advice is needed
5. **Document everything** — what happened, when, who was notified
6. **Complete an incident report** — through your organisation's system

Never give extra medicine, a different medicine, or omit a later dose to "fix" an error without specific clinical advice.

## Duty of Candour

Regulation 20 requires providers to: tell the service user what happened, apologise, explain what is being done to prevent recurrence, and keep a written record. Concealing an error breaches this regulation.`,
    workbook: `## Learner Workbook — Medication Errors and Reporting

### Activity 1 — Identifying Errors

**1.1** List FOUR types of medication error with a brief example of each.

Type 1: __________ Example: __________________________________________
Type 2: __________ Example: __________________________________________
Type 3: __________ Example: __________________________________________
Type 4: __________ Example: __________________________________________

### Activity 2 — Responding to an Error

**2.1** You realise you have just given the wrong medicine to a service user. Number the following actions in the correct order (1 = first):

☐ Contact your manager immediately
☐ Assess the service user for any signs of reaction
☐ Document everything that happened
☐ Stay with the person if there is any concern
☐ Complete an incident report

### Activity 3 — Duty of Candour

**3.1** Under Regulation 20 (Duty of Candour), what are THREE things you must do when a medication error has caused or could cause harm?

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Reflection

What does "near miss" mean, and why is it important to report near misses even when no harm occurred?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "A near miss in medication practice should be:", options: ["Ignored — no harm was done", "Reported only if the service user noticed", "Reported through the incident system just like an actual error", "Kept between colleagues to avoid paperwork"], correctIndex: 2, explanation: "Near misses must be reported — they reveal vulnerabilities that could lead to actual harm. Reporting near misses builds safer systems. CQC expects a culture of open reporting." },
      { question: "What is the first thing you should do after realising you have made a medication error?", options: ["Complete the incident report", "Call the pharmacy", "Assess the service user for any adverse effects", "Inform the family"], correctIndex: 2, explanation: "The service user's immediate safety is always the priority. Assess their condition first, then contact your manager and seek clinical advice. Documentation follows once the person is safe." },
      { question: "Under Regulation 20 (Duty of Candour), a provider who conceals a medication error is:", options: ["Acting within their rights", "In breach of a statutory regulatory requirement", "Following standard practice", "Only liable if permanent harm results"], correctIndex: 1, explanation: "Regulation 20 (Duty of Candour) is a statutory requirement under the Health and Social Care Act 2008 Regulations. Concealing errors that caused or could cause harm is a regulatory breach subject to CQC enforcement." },
      { question: "Which of the following is an 'omission' error?", options: ["Giving medicine 20 minutes early", "Giving a medicine to the wrong person", "Failing to give a prescribed medicine without clinical justification", "Giving double the prescribed dose"], correctIndex: 2, explanation: "An omission occurs when a prescribed medicine is simply not given — without a documented clinical reason. Even unintentional omissions must be recorded (using the correct MAR code) and reported to the manager." },
    ],
  },

  {
    courseId: 12, title: "Medication refusal and person-centred practice", orderIndex: 4,
    content: `## Medication Refusal and Person-Centred Practice

A person with mental capacity has the absolute right to refuse any treatment, including medication. Your role is to support informed decisions — never to coerce. This is both a legal and ethical principle.

**Mental Capacity Act 2005** — s.1 presumption of capacity; right to make unwise decisions.
**CQC KLOE:** R1 (Person-centred care). **NICE:** Shared Decision Making NG197.

## The Right to Refuse

You cannot and must not force, trick, or pressurise a person into taking medication. What you can do:
- Ask open questions to understand why they are refusing
- Provide clear information about the purpose of the medicine
- Offer alternatives (different time, different formulation if available)
- Give time and try again later if appropriate
- Contact your manager

## Common Reasons for Refusal

- **Side effects**: nausea, dizziness — report to manager; GP may be able to review
- **Difficulty swallowing**: ask about alternative formulations (liquid, patch, dispersible)
- **Forgetting**: blister packs or medication reminders may help
- **Personal beliefs**: explore respectfully without judgement
- **Feeling unwell**: the person may need clinical review first

## Capacity Concerns and Refusal

If you have concerns that a person may lack capacity to decide about their medication:
1. Report to your manager
2. A formal capacity assessment must be undertaken by an authorised person
3. A Best Interest decision must be made — involving the MDT, family, and possibly an IMCA
4. Any action must be the least restrictive option

## Documentation

Every refusal must be recorded: date, time, medicine refused, person's own words, reason given, action taken, who was informed.`,
    workbook: `## Learner Workbook — Medication Refusal

### Activity 1 — Rights and Responsibilities

**1.1** Under which legislation does an adult with mental capacity have the right to refuse medication?

__________________________________________

**1.2** List THREE appropriate actions when a service user refuses their medicine.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 2 — Exploring Refusal

**2.1** A service user tells you they feel sick every time they take their morning tablet and they don't want it anymore. What would you do?

__________________________________________
__________________________________________

### Activity 3 — Documentation

**3.1** List FIVE things you must record when a service user refuses their medicine.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

### Reflection

How does respecting a service user's right to refuse medication reflect the principles of person-centred care?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "A service user with full mental capacity refuses their blood pressure medicine. What should you do?", options: ["Add it to their tea without telling them", "Respect their refusal, document it and inform your manager", "Tell them you will call their GP if they do not take it", "Give a reduced dose and record it as given"], correctIndex: 1, explanation: "An adult with mental capacity has the absolute right to refuse treatment. Respect the refusal, document it clearly using the person's own words, and inform your manager." },
      { question: "Covert medication — giving medicine hidden in food — is lawful only when:", options: ["The service user has dementia", "A family member has given permission", "A formal capacity assessment and Best Interest decision authorise it", "The GP has recommended it verbally"], correctIndex: 2, explanation: "Covert medication is only ever lawful following a full mental capacity assessment and a properly documented Best Interest decision involving the prescriber, pharmacist and family. Family permission alone is not sufficient." },
      { question: "A service user who normally takes their medication willingly starts refusing consistently and appears confused. What is the priority action?", options: ["Continue to respect the refusal without further action", "Report to your manager so a mental capacity assessment can be considered", "Assume they lack capacity and give the medicine anyway", "Contact the pharmacy to discuss alternatives"], correctIndex: 1, explanation: "A change in behaviour pattern may indicate a change in mental capacity or health status. Report to your manager so a proper assessment can be arranged. Never assume lack of capacity and administer medicine without following the legal process." },
      { question: "Every instance of medication refusal must be documented. Which of the following should NOT be in the refusal record?", options: ["The time and date of refusal", "Your own interpretation of why the person 'really' refused", "The person's exact words as they said them", "What action you took in response"], correctIndex: 1, explanation: "Documentation must be factual and objective. Recording your personal interpretation or assumptions about why someone refused is inappropriate. Use the person's exact words, factual observations, and objective descriptions of what occurred." },
    ],
  },

  // ══ COURSE 13: Safeguarding Adults ════════════════════════════════════════

  {
    courseId: 13, title: "Types of abuse and neglect", orderIndex: 1,
    content: `## Types of Abuse and Neglect

Safeguarding means protecting adults with care and support needs from abuse and neglect. The Care Act 2014 (s.42) places a legal duty on local authorities to investigate when abuse or neglect of an adult at risk is suspected.

**CQC KLOE:** S1 (How are people protected from abuse and avoidable harm?).

## The 10 Categories of Abuse (Care Act 2014)

1. **Physical** — hitting, pushing, restraint, force-feeding
2. **Psychological** — threats, humiliation, isolation, controlling behaviour
3. **Financial/material** — theft, fraud, misuse of money or power of attorney
4. **Sexual** — assault, sexual activity without consent
5. **Neglect and acts of omission** — failing to provide food, medication, warmth, personal care
6. **Discriminatory** — abuse based on race, religion, gender, disability, sexual orientation
7. **Organisational/institutional** — rigid routines, lack of choice, enforced medication as a system
8. **Domestic abuse** — abuse by a partner or family member; includes coercive control (Domestic Abuse Act 2021)
9. **Modern slavery** — trafficking, forced labour; look for signs of control and fear
10. **Self-neglect** — refusing care in ways that threaten health; includes hoarding

## Who Can Be an Abuser?

Anyone: paid carers, family members, partners, neighbours, friends. Most abuse is perpetrated by someone known and trusted by the victim.

## Risk Factors

Isolation, cognitive impairment, dependency on the abuser, communication difficulties, recent bereavement, and lack of social connections all increase vulnerability.`,
    workbook: `## Learner Workbook — Types of Abuse and Neglect

### Activity 1 — Identifying Abuse

**1.1** Match each scenario to the correct type of abuse.

| Scenario | Type of abuse |
| A carer calls a service user "stupid" and "a burden" daily | |
| A relative regularly takes money from the person's purse | |
| A person is left in wet clothing for hours between visits | |
| A person is prevented from seeing friends by their partner | |

(Options: Financial abuse / Psychological abuse / Neglect / Domestic abuse)

**1.2** Give ONE example of institutional abuse in a home care setting.

__________________________________________

### Activity 2 — Risk Factors

**2.1** List THREE factors that increase a person's vulnerability to abuse.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 3 — Reflection

**3.1** Why is it important to understand that family members can be perpetrators of abuse?

__________________________________________
__________________________________________

### Reflection

Self-neglect is included in the Care Act 2014 definitions. What should you do if a service user with mental capacity refuses all care support?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Under the Care Act 2014, how many categories of abuse are defined?", options: ["5", "7", "10", "12"], correctIndex: 2, explanation: "The Care Act 2014 defines 10 categories: physical, psychological, financial/material, sexual, neglect, discriminatory, organisational, domestic abuse, modern slavery, and self-neglect." },
      { question: "Which of the following is an example of neglect?", options: ["Shouting at a service user", "Leaving a person in wet clothing between visits", "Taking money from a service user's purse", "Making someone watch programmes they dislike"], correctIndex: 1, explanation: "Neglect includes failing to provide adequate personal care, leaving a person in soiled clothing, not providing food or medication, and ignoring calls for help." },
      { question: "A person with capacity refuses all care and is living in dangerous conditions. This is most accurately described as:", options: ["Not a safeguarding concern because they have capacity", "Self-neglect — a category under Care Act 2014 that must still be reported", "Institutional abuse by the care organisation", "Domestic abuse"], correctIndex: 1, explanation: "Self-neglect is included in the 10 Care Act 2014 categories. While a person with capacity has the right to make their own decisions, you must still report concerns to your manager and document them. The situation should be monitored and appropriate support offered." },
      { question: "Modern slavery in a care setting might be indicated by which of the following signs?", options: ["A person who prefers to stay at home", "A person who appears controlled, does not speak freely, and seems fearful", "A person who refuses care from certain workers", "A person who does not answer the door"], correctIndex: 1, explanation: "Signs of modern slavery include: the person appearing controlled by another person, not being allowed to speak for themselves, appearing fearful, malnourished or poorly clothed, having few or no personal possessions, or not knowing their address. Report these concerns to your manager immediately." },
    ],
  },

  {
    courseId: 13, title: "Recognising and reporting safeguarding concerns", orderIndex: 2,
    content: `## Recognising and Reporting Safeguarding Concerns

Recognising abuse requires professional curiosity — staying alert and not accepting everything at face value. Reporting it correctly protects the person and fulfils your legal duty.

**CQC KLOE:** S1. **Care Act 2014 s.42.** Public Interest Disclosure Act 1998 (whistleblowing protection).

## Signs to Watch For

**Physical**: unexplained bruising especially in unusual places (back, inner arms, torso), burns, injuries inconsistent with explanation, poor nutrition or hygiene.

**Behavioural**: withdrawal, fear of certain people, flinching when touched, sudden mood changes, reluctance to speak in someone's presence.

**Financial**: unpaid bills despite adequate income, missing cash, talk of financial pressure, changes to will or power of attorney.

**Environmental**: cold home, empty food cupboards, unopened medication, extended periods alone.

## Professional Curiosity

Ask gently when something seems wrong:
- "I notice a bruise on your arm — can you tell me how that happened?"
- "You seem quieter than usual — is there anything worrying you?"

Document your observations factually. Trust your instincts — if something does not feel right, report it.

## Your Reporting Responsibilities

1. **Ensure safety** — call 999 if there is immediate danger
2. **Listen without promising confidentiality** — say: "I need to share this with my manager to keep you safe"
3. **Do not investigate** — do not confront the alleged abuser
4. **Report to your manager immediately**
5. **Document factually** — using the person's exact words, objective observations
6. **Escalate if necessary** — if your manager dismisses a genuine concern, report to the local authority safeguarding team or CQC directly

## Whistleblowing

The Public Interest Disclosure Act 1998 protects you from retaliation when raising genuine safeguarding concerns. You must never be penalised for reporting legitimate concerns in good faith.`,
    workbook: `## Learner Workbook — Recognising and Reporting

### Activity 1 — Signs of Abuse

**1.1** List FOUR signs you might observe during a home care visit that could indicate abuse.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 2 — Responding to a Disclosure

**2.1** A service user begins crying and tells you their son has been hitting them. Write what you would say in response.

__________________________________________
__________________________________________

**2.2** The service user asks you to promise not to tell anyone. What would you say?

__________________________________________
__________________________________________

### Activity 3 — Reporting Process

**3.1** List your reporting responsibilities in the correct order when you suspect abuse.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Reflection

Why must you never investigate a safeguarding concern yourself, and what could go wrong if you did?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "When receiving a disclosure of abuse, which response is most appropriate?", options: ["Ask why they didn't report it sooner", "Promise to keep it between you", "Listen calmly, acknowledge, and explain you will need to tell your manager", "Confront the alleged abuser immediately"], correctIndex: 2, explanation: "When receiving a disclosure, listen calmly, acknowledge the courage it took to tell you, and be honest that you will need to share with your manager. Never promise confidentiality you cannot keep, and never confront the alleged abuser." },
      { question: "You report a safeguarding concern to your manager, who dismisses it and says not to mention it again. What should you do?", options: ["Accept their decision", "Report to the local authority safeguarding team or CQC directly", "Wait to see if it gets worse", "Confront the manager publicly"], correctIndex: 1, explanation: "If your manager dismisses a genuine concern, you have a duty to escalate. You can report directly to the local authority safeguarding adults team or CQC. Whistleblowing protections under the Public Interest Disclosure Act 1998 apply." },
      { question: "Bruising in which area of the body is most likely to indicate abuse rather than accidental injury?", options: ["Shins and knees", "Elbows", "Inner arms and torso", "Forehead"], correctIndex: 2, explanation: "Accidental bruising typically occurs on bony prominences like shins, knees, elbows and forehead. Bruising on the buttocks, back, inner arms or torso is less consistent with accidental injury and should raise safeguarding concerns, especially if the explanation does not match." },
      { question: "Under Section 42 of the Care Act 2014, what must a local authority do when it suspects an adult at risk is being abused?", options: ["Remove the person to a care home immediately", "Make or cause to be made enquiries into the matter", "Contact the police who take over entirely", "Only act if the person requests it"], correctIndex: 1, explanation: "Section 42 of the Care Act 2014 places a statutory duty on local authorities to make enquiries when there are reasonable grounds to suspect abuse or neglect of an adult at risk with care and support needs." },
    ],
  },

  {
    courseId: 13, title: "Mental Capacity Act and safeguarding", orderIndex: 3,
    content: `## Mental Capacity Act 2005 and Safeguarding

The Mental Capacity Act 2005 (MCA) and safeguarding work together to protect adults' rights and safety. Understanding both is essential — they can sometimes appear to conflict.

**Mental Capacity Act 2005.** Care Act 2014. Human Rights Act 1998.

## The 5 Principles of the MCA 2005

1. **Presume capacity** — every adult is assumed to have capacity unless assessed otherwise
2. **Support decision-making** — take all practical steps to help before concluding someone lacks capacity
3. **Right to make unwise decisions** — a person with capacity can make decisions others disagree with
4. **Best interests** — any decision made for someone lacking capacity must be in their best interests
5. **Least restrictive** — the least restrictive alternative must be chosen

## The Two-Stage Capacity Test

**Stage 1**: Is there an impairment or disturbance in the functioning of the mind or brain?
**Stage 2**: Does this mean the person cannot understand, retain, use or weigh the information, or communicate their decision?

Only if BOTH stages apply does the person lack capacity for that specific decision at that time.

## Capacity and Safeguarding

A person with capacity has the right to stay in an abusive situation if that is their choice. However:
- Your duty to report does not disappear
- Document concerns thoroughly
- Ensure the person knows what support is available
- Continue to monitor
- Make sure your manager and the safeguarding team are aware

## Lasting Power of Attorney (LPA)

LPA attorneys can misuse their power. Signs: denying the person access to their own money, overriding clear preferences, or the person expressing fear of their attorney. Report as financial/psychological abuse.`,
    workbook: `## Learner Workbook — Mental Capacity Act and Safeguarding

### Activity 1 — The 5 Principles

**1.1** Fill in the missing MCA 2005 principles.

1. __________ capacity (assume adults have it)
2. Support __________ (help before concluding lack of capacity)
3. Right to make __________ decisions
4. Any decision must be in __________ interests
5. Choose the __________ restrictive option

### Activity 2 — The Capacity Test

**2.1** Describe the two stages of the mental capacity test in your own words.

Stage 1: __________________________________________
Stage 2: __________________________________________

### Activity 3 — Capacity and Safeguarding in Practice

**3.1** A service user tells you they know their partner hits them sometimes but they do not want anyone to do anything. They appear to have full mental capacity. What are your responsibilities?

__________________________________________
__________________________________________
__________________________________________

### Reflection

How can the MCA and safeguarding obligations sometimes appear to conflict, and how should you navigate this?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Under the Mental Capacity Act 2005, who is presumed to have mental capacity?", options: ["Only people without a diagnosed mental health condition", "Every adult, unless assessed as lacking capacity for a specific decision", "Only people who can communicate verbally", "Only people under 80"], correctIndex: 1, explanation: "Principle 1 of the MCA 2005 states that every adult (aged 16+) must be presumed to have capacity unless it is established otherwise through the two-stage test. Capacity is decision-specific and time-specific." },
      { question: "A person with dementia consistently refuses a bath. Does dementia automatically mean they lack capacity to make this decision?", options: ["Yes — any dementia means they lack capacity", "No — capacity is assessed for each specific decision at the time it needs to be made", "Yes — anyone in receipt of social care lacks capacity", "Only if a GP confirms it in writing"], correctIndex: 1, explanation: "Having dementia does not automatically mean a person lacks capacity. Capacity is assessed for each decision at the time it needs to be made. A person with dementia may have capacity for simple familiar decisions while lacking it for complex ones." },
      { question: "A person with full mental capacity refuses to accept care despite clear signs of self-neglect. What should you do?", options: ["Remove them from the home for their own safety", "Respect their decision, document concerns, ensure they know what support is available, report to manager", "Stop visiting as they are making their own choice", "Ask family to override the decision"], correctIndex: 1, explanation: "A person with capacity has the right to refuse care. You cannot force intervention. However, document concerns, ensure the person is aware of support available, and keep your manager informed for monitoring purposes." },
      { question: "An LPA attorney does not allow the service user any access to their own bank account and overrides all their preferences. This should be reported as:", options: ["A routine family matter", "Potential financial and psychological abuse using the LPA", "Standard attorney practice", "Only a concern if the person has complained formally"], correctIndex: 1, explanation: "LPA attorneys must act in the donor's best interests and must allow the donor to participate in decisions to the extent they are able. Denying access to money and overriding preferences are indicators of financial and psychological abuse that must be reported." },
    ],
  },

  {
    courseId: 13, title: "Professional boundaries and safeguarding culture", orderIndex: 4,
    content: `## Professional Boundaries and Safeguarding Culture

A strong safeguarding culture — where staff feel safe to raise concerns — is the most effective defence against abuse. Professional boundaries protect both service users and care workers.

**CQC KLOE:** W3 (Is there a culture of openness, honesty and learning?), S1.

## Professional Boundaries

Professional boundaries define the appropriate limits of the care worker–service user relationship. Crossing them — intentionally or accidentally — creates risk.

**Examples of boundary violations:**
- Sharing personal contact details with service users
- Accepting gifts of significant value
- Borrowing money from service users
- Forming romantic or sexual relationships with service users or families
- Discussing other service users' personal information
- Providing care outside your employment agreement

**Why boundaries matter:** they protect the service user from exploitation and the care worker from allegations.

## Positive Safeguarding Culture

A safe organisation:
- Has clear safeguarding policies and procedures (all staff trained)
- Encourages staff to raise concerns without fear of reprisal
- Investigates concerns thoroughly and proportionately
- Learns from safeguarding incidents and near misses
- Holds regular supervision where concerns can be discussed
- Takes proportionate action against confirmed misconduct

## When Concerns Are About a Colleague

If you suspect a colleague is abusing a service user:
1. Do not confront the colleague
2. Report to your manager immediately (or the safeguarding lead)
3. If the concern involves management, report to the local authority or CQC
4. Document what you observed

## The Disclosure and Barring Service (DBS)

Employers must check all staff against the DBS. Care workers barred from working with adults (on the Adults Barred List) must not be employed in regulated activity. Employers have a legal duty to refer to the DBS any person who has harmed or placed at risk a vulnerable adult.`,
    workbook: `## Learner Workbook — Professional Boundaries and Safeguarding Culture

### Activity 1 — Professional Boundaries

**1.1** List FOUR examples of professional boundary violations in home care.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**1.2** A service user asks for your personal mobile number so they can call you directly. What do you do?

__________________________________________
__________________________________________

### Activity 2 — Safeguarding Culture

**2.1** List THREE features of a positive safeguarding culture in a care organisation.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 3 — Reporting a Colleague

**3.1** You witness a colleague speaking very cruelly to a service user, calling them names. What are your responsibilities?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Why is a culture where staff feel safe to raise concerns the most important factor in preventing abuse?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "A service user gives you a birthday card with £50 inside 'as a thank you'. What should you do?", options: ["Accept it — it would be rude to refuse", "Accept it privately so as not to embarrass them", "Decline politely, explain your organisation's gifts policy, and report it to your manager", "Accept it and give half to charity"], correctIndex: 2, explanation: "Accepting gifts of significant value is a professional boundary violation. Decline politely, refer to your organisation's gifts and gratuities policy, and report it to your manager. Small symbolic gifts (a piece of cake, a thank-you card) may be acceptable depending on policy." },
      { question: "What is the purpose of the Disclosure and Barring Service (DBS) in social care?", options: ["To provide training certificates for care workers", "To check individuals' criminal records and barred lists before employing them in regulated activity", "To inspect care organisations on behalf of CQC", "To register care workers nationally"], correctIndex: 1, explanation: "The DBS checks allow employers to identify people who are unsuitable to work with vulnerable adults. The Adults Barred List contains people legally barred from working in regulated activity with adults. Employers must carry out enhanced DBS checks for all care workers." },
      { question: "You suspect a colleague is regularly rough with service users during personal care. What should you do?", options: ["Speak to the colleague directly before reporting", "Report your concerns to your manager or the safeguarding lead without confronting the colleague", "Watch for more evidence before doing anything", "Tell other colleagues what you have seen"], correctIndex: 1, explanation: "Do not confront the colleague — this may make things worse and could compromise any investigation. Report your concerns to your manager or safeguarding lead immediately, and document what you observed factually. If the concern involves your manager, report to the safeguarding lead or local authority directly." },
      { question: "An organisation has a strong safeguarding culture when:", options: ["Managers handle concerns themselves without involving external authorities", "Staff are afraid to raise concerns in case they lose their jobs", "All staff are trained, concerns are encouraged, and learning from incidents is embedded", "Only management are responsible for safeguarding"], correctIndex: 2, explanation: "A strong safeguarding culture means: clear policies and training for all staff, a genuine 'open door' for reporting concerns, thorough and fair investigations, learning from incidents, and management that models transparency and accountability. CQC assesses organisational culture as part of the Well-Led domain." },
    ],
  },

  // ══ COURSE 14: Infection Prevention & Control ══════════════════════════════

  {
    courseId: 14, title: "Chain of infection and standard precautions", orderIndex: 1,
    content: `## Chain of Infection and Standard Precautions

Infection prevention and control (IPC) protects service users and staff from healthcare-associated infections. Understanding how infection spreads — and how to break the chain — is the foundation of all IPC practice.

**CQC KLOE:** S2. **Health and Social Care Act 2008** — Code of Practice on Infection Prevention. **UKHSA** — National Infection Prevention and Control Manual (NIPCM).

## The Chain of Infection — 6 Links

1. **Infectious agent** — the pathogen (bacteria, virus, fungus). Examples: MRSA, norovirus, COVID-19, C. difficile
2. **Reservoir** — where it lives: a person, surface, water, or equipment
3. **Portal of exit** — how it leaves: coughing, blood, urine, faeces, skin
4. **Mode of transmission** — how it travels: droplets, airborne, contact, vehicle (contaminated food/water)
5. **Portal of entry** — how it enters: respiratory tract, broken skin, mucous membranes
6. **Susceptible host** — someone who can be infected: elderly, immunocompromised, malnourished

**Breaking any link breaks the chain of infection.**

## Standard Precautions

Applied with EVERY service user at EVERY visit — assume all blood, body fluids, non-intact skin, and mucous membranes are potentially infectious:
- **Hand hygiene** — single most important IPC measure
- **PPE** — gloves and apron for body fluid activities; mask where indicated
- **Safe sharps disposal** — sharps bin immediately after use
- **Clean environment** — regular cleaning and decontamination
- **Respiratory hygiene** — cover coughs and sneezes

## WHO 5 Moments for Hand Hygiene

1. Before touching the service user
2. Before a clean/aseptic procedure
3. After body fluid exposure risk
4. After touching the service user
5. After touching the person's surroundings`,
    workbook: `## Learner Workbook — Chain of Infection and Standard Precautions

### Activity 1 — The Chain of Infection

**1.1** Fill in the six links of the chain of infection.

1. Infectious __________ (the pathogen)
2. __________ (where it lives)
3. Portal of __________ (how it leaves)
4. Mode of __________ (how it travels)
5. Portal of __________ (how it enters)
6. Susceptible __________ (someone who can be infected)

**1.2** Which link does hand hygiene primarily break?

__________________________________________

### Activity 2 — Standard Precautions

**2.1** List FOUR activities during a home care visit where you should use standard precautions.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 3 — WHO 5 Moments

**3.1** During a personal care visit, name THREE moments when you should perform hand hygiene.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Reflection

Why is it important to apply standard precautions with every service user, not just those with a known infection?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Standard precautions should be applied:", options: ["Only when a person is known to have MRSA", "With every service user at every visit", "Only during personal care tasks", "Only when PPE is available"], correctIndex: 1, explanation: "Standard precautions are universal — applied with every service user at every interaction — because many pathogens are present without symptoms. Assuming all body fluids are potentially infectious is the safe default." },
      { question: "Which link in the chain of infection does correct hand hygiene primarily break?", options: ["The infectious agent", "Mode of transmission", "Susceptible host", "Reservoir"], correctIndex: 1, explanation: "Hand hygiene primarily breaks the mode of transmission link — it prevents pathogens from being carried from one surface or person to another on contaminated hands." },
      { question: "What is the single most important IPC measure?", options: ["Wearing gloves for all tasks", "Hand hygiene", "Wearing a mask at all times", "Isolating infected service users"], correctIndex: 1, explanation: "Hand hygiene is universally recognised as the single most important IPC measure. WHO, UKHSA, and all UK infection control guidance identify correct hand hygiene at the right moments as the most effective way to break the chain of infection." },
      { question: "The WHO identifies 5 Moments for Hand Hygiene. Which moment applies after helping a service user with personal care?", options: ["Moment 1 — Before touching", "Moment 2 — Before a clean procedure", "Moment 3 — After body fluid exposure risk", "Moment 5 — After touching surroundings"], correctIndex: 2, explanation: "Moment 3 applies after any contact with blood, urine, faeces, or other body fluids — including personal care. Hand hygiene immediately after this contact prevents self-contamination and transfer to other surfaces or people." },
    ],
  },

  {
    courseId: 14, title: "Hand hygiene and PPE", orderIndex: 2,
    content: `## Hand Hygiene and PPE

Correct hand hygiene technique and proper use of PPE are the two most practical tools you have to prevent infection. Both are only effective when done correctly and at the right times.

**UKHSA NIPCM; WHO Guidelines on Hand Hygiene; PPE at Work Regulations 1992 (amended 2022).**

## Hand Hygiene — When to Use What

**Soap and water required when:**
- Hands are visibly soiled or contaminated
- After caring for a person with norovirus or C. difficile (alcohol gel is ineffective against these)
- After using the toilet; before preparing food

**Alcohol gel suitable when:**
- Hands are visibly clean
- The above exceptions do not apply
- (Note: effective against bacteria and most viruses but NOT norovirus or C. difficile spores)

## WHO 6-Step Technique

Step 1: Palms together, rub
Step 2: Back of each hand with interlaced fingers
Step 3: Palms together, fingers interlaced
Step 4: Backs of fingers to opposing palms (interlocked)
Step 5: Rotationally rub each thumb in opposite palm
Step 6: Rotationally rub fingertips in palm

**Time**: 20–30 seconds for gel; 40–60 seconds for soap and water. Dry thoroughly.

## PPE — Donning (Put On) Order

1. Apron → 2. Mask (if required) → 3. Eye protection (if required) → 4. Gloves

## PPE — Doffing (Remove) Order

1. **Gloves** — peel off from wrist inside out; do not touch outside
2. **Apron** — tear from neck forward; do not touch outside
3. **Eye protection** — remove by arms/strap
4. **Mask** — remove by ear loops; do not touch front
5. **Hand hygiene** after each item

**Change gloves** between tasks and between service users. Gloves do NOT replace hand hygiene.`,
    workbook: `## Learner Workbook — Hand Hygiene and PPE

### Activity 1 — Soap vs Gel

**1.1** In which THREE situations should you use soap and water rather than alcohol gel?

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 2 — PPE Order

**2.1** Write the correct order for putting on PPE.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**2.2** Write the correct order for removing PPE (most contaminated first).

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 3 — Common Mistakes

**3.1** List THREE common mistakes people make during handwashing.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Reflection

Why is removing PPE in the correct order just as important as wearing it correctly?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "You have just cared for a service user with C. difficile. What must you use for hand hygiene?", options: ["Alcohol gel only", "Alcohol gel followed by soap and water", "Soap and water only", "Alcohol wipes"], correctIndex: 2, explanation: "Alcohol gel is ineffective against C. difficile spores. Soap and water must be used. The mechanical action of washing and rinsing physically removes spores from the skin." },
      { question: "In which order should PPE be removed to minimise cross-contamination?", options: ["Mask, gloves, apron, eye protection", "Gloves, apron, eye protection, mask", "Apron, gloves, mask, eye protection", "Eye protection, mask, apron, gloves"], correctIndex: 1, explanation: "Remove most-contaminated first: gloves, apron, eye protection, then mask (close to face so last). Hand hygiene after removing gloves and after removing mask." },
      { question: "Disposable gloves should be changed:", options: ["Only when visibly torn", "At the end of the shift", "Between tasks and between each service user", "Only if the person asks"], correctIndex: 2, explanation: "Single-use gloves must be changed between tasks (e.g. after personal care, before preparing food) and between service users. Reusing gloves transfers bacteria from one surface or person to another." },
      { question: "Why is thorough drying of hands after washing important?", options: ["Bacteria die immediately on dry skin", "Wet hands transfer micro-organisms more easily than dry hands", "Drying is only important for appearance", "Wet hands cause skin cracking only"], correctIndex: 1, explanation: "Wet hands transfer bacteria more effectively than dry hands. Moisture acts as a vehicle for micro-organisms. Thorough drying — ideally with paper towels — is an essential part of the hand hygiene process." },
    ],
  },

  {
    courseId: 14, title: "Managing and reporting infections", orderIndex: 3,
    content: `## Managing and Reporting Infections

In home care, infections can spread rapidly through service users, staff and households. Recognising early signs, implementing controls, and reporting promptly limits harm.

**Health Protection (Notification) Regulations 2010. UKHSA guidance on managing outbreaks.**

## Common Infections in Home Care

**Norovirus**: Sudden vomiting and diarrhoea; highly contagious; alcohol gel INEFFECTIVE; use chlorine-based disinfectant (10,000 ppm for vomit). Staff must not work during symptoms and for 48 hours after last symptom.

**C. difficile**: Spore-forming; linked to antibiotic use; soap and water only; chlorine-based cleaning.

**MRSA**: Skin and wound colonisation; standard precautions are sufficient in community settings; follow care plan.

**Respiratory infections (influenza, COVID-19)**: Follow current UKHSA guidance and your employer's policy. Annual flu vaccination strongly recommended for all care workers.

## Recognising an Outbreak

An outbreak = 2 or more linked cases of the same infection. Signs: multiple service users with same symptoms, colleagues reporting illness.

Report any suspected outbreak to your manager immediately. Do not wait.

## Your Reporting Responsibilities

- **To your manager**: immediately, with symptoms, onset date, and people affected
- **To the GP**: inform the service user's GP
- **To CQC**: providers must notify CQC of outbreaks (Regulation 18 — Notification of Incidents)
- **To UKHSA**: notifiable diseases must be reported by a registered medical practitioner — your manager coordinates this

## Outbreak Control Measures

- See affected service users last on your rota
- Enhanced PPE (mask throughout)
- Increase cleaning and disinfection
- Implement cohort nursing where possible`,
    workbook: `## Learner Workbook — Managing and Reporting Infections

### Activity 1 — Common Infections

**1.1** Complete the table for two common infections.

| Infection | Key symptoms | Alcohol gel effective? | Key control measure |
| Norovirus | | | |
| C. difficile | | | |

### Activity 2 — Outbreak Recognition

**2.1** You have visited four service users this week, all with the same vomiting and diarrhoea starting on the same day. What should you do?

__________________________________________
__________________________________________
__________________________________________

**2.2** How soon after symptoms resolve should a staff member with norovirus return to work?

__________________________________________

### Activity 3 — Reporting

**3.1** To whom must you report a suspected outbreak, and what information do you need to provide?

__________________________________________
__________________________________________

### Reflection

Why is annual flu vaccination important for care workers, and how does it protect the people they support?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "A care worker has had norovirus. When can they return to work?", options: ["As soon as they feel better", "After 24 hours without symptoms", "48 hours after the last episode of vomiting or diarrhoea", "After a negative COVID test"], correctIndex: 2, explanation: "UKHSA guidance states care workers with norovirus must not work for at least 48 hours after the last episode of vomiting or diarrhoea. Returning earlier risks spreading the highly contagious infection to vulnerable service users." },
      { question: "Why must chlorine-based disinfectant be used to clean up norovirus vomit rather than standard cleaning products?", options: ["Chlorine removes the smell more effectively", "Norovirus is resistant to many standard disinfectants; chlorine at sufficient concentration is required", "Standard products are too expensive", "No special product is needed for vomit"], correctIndex: 1, explanation: "Norovirus is highly resistant to many standard cleaning products. Chlorine-based disinfectant (bleach) at 10,000 ppm concentration for vomit spills is required to inactivate the virus. Follow your employer's cleaning policy." },
      { question: "Under which regulation must CQC be notified of an infection outbreak in a registered care service?", options: ["Regulation 9 — Person-centred care", "Regulation 12 — Safe care", "Regulation 18 — Notification of incidents", "Regulation 20 — Duty of Candour"], correctIndex: 2, explanation: "Regulation 18 of the Health and Social Care Act 2008 (Regulated Activities) Regulations 2014 requires providers to notify CQC of certain incidents, including outbreaks of notifiable infections." },
      { question: "MRSA is found on a service user's skin. What additional precautions are required in a community home care setting?", options: ["Full aerosol precautions and gown", "Standard precautions are sufficient — follow the care plan", "Refuse to visit until MRSA is treated", "Visiting gloves and full isolation gowning"], correctIndex: 1, explanation: "In community settings, MRSA colonisation of skin does not require additional precautions beyond standard precautions (gloves and apron for personal care). Full isolation is a hospital practice. Always follow the individual's care plan." },
    ],
  },

  {
    courseId: 14, title: "Cleaning, decontamination and clinical waste", orderIndex: 4,
    content: `## Cleaning, Decontamination and Clinical Waste

A clean environment breaks the chain of infection. In a service user's home, you are responsible for maintaining appropriate hygiene standards. Safe clinical waste disposal prevents environmental contamination and protects the public.

**Health and Social Care Act 2008 — Code of Practice on Infection. Environmental Protection Act 1990 (waste management). UKHSA NIPCM.**

## Levels of Decontamination

- **Cleaning**: physical removal of visible dirt and organic matter. Reduces microbial load but does not sterilise. First step before disinfection.
- **Disinfection**: reduces micro-organisms to a safe level. Not all disinfectants work against all pathogens (e.g. alcohol does not kill C. difficile spores).
- **Sterilisation**: eliminates all micro-organisms. Relevant for reusable medical equipment. Generally performed in clinical settings.

## Cleaning in the Home Care Setting

Always clean with detergent and water first, then disinfect if required. Key areas:
- Surfaces touched during personal care (commode, bathing equipment)
- Spillages of body fluids — clean with disposable cloth; discard; disinfect with appropriate solution
- Equipment shared between service users (hoists, slide sheets) — clean and disinfect between uses

Follow the colour-coded cloth system if your employer provides one (e.g. red for toilet areas, blue for general surfaces).

## Clinical Waste Disposal

| Waste type | Container |
| Contaminated PPE (gloves, aprons) | Yellow-lidded waste bag |
| Sharps (needles, lancets) | Approved yellow sharps bin |
| Domestic non-clinical waste | Black bag |
| Medicines for disposal | Return to pharmacy |

**Sharps rules**: never re-cap a needle; dispose immediately after use; fill sharps bin to no more than two-thirds full. If you sustain a needle-stick injury, follow your organisation's needle-stick injury policy immediately.`,
    workbook: `## Learner Workbook — Cleaning, Decontamination and Clinical Waste

### Activity 1 — Levels of Decontamination

**1.1** What is the difference between cleaning and disinfection?

Cleaning: __________________________________________
Disinfection: __________________________________________

**1.2** Why must cleaning always come before disinfection?

__________________________________________

### Activity 2 — Cleaning in Practice

**2.1** A service user has had a bout of diarrhoea and there is a spillage on the floor. Walk through your cleaning procedure.

Step 1: __________________________________________
Step 2: __________________________________________
Step 3: __________________________________________

### Activity 3 — Clinical Waste

**3.1** Which container should be used for each item?

Used gloves (contaminated with body fluid): __________________________________________
A used lancet from blood glucose testing: __________________________________________
Unused expired paracetamol tablets: __________________________________________

**3.2** At what fill level should a sharps bin be sealed?

__________________________________________

### Reflection

Why is it important to never place sharps in a bag, even a clinical waste bag?

__________________________________________`,
    lessonQuestions: [
      { question: "What must always be done BEFORE applying a disinfectant to a contaminated surface?", options: ["Apply the disinfectant first, then clean", "Clean with detergent and water to remove organic matter", "Spray with alcohol and leave to dry", "Nothing — disinfectant alone is sufficient"], correctIndex: 1, explanation: "Cleaning with detergent and water first removes organic matter (blood, faeces, soil) that would inactivate the disinfectant. Applying disinfectant to a dirty surface is much less effective. Clean first, then disinfect." },
      { question: "Where should expired medication be disposed of?", options: ["Flushed down the toilet", "Placed in the household dustbin", "Returned to the pharmacy for safe disposal", "Placed in the clinical waste bag"], correctIndex: 2, explanation: "Medications must be returned to a pharmacy for safe disposal. Flushing medicines into the water system or placing them in household waste risks environmental contamination and accidental access." },
      { question: "A sharps bin should be sealed and replaced when:", options: ["It is completely full", "It is one-quarter full", "It is no more than two-thirds full", "At the end of each week regardless of fill level"], correctIndex: 2, explanation: "Sharps bins must never be overfilled. Two-thirds full is the maximum fill level — beyond this, retrieving the container or attempting to dispose of the bin becomes hazardous. Seal and replace at two-thirds capacity." },
      { question: "You sustain a needle-stick injury while helping a service user who uses insulin. What should you do immediately?", options: ["Continue the visit and clean the wound at the end", "Follow your organisation's needle-stick injury policy immediately — do not delay", "Monitor for 24 hours to see if symptoms develop before reporting", "Tell your colleague at the next visit"], correctIndex: 1, explanation: "Needle-stick injuries require immediate action: wash the wound under running water; do not suck the wound; report to your manager immediately; follow your organisation's needle-stick injury policy, which will involve blood tests and potentially post-exposure prophylaxis (PEP). Delays reduce the effectiveness of preventive treatment." },
    ],
  },

  // ══ COURSE 15: First Aid & Emergency Response ══════════════════════════════

  {
    courseId: 15, title: "Recognising medical emergencies", orderIndex: 1,
    content: `## Recognising Medical Emergencies

In home care, you may be the first person to identify a serious deterioration. Knowing when and how to call 999 — and what to tell the operator — can save a life.

**CQC KLOE:** S3, E3. **Resuscitation Council UK guidelines.**

## When to Call 999 Immediately

- Unconscious or unresponsive
- Not breathing normally (or only gasping)
- Severe chest pain (especially with sweating, nausea, jaw or arm pain)
- Suspected stroke — FAST signs (see below)
- First-ever seizure or seizure lasting more than 5 minutes
- Severe allergic reaction (anaphylaxis)
- Uncontrolled severe bleeding
- Suspected overdose

**When in doubt — call 999.** Never drive a service user in a medical emergency.

## FAST — Recognising Stroke

**F — Face**: drooping or asymmetry; can they smile?
**A — Arms**: can they raise both arms and keep them there?
**S — Speech**: slurred, confused or absent?
**T — Time**: call 999 immediately. Note the time symptoms started.

Also call 999 for sudden severe headache, sudden vision loss, sudden loss of balance.

## DRABC — Assessing a Collapsed Person

**D — Danger**: is the scene safe?
**R — Response**: call their name; tap shoulders
**A — Airway**: tilt head back; lift chin
**B — Breathing**: look, listen, feel for up to 10 seconds
**C — Compressions**: if not breathing normally, begin CPR

## When to Escalate (Not 999)

For deterioration that is not immediately life-threatening:
- Temperature >38°C not responding to paracetamol
- Confusion or behaviour change from normal
- Significant worsening of a chronic condition
- New falls
Contact your manager immediately.`,
    workbook: `## Learner Workbook — Recognising Medical Emergencies

### Activity 1 — When to Call 999

**1.1** List FIVE situations that require an immediate 999 call during a home care visit.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

### Activity 2 — FAST Stroke Recognition

**2.1** Write out what FAST stands for and what to look for.

F — __________________________________________
A — __________________________________________
S — __________________________________________
T — __________________________________________

**2.2** Why is recording the time of symptom onset so important in a suspected stroke?

__________________________________________

### Activity 3 — DRABC

**3.1** You find a service user slumped and unresponsive. Walk through your DRABC assessment.

D — __________________________________________
R — __________________________________________
A — __________________________________________
B — __________________________________________
C — __________________________________________

### Reflection

Why should you never drive a service user experiencing a medical emergency to hospital yourself?

__________________________________________`,
    lessonQuestions: [
      { question: "Using the FAST tool, which sign indicates a possible stroke?", options: ["Fast pulse and fever", "Face drooping, Arm weakness, Speech problems", "Frequent falls and confusion", "Fatigue, Appetite loss, Slow breathing"], correctIndex: 1, explanation: "FAST: Face (drooping), Arms (one drifting down), Speech (slurred or confused), Time (call 999 now). Early thrombolytic treatment must be given within hours — every minute of delay costs brain tissue." },
      { question: "In the DRABC assessment, what does 'D' stand for?", options: ["Dial 999", "Disability", "Danger — assess the scene before approaching", "Diabetic"], correctIndex: 2, explanation: "D stands for Danger. Before approaching any collapsed person, ensure the scene is safe. A gas leak, electricity, violence or traffic could make you a second casualty. Your safety must come first." },
      { question: "A service user's temperature is 39.2°C despite paracetamol, and they are confused — unusual for them. What should you do?", options: ["Continue the visit and check in 2 hours", "Call 999 immediately for certain sepsis", "Contact your manager immediately and escalate for same-day GP review", "Give more paracetamol first"], correctIndex: 2, explanation: "Confusion combined with fever in someone not normally confused may indicate sepsis or another serious condition. Contact your manager immediately — same-day clinical review is needed, not a wait-and-see approach." },
      { question: "When should you call 999 for a seizure in a person with known epilepsy?", options: ["Every seizure, always", "Only if injured", "If it lasts more than 5 minutes, a second follows without recovery, or they do not regain consciousness", "Only if they have no epilepsy diagnosis"], correctIndex: 2, explanation: "For known epilepsy: call 999 if the seizure lasts more than 5 minutes, if a second follows without the person regaining consciousness, if an injury occurs, or if you are unsure. Always follow the individual's care plan which may specify the trigger threshold." },
    ],
  },

  {
    courseId: 15, title: "CPR and basic life support", orderIndex: 2,
    content: `## CPR and Basic Life Support

Cardiopulmonary resuscitation (CPR) can double or triple survival from cardiac arrest when started immediately. Every care worker should be confident to perform it.

**Resuscitation Council UK — Adult Basic Life Support Guidelines 2021.**

## When to Start CPR

Start when the person is: unconscious and unresponsive AND not breathing normally.

**Agonal breathing** (occasional gasping) is NOT normal breathing. If in doubt, start CPR.

## The Adult BLS Sequence

1. **Check for danger**
2. **Check response** — shake shoulders, shout "Are you alright?"
3. **Shout for help**
4. **Open airway** — head tilt, chin lift
5. **Check breathing** — look, listen, feel for up to 10 seconds
6. **Call 999** — or ask bystander to call and get AED
7. **Start compressions**:
   - Heel of hand: centre of chest, lower half of sternum
   - Interlock fingers; arms straight
   - Depth: at least 5 cm (not more than 6 cm)
   - Rate: 100–120 per minute
   - Full chest recoil between compressions
   - 30 compressions : 2 rescue breaths (if trained and willing)
   - **Hands-only CPR** is effective if unwilling/unable to give rescue breaths
8. **AED**: apply as soon as available — follow audio instructions

## When to Stop CPR

- Qualified responders arrive and take over
- Signs of life (normal breathing, movement)
- Physical exhaustion
- A valid DNACPR order is confirmed

**DNACPR**: a valid clinical decision. If documented in the care plan, it must be respected. Do not start CPR.`,
    workbook: `## Learner Workbook — CPR and Basic Life Support

### Activity 1 — Recognising Cardiac Arrest

**1.1** List TWO signs that indicate a person may be in cardiac arrest and requires CPR.

1. __________________________________________
2. __________________________________________

**1.2** What is agonal breathing and why is it important to recognise?

__________________________________________

### Activity 2 — The BLS Sequence

**2.1** Number the BLS steps in the correct order.

☐ Open airway (head tilt, chin lift)
☐ Check for danger
☐ Start chest compressions
☐ Check breathing for up to 10 seconds
☐ Call 999
☐ Check response

**2.2** Fill in the correct values for chest compressions.

Depth: ______ cm to ______ cm
Rate: ______ to ______ per minute
Ratio: ______ compressions : ______ rescue breaths

### Activity 3 — DNACPR

**3.1** A service user has a DNACPR in their care plan. They collapse and are not breathing. What should you do?

__________________________________________
__________________________________________

### Reflection

Why is Hands-Only CPR encouraged for untrained or reluctant rescuers?

__________________________________________`,
    lessonQuestions: [
      { question: "To what depth should adult chest compressions be performed during CPR?", options: ["1–2 cm", "3–4 cm", "At least 5 cm (not more than 6 cm)", "At least 8 cm"], correctIndex: 2, explanation: "Resuscitation Council UK specifies adult compressions at 5–6 cm depth. Shallower compressions do not produce sufficient blood flow; deeper compressions risk internal organ injury." },
      { question: "No AED is available. A service user is in cardiac arrest. What should you do?", options: ["Wait for an AED before starting anything", "Give only rescue breaths", "Call 999 and immediately start Hands-Only CPR", "Check for a pulse for 30 seconds first"], correctIndex: 2, explanation: "Call 999 and start Hands-Only CPR (continuous compressions) immediately. Hands-Only CPR is highly effective for witnessed cardiac arrest and is recommended when the rescuer is unable to give rescue breaths." },
      { question: "What is the correct rate for adult chest compressions?", options: ["60–80 per minute", "80–100 per minute", "100–120 per minute", "120–140 per minute"], correctIndex: 2, explanation: "Resuscitation Council UK recommends 100–120 compressions per minute. A useful memory aid is the song 'Stayin' Alive' which has approximately the right beat." },
      { question: "A service user has a valid DNACPR in their care plan. They collapse and stop breathing. What should you do?", options: ["Start CPR regardless — the DNACPR doesn't apply in a home setting", "Respect the DNACPR; do not start CPR; call 999 and your manager; provide comfort", "Start CPR and inform the GP later", "Wait for a doctor to confirm before doing anything"], correctIndex: 1, explanation: "A DNACPR (Do Not Attempt CPR) is a valid clinical decision made by a doctor and documented in the care plan. It must be respected. Call 999 so paramedics can attend, contact your manager, and provide comfort and dignity to the person." },
    ],
  },

  {
    courseId: 15, title: "Choking, falls and other emergencies", orderIndex: 3,
    content: `## Choking, Falls and Other Emergencies

Choking and falls are two of the most common emergencies in home care. Anaphylaxis and hypoglycaemia also require confident, immediate responses.

**Resuscitation Council UK — Choking Guidelines. NICE CG161 — Falls in Older People.**

## Choking

**Mild choking**: person can speak and cough — encourage coughing. Do not interfere.

**Severe choking**: cannot speak, cough effectively, or breathe:
1. **5 back blows** — lean forward; firm blows between shoulder blades with heel of hand
2. **5 abdominal thrusts** — stand behind; fist between navel and chest; pull sharply inward and upward
3. **Repeat cycles** until cleared or person becomes unconscious
4. **If unconscious**: lower to floor; call 999; begin CPR; look in mouth before each rescue breath

## Falls Response — HELP

**H — Help**: call 999 if injured, unconscious, or cannot get up safely; call your manager
**E — Examine**: check for pain, injury, pallor, confusion
**L — Lower**: if uninjured and able, guide person to roll, then hands and knees, then chair (never lift alone without proper training)
**P — Post-fall monitoring**: watch for head injury signs; inform GP; document

## Anaphylaxis

Signs: sudden rash/hives, throat swelling, breathing difficulty, rapid pulse, collapse.
- **Call 999 immediately**
- If prescribed auto-injector (EpiPen): help use it; inject into outer thigh; hold 10 seconds
- Person must go to hospital even if they appear to recover (risk of biphasic reaction)

## Hypoglycaemia (Low Blood Sugar <4 mmol/L)

Signs: confusion, shaking, sweating, pale, rapid heartbeat.
**Conscious**: 15–20 g fast-acting sugar (glucose tablets, fruit juice, jelly babies). Wait 15 min. If better, give starchy snack.
**Unconscious**: call 999; do not give anything by mouth; recovery position.`,
    workbook: `## Learner Workbook — Choking, Falls and Other Emergencies

### Activity 1 — Choking

**1.1** What is the difference between mild and severe choking, and how does your response differ?

Mild: __________________________________________
Severe: __________________________________________
Difference: __________________________________________

**1.2** Describe the correct technique for giving back blows.

__________________________________________
__________________________________________

### Activity 2 — Falls

**2.1** Walk through your HELP response when you find a service user on the floor.

H — __________________________________________
E — __________________________________________
L — __________________________________________
P — __________________________________________

### Activity 3 — Anaphylaxis and Hypoglycaemia

**3.1** A service user with diabetes is shaking, confused and pale. Their blood glucose is 3.2 mmol/L. They are conscious and able to swallow. What should you give them?

__________________________________________

**3.2** Why must a person who has used an EpiPen for anaphylaxis still go to hospital?

__________________________________________

### Reflection

Why should you never attempt to lift a fallen person before assessing for injury?

__________________________________________`,
    lessonQuestions: [
      { question: "During the Heimlich manoeuvre for a severely choking adult, where should your fist be positioned?", options: ["On the chest over the sternum", "Between the navel and the base of the chest", "On the lower back", "On the hips"], correctIndex: 1, explanation: "Position your fist between the navel and the xiphoid (base of sternum). A sharp inward-and-upward thrust increases chest pressure to dislodge the obstruction. Fist too low (below navel) or too high (on sternum) reduces effectiveness and risks injury." },
      { question: "You find a fallen service user who appears confused. What should you do immediately?", options: ["Lift them back into their chair quickly to prevent hypothermia", "Do not attempt to move; call 999 and your manager; stay with them", "Help them up using a transfer belt regardless of injury risk", "Leave to get help from next door"], correctIndex: 1, explanation: "Confusion after a fall may indicate head injury, stroke, or another serious condition. Do not move the person until they are assessed. Call 999, contact your manager, provide warmth and reassurance, and stay with them." },
      { question: "For a conscious service user with hypoglycaemia (blood glucose 3.2 mmol/L), you should give:", options: ["A full meal to raise blood sugar slowly", "15–20 g of fast-acting sugar such as glucose tablets or fruit juice", "Their insulin — low blood sugar means they need more", "Nothing — call 999 first and wait"], correctIndex: 1, explanation: "15–20 g of fast-acting carbohydrate is the correct treatment for mild to moderate hypoglycaemia in a conscious person. Insulin would worsen hypoglycaemia. A full meal acts too slowly. Follow with a starchy snack after 15 minutes if improved." },
      { question: "After an EpiPen injection for anaphylaxis, the service user appears to recover. What should happen next?", options: ["Monitor for 30 minutes then continue the visit", "They must go to hospital for observation even if feeling better", "No further action — the EpiPen has resolved the reaction", "Give a second dose after 30 minutes as standard practice"], correctIndex: 1, explanation: "Biphasic anaphylaxis — where symptoms return hours later — occurs in up to 20% of cases. Hospital observation for at least 4–6 hours is required after any anaphylaxis event, even after apparent recovery with an EpiPen." },
    ],
  },

  {
    courseId: 15, title: "Documentation and post-emergency responsibilities", orderIndex: 4,
    content: `## Documentation and Post-Emergency Responsibilities

After any emergency or near-miss, your professional responsibilities do not end when the ambulance arrives. Accurate documentation, incident reporting, and supporting the service user and family are all part of your duty of care.

**Regulation 17** — Good Governance (record keeping). **Regulation 18** — Notification of incidents. **Duty of Candour (Regulation 20).**

## Immediate Post-Emergency Documentation

Document as soon as it is safe to do so — while details are fresh. Record:
- Date and time of the incident
- What you observed (objective, factual language only)
- Actions taken and in what order
- Who was present and who was contacted (with times)
- The person's condition at time of leaving (or handover to paramedics)
- What the paramedics said and did (if applicable)

Use the person's own words in quotation marks if they said something relevant.

## Incident Reporting

All unplanned events (falls, medical emergencies, medication errors, injuries, near misses) must be recorded through your organisation's incident reporting system as well as in the care records.

Your organisation must notify CQC of certain specified incidents (Regulation 18). Your manager coordinates this — your responsibility is to ensure the care record is complete and accurate.

## Supporting the Person and Family After an Emergency

- Stay calm and professional
- Keep the service user (and family) informed of what is happening
- Do not speculate about causes or outcomes
- Duty of Candour (Regulation 20): if something went wrong, the provider must be open and transparent
- Offer emotional support

## Reviewing Care Plans After an Emergency

Following a significant emergency (fall with injury, cardiac event, anaphylaxis), the care plan must be reviewed:
- Reassess the person's needs
- Update risk assessments
- Identify whether additional support is needed
- Document all changes`,
    workbook: `## Learner Workbook — Post-Emergency Documentation

### Activity 1 — What to Record

**1.1** List SIX things you must record in the care notes immediately after an emergency.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________
6. __________________________________________

### Activity 2 — Incident Reporting

**2.1** What is the difference between a care record entry and an incident report, and when are both required?

__________________________________________
__________________________________________

**2.2** Under which CQC Regulation must providers notify CQC of certain specified incidents?

Regulation _______ — __________________________________________

### Activity 3 — Supporting Families

**3.1** A service user has been taken to hospital following a fall during your visit. Their daughter calls you demanding to know what happened. How do you respond?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Why is completing documentation promptly after an emergency important — both for the service user's care and for legal purposes?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "When should you complete documentation after an emergency?", options: ["At the end of your working day", "As soon as it is safe to do so while details are fresh", "Within 24 hours is acceptable", "Only after the service user is discharged from hospital"], correctIndex: 1, explanation: "Documentation should be completed as soon as it is safe to do so — ideally before leaving the service user's home or immediately after. Memory fades quickly and documentation completed later is less reliable and can be challenged." },
      { question: "Under Regulation 20 (Duty of Candour), what must a provider do when something has gone wrong that caused or could cause harm?", options: ["Conduct an internal investigation before disclosing anything", "Be open and transparent with the person and apologise", "Only disclose if the person asks", "Disclose only to the service user, not family"], correctIndex: 1, explanation: "Regulation 20 requires providers to tell the person (and family where appropriate) that something went wrong, apologise, explain what happened, and document the conversation. This applies to all incidents that caused or could have caused harm." },
      { question: "Following a significant fall with injury, what must happen to the service user's care plan?", options: ["Nothing — complete the incident report and continue as before", "The care plan must be reviewed and updated to reflect changed needs and risks", "The care plan is automatically suspended", "Only the fall risk assessment needs updating"], correctIndex: 1, explanation: "Any significant emergency should trigger a care plan review. The person's needs may have changed, risk assessments may need updating, and additional support may be required. Documentation of all changes is essential." },
      { question: "When documenting what a service user said during an emergency, you should:", options: ["Paraphrase their words in a more professional way", "Record their exact words in quotation marks", "Leave out what they said as it is not clinical information", "Only record what they said if a manager was present"], correctIndex: 1, explanation: "When recording what a person said, use their exact words in quotation marks. This is more accurate than paraphrasing and may be important for clinical or legal purposes. Good documentation uses factual, objective language and includes verbatim quotes where relevant." },
    ],
  },

  // ══ COURSE 16: Mental Health Awareness ════════════════════════════════════

  {
    courseId: 16, title: "Common mental health conditions", orderIndex: 1,
    content: `## Common Mental Health Conditions

One in four people experience a mental health condition in any given year. Many of the people you support will have a mental health condition alongside physical care needs. Understanding these conditions reduces stigma and improves the quality of care you provide.

**CQC KLOE:** E3, C1. **Mental Health Act 1983 (amended 2007). Equality Act 2010 (disability protection). NICE CG90 — Depression in Adults.**

## Depression

More than feeling sad — a clinical condition affecting thinking, emotion, physical health, and behaviour. Symptoms must be present for at least two weeks:
- Persistent low mood
- Loss of interest or pleasure (anhedonia)
- Fatigue, sleep disturbance, appetite change
- Poor concentration, feelings of worthlessness
- Thoughts of death or suicide in severe cases

**In older adults**: may present as confusion, withdrawal, or physical complaints rather than expressed sadness.

**Your role**: Listen without judgement. Encourage GP contact. Never say "just cheer up" — this dismisses their experience. Report deterioration to manager.

## Anxiety and Panic

**Generalised Anxiety Disorder (GAD)**: excessive, difficult-to-control worry with physical symptoms (restlessness, muscle tension, headaches, sleep problems).

**Panic attacks**: sudden intense fear with racing heart, sweating, dizziness, difficulty breathing, feeling of impending doom.

**Your role during a panic attack**: stay calm; encourage slow breathing; grounding (name 5 things you can see); do not dismiss the fear.

## Psychosis

Loss of contact with reality — delusions (fixed false beliefs) and hallucinations (hearing/seeing things not there). Includes schizophrenia.

**Your role**: Stay calm; do not argue with delusions or reinforce hallucinations. Report changes in behaviour or medication refusal to your manager. Call 999 if there is risk to self or others.`,
    workbook: `## Learner Workbook — Common Mental Health Conditions

### Activity 1 — Recognising Depression

**1.1** List FOUR signs of depression you might observe in a service user during a home care visit.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**1.2** How might depression present differently in an older adult?

__________________________________________

### Activity 2 — Anxiety and Panic

**2.1** A service user starts hyperventilating and says they feel like their heart is going to stop. What might this be, and how would you respond?

Type: __________________________________________
Response: __________________________________________
__________________________________________

### Activity 3 — Psychosis

**3.1** A service user tells you that the neighbours are watching them through the walls. How should you respond?

__________________________________________
__________________________________________

**3.2** Why should you never argue with someone who has a delusion?

__________________________________________

### Reflection

Why does understanding mental health conditions help you provide better care, even when those conditions are not your primary reason for visiting?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Which term describes the loss of interest or pleasure in previously enjoyable activities — a core symptom of depression?", options: ["Anhedonia", "Agoraphobia", "Anomia", "Apnoea"], correctIndex: 0, explanation: "Anhedonia (loss of pleasure or interest) is one of the two core diagnostic criteria for major depression, alongside persistent low mood. It is clinically distinct from ordinary sadness and represents a loss of the ability to experience pleasure." },
      { question: "A service user has schizophrenia and tells you their neighbours are sending radio waves to control their thoughts. How should you respond?", options: ["Agree to show empathy", "Explain clearly why the belief is incorrect", "Stay calm, do not argue with the belief, and report changes to your manager", "Call the police as this indicates violence risk"], correctIndex: 2, explanation: "Arguing with a delusion (a fixed false belief) increases distress without changing the belief. Agreeing reinforces it. Stay calm and neutral, acknowledge the person's distress without validating the specific content, and report changes to your manager." },
      { question: "Depression in older adults often differs from younger people's presentations. Which presentation is more common in older adults?", options: ["Frequent crying and direct expressions of sadness", "Increased confusion, withdrawal and physical complaints", "Aggressive behaviour", "Hyperactivity and euphoria"], correctIndex: 1, explanation: "Older adults frequently present with depression through atypical features: increased confusion, social withdrawal, physical complaints (pain, fatigue), and functional decline — rather than overt sadness. This means depression is often missed or attributed to dementia or normal ageing." },
      { question: "During a panic attack, which of the following is the most helpful response?", options: ["Tell the person to stop overreacting", "Encourage them to breathe slowly and guide them to name things they can see (grounding)", "Leave them alone until the attack passes", "Give them a glass of water and tell them it will pass in exactly 3 minutes"], correctIndex: 1, explanation: "During a panic attack, staying calm yourself, encouraging slow deliberate breathing (to counteract hyperventilation), and using grounding techniques (naming 5 things you can see, hear or touch) can help reduce the intensity and duration of the attack. Never dismiss the person's fear as it is a real physiological response." },
    ],
  },

  {
    courseId: 16, title: "Suicide awareness and mental health crises", orderIndex: 2,
    content: `## Suicide Awareness and Mental Health Crises

Approximately 5,700 people die by suicide in the UK each year. Care workers — often the only person with meaningful daily contact with a vulnerable individual — are uniquely placed to intervene.

**CQC KLOE:** S1, C1. Zero Suicide Alliance; NICE CG133 — Self-harm; Mental Health Act 1983.**

## Risk Factors for Suicide

- Previous suicide attempt (strongest predictor)
- Depression, bipolar disorder, schizophrenia, substance misuse
- Social isolation and loneliness
- Recent significant loss
- Chronic pain or terminal illness
- Access to means (medication stockpiling)

## Warning Signs

- Talking about wanting to die or having no reason to live
- Giving possessions away or saying goodbye
- Sudden calmness after severe depression (may indicate a decision has been made)
- Increasing alcohol or substance use
- Expressing hopelessness or feeling trapped

## Asking About Suicide

Research consistently shows that asking directly does NOT increase risk — it often provides relief. How to ask:

*"I've noticed you've seemed very low lately. Sometimes when people feel this way they have thoughts of ending their life. Is that something you're experiencing?"*

## Responding to Disclosure

1. Take it seriously — never treat as attention-seeking
2. Stay with the person if there is immediate risk
3. Call your manager immediately
4. Call 999 if there is immediate danger
5. Signpost: Samaritans 116 123 (free, 24/7)
6. Document what was said and what you did

## Mental Health Act 1983

Section 136 allows police to take a person from a public place to a place of safety if they appear to have a mental disorder and are in need of care. You may encounter this — be supportive and cooperative.`,
    workbook: `## Learner Workbook — Suicide Awareness

### Activity 1 — Risk Factors

**1.1** List FOUR risk factors that increase a person's risk of suicide.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 2 — Warning Signs

**2.1** A person with long-term severe depression suddenly seems very calm and says they feel "at peace". Why might this concern you?

__________________________________________
__________________________________________

### Activity 3 — Responding to Disclosure

**3.1** A service user tells you they have been thinking about taking all their tablets. Write your immediate response and next steps.

Response: __________________________________________
__________________________________________

Next steps:
1. __________________________________________
2. __________________________________________
3. __________________________________________

### Reflection

Why does the evidence show that asking about suicide directly does NOT increase risk, and how does this challenge a common misconception?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Research on suicide prevention shows that asking a person directly about suicidal thoughts:", options: ["Significantly increases risk", "Does not increase risk and often provides relief", "Should only be done by mental health professionals", "Should always be avoided"], correctIndex: 1, explanation: "Multiple studies demonstrate that directly asking about suicidal thoughts does not increase risk. People who are struggling often experience relief — being asked signals that someone cares and is a safe person to talk to." },
      { question: "Which is the strongest predictor of future suicide risk?", options: ["Long-term low mood", "Previous suicide attempt", "Social isolation", "Non-suicidal self-harm history"], correctIndex: 1, explanation: "A previous suicide attempt is the single strongest predictor of future suicide risk. People who have made attempts are significantly more likely to make further attempts than those who have not." },
      { question: "A person with severe depression suddenly becomes calm and says they feel at peace. This should:", options: ["Reassure you — improvement in mood is always positive", "Concern you — sudden calmness may indicate a decision to end one's life has been made", "Be recorded as a positive improvement in care notes", "Cause no concern if they have not mentioned suicide"], correctIndex: 1, explanation: "Sudden calmness or resolution in someone with severe depression is sometimes called 'the calm before the storm'. It may indicate the person has made a decision about suicide, which can relieve the anxiety of ambivalence. This requires immediate escalation." },
      { question: "A service user discloses they are actively considering suicide. What is your immediate priority?", options: ["Call the Samaritans on their behalf", "Take it seriously, stay if there is immediate risk, call your manager and 999 if immediately at risk", "Complete your visit then write a note in the records", "Encourage them to call their GP in the morning"], correctIndex: 1, explanation: "Active suicidal ideation is a crisis. Your priorities: take it seriously; stay if there is immediate risk; call your manager at once; call 999 if immediate danger to life. Documentation must follow — but safety comes first." },
    ],
  },

  {
    courseId: 16, title: "Supporting wellbeing and professional self-care", orderIndex: 3,
    content: `## Supporting Wellbeing and Professional Self-Care

Mental wellbeing is not separate from physical health — they are deeply connected. Small, consistent actions by care workers have a significant positive impact on mental health outcomes. At the same time, care work is emotionally demanding and your own wellbeing matters.

**CQC KLOE:** C1, C2, E4. **Care Act 2014 — well-being principle. NICE CG91 — Depression in Adults with a Chronic Physical Health Problem.**

## Physical-Mental Health Connection

People with chronic physical conditions are 2–3 times more likely to develop depression or anxiety. Key connections:
- Poor nutrition → fatigue, low mood
- Inadequate sleep → anxiety, cognitive impairment
- Chronic pain → depression, helplessness
- Loss of independence → grief, reduced self-worth
- Social isolation → depression, accelerated cognitive decline

## What You Can Do in Every Visit

**Social connection**: genuine, meaningful conversation has a protective effect on mental health — even brief.

**Purpose and identity**: engage people in meaningful activities (gardening, music, reminiscence) that reflect who they are beyond their care needs.

**Physical activity**: gentle movement improves mood. Encourage walking, chair exercises, garden time.

**Routine**: predictable routines provide security, especially for people with dementia.

## Your Professional Boundaries

You are not a therapist. Your role:
- Observe and listen
- Provide a warm, consistent presence
- Report concerns to your manager
- Signpost appropriately (GP, Age UK, Samaritans, local community groups)

## Care Worker Self-Care

Compassion fatigue is real. Signs: emotional detachment, cynicism, reduced empathy, physical exhaustion.

- Use supervision and reflective practice
- Talk to colleagues and managers
- Use your organisation's Employee Assistance Programme (EAP)
- Recognise your limits and ask for support`,
    workbook: `## Learner Workbook — Supporting Wellbeing

### Activity 1 — Physical and Mental Health

**1.1** Choose TWO physical conditions common in home care and explain how each might affect mental health.

Condition 1: __________ Impact: __________________________________________
Condition 2: __________ Impact: __________________________________________

### Activity 2 — Supporting Wellbeing in Practice

**2.1** For each service user, identify ONE action to support their mental wellbeing.

| Service user | Action |
| A person who is socially isolated | |
| A person who used to love gardening but can no longer go out | |
| A person with dementia who becomes anxious in the evenings | |

### Activity 3 — Professional Boundaries

**3.1** A service user begins talking at length about their grief. How do you support them while maintaining appropriate professional boundaries?

__________________________________________
__________________________________________
__________________________________________

### Reflection

What do you do personally to manage the emotional demands of care work? What additional support does your organisation offer?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "People with chronic physical conditions are approximately how much more likely to develop depression compared to the general population?", options: ["The same — physical and mental health are unrelated", "Twice as likely", "2–3 times more likely", "5 times more likely"], correctIndex: 2, explanation: "Research consistently shows people with chronic physical conditions are 2–3 times more likely to experience depression or anxiety. Understanding this connection helps care workers recognise and respond to mental health needs in people receiving physical care." },
      { question: "Which of the following best describes the appropriate role of a care worker in supporting mental health?", options: ["Providing counselling and therapeutic intervention", "Observing, listening, providing a consistent warm presence, reporting concerns and signposting", "Prescribing antidepressants with the GP's verbal agreement", "Taking over mental health decision-making for the service user"], correctIndex: 1, explanation: "Care workers are not mental health professionals. The appropriate role is to observe, listen with empathy, provide a warm and consistent presence, report changes or concerns to managers, and signpost to appropriate services." },
      { question: "Compassion fatigue in care workers is characterised by:", options: ["Increased energy and enthusiasm", "Emotional detachment, cynicism and reduced empathy for service users", "Spending more time with service users", "Seeking additional training"], correctIndex: 1, explanation: "Compassion fatigue develops gradually through repeated exposure to others' distress. Signs include emotional detachment, cynicism, feeling numb to suffering, reduced job satisfaction, and physical exhaustion. Care workers must recognise these signs and use available support." },
      { question: "Which statement about the Care Act 2014 well-being principle is correct?", options: ["It only applies to physical health needs", "Well-being includes mental and emotional well-being, not just physical health", "It applies only to older people", "It only guides local authority assessments, not direct care workers"], correctIndex: 1, explanation: "The Care Act 2014 (s.1) defines well-being broadly — including personal dignity, physical and mental health, emotional wellbeing, social relationships, contribution to society, and suitability of living accommodation. All care workers working within the Care Act framework are expected to promote holistic well-being." },
    ],
  },

  // ══ COURSE 17: Stroke & Neurological Care ══════════════════════════════════

  {
    courseId: 17, title: "Stroke recognition and emergency response", orderIndex: 1,
    content: `## Stroke Recognition and Emergency Response

Stroke is a medical emergency. Approximately 100,000 strokes occur in the UK each year. Time is critical — for every minute untreated, 1.9 million neurones die. Your ability to recognise stroke and respond immediately can save a life and prevent disability.

**CQC KLOE:** S3, E3. **NICE CG68 — Stroke. Stroke Association guidance.**

## Types of Stroke

**Ischaemic stroke** (85%): blood clot blocks a brain artery. Treatment: thrombolysis (must be given within 4.5 hours) or thrombectomy.

**Haemorrhagic stroke** (15%): blood vessel bursts and bleeds into the brain. Treatment is different — thrombolysis is contraindicated.

**TIA (Transient Ischaemic Attack)**: temporary blockage; resolves within 24 hours. Still a 999 emergency — high risk of full stroke within days.

## FAST — Recognising Stroke

**F — Face**: drooping or asymmetry. Ask: "Can you smile?"
**A — Arms**: weakness. Ask: "Can you raise both arms?"
**S — Speech**: slurred, confused or absent. Ask them to say a simple phrase.
**T — Time**: call 999 immediately. Note the time symptoms started.

Additional signs: sudden severe headache ("worst ever"), sudden vision loss, sudden balance problems.

## Why Time Matters

"Time is brain." Thrombolysis must be given within 4.5 hours. Thrombectomy within up to 24 hours in selected patients. Every 15-minute delay reduces the chance of a good outcome.

## Your Role

If you see any FAST signs:
1. Call 999 immediately
2. Note the exact time symptoms started (or when person was last seen well)
3. Stay with the person; keep them calm; do not give food or drink
4. Let the person into a comfortable position — if unconscious, recovery position
5. Inform your manager`,
    workbook: `## Learner Workbook — Stroke Recognition

### Activity 1 — FAST

**1.1** Write out FAST and describe what to look for.

F — __________________________________________
A — __________________________________________
S — __________________________________________
T — __________________________________________

**1.2** Why is noting the exact time symptoms started so important?

__________________________________________

### Activity 2 — Types of Stroke

**2.1** What is a TIA, and why is it still a 999 emergency even if symptoms resolve?

__________________________________________
__________________________________________

**2.2** What is the key difference between ischaemic and haemorrhagic stroke treatment?

__________________________________________
__________________________________________

### Activity 3 — Your Response

**3.1** You arrive and notice a service user's face is drooping and they cannot raise their left arm. Number your actions in order.

☐ Note the exact time symptoms started
☐ Call 999
☐ Stay with the person and keep them calm
☐ Inform your manager
☐ Do not give food or drink

### Reflection

One of your service users has atrial fibrillation and high blood pressure — two major stroke risk factors. How does this knowledge affect your care and monitoring?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "What does the 'A' in FAST stand for?", options: ["Alertness", "Arms — can they raise both and keep them there?", "Atrial fibrillation", "Ambulance"], correctIndex: 1, explanation: "FAST: Face (drooping/asymmetry), Arms (one drifting down), Speech (slurred/confused/absent), Time (call 999). Arm weakness reflects a one-sided motor deficit — a classic stroke sign." },
      { question: "Thrombolysis (clot-busting drugs) for ischaemic stroke must be given within:", options: ["1 hour", "4.5 hours", "12 hours", "24 hours"], correctIndex: 1, explanation: "Thrombolysis must be given within 4.5 hours of symptom onset. This is why calling 999 immediately and recording the time symptoms started is critical — every minute of delay reduces the treatment window." },
      { question: "A TIA causes symptoms that fully resolve within hours. Should you call 999?", options: ["No — if symptoms resolved, treatment is not needed", "Only if symptoms lasted more than 30 minutes", "Yes — TIA indicates very high risk of full stroke within days", "Only if the person asks for help"], correctIndex: 2, explanation: "TIA carries approximately 10–15% risk of a full stroke within 48–72 hours without treatment. NICE classifies TIA as a same-day emergency requiring urgent specialist assessment. Always call 999." },
      { question: "Which modifiable risk factor is the most important in preventing stroke?", options: ["Smoking", "High blood pressure (hypertension)", "Obesity", "High cholesterol"], correctIndex: 1, explanation: "Hypertension is the single most important modifiable stroke risk factor, contributing to both ischaemic and haemorrhagic strokes. Effective blood pressure control reduces stroke risk by 35–40%." },
    ],
  },

  {
    courseId: 17, title: "Post-stroke care and neurological conditions", orderIndex: 2,
    content: `## Post-Stroke Care and Other Neurological Conditions

Supporting people with long-term neurological conditions requires patience, person-centred care, and understanding of how each condition affects function and communication.

**CQC KLOE:** E3, R1. Parkinson's UK; MS Society; NICE NG71 — Parkinson's Disease.**

## Post-Stroke Care

Long-term effects of stroke depend on which brain area was damaged:

**Physical**: hemiplegia/hemiparesis, spasticity, dysphagia (difficulty swallowing), fatigue, continence problems.

**Communication**: aphasia (difficulty producing or understanding language), dysarthria (difficulty with articulation).

**Cognitive and emotional**: memory problems, concentration difficulties, depression (affects ~33% of stroke survivors), emotional lability (involuntary laughing or crying).

**Recovery principles**: neuroplasticity continues for years. Reinforce the rehabilitation programme; enable independence; follow SALT advice for dysphagia precisely; use alternative communication methods for aphasia.

## Parkinson's Disease

Progressive neurological condition — dopamine-producing cells in the brain decrease. Classic triad:
- **Tremor**: resting, 'pill-rolling'
- **Rigidity**: muscular stiffness
- **Bradykinesia**: slowness of movement

**Critical**: Parkinson's medication must be given at the EXACT prescribed time. Even 30 minutes late can cause the person to 'freeze'. This is a patient safety priority. Never crush Parkinson's medication without pharmacist approval.

Non-motor symptoms: depression, anxiety, constipation, drooling, sleep disorder, Parkinson's dementia.

## Epilepsy

Seizure first aid:
- Clear area; protect head with something soft
- Time the seizure
- Recovery position after
- Call 999 if: first seizure; lasts >5 minutes; second follows; no recovery
- Do NOT restrain; do NOT put anything in mouth`,
    workbook: `## Learner Workbook — Post-Stroke Care and Neurological Conditions

### Activity 1 — Post-Stroke Effects

**1.1** List TWO physical, ONE communication, and ONE emotional effect of stroke.

Physical: __________ and __________
Communication: __________________________________________
Emotional: __________________________________________

**1.2** A service user with aphasia is trying to tell you something. What strategies would you use?

__________________________________________
__________________________________________

### Activity 2 — Parkinson's Disease

**2.1** Name the three primary motor symptoms of Parkinson's disease.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**2.2** Why is medication timing a patient safety priority in Parkinson's disease?

__________________________________________
__________________________________________

### Activity 3 — Seizure First Aid

**3.1** List FOUR things you should do during a tonic-clonic seizure.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**3.2** List THREE situations where you should call 999 for a seizure.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Reflection

How does enabling independence — even when it takes longer — support long-term recovery after a stroke?

__________________________________________`,
    lessonQuestions: [
      { question: "Aphasia following a stroke is best described as:", options: ["Difficulty with movement and balance", "Difficulty producing or understanding spoken or written language", "Psychological distress following the stroke", "Difficulty swallowing"], correctIndex: 1, explanation: "Aphasia is a communication disorder resulting from damage to language areas of the brain. It affects producing and/or understanding language. It is not a cognitive impairment and does not reflect intelligence. People with aphasia need time, patience, and adapted communication strategies." },
      { question: "A service user with Parkinson's disease usually takes levodopa at 8am. You arrive 40 minutes late. What should you do?", options: ["Omit the missed dose", "Give the medication as soon as you arrive and report the delay", "Wait until the next dose time", "Give double the dose to compensate"], correctIndex: 1, explanation: "Parkinson's medication timing is critical. Even short delays can cause severe 'off' states — freezing, rigidity, inability to move. Give the medication as soon as you arrive, document the delay, and report to your manager." },
      { question: "During a tonic-clonic seizure, what should you place under the person's head?", options: ["A firm pillow to prevent neck injury", "Something soft such as a folded jacket or cushion", "Nothing — do not touch their head", "A rolled towel in their mouth to protect their tongue"], correctIndex: 1, explanation: "Protecting the head from injury is important during a tonic-clonic seizure. Place something soft — a jacket, cushion, or your hands — nearby. Never put anything in the mouth — this is dangerous and unnecessary." },
      { question: "Post-stroke emotional lability means:", options: ["The person is being deliberately manipulative", "Involuntary uncontrollable episodes of laughing or crying not matching actual emotional state", "Permanent personality changes", "Post-stroke depression only"], correctIndex: 1, explanation: "Emotional lability (also called Pseudobulbar Affect) is a direct neurological consequence of brain damage. The person has involuntary episodes of laughing or crying that may not reflect their actual emotional state. It is distressing and easily misinterpreted as deliberate behaviour." },
    ],
  },

  {
    courseId: 17, title: "Multiple sclerosis and acquired brain injury", orderIndex: 3,
    content: `## Multiple Sclerosis and Acquired Brain Injury

Home care workers support people with a range of complex neurological conditions. MS and acquired brain injury each present distinct challenges requiring person-centred, adapted approaches.

**CQC KLOE:** E3, R1. MS Society; NICE NG220 — Multiple Sclerosis.**

## Multiple Sclerosis (MS)

MS is an autoimmune condition — the immune system attacks the myelin sheath protecting nerve fibres, disrupting nerve signal transmission.

**Types**:
- Relapsing-Remitting MS (85% at diagnosis): relapses followed by recovery
- Progressive MS: gradual worsening without clear relapses

**Common symptoms**: fatigue (most common and often most disabling), mobility and balance problems, spasticity, visual disturbance, pain, cognitive difficulties, bladder and bowel problems, depression.

**MS Fatigue**: physiologically different from ordinary tiredness — occurs with minimal exertion, unpredictable, not relieved by rest. Work within the person's energy peaks; never push during fatigue.

**Relapses**: new or worsening symptoms lasting more than 24 hours. Report immediately to manager for clinical review.

## Acquired Brain Injury (ABI)

Brain damage caused by trauma, infection, tumour, stroke, or oxygen deprivation. Effects are highly individual:
- Cognitive changes (memory, concentration, planning)
- Personality and behavioural changes
- Fatigue
- Visual field defects
- Communication difficulties

**Key care principle**: person-centred — support the person as they are now, working with their strengths. Never compare to "before the injury." Family members may need support adjusting to changes too.

## Motor Neurone Disease (MND)

Rapidly progressive, life-limiting condition affecting motor neurones. Communication, swallowing, and breathing progressively deteriorate while cognitive function is often preserved.

**Your role**: Use AAC (Augmentative and Alternative Communication) early; follow SALT advice for swallowing; emotional and practical support for person and family is central.`,
    workbook: `## Learner Workbook — MS and Acquired Brain Injury

### Activity 1 — Multiple Sclerosis

**1.1** Why is MS fatigue different from ordinary tiredness, and how should this affect your care visits?

__________________________________________
__________________________________________

**1.2** A service user with MS has a relapse and their mobility has significantly worsened. What should you do?

__________________________________________
__________________________________________

### Activity 2 — Acquired Brain Injury

**2.1** A person you support following an ABI has very different behaviour and personality from what their family describes before the injury. How should you approach this?

__________________________________________
__________________________________________

### Activity 3 — Motor Neurone Disease

**3.1** A service user with MND is losing their ability to speak. List TWO alternative communication approaches.

1. __________________________________________
2. __________________________________________

**3.2** Why is SALT assessment so important for a person with MND who has swallowing difficulties?

__________________________________________

### Reflection

All three conditions in this lesson are life-altering. How can person-centred care help maintain dignity and identity for people living with these conditions?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "MS fatigue is different from ordinary tiredness in that it:", options: ["Only occurs after exercise and is relieved by rest", "Occurs with minimal exertion, is unpredictable, and is not consistently relieved by rest", "Is caused by depression and treated with antidepressants", "Only affects people with progressive MS"], correctIndex: 1, explanation: "MS fatigue (lassitude) is one of the most debilitating MS symptoms. It is physiologically distinct — occurring with minimal exertion, unpredictable, and not consistently improved by rest. Pushing a person with MS to do more when fatigued can significantly worsen symptoms." },
      { question: "What type of MS accounts for approximately 85% of diagnoses?", options: ["Primary Progressive MS", "Secondary Progressive MS", "Relapsing-Remitting MS", "Benign MS"], correctIndex: 2, explanation: "Relapsing-Remitting MS (RRMS) accounts for approximately 85% of MS diagnoses. It is characterised by relapses (new or worsening symptoms) followed by periods of partial or full recovery (remission)." },
      { question: "A person with acquired brain injury has behavioural and personality changes compared to before the injury. What is the most appropriate response?", options: ["Report as a safeguarding concern immediately", "Understand that personality changes are a direct neurological consequence of ABI and work with the person as they are now", "Ask the family to speak to the person about their behaviour", "Request a different service user"], correctIndex: 1, explanation: "Personality changes, impulsivity, and emotional dysregulation are common neurological consequences of acquired brain injury, particularly frontal lobe damage. Care workers must approach the person as they are now — not as they were before — using strategies adapted to their current neurological state." },
      { question: "For a person with MND who is developing swallowing difficulties, what is the priority?", options: ["Increase food intake to compensate for weight loss", "Start PEG feeding immediately without SALT assessment", "Follow SALT-prescribed texture modification; consider PEG when oral intake becomes unsafe", "Encourage normal eating to maintain quality of life regardless of aspiration risk"], correctIndex: 2, explanation: "Dysphagia in MND carries a significant aspiration pneumonia risk. SALT assessment is essential to prescribe appropriate texture modifications and fluid thickening. PEG (gastrostomy) tube feeding is considered when oral intake becomes unsafe — ideally before respiratory function deteriorates significantly." },
    ],
  },

  {
    courseId: 17, title: "Neurological conditions — care planning and communication", orderIndex: 4,
    content: `## Neurological Conditions — Care Planning and Communication

Effective care for people with neurological conditions requires detailed, updated care plans and skilled communication. Generic approaches rarely work — each person's neurological presentation is unique.

**CQC KLOE:** R1, C3, E3. **Care Act 2014 — individualised care planning. NICE Quality Standards.**

## Person-Centred Care Planning for Neurological Conditions

A care plan for a person with a neurological condition should include:
- A clear description of how the condition affects this specific person (not a textbook description)
- The person's strengths and what they can do independently
- Specific communication needs and strategies that work
- Medication — including timing requirements (critical for Parkinson's)
- Seizure action plan (for epilepsy) — including trigger threshold for emergency rescue medication
- Dysphagia management (texture levels, fluid thickness, positioning)
- Falls risk assessment and environmental modifications
- Emotional and psychological support needs
- Family and carer involvement preferences

## Communication Adaptations by Condition

**Aphasia (post-stroke)**: short sentences; yes/no questions; picture boards and Talking Mats; allow plenty of time; never complete sentences uninvited.

**Parkinson's (hypophonia — quiet voice, dysarthria)**: face-to-face; quiet environment; give time; ask the person to repeat if not understood rather than pretending.

**Dementia**: short sentences; one instruction at a time; 10-second processing time; no arguing with confusion; validation approach.

**Autism**: literal language; advance notice of changes; written or visual schedules; respect sensory sensitivities.

## The Role of the Multidisciplinary Team (MDT)

Neurological conditions require input from multiple professionals:
- **Physiotherapist**: mobility, balance, exercise programmes
- **Occupational Therapist (OT)**: daily living, equipment, home modifications
- **Speech and Language Therapist (SALT)**: communication, swallowing
- **District Nurse**: wound care, catheter, medication review
- **GP and Neurologist**: diagnosis, medication, reviews

Your role: implement the MDT plan, report changes, and ensure information flows between professionals through accurate documentation.`,
    workbook: `## Learner Workbook — Neurological Care Planning

### Activity 1 — Care Plan Content

**1.1** List FIVE things a care plan for a person with a neurological condition should include.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

### Activity 2 — Communication Adaptations

**2.1** For each condition, describe ONE specific communication strategy.

| Condition | Communication strategy |
| Aphasia (post-stroke) | |
| Parkinson's disease (quiet voice) | |
| Dementia | |

### Activity 3 — The MDT

**3.1** Name THREE members of the MDT and their primary role in supporting a person with a neurological condition.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**3.2** What is your role in relation to the MDT plan?

__________________________________________
__________________________________________

### Reflection

Why is it important to describe how a condition affects THIS specific person, rather than just using generic descriptions in a care plan?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "A seizure action plan for a person with epilepsy should include:", options: ["Generic first aid information only", "The trigger threshold for calling 999, when rescue medication is authorised, and the person's typical seizure pattern", "Only the names and doses of medications", "GP contact details only"], correctIndex: 1, explanation: "An epilepsy seizure action plan should be individualised — specifying the person's typical seizure type and duration, the exact trigger threshold for calling 999, whether they have emergency rescue medication and the conditions under which it should be given, and post-seizure care needs." },
      { question: "What is the correct approach when communicating with a service user who has aphasia?", options: ["Speak slowly and very loudly as hearing may be affected too", "Use short sentences, yes/no questions, allow plenty of time, and never complete their sentences uninvited", "Avoid conversation to prevent frustration", "Write everything down as they will understand written language better"], correctIndex: 1, explanation: "Aphasia affects language processing, not intelligence or hearing. Effective communication strategies include: short simple sentences, closed (yes/no) questions, alternative communication aids (pictures, Talking Mats), giving plenty of time, and allowing the person to communicate in their own way without interruption." },
      { question: "Which MDT professional primarily assesses and advises on swallowing difficulties (dysphagia) in a person with a neurological condition?", options: ["Physiotherapist", "Occupational Therapist", "Speech and Language Therapist (SALT)", "District Nurse"], correctIndex: 2, explanation: "The Speech and Language Therapist (SALT) assesses swallowing function and prescribes safe food textures and fluid consistencies for people with dysphagia. SALT advice must be followed precisely at every visit — it is a clinical safety instruction, not optional guidance." },
      { question: "Your role in relation to the MDT plan for a service user with a neurological condition is:", options: ["To update the care plan independently based on your observations", "To implement the MDT plan, accurately report changes, and ensure information flows through documentation", "To liaise directly with the neurologist about medication", "To decide which MDT recommendations to implement based on what you think is practical"], correctIndex: 1, explanation: "Care workers implement the MDT-agreed plan, monitor for changes, and ensure accurate documentation so information flows between professionals. You should not change care planning decisions unilaterally — changes require MDT input and manager involvement." },
    ],
  },

  // ══ COURSE 18: Stoma Care Fundamentals ════════════════════════════════════

  {
    courseId: 18, title: "Types of stoma and psychological support", orderIndex: 1,
    content: `## Types of Stoma and Psychological Support

A stoma is a surgically created opening on the abdomen through which waste exits the body into a pouch. Living with a stoma can have a profound psychological impact. Skilled, respectful care makes a significant difference to quality of life.

**CQC KLOE:** E3, C1. Colostomy UK; Urostomy Association; NICE CG131 — Colorectal Cancer.**

## Types of Stoma

**Colostomy**: from the colon (large intestine). Output is formed or semi-formed faeces. Usually located in the lower left abdomen.

**Ileostomy**: from the ileum (small intestine). Output is liquid to semi-liquid — more frequent, more acidic, and corrosive to peristomal skin. Usually lower right abdomen.

**Urostomy (ileal conduit)**: diverts urine; uses a section of ileum. The urostomy bag has a tap valve. Output is urine only.

**Temporary vs permanent**: temporary stomas (often loop stomas) may be reversed; permanent stomas (end stomas) are definitive.

## Anatomy of a Stoma Appliance

- **Stoma (mucosal surface)**: should be red and moist; similar to inside of mouth
- **Peristomal skin**: skin around the stoma — should look the same as elsewhere on the abdomen
- **Wafer/flange**: adhesive component; must be cut to 2–3 mm around the stoma
- **Pouch**: collects output; drainable (ileostomy/urostomy) or closed (colostomy)

A stoma that is pale, blue-grey, or black requires immediate reporting — this indicates poor blood supply (ischaemia).

## Psychological Aspects

Stoma formation causes profound change in body image and self-esteem. Common feelings: embarrassment, anxiety about leaks, sexual concerns, fear of social situations. Your role:
- Treat stoma care matter-of-factly; never show disgust
- Respect privacy throughout
- Listen to concerns without dismissing
- Signpost to Colostomy UK or the Ileostomy Association`,
    workbook: `## Learner Workbook — Types of Stoma

### Activity 1 — Types of Stoma

**1.1** Complete the table.

| Type | Source | Output consistency |
| Colostomy | | |
| Ileostomy | | |
| Urostomy | | |

**1.2** Why does ileostomy output require particularly careful skin management?

__________________________________________
__________________________________________

### Activity 2 — Stoma Appearance

**2.1** Describe what a healthy stoma should look like.

__________________________________________

**2.2** A service user's stoma appears blue-grey. What should you do?

__________________________________________

### Activity 3 — Psychological Support

**3.1** A service user who has recently had a stoma formed is very embarrassed about their bag. How would you approach stoma care to support their dignity?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Why is the psychological impact of a stoma just as important to address as the physical care needs?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "What output should you expect from an ileostomy?", options: ["Formed faeces similar to a colostomy", "Liquid to semi-liquid output containing digestive enzymes", "Urine only", "Solid infrequent output"], correctIndex: 1, explanation: "An ileostomy is created from the small intestine before water absorption occurs. Output is liquid to semi-liquid and contains digestive enzymes that are highly irritating to peristomal skin. Careful skin management is essential." },
      { question: "A stoma that appears blue-grey in colour indicates:", options: ["Normal variation in stoma colour", "Poor blood supply (ischaemia) — requires immediate reporting", "The appliance has been on too long", "A colour change from new medication"], correctIndex: 1, explanation: "A healthy stoma is red and moist. Blue-grey or blackening indicates ischaemia — compromised blood supply — which is a surgical emergency requiring immediate reporting to the manager and urgent clinical review." },
      { question: "The hydrocolloid wafer in a stoma appliance should be cut:", options: ["To exactly the size of the stoma", "2–3 mm larger than the stoma to allow for movement", "10 mm larger than the stoma", "Cut is not needed — standard sizes fit all stomas"], correctIndex: 1, explanation: "The wafer should be cut to leave 2–3 mm clearance around the stoma. Cutting too tight risks trauma to the stoma; cutting too large leaves peristomal skin exposed to corrosive output. Regular remeasuring is needed as the stoma changes size after surgery." },
      { question: "When should you show visible discomfort or disgust during stoma care?", options: ["When the output is unusually liquid", "Never — this compounds the service user's distress and undermines dignity", "It is acceptable to make brief comments to build rapport", "Only if the smell is very strong"], correctIndex: 1, explanation: "Displaying disgust, grimacing, or making comments about stoma care — even if unintentional — compounds the person's distress about their altered body image. A professional, matter-of-fact approach communicates that stoma care is respected clinical care, not something shameful." },
    ],
  },

  {
    courseId: 18, title: "Stoma bag changing procedure", orderIndex: 2,
    content: `## Stoma Bag Changing Procedure

Changing a stoma appliance requires technique, patience, and attention to skin health. Done well, it is a routine, dignified procedure. You must be trained and assessed as competent before performing stoma care independently.

**CQC KLOE:** S2, C1. Colostomy UK clinical guidance.**

## Before You Begin

- Gather all equipment: new appliance (pouch and wafer/flange), disposal bag, wipes, warm water, soft cloth/gauze, scissors, measuring guide, adhesive remover spray (if used)
- Wash hands; put on gloves and apron
- Ensure privacy; explain each step to the person
- Check the care plan for the specific appliance type and cutting size

## Removing the Old Appliance

1. Seal/close the pouch outlet (if drainable)
2. Use adhesive remover spray to release the wafer — do not pull sharply; work slowly from top to bottom
3. Dispose of the used pouch in a disposal bag (seal and discard)
4. Gently clean the stoma and peristomal skin with warm water and soft cloth/gauze — no soap unless specified
5. Pat dry thoroughly — never rub

## Assessing the Stoma and Skin

Before applying the new appliance, check:
- Stoma colour (should be red and moist)
- Stoma size (may change; use a measuring guide if needed)
- Peristomal skin (check for redness, soreness, or leakage marks)
- Report any concerns before applying the new appliance

## Applying the New Appliance

1. Cut the wafer to the correct size (2–3 mm clearance)
2. Apply skin barrier products if included in care plan
3. Warm the wafer briefly (body warmth) to improve adhesion
4. Apply firmly from bottom up; press and mould for 30–60 seconds
5. Secure the outlet; ensure all clips are in place
6. Remove gloves; wash hands; dispose of waste appropriately`,
    workbook: `## Learner Workbook — Stoma Bag Changing Procedure

### Activity 1 — Preparation

**1.1** List FIVE items you need to gather before changing a stoma appliance.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

### Activity 2 — The Procedure

**2.1** Describe how to remove the old stoma appliance correctly.

__________________________________________
__________________________________________
__________________________________________

**2.2** How should you clean the stoma and peristomal skin, and what should you avoid?

__________________________________________
__________________________________________

### Activity 3 — Assessment

**3.1** Before applying the new appliance, what should you check for?

Stoma: __________________________________________
Skin: __________________________________________

**3.2** You notice the peristomal skin is red and sore when you remove the old appliance. What should you do?

__________________________________________
__________________________________________

### Reflection

Why is it important to explain each step of the stoma bag change to the service user before and during the procedure?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "When removing a stoma appliance, you should:", options: ["Pull the wafer firmly and quickly to minimise discomfort", "Use adhesive remover spray and work slowly from top to bottom", "Remove it dry without any adhesive remover", "Ask the person to remove it themselves regardless of ability"], correctIndex: 1, explanation: "Pulling a stoma appliance sharply damages the peristomal skin and is painful. Adhesive remover spray is applied to gently release the wafer. Working slowly from top to bottom reduces skin trauma." },
      { question: "How should you clean the stoma and peristomal skin during an appliance change?", options: ["Using strong soap and vigorous rubbing", "With warm water and a soft cloth or gauze; pat dry — never rub", "Using alcohol wipes for thoroughness", "Cleaning is not required if the appliance hasn't leaked"], correctIndex: 1, explanation: "The stoma and peristomal skin should be cleaned gently with warm water and soft gauze or cloth. Pat dry thoroughly — rubbing can damage fragile stoma tissue and skin. Soap, antiseptics, and alcohol wipes can irritate the skin and are not routinely indicated." },
      { question: "The stoma wafer should be cut to leave how much clearance around the stoma?", options: ["Exactly flush with the stoma edge", "2–3 mm clearance around the stoma", "10 mm clearance to allow for movement", "No cutting needed — standard sizes are used"], correctIndex: 1, explanation: "2–3 mm clearance around the stoma is correct. Too tight risks stoma trauma; too large leaves peristomal skin exposed to corrosive stomal output, leading to skin breakdown." },
      { question: "You notice the peristomal skin is red and sore before applying the new appliance. What should you do?", options: ["Apply the new appliance as usual and monitor", "Apply an extra layer of wafer paste to cover the redness", "Report and document the skin condition before applying the new appliance; consult the care plan and your manager", "Ask the GP to visit before doing anything else"], correctIndex: 2, explanation: "Peristomal skin problems — redness, soreness, excoriation — require assessment and reporting before re-applying the appliance. Your manager and the stoma nurse specialist need to be informed. Specific skin barrier products or a different appliance type may be needed." },
    ],
  },

  {
    courseId: 18, title: "Stoma complications and reporting", orderIndex: 3,
    content: `## Stoma Complications and Reporting

Stoma complications are common, especially in the weeks and months following surgery. Recognising them early and reporting promptly prevents serious harm.

**CQC KLOE:** S2, E3. Colostomy UK clinical guidance; NICE CG131.**

## Common Stoma Complications

**Skin problems**:
- Peristomal skin irritation/excoriation: caused by leakage of output onto skin; ileostomy output is particularly corrosive
- Folliculitis: infected hair follicles around the stoma; often from incorrect shaving technique
- Skin allergies: reaction to the adhesive wafer or skin barrier products
- Contact dermatitis: similar appearance to excoriation

**Stoma problems**:
- **Prolapse**: the stoma protrudes more than usual from the abdomen — can range from minor to severe. Report to GP and stoma nurse; do not attempt to push it back unless specifically trained
- **Hernia**: peristomal hernia — bowel bulging around the stoma site. Report for assessment
- **Retraction**: the stoma recesses below skin level, making appliance fitting difficult and increasing leak risk
- **Stenosis**: narrowing of the stoma opening — may cause output changes
- **Ischaemia**: poor blood supply — blue-grey or black colouration — surgical emergency

**Output changes**:
- No output for more than 24 hours: possible blockage — report urgently (encourage fluids; massage abdomen gently if care plan instructs)
- Watery output with sudden onset: possible infection or blockage above stoma — report
- Blood in the pouch: small amounts from stoma surface (common); bright red or large amounts — report urgently

## When to Report Immediately

Report urgently to your manager (and ensure clinical review that day) for:
- Blue, grey, or black stoma
- No output for >24 hours
- Severe pain around the stoma
- Fever with stoma symptoms
- Large amounts of blood
- Stoma prolapse`,
    workbook: `## Learner Workbook — Stoma Complications

### Activity 1 — Skin Complications

**1.1** Why is ileostomy output particularly damaging to peristomal skin?

__________________________________________

**1.2** List THREE types of peristomal skin problem and one cause of each.

1. __________ — Cause: __________________________________________
2. __________ — Cause: __________________________________________
3. __________ — Cause: __________________________________________

### Activity 2 — Stoma Problems

**2.1** Describe what stoma prolapse is and what you should do if you observe it.

What it is: __________________________________________
Action: __________________________________________

**2.2** A service user's stoma has had no output for 30 hours. What would concern you and what should you do?

__________________________________________
__________________________________________

### Activity 3 — Reporting

**3.1** List FOUR situations that require you to report urgently to your manager for same-day clinical review.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Reflection

Why is early recognition and reporting of stoma complications so important for the service user's health and quality of life?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "A service user's stoma appears blue-grey in colour. This is:", options: ["Normal colour variation in some stoma types", "A sign of ischaemia (poor blood supply) — a surgical emergency requiring immediate reporting", "Expected when the person is cold", "Caused by a dietary change — advise fluids"], correctIndex: 1, explanation: "Blue-grey or black colouration of a stoma indicates ischaemia — compromised blood supply. Without prompt intervention, the stoma tissue can die. This must be reported immediately to your manager for urgent clinical review." },
      { question: "A service user's colostomy has had no output for 28 hours. What should you do?", options: ["This is normal — colostomies can vary widely", "Report urgently to your manager — no output for more than 24 hours may indicate a blockage", "Give the person a laxative from the medicine cabinet", "Wait another 24 hours before reporting"], correctIndex: 1, explanation: "No stoma output for more than 24 hours may indicate a blockage (stoma obstruction). This requires same-day clinical assessment. Encourage fluids if the care plan permits; gentle abdominal massage may be indicated in some care plans, but a blockage must be assessed by a clinician." },
      { question: "Small amounts of blood visible in the stoma pouch from the surface of the stoma are:", options: ["Always a medical emergency requiring 999", "Common — the stoma mucosa is fragile and bleeds easily from minor contact", "A sign of internal bleeding", "A normal result of the appliance being changed"], correctIndex: 1, explanation: "Small amounts of blood from the stoma surface are common and usually result from minor friction during cleaning or appliance changes. The stoma mucosa is fragile. However, bright red blood in large amounts, blood in the stool, or blood in the urine (from a urostomy) requires immediate reporting." },
      { question: "Peristomal skin excoriation (soreness) is most commonly caused by:", options: ["Using the wrong cleaning cloth", "Leakage of stomal output onto the surrounding skin, especially with ileostomies", "The service user touching the stoma too often", "Normal skin ageing"], correctIndex: 1, explanation: "Peristomal skin excoriation is most often caused by leakage of stomal output — particularly ileostomy output, which contains digestive enzymes that are highly corrosive to skin. Poor appliance fit, incorrect wafer size, or wafer lifting are common causes of leakage." },
    ],
  },

  {
    courseId: 18, title: "Nutrition, hydration and quality of life with a stoma", orderIndex: 4,
    content: `## Nutrition, Hydration and Quality of Life with a Stoma

A stoma does not prevent a person from living well. With good support, education, and adapted practice, people live full, active lives. Your role is to enable this — not to medicalise every aspect of living with a stoma.

**CQC KLOE:** R1, C1, E4. Colostomy UK; British Dietetic Association guidance.**

## Diet and Nutrition

Dietary needs depend on the stoma type. General principles:
- **Colostomy**: generally few dietary restrictions after initial recovery. Certain foods cause increased wind or odour (cabbage, onions, beans, fizzy drinks) — these are personal choices, not medical restrictions.
- **Ileostomy**: requires careful management of fluid and electrolyte intake. High-fibre foods (nuts, seeds, raw vegetables) may cause blockage, especially initially. High-output ileostomies require electrolyte drinks. Chew food well.
- **Urostomy**: maintain good fluid intake (2+ litres daily) to reduce UTI risk. Asparagus causes characteristic urine odour — normal.

## Hydration

Ileostomy output is high in fluid and electrolytes. People with high-output ileostomies are at risk of dehydration. Signs: dark urine, thirst, dizziness, dry mouth, reduced output. Encourage oral electrolyte drinks (e.g. St Mark's electrolyte mixture). Report signs of dehydration promptly.

## Odour Management

Odour is a significant concern for people with a stoma. Reassure the service user:
- Modern appliances have activated charcoal filters and are largely odour-proof
- Certain foods increase wind/odour; adapting diet can help
- Deodorising drops or sachets can be placed in the pouch
- Regular, timely appliance changes prevent odour leaks

## Quality of Life

People with stomas often face challenges around social activities, travel, intimacy, and swimming. Your role is to support them to participate fully in life — not to create dependency or anxiety. Refer to Colostomy UK, the Ileostomy and Internal Pouch Association, or the Urostomy Association for peer support and practical advice.`,
    workbook: `## Learner Workbook — Nutrition and Quality of Life

### Activity 1 — Diet by Stoma Type

**1.1** Why do people with ileostomies need to be especially careful about their diet compared to colostomy patients?

__________________________________________
__________________________________________

**1.2** What is the recommended daily fluid intake for a person with a urostomy, and why?

__________________________________________

### Activity 2 — Hydration and Dehydration

**2.1** List THREE signs of dehydration in a person with a high-output ileostomy.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 3 — Quality of Life

**3.1** A service user with a colostomy tells you they are embarrassed to eat with their family because of odour. What information or support could you offer?

__________________________________________
__________________________________________
__________________________________________

**3.2** Name ONE stoma support organisation and how they can help.

__________________________________________
__________________________________________

### Reflection

How can a care worker help a person with a stoma feel "normal" and supported to live fully, rather than making the stoma the focus of every interaction?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "People with a high-output ileostomy are at particular risk of:", options: ["Obesity", "Dehydration and electrolyte imbalance", "Constipation", "Vitamin B12 deficiency only"], correctIndex: 1, explanation: "Ileostomy output is rich in fluid and electrolytes. High-output ileostomies (>1.5–2 litres/day) carry a significant risk of dehydration and electrolyte imbalance (especially sodium and potassium). Oral electrolyte replacement (St Mark's mixture) may be prescribed. Report signs of dehydration promptly." },
      { question: "Why might high-fibre foods (nuts, seeds, raw vegetables) be a concern for people with a new ileostomy?", options: ["They cause the stoma to change colour", "They are high in calories and cause weight gain", "They may cause a blockage, especially if not chewed thoroughly", "They react with the adhesive on the stoma wafer"], correctIndex: 2, explanation: "High-fibre and high-residue foods can cause blockage in a new ileostomy, particularly in the early post-operative period when the stoma may be narrowed by swelling. Food should be introduced gradually, chewed thoroughly, and high-fibre foods reintroduced cautiously. Any concern about blockage requires urgent reporting." },
      { question: "A person with a urostomy notices their urine smells unusual after eating asparagus. This is:", options: ["A sign of a urinary tract infection — report urgently", "Normal — asparagus causes a characteristic urine odour", "An allergic reaction to asparagus", "An indication the urostomy bag needs replacing immediately"], correctIndex: 1, explanation: "Asparagus contains asparagusic acid, which is metabolised into sulphur-containing compounds that cause a characteristic urine odour. This is normal and harmless. It is important to reassure service users about this and other food-related changes to avoid unnecessary anxiety." },
      { question: "Which statement best describes the appropriate approach to quality of life for a person with a stoma?", options: ["The stoma should be the focus of all care activity to ensure health and safety", "The aim is to support full participation in life — social, physical and intimate activities", "Stoma care should always be completed before any social activities are discussed", "People with stomas should avoid social activities until they are comfortable managing independently"], correctIndex: 1, explanation: "A stoma does not prevent a full life. Modern appliances are reliable and largely odour-proof. Promoting participation in social, physical and intimate life is central to person-centred care and the well-being principle. Your role is to enable and encourage — not to create dependency or excessive medical focus." },
    ],
  },

  // ══ COURSE 19: Catheter Care & Continence Support ══════════════════════════

  {
    courseId: 19, title: "Understanding urinary catheters and continence", orderIndex: 1,
    content: `## Understanding Urinary Catheters and Continence

Continence problems affect a significant proportion of people receiving home care. Urinary catheters are used when other continence strategies are insufficient. As a care worker, you will be involved in monitoring catheter care and supporting the person's dignity and comfort.

**CQC KLOE:** E3, C1. RCN Catheter Care guidance; NICE — Healthcare-associated infections guidance.**

## Types of Urinary Catheter

**Indwelling catheter (Foley catheter)**: inserted into the bladder via the urethra; held in place by an inflated balloon. Connected to a drainage bag. Can remain in situ for weeks to months.

**Suprapubic catheter (SPC)**: inserted through the abdominal wall directly into the bladder — used when urethral catheterisation is not possible or suitable. Long-term; requires specialist insertion and removal.

**Intermittent self-catheterisation (ISC)**: the person inserts a catheter several times per day to empty the bladder; removed immediately. The gold standard for managing urinary retention in people able to perform the technique.

## Why People Have Catheters

- Urinary retention (inability to empty the bladder)
- Neurological conditions affecting bladder control (MS, stroke, spinal injury)
- Following surgery
- Palliative care — comfort management in end-of-life care
- Chronic urinary incontinence when other management has failed

## Continence Support Without a Catheter

Catheterisation should be a last resort. Consider first:
- **Bladder training**: regular prompted toileting
- **Pelvic floor exercises**
- **Fluid management**: adequate hydration; reduce caffeine and alcohol
- **Continence aids**: pads, pants, bed protection
- **Medications**: anticholinergics, mirabegron (for overactive bladder) — prescribed by GP`,
    workbook: `## Learner Workbook — Urinary Catheters and Continence

### Activity 1 — Types of Catheter

**1.1** Describe the difference between an indwelling catheter and a suprapubic catheter.

Indwelling: __________________________________________
Suprapubic: __________________________________________

**1.2** What is intermittent self-catheterisation (ISC) and why is it considered the gold standard for urinary retention?

__________________________________________
__________________________________________

### Activity 2 — Reasons for Catheterisation

**2.1** List THREE clinical reasons a person might have a urinary catheter.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 3 — Continence Support

**3.1** Before catheterisation, what continence strategies should be considered?

__________________________________________
__________________________________________

**3.2** How can adequate fluid intake actually help prevent urinary tract infections in catheterised patients?

__________________________________________
__________________________________________

### Reflection

A service user is distressed about having a catheter. How can you support their dignity and help them feel more comfortable?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "What type of catheter is inserted through the abdominal wall directly into the bladder?", options: ["Indwelling urethral catheter", "Suprapubic catheter", "Intermittent catheter", "Condom catheter"], correctIndex: 1, explanation: "A suprapubic catheter (SPC) is inserted through the abdominal wall directly into the bladder. It is used when urethral catheterisation is not possible or suitable. It requires specialist insertion and is typically a long-term arrangement." },
      { question: "Intermittent self-catheterisation (ISC) is considered the gold standard for urinary retention because:", options: ["It is the cheapest option", "It most closely replicates normal bladder function and significantly reduces infection risk compared to indwelling catheters", "It requires no training", "It is always available in care homes"], correctIndex: 1, explanation: "ISC most closely replicates normal bladder filling and emptying cycles, which reduces the risk of UTI, bladder stone formation, and bladder dysfunction associated with long-term indwelling catheters. It requires training and the ability to perform the technique, but is the preferred option when feasible." },
      { question: "Catheterisation should be:", options: ["The first choice for all continence problems", "A last resort after all other continence management strategies have been tried", "Used routinely to prevent incontinence", "Only used in hospital settings"], correctIndex: 1, explanation: "Catheterisation should only be used when all other continence management strategies (bladder training, pelvic floor exercises, fluid management, continence aids, medication) have been tried or are not appropriate. The risks of infection and other complications make indwelling catheters a last resort." },
      { question: "Adequate fluid intake in a catheterised person helps prevent urinary tract infections by:", options: ["Killing bacteria in the bladder", "Diluting urine and flushing bacteria through the catheter, reducing colonisation", "Making the urine more alkaline", "Preventing the catheter from blocking"], correctIndex: 1, explanation: "Adequate hydration — typically 1.5–2 litres daily — dilutes urine, which reduces bacterial concentration and helps flush bacteria through the urinary system. Concentrated urine is a breeding ground for bacteria and increases UTI risk in catheterised patients." },
    ],
  },

  {
    courseId: 19, title: "Catheter hygiene and CAUTI prevention", orderIndex: 2,
    content: `## Catheter Hygiene and CAUTI Prevention

Catheter-Associated Urinary Tract Infections (CAUTIs) are among the most common healthcare-associated infections. Most are preventable with good hygiene and correct catheter management.

**CQC KLOE:** S2. UKHSA catheter care bundle; NICE — Prevention and control of healthcare-associated infections.**

## How CAUTIs Occur

Bacteria enter the urinary system via several routes:
- **Intraluminal**: bacteria travel up inside the catheter
- **Extraluminal**: bacteria travel along the outside of the catheter
- **Biofilm formation**: bacteria colonise the catheter surface and form a protective biofilm

Most CAUTIs occur because of:
- Poor hand hygiene
- Breaking the closed drainage system
- Incorrect care of the catheter and drainage bag

## Catheter Hygiene Principles

**Hand hygiene**: wash hands thoroughly before and after any contact with the catheter or drainage system.

**Meatal/perineal care**: clean the urethral meatus (where catheter exits the body) during daily bathing — use soap and water; wipe from front to back (females); clean along the catheter outward from the body.

**Catheter fixation**: secure the catheter to the leg with a catheter fixation device — prevents traction on the urethra/bladder neck. Ensure there is a 2 cm loop of catheter to allow movement.

**Closed drainage system**: never disconnect the catheter from the drainage bag unless changing the bag. If disconnected, report to manager.

**Drainage bag position**: always keep below bladder level — prevents urine reflux back into the bladder.

**Bag emptying**: empty when 2/3 full using a clean jug; use gloves; do not allow the outlet tap to touch the jug.

## Signs of CAUTI

Fever, cloudy or offensive-smelling urine, increased sediment, suprapubic or loin pain, confusion (especially in older adults). Report all CAUTI concerns to your manager and the person's GP.`,
    workbook: `## Learner Workbook — Catheter Hygiene

### Activity 1 — CAUTI Prevention

**1.1** List THREE ways in which bacteria can enter the urinary system in a catheterised patient.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**1.2** Why must the closed drainage system never be broken (catheter disconnected from bag)?

__________________________________________
__________________________________________

### Activity 2 — Catheter Hygiene in Practice

**2.1** Describe how you would clean the meatal/perineal area of a female service user with a urinary catheter.

__________________________________________
__________________________________________

**2.2** Why must the drainage bag always be kept below the level of the bladder?

__________________________________________

### Activity 3 — Recognising CAUTI

**3.1** List FOUR signs that might indicate a catheter-associated urinary tract infection.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Reflection

Why is hand hygiene the most important intervention to prevent catheter-associated infections?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Why must the urinary drainage bag always be positioned below the level of the bladder?", options: ["To prevent the catheter pulling on the urethra", "To prevent urine from flowing back (refluxing) into the bladder, which carries bacteria", "To make it easier to read the urine volume", "For comfort during mobilisation only"], correctIndex: 1, explanation: "Urine reflux from the drainage bag back into the bladder carries bacteria directly into the urinary system. The drainage bag must always be kept below bladder level to ensure unidirectional urine flow." },
      { question: "When emptying a catheter drainage bag, you should:", options: ["Use the same jug for all service users and rinse between uses", "Put on gloves; use a clean jug; ensure the outlet tap does not touch the jug", "Remove the catheter from the bag to empty it", "Empty directly into the toilet without a jug"], correctIndex: 1, explanation: "Proper bag emptying technique prevents contamination. Use gloves, a clean dedicated jug, and ensure the outlet tap does not touch the jug or toilet bowl. Reusing containers between patients without disinfection spreads infection." },
      { question: "Which of the following signs may indicate a catheter-associated urinary tract infection (CAUTI)?", options: ["Clear colourless urine", "Cloudy, offensive-smelling urine with fever and confusion", "Yellow urine with strong smell (concentrated)", "A small amount of blood in the bag when the catheter is first inserted"], correctIndex: 1, explanation: "CAUTI signs include cloudy or offensive-smelling urine, fever, increased sediment, suprapubic or loin pain, and confusion (particularly in older adults — confusion may be the only sign). Report any of these changes to your manager and the GP." },
      { question: "Catheter fixation (securing the catheter to the leg) is important because:", options: ["It looks tidier and is easier to manage", "It prevents traction on the urethra and bladder neck, reducing trauma and discomfort", "It prevents the catheter from being pulled out accidentally by the service user", "It is required by CQC as a quality indicator"], correctIndex: 1, explanation: "Unsecured catheters move with body movement, creating traction on the urethra and bladder neck. This causes trauma, discomfort, urethral erosion, and bypass leakage. Proper fixation with a catheter holder, with a 2 cm loop of catheter to allow movement, prevents these complications." },
    ],
  },

  {
    courseId: 19, title: "Catheter bag management and reporting", orderIndex: 3,
    content: `## Catheter Bag Management and Reporting

Correct catheter bag management prevents infection, maintains comfort, and enables the early detection of problems. Accurate documentation of catheter-related observations is a key safety responsibility.

**CQC KLOE:** S2, E3. RCN Catheter Care guidance.**

## Types of Drainage Bag

**Leg bag**: worn on the thigh or calf; connected to the catheter during daytime use; allows mobility. Must be changed every 5–7 days (or per manufacturer's instruction and care plan).

**Night bag**: larger capacity; connected to the outlet of the leg bag at night (do not disconnect the leg bag from the catheter). Allows uninterrupted drainage overnight. Disposable; change daily.

**Flip-flow valve**: used instead of a drainage bag for people wishing to maintain natural bladder filling and voiding cycles. The person (or carer) opens the valve to drain at regular intervals. Not suitable for all patients — requires adequate bladder capacity.

## Bag Changing Technique

1. Wash hands; put on gloves and apron
2. Explain the procedure to the person
3. Prepare the new bag: remove from sterile packaging; check expiry date
4. Clamp or seal the outlet of the old bag
5. Swab the connection site with an alcohol wipe and allow to dry before disconnecting (if changing entire bag assembly)
6. Maintain the closed system — avoid disconnecting catheter from bag unless essential
7. Attach new bag; ensure connection is secure
8. Position below bladder level; secure to leg

## Observations and Documentation

Every visit involving catheter care should include documentation of:
- Urine colour, clarity, and approximate volume
- Any blood, sediment, or unusual smell
- Whether the catheter and fixation are intact
- Any complaints of pain or discomfort
- Bag emptying or change performed

## Catheter Bypassing

Urine leaking around the catheter (bypassing) indicates: catheter blockage, catheter too large, or bladder spasm. Report to your manager promptly.`,
    workbook: `## Learner Workbook — Catheter Bag Management

### Activity 1 — Types of Bag

**1.1** Describe the difference between a leg bag and a night bag, and how they are used together.

Leg bag: __________________________________________
Night bag: __________________________________________
How used together: __________________________________________

### Activity 2 — Bag Changing

**2.1** Number the correct steps for connecting a night bag to a leg bag.

☐ Ensure connection is secure; position below bladder level
☐ Wash hands; put on gloves
☐ Prepare new night bag; check expiry date
☐ Wipe connection with alcohol wipe; allow to dry
☐ Connect night bag to leg bag outlet port

### Activity 3 — Documentation

**3.1** List FIVE observations you should document every time you are involved with catheter care.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

**3.2** What is catheter bypassing, and what should you do if you observe it?

__________________________________________
__________________________________________

### Reflection

Why is consistent, accurate documentation of catheter observations so important for the service user's health?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "A night bag should be connected to:", options: ["Directly to the catheter, replacing the leg bag", "The outlet port of the leg bag without disconnecting the leg bag from the catheter", "A new sterile catheter each night", "It should replace all other bags for convenience"], correctIndex: 1, explanation: "The night bag connects to the outlet port of the leg bag. The leg bag remains connected to the catheter. Disconnecting the leg bag from the catheter to insert the night bag breaks the closed system and dramatically increases infection risk." },
      { question: "Urine that is bypassing (leaking around) the catheter is a sign of:", options: ["Normal catheter function", "Possible catheter blockage, catheter too large, or bladder spasm — requires reporting", "The catheter being correctly placed", "The night bag being disconnected"], correctIndex: 1, explanation: "Catheter bypassing indicates a problem: the catheter may be blocked (causing high bladder pressure), the balloon may be over-inflated, the catheter size may be too large causing bladder spasm, or there may be an obstruction. Report to your manager promptly for clinical review." },
      { question: "How often should a catheter leg bag typically be changed?", options: ["Daily", "Every 5–7 days (or per manufacturer's instruction and care plan)", "Every 4 weeks", "Only when visibly soiled"], correctIndex: 1, explanation: "Leg bags should be changed every 5–7 days, or more frequently per manufacturer's instructions and the individual care plan. Leaving bags beyond the recommended period increases biofilm formation and infection risk. Always follow your organisation's policy and the individual's care plan." },
      { question: "When documenting catheter observations, which of the following is most important to record?", options: ["Only the volume of urine drained", "Urine colour, clarity, smell, volume, any blood or sediment, catheter integrity, and any pain or discomfort", "Only whether the bag was changed or not", "The brand of catheter bag used"], correctIndex: 1, explanation: "Comprehensive catheter documentation enables early detection of infection (colour, clarity, smell changes) and other complications (blockage, bypassing, trauma signs such as blood). This documentation informs clinical reviews and protects both the service user and the care worker." },
    ],
  },

  {
    courseId: 19, title: "Dignity, continence promotion and specialist referral", orderIndex: 4,
    content: `## Dignity, Continence Promotion and Specialist Referral

Continence problems are among the most distressing conditions affecting the people you support. Preserving dignity and promoting continence — rather than defaulting to containment — is the gold standard of care.

**CQC KLOE:** C1, R1, E3. NICE — Urinary Incontinence and Pelvic Organ Prolapse (NG123). Bladder and Bowel Community.**

## The Emotional Impact of Continence Problems

Incontinence causes embarrassment, shame, social withdrawal, and depression. Many people do not mention it — they feel it is an inevitable consequence of ageing or a condition. Your role is to raise the subject sensitively:

"Lots of people I visit find this difficult — would you like to have a chat about whether there's anything that might help?"

## Continence Promotion Principles

**Toileting programmes**:
- **Prompted voiding**: ask the person if they need to go every 2–3 hours; assist immediately when they say yes
- **Scheduled/timed voiding**: toileting at fixed intervals regardless of urge

**Fluid management**:
- Adequate hydration reduces concentration of urine (reduced irritation) and reduces UTI risk
- Caffeine (coffee, tea, energy drinks) and alcohol are bladder irritants — offer alternatives
- Do not restrict fluids to manage incontinence — this worsens the problem

**Environmental modifications**:
- Ensure toilet is accessible; remove hazards
- Provide a commode if required
- Ensure clothing is easy to remove quickly (elastic waistbands)

**Pelvic floor exercises**: refer to GP for physiotherapy referral.

## When to Refer

Request GP/specialist review for:
- New-onset urinary incontinence
- Any change in catheter function
- Recurrent UTIs (3+ per year)
- Haematuria (blood in urine)
- Difficulty passing urine
- Suspected catheter-related infection`,
    workbook: `## Learner Workbook — Dignity and Continence Promotion

### Activity 1 — Emotional Impact

**1.1** How might a service user's daily life be affected by urinary incontinence?

__________________________________________
__________________________________________

**1.2** How would you sensitively raise the topic of continence with a service user who has not mentioned it?

__________________________________________
__________________________________________

### Activity 2 — Continence Promotion

**2.1** Describe TWO toileting programme approaches.

1. __________________________________________
2. __________________________________________

**2.2** Why should you never restrict a person's fluid intake to manage incontinence?

__________________________________________
__________________________________________

### Activity 3 — Environmental Adaptations

**3.1** List THREE environmental changes you could suggest to reduce continence accidents.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**3.2** List THREE clinical situations that warrant GP referral for a service user with continence needs.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Reflection

How can a care worker support a person with continence needs while maintaining their dignity and promoting as much independence as possible?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Why should fluid intake never be restricted to manage urinary incontinence?", options: ["Restricting fluids has no effect on continence", "Restricted fluids concentrate urine, irritate the bladder, increase UTI risk, and worsen incontinence", "Fluid restriction is an approved continence management strategy", "It is only restricted in care homes, not home care settings"], correctIndex: 1, explanation: "Fluid restriction worsens rather than helps incontinence. Concentrated urine irritates the bladder, increasing urgency and frequency. It also significantly increases UTI risk. Adequate hydration (1.5–2 litres daily) reduces bladder irritation and UTI risk." },
      { question: "Which of the following is an example of 'prompted voiding' as a continence management strategy?", options: ["Taking the person to the toilet at fixed intervals regardless of urge", "Asking the person every 2–3 hours if they need to go and assisting immediately when they say yes", "Providing a urinary catheter", "Restricting fluids after 6pm"], correctIndex: 1, explanation: "Prompted voiding involves regularly asking the person if they need to use the toilet (every 2–3 hours) and responding immediately when they indicate yes. This is different from scheduled/timed voiding, where the person is taken to the toilet at fixed intervals regardless of urge." },
      { question: "Caffeine and alcohol are described as bladder irritants. This means they:", options: ["Cause urinary tract infections", "Increase urinary urgency and frequency in people with an overactive bladder", "Are always contraindicated in older adults", "Only affect people with a catheter"], correctIndex: 1, explanation: "Caffeine and alcohol are diuretics (increase urine production) and bladder irritants (stimulate the overactive detrusor muscle). Reducing caffeine intake — replacing with decaffeinated alternatives — can significantly reduce urinary urgency and frequency in people with overactive bladder." },
      { question: "New-onset urinary incontinence in an older adult who was previously continent should be:", options: ["Accepted as a normal part of ageing", "Managed immediately with a urinary catheter", "Reported to the manager and referred for GP assessment to identify any treatable cause", "Managed only with continence pads"], correctIndex: 2, explanation: "New-onset incontinence in a previously continent person requires medical assessment. Treatable causes include UTI, urinary retention with overflow, medication side-effects, constipation, delirium, or new neurological conditions. Catheterisation without assessment is inappropriate and potentially harmful." },
    ],
  },

  // ══ COURSE 20: Oral Health & Personal Care ═════════════════════════════════

  {
    courseId: 20, title: "Importance of oral health in care", orderIndex: 1,
    content: `## The Importance of Oral Health in Care

Oral health is a significant quality indicator for CQC and a direct measure of care quality. Poor oral health causes pain, infection, difficulty eating, and contributes to malnutrition, aspiration pneumonia, and cognitive decline. It is frequently neglected in care settings and is a common finding in CQC enforcement actions.

**CQC KLOE:** S2, E3. NICE NG48 — Oral Health for Adults in Care Homes. NHS England — Oral Health in Care Homes resources.**

## Why Oral Health Matters

- Dental pain drives behaviour change (refusing food, agitation, crying, withdrawal) — especially in people who cannot communicate pain verbally
- Oral bacteria can enter the bloodstream, causing endocarditis and contributing to aspiration pneumonia
- Poor oral health → difficulty chewing → dietary restriction → malnutrition
- Oral thrush (Candida) — very common in older adults, people on steroids or antibiotics, people with dentures
- Loss of dentition leads to social withdrawal and loss of confidence

## NICE NG48 Requirements

The NICE guideline on oral health for adults in care settings specifies:
- An **oral health assessment** must be completed when a person starts receiving care and reviewed regularly
- Daily oral care must be provided: **twice daily brushing** using fluoride toothpaste
- Any oral health concerns must be referred promptly to a dentist
- Staff must receive **training in oral health care**

## Your Responsibilities

During every visit involving personal care:
- Offer or assist with brushing teeth/dentures if not done in your presence
- Check the mouth for sores, ulcers, broken teeth, signs of thrush, dry mouth, or bleeding gums
- Report any concerns to your manager
- Record oral care provided in the care notes`,
    workbook: `## Learner Workbook — Oral Health in Care

### Activity 1 — Why Oral Health Matters

**1.1** List THREE ways in which poor oral health affects overall health and quality of life.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**1.2** How might undiagnosed dental pain present in a service user with dementia who cannot communicate pain verbally?

__________________________________________
__________________________________________

### Activity 2 — NICE NG48

**2.1** What does NICE NG48 require regarding oral health in care?

__________________________________________
__________________________________________

**2.2** How frequently should teeth or dentures be brushed?

__________________________________________

### Activity 3 — Your Responsibilities

**3.1** During a personal care visit, you notice the service user's mouth has white patches on the tongue and inner cheeks. What might this indicate, and what should you do?

__________________________________________
__________________________________________

### Reflection

Why is oral health often neglected in care settings, and what can you do as an individual care worker to ensure it is not overlooked during your visits?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "NICE guideline NG48 requires that oral health assessment should be completed:", options: ["Annually only", "When a person starts receiving care and reviewed regularly", "Only if the person requests it", "Only by a dentist, not care workers"], correctIndex: 1, explanation: "NICE NG48 requires an oral health assessment when a person begins receiving care, and that this is reviewed regularly. The assessment includes the condition of teeth, gums, dentures, and oral tissues, and forms the basis of an oral care plan." },
      { question: "A service user with dementia is unusually agitated, refusing food, and crying during personal care. You have not identified any physical cause. What should you consider?", options: ["This is normal behaviour in dementia", "They may be in dental pain — oral health should be assessed", "They need their anxiety medication reviewed", "Environmental factors such as temperature"], correctIndex: 1, explanation: "Dental pain is a common cause of behaviour change in people with dementia who cannot communicate pain verbally. Tooth decay, oral ulcers, poorly fitting dentures, and oral thrush all cause significant pain. Always consider oral health as a potential source of unmet need when behaviour changes occur." },
      { question: "White patches on the tongue and inner cheeks of a service user are most likely to indicate:", options: ["Normal variation in oral tissue", "Oral thrush (Candida) — a fungal infection requiring medical treatment", "Improved hydration", "A reaction to toothpaste"], correctIndex: 1, explanation: "White patches on the oral mucosa (tongue, inner cheeks) are a classic sign of oral thrush (oral Candidiasis). This is common in older adults, people on inhaled steroids or antibiotics, people with dry mouth, and denture wearers. It requires antifungal treatment prescribed by a GP or dentist. Report promptly." },
      { question: "Oral bacteria that enter the bloodstream can cause:", options: ["Only dental caries", "Endocarditis and contribute to aspiration pneumonia", "No systemic harm — bacteria are confined to the mouth", "Only digestive problems"], correctIndex: 1, explanation: "Oral bacteria — particularly from gum disease — can enter the bloodstream (bacteraemia) and cause endocarditis (infection of the heart valves). Oral bacteria also colonise the throat and can be aspirated into the lungs, causing aspiration pneumonia — a leading cause of death in older adults and people with dysphagia." },
    ],
  },

  {
    courseId: 20, title: "Oral care technique and denture care", orderIndex: 2,
    content: `## Oral Care Technique and Denture Care

Providing oral care is a skilled activity that requires correct technique. Done poorly, it causes pain, damaged teeth and gums, and embarrassment. Done well, it maintains oral health, comfort, and dignity.

**CQC KLOE:** S2, C1. NICE NG48. British Dental Association; NHS Clinical Knowledge Summaries.**

## Oral Care for Natural Teeth

**Equipment**: soft-bristled toothbrush, fluoride toothpaste (at least 1350–1500 ppm fluoride for adults), dental floss or interdental brushes (where in care plan), mouthwash (if prescribed).

**Technique**:
1. Position the person comfortably — seated upright; head slightly forward if swallowing is a concern
2. Apply a pea-sized amount of toothpaste
3. Brush using small circular movements; 45° angle to the gum line
4. Cover all surfaces: outer, inner, and biting surfaces
5. Gently brush the tongue
6. Spit out toothpaste — do not rinse with water if possible (fluoride should remain)
7. The process should take 2 minutes

**For people with dysphagia**: use a modified technique per SALT advice; suction toothbrush may be appropriate; never rinse if aspiration risk.

## Denture Care

**Daily removal and cleaning**: remove dentures at night and soak in cold water or denture solution (not hot water — warps acrylic). Brush with a soft brush and mild soap or denture paste (not toothpaste — too abrasive).

**Cleaning the mouth**: when dentures are out, clean the gums, tongue, and roof of the mouth with a soft brush or gauze.

**Fit checks**: ill-fitting dentures cause ulcers, difficulty eating, and aspiration risk. Report fit concerns to manager for dentist referral.

**Labelling**: mark dentures with the person's name (using a denture marker) to prevent loss in care settings.

**Storage**: label the denture pot; store in clean water when not being worn.`,
    workbook: `## Learner Workbook — Oral Care Technique and Denture Care

### Activity 1 — Brushing Technique

**1.1** Describe the correct technique for brushing a service user's teeth.

Position: __________________________________________
Technique: __________________________________________
Duration: __________________________________________

**1.2** Why should you not rinse the mouth with water immediately after brushing?

__________________________________________

### Activity 2 — Denture Care

**2.1** Describe how dentures should be cleaned at night.

__________________________________________
__________________________________________

**2.2** A service user complains their dentures don't fit properly. What should you do?

__________________________________________
__________________________________________

### Activity 3 — People with Dysphagia

**3.1** What modifications might be needed to oral care for a service user with dysphagia?

__________________________________________
__________________________________________

### Reflection

How would you approach oral care for a service user with dementia who resists opening their mouth?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "When brushing a service user's teeth, what type of movement should you use?", options: ["Long sweeping horizontal movements across all surfaces", "Small circular movements at a 45° angle to the gum line", "Vigorous back-and-forth scrubbing", "Only vertical movements to clean between the teeth"], correctIndex: 1, explanation: "The recommended technique is small circular movements at a 45° angle to the gum line. This ensures removal of plaque at the gum margin where decay and gum disease begin. Long horizontal scrubbing movements can damage gums and tooth enamel." },
      { question: "Dentures should be stored overnight in:", options: ["Hot water to sterilise them", "Toothpaste to keep them fresh", "Cold water or a denture cleaning solution", "Dry, in a labelled container"], correctIndex: 2, explanation: "Dentures should be stored in cold water or a denture cleaning solution overnight. Hot water warps acrylic dentures, permanently altering their shape and fit. Denture cleaning tablets in cold water are effective and commonly recommended." },
      { question: "For a service user with dysphagia who needs oral care, which modification may be required?", options: ["Brushing more vigorously to ensure thorough cleaning", "A suction toothbrush and following SALT guidance; avoiding rinsing if aspiration risk", "Skipping oral care as it is too risky", "Using large amounts of water to rinse thoroughly"], correctIndex: 1, explanation: "For people with dysphagia, standard oral care is modified to reduce aspiration risk. A suction toothbrush removes fluids and toothpaste simultaneously. Following SALT-prescribed precautions is essential. Rinsing is often avoided or replaced with specific techniques to prevent aspiration." },
      { question: "Why should toothpaste not be used to clean acrylic dentures?", options: ["Toothpaste contains fluoride which damages dentures", "Toothpaste is too abrasive for acrylic and will scratch the denture surface, harbouring bacteria", "Toothpaste is for natural teeth only for aesthetic reasons", "Toothpaste has no cleaning effect on denture material"], correctIndex: 1, explanation: "Regular toothpaste contains abrasive particles designed for tooth enamel. Used on acrylic dentures, these abrasives scratch the surface, creating microscopic furrows that harbour bacteria and accelerate denture deterioration. Use a soft brush with mild soap or specific denture cleaning paste." },
    ],
  },

  {
    courseId: 20, title: "Recognising oral health problems", orderIndex: 3,
    content: `## Recognising Oral Health Problems

You do not need to be a dental professional to notice oral health problems that require referral. Regular observation during care visits is an important safeguarding function. Many serious conditions are treatable if caught early.

**CQC KLOE:** S2, E3. NICE NG48. NHS Oral Health — cancer awareness resources.**

## What to Look For

During any personal care visit that includes oral care, observe:

**Gums**: should be pink and firm. Report: redness, swelling, bleeding, recession.

**Teeth**: should be intact. Report: broken or chipped teeth, visible decay (dark brown or black spots/holes), loose teeth.

**Oral mucosa (inner cheeks, tongue, roof of mouth, floor of mouth)**:
- White patches that will not wipe off: possible oral thrush OR leukoplakia (pre-cancerous) — report
- Red patches: possible erythroplakia (high malignancy risk) — report
- Ulcers lasting more than 3 weeks — must be referred urgently to a dentist or GP (possible oral cancer)
- Ulcers that are recurring and painful: aphthous ulcers (common, usually benign) — report if new or unusual

**Dry mouth (xerostomia)**: common in people on certain medications; increases caries and oral thrush risk. Encourage fluid intake; artificial saliva products may be prescribed.

**Lips and corners of mouth**: angular cheilitis (cracking at corners) — common in denture wearers and people with B-vitamin deficiency; report for referral.

## Oral Cancer

Oral cancer is the 6th most common cancer globally. Risk factors: tobacco, alcohol, HPV. Early signs: persistent ulcers (>3 weeks), red or white patches, unexplained lumps, difficulty swallowing. Any suspicion requires same-day GP or urgent dental referral.

## Your Referral Pathway

Report any oral health concern to your manager, who will arrange a dentist or GP referral. Document your observation in the care records with the date and a factual description.`,
    workbook: `## Learner Workbook — Recognising Oral Health Problems

### Activity 1 — Signs to Report

**1.1** Describe TWO signs you would observe in the mouth that would require you to report to your manager.

Sign 1: __________________________________________
Why it concerns you: __________________________________________

Sign 2: __________________________________________
Why it concerns you: __________________________________________

### Activity 2 — Red Flags

**2.1** An ulcer in a service user's mouth has been present for four weeks and is not healing. What should happen?

__________________________________________
__________________________________________

**2.2** Why is an ulcer lasting more than 3 weeks considered a red flag in oral health?

__________________________________________

### Activity 3 — Dry Mouth

**3.1** A service user on multiple medications has a very dry mouth. List TWO ways you can help manage this.

1. __________________________________________
2. __________________________________________

### Reflection

You are the person most likely to notice early signs of oral health problems in the people you support. How can you make routine mouth checks a normal part of your care visits?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "An ulcer in a service user's mouth that has been present for more than 3 weeks should be:", options: ["Monitored for another month before reporting", "Treated with over-the-counter mouth gel", "Reported to your manager urgently for same-day dental or GP referral — possible oral cancer", "Accepted as a chronic problem"], correctIndex: 2, explanation: "A persistent mouth ulcer lasting more than 3 weeks is a red flag for oral cancer. Early diagnosis dramatically improves survival rates. This requires urgent dental or GP referral — not a wait-and-see approach. Document your observation and report immediately." },
      { question: "White patches inside the mouth that will NOT wipe off may indicate:", options: ["Food debris that needs more thorough brushing", "Oral thrush OR leukoplakia (pre-cancerous lesion) — both require reporting", "A normal variation in oral mucosa", "Dehydration"], correctIndex: 1, explanation: "White patches that cannot be wiped off are either leukoplakia (a potentially pre-malignant lesion requiring urgent dental assessment) or oral thrush (Candida — a fungal infection requiring antifungal treatment). Both require reporting and referral. This is distinct from white patches that wipe away, which may be food debris or thrush that responds to antifungals." },
      { question: "Dry mouth (xerostomia) in an older adult is commonly caused by:", options: ["Drinking too much water", "Medication side-effects — many medicines reduce saliva production", "A sign of diabetes only", "Normal ageing with no specific cause"], correctIndex: 1, explanation: "Dry mouth is a very common side-effect of many medications — antidepressants, antihistamines, diuretics, antihypertensives, and many others. It significantly increases the risk of dental caries and oral thrush. Management includes encouraging fluid intake, artificial saliva products, and medication review." },
      { question: "Angular cheilitis (cracking at the corners of the mouth) is commonly associated with:", options: ["Excessive fluid intake", "Denture wearers and those with B-vitamin deficiency", "Brushing teeth too vigorously", "Strong mouthwash use"], correctIndex: 1, explanation: "Angular cheilitis — painful cracking, redness and fissuring at the corners of the mouth — is common in denture wearers (ill-fitting dentures cause skin folding), people with nutritional deficiencies (B vitamins, iron), and people who are immunocompromised. It is often caused or complicated by Candida and bacterial infection." },
    ],
  },

  // ══ COURSE 21: Pressure Area Care & Prevention ════════════════════════════

  {
    courseId: 21, title: "Understanding pressure injuries and risk factors", orderIndex: 1,
    content: `## Understanding Pressure Injuries and Risk Factors

Pressure injuries (also called pressure ulcers or bedsores) are areas of damage to the skin and underlying tissue caused by prolonged pressure, shear, and friction. They are largely preventable — their occurrence in a care setting is a significant quality and safety failure.

**CQC KLOE:** S2, S3. NICE NG89 — Pressure Ulcers. NHSI — Patient Safety Alerts on pressure ulcers.**

## Categories of Pressure Injury

**Category 1**: non-blanchable redness of intact skin. Skin discolouration that does not go white when pressed — early warning sign. Do not ignore Category 1 injuries.

**Category 2**: partial thickness skin loss involving epidermis, dermis, or both. Presents as a shallow open wound or blister.

**Category 3**: full thickness skin loss; subcutaneous tissue may be visible; bone, tendon, and muscle not exposed.

**Category 4**: full thickness tissue loss with exposed bone, tendon, or muscle.

**Unstageable**: depth unknown due to slough or eschar covering the wound.

**Deep tissue injury**: purple or maroon localised discolouration of intact skin — indicates deep damage from shear or pressure.

## Risk Factors

**Intrinsic (person-related)**:
- Reduced mobility or immobility
- Poor nutrition and hydration (malnutrition is a major risk factor)
- Incontinence — moisture damage softens skin
- Advanced age — skin thins and becomes more fragile
- Reduced sensation — person cannot feel discomfort
- Cognitive impairment — person cannot report discomfort

**Extrinsic (environment-related)**:
- Prolonged pressure from a surface
- Shear forces (sliding in a chair)
- Friction (being dragged across a surface)
- Moisture (perspiration, incontinence)

## Pressure Injury Risk Assessment

Validated tools (Waterlow, Braden, Norton) calculate risk scores. Risk assessment must be completed on commencement of care and reviewed after any change in the person's condition.`,
    workbook: `## Learner Workbook — Pressure Injuries and Risk Factors

### Activity 1 — Categories

**1.1** Describe what you would see in a Category 1 pressure injury, and why it is important not to ignore it.

What you see: __________________________________________
Why important: __________________________________________

**1.2** What is the difference between a Category 2 and Category 3 pressure injury?

Category 2: __________________________________________
Category 3: __________________________________________

### Activity 2 — Risk Factors

**2.1** List TWO intrinsic and TWO extrinsic risk factors for pressure injuries.

Intrinsic: __________ and __________
Extrinsic: __________ and __________

**2.2** Why is malnutrition a significant risk factor for pressure injury development?

__________________________________________
__________________________________________

### Activity 3 — Observation

**3.1** During a care visit, you notice a reddened area on a service user's sacrum (base of spine). When you press the area, the redness does not go white (non-blanchable). What should you do?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Pressure injuries in care settings are considered largely preventable. What does this mean for care workers' professional responsibilities?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "A Category 1 pressure injury is characterised by:", options: ["A full thickness wound with exposed bone", "Non-blanchable redness of intact skin that does not go white when pressed", "A blister or shallow open wound", "Purple discolouration with deep tissue damage"], correctIndex: 1, explanation: "Category 1 is the earliest stage — non-blanchable erythema (redness) of intact skin. Non-blanchable means when you press the area with a finger, the skin does not go white. This indicates capillary damage from pressure and is an urgent warning sign requiring immediate intervention to prevent progression." },
      { question: "Which of the following is the most significant intrinsic risk factor for pressure injury development?", options: ["Having a hospital appointment", "Reduced mobility combined with poor nutrition", "Drinking too much fluid", "Using a foam mattress"], correctIndex: 1, explanation: "Reduced mobility (inability to reposition) combined with poor nutrition (inadequate protein and calories for tissue repair) are among the most significant intrinsic risk factors. Malnutrition weakens skin integrity and slows healing; immobility means sustained pressure without relief." },
      { question: "Shear forces contribute to pressure injury. What causes shear?", options: ["Pressing directly down on the skin", "Sliding down a chair or bed, creating internal tissue distortion", "Moisture from incontinence", "Cold room temperature"], correctIndex: 1, explanation: "Shear occurs when layers of tissue move in opposite directions — for example, when a person slides down a chair, the skin stays stuck to the surface while deeper tissues move. This causes internal damage to blood vessels and tissues, often leading to deep tissue injuries beneath intact skin." },
      { question: "When must a pressure injury risk assessment be completed?", options: ["Once a year at the annual care plan review", "At the start of care and after any change in the person's condition", "Only when a pressure injury is already present", "When the GP requests it"], correctIndex: 1, explanation: "NICE NG89 requires that a pressure injury risk assessment be completed when a person first starts receiving care and repeated whenever there is a change in condition (illness, reduced mobility, change in nutrition). Risk assessment informs the preventive measures in the care plan." },
    ],
  },

  {
    courseId: 21, title: "Repositioning, skin inspection and pressure-relieving equipment", orderIndex: 2,
    content: `## Repositioning, Skin Inspection and Pressure-Relieving Equipment

Prevention is far better than treatment. The three pillars of pressure injury prevention are: regular repositioning, regular skin inspection, and the use of appropriate pressure-relieving equipment.

**CQC KLOE:** S2, S3. NICE NG89. NHSI — Patient Safety Alerts.**

## Repositioning

The goal of repositioning is to relieve pressure on vulnerable areas before damage occurs. Repositioning must be individualised based on risk assessment.

**General principles**:
- Repositioning frequency depends on risk assessment — may be every 2, 3, or 4 hours
- Always follow the care plan for frequency and preferred positions
- The 30° tilt position (laterally) is preferable to 90° full lateral as it distributes weight more evenly
- Document every repositioning episode: time, position, skin condition

**Common pressure points**: sacrum, heels, ischial tuberosities (sitting bones), trochanters (hips), ankles, elbows, occiput (back of head), ears (in bed).

**Sitting**: the sacrum and ischial tuberosities are at greatest risk. Encourage changing position every hour; use a cushion if assessed. People must not sit in a chair for extended periods without being assessed.

## Skin Inspection

Inspect pressure-prone areas at every care visit. Look for:
- Redness (non-blanchable — Category 1 or higher)
- Discolouration (especially purple/maroon — deep tissue injury)
- Warmth, hardness, or oedema compared to surrounding tissue
- Skin breakdown, blistering, or open wounds
- Pain or discomfort reported by the person

Document findings and report any new or worsening pressure injury immediately.

## Pressure-Relieving Equipment

- **Pressure-relieving mattresses**: foam (static) or alternating air (dynamic) — prescribed based on risk
- **Cushions**: for wheelchair or armchair users — gel, foam or air depending on assessment
- **Heel protectors**: elevate heels off the surface; not all heel supports are pressure-relieving — check they meet the standard
- Equipment must be used correctly — a deflated or incorrect mattress increases risk`,
    workbook: `## Learner Workbook — Repositioning and Skin Inspection

### Activity 1 — Repositioning

**1.1** List FIVE common pressure points you should inspect during repositioning.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

**1.2** Why is the 30° tilt position preferred over a full 90° lateral position?

__________________________________________
__________________________________________

### Activity 2 — Skin Inspection

**2.1** During a personal care visit, describe how you would inspect a service user's pressure-prone areas.

__________________________________________
__________________________________________
__________________________________________

**2.2** What specific signs would prompt you to report immediately?

__________________________________________
__________________________________________

### Activity 3 — Equipment

**3.1** What is the difference between a static foam pressure-relieving mattress and a dynamic alternating air mattress?

Static: __________________________________________
Dynamic: __________________________________________

**3.2** You notice a service user's alternating air mattress is not inflating properly. What should you do?

__________________________________________

### Reflection

Repositioning schedules in care plans must be followed precisely. What could happen if repositioning is missed or documented without it actually being done?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Which skin sign at a pressure area is most urgently concerning and requires immediate reporting?", options: ["Pink skin that goes white when pressed (blanchable)", "Non-blanchable redness that does not go white when pressed", "Minor dryness of the skin", "A faint red line from the bed sheet"], correctIndex: 1, explanation: "Non-blanchable redness (Category 1 pressure injury) indicates that capillary occlusion and early tissue damage have already occurred. Blanchable redness indicates temporary hyperaemia that resolves when pressure is relieved. Non-blanchable redness requires immediate intervention and reporting to prevent progression." },
      { question: "Common pressure points for a person sitting in a chair include:", options: ["The forehead and nose", "The ischial tuberosities (sitting bones) and sacrum", "The fingers and palms", "The shoulders and clavicle"], correctIndex: 1, explanation: "When sitting, weight is concentrated on the ischial tuberosities (sitting bones) and, if slumping occurs, the sacrum and coccyx. Pressure injury in these areas is common for people who spend long periods sitting. Regular position changes, cushions assessed for the individual, and skin inspection are essential." },
      { question: "When repositioning a service user, what must you document?", options: ["Only document if you notice a skin change", "Time of repositioning, position used, and skin condition observed", "Only the time of repositioning", "You do not need to document routine repositioning"], correctIndex: 1, explanation: "Every repositioning episode must be documented with the time, position used, and the condition of the skin at that time. This documentation provides evidence of care delivered, enables pattern recognition, and creates an audit trail for CQC inspections." },
      { question: "A service user's alternating air mattress appears flat and not inflating. What should you do?", options: ["Continue repositioning on the flat mattress until it can be replaced", "Report immediately to your manager — a non-functioning mattress significantly increases pressure injury risk", "Inflate it manually using the valve", "Turn the person on their side and leave the mattress to cycle"], correctIndex: 1, explanation: "A non-functioning alternating air mattress provides no pressure relief and may be worse than no mattress (it can cause additional pressure problems). Report immediately. The person is at high risk of pressure injury until the equipment is replaced or repaired." },
    ],
  },

  {
    courseId: 21, title: "Wound assessment and reporting", orderIndex: 3,
    content: `## Wound Assessment and Reporting

If a pressure injury develops despite preventive measures, your role is to identify it, document it accurately, and ensure the person receives appropriate clinical care. You are not expected to provide wound care beyond your training — but you are expected to recognise and report.

**CQC KLOE:** S2, S3. NICE NG89 — Pressure Ulcers. CQC — Learning from Safety Incidents.**

## What to Assess and Document

When you identify or observe a pressure injury, document:
- **Location**: exact anatomical site
- **Size**: approximate dimensions (length × width) if trained and instructed to do so
- **Category**: if able to assess (refer to your training)
- **Wound bed**: colour and tissue type (red/pink = healing tissue; yellow = slough; black = necrosis)
- **Surrounding skin**: redness, swelling, warmth, oedema, discolouration
- **Wound edges**: undermining (skin overhanging the wound)
- **Exudate (fluid)**: amount (none, minimal, moderate, heavy), consistency (clear, cloudy, bloody, purulent)
- **Odour**: none, slight, moderate, offensive
- **Pain**: does the person report pain at or around the wound?

## Signs of Infection in a Wound

Report urgently if you observe:
- Increasing redness, warmth, or swelling around the wound
- Purulent (pus-like) exudate — green, yellow, or brown
- Offensive odour
- Wound not healing or getting larger
- Fever or general deterioration

These may indicate wound infection or cellulitis — requiring urgent medical review.

## Moisture-Associated Skin Damage (MASD)

Not all skin damage is pressure-related. MASD occurs from prolonged contact with moisture (urine, faeces, sweat). It appears as diffuse redness over a broad area, unlike the more localised pressure injury.

MASD prevention: prompt continence management, moisture barrier creams, breathable skin protectors. Report new MASD to your manager for care plan review.`,
    workbook: `## Learner Workbook — Wound Assessment and Reporting

### Activity 1 — What to Document

**1.1** You are asked to document your observations of a pressure area on a service user's heel. List SIX things you should observe and record.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________
6. __________________________________________

### Activity 2 — Signs of Infection

**2.1** List FOUR signs of wound infection that require urgent reporting.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 3 — MASD

**3.1** What is moisture-associated skin damage (MASD) and how does it differ from a pressure injury?

MASD: __________________________________________
Difference: __________________________________________

**3.2** How can MASD be prevented during care visits?

__________________________________________
__________________________________________

### Reflection

CQC classifies avoidable pressure injuries as serious safety incidents. Why does this responsibility fall on all care workers, not just nursing staff?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Purulent (pus-like) wound exudate is:", options: ["A normal part of wound healing", "An urgent sign of wound infection requiring immediate reporting and clinical review", "A sign that the wound is drying out", "Only relevant if accompanied by fever"], correctIndex: 1, explanation: "Purulent exudate — green, yellow, or brown pus-like fluid — is a sign of wound infection. Combined with increasing redness, warmth, swelling, or offensive odour, it indicates serious local (and potentially systemic) infection requiring urgent medical review." },
      { question: "Moisture-Associated Skin Damage (MASD) is best described as:", options: ["The same as a Category 1 pressure injury", "Diffuse skin damage from prolonged contact with moisture (urine, faeces, sweat), distinct from pressure injury", "Only caused by sweat and perspiration", "A condition only seen in people with stomas"], correctIndex: 1, explanation: "MASD is diffuse skin damage resulting from prolonged exposure to moisture — urine, faeces, wound exudate, or perspiration. It presents as diffuse redness over a broad area, unlike the more focal, defined presentation of a pressure injury, though both can coexist." },
      { question: "When documenting a pressure wound, the term 'slough' refers to:", options: ["A black area of dead tissue (necrosis)", "Yellow or grey soft necrotic tissue that is present in the wound bed", "Healthy pink granulation tissue", "The wound edge appearance"], correctIndex: 1, explanation: "Slough is devitalised (dead) tissue in the wound bed that appears yellow, grey, green or brown — often described as stringy or moist. It impairs wound healing and may require debridement. It is distinct from eschar (black, hard, necrotic tissue) and from healthy granulation tissue (red/pink and moist)." },
      { question: "As a care worker, your primary responsibility when you identify a new pressure injury is to:", options: ["Apply a dressing from the household first aid kit", "Identify, document accurately and report to your manager for clinical review and care plan update", "Leave it and check if it is still there at the next visit", "Contact the GP directly without informing your manager"], correctIndex: 1, explanation: "Your immediate responsibilities are to identify the injury, document it accurately (location, appearance, any pain), and report to your manager so that clinical assessment and care plan review can be arranged. Applying dressings without appropriate training and without being instructed to is not within your role." },
    ],
  },

  {
    courseId: 21, title: "Nutrition, hydration and skin care in pressure prevention", orderIndex: 4,
    content: `## Nutrition, Hydration and Skin Care in Pressure Prevention

Good nutrition, adequate hydration, and appropriate skin care are foundational to pressure injury prevention. Without these, even the best repositioning schedule and equipment cannot fully protect the skin.

**CQC KLOE:** E3, S2. NICE NG89; BAPEN — Malnutrition Universal Screening Tool (MUST). NICE CG32 — Nutrition Support for Adults.**

## Nutrition and Pressure Injury Risk

Malnutrition is one of the most significant modifiable risk factors for pressure injuries. Nutritional deficiencies impair:
- Skin integrity and elasticity
- Wound healing (protein is essential for collagen synthesis)
- Immune function (increases infection risk in wounds)

**Key nutrients for skin and wound health**:
- **Protein**: essential for tissue repair and immune function
- **Vitamin C**: essential for collagen synthesis; deficiency causes poor wound healing
- **Zinc**: supports immune function and skin integrity
- **Fluid**: dehydration causes dry, fragile skin

NICE recommends that all people at risk of pressure injury are referred for nutritional assessment (MUST screening) and dietary advice.

## Hydration

Dehydration makes the skin fragile and more susceptible to pressure damage. Aim for 1.5–2 litres fluid daily (depending on individual need and medical conditions). Signs of dehydration: dark urine, thirst, dry mouth, confusion, reduced skin turgor.

## Skin Care Principles

**Daily inspection**: check skin at every contact.
**Gentle washing**: use pH-neutral products; avoid soap (alkaline — disrupts skin's acid mantle).
**Moisturisers**: keep skin hydrated and elastic; apply after every wash.
**Moisture barriers**: protect the skin from urinary/faecal incontinence using barrier creams (zinc oxide, dimethicone).
**Protect from friction**: use slide sheets for transfers; no dragging. Dress in smooth-fitting, non-creased clothing.
**Avoid massage over bony prominences**: massage was previously recommended but is now contraindicated — it increases tissue damage over already compromised areas.`,
    workbook: `## Learner Workbook — Nutrition and Skin Care

### Activity 1 — Nutrition and Wounds

**1.1** List THREE nutrients that are important for skin integrity and wound healing, and briefly explain why each matters.

1. __________ — __________________________________________
2. __________ — __________________________________________
3. __________ — __________________________________________

**1.2** A service user at high risk of pressure injuries is not eating well. What should you do?

__________________________________________
__________________________________________

### Activity 2 — Skin Care

**2.1** List THREE things you should and THREE things you should avoid in skin care for a person at pressure injury risk.

Should do:
1. __________________________________________
2. __________________________________________
3. __________________________________________

Should avoid:
1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 3 — Hydration

**3.1** How does dehydration increase the risk of pressure injuries?

__________________________________________
__________________________________________

### Reflection

Why is pressure injury prevention a holistic responsibility involving nutrition, hydration, skin care, repositioning, and equipment — not just repositioning alone?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Why is protein particularly important for a person at risk of pressure injuries?", options: ["It prevents bacteria in wounds", "It is essential for collagen synthesis, tissue repair, and immune function — all critical for skin integrity and wound healing", "It acts as a moisture barrier for the skin", "It prevents skin dryness"], correctIndex: 1, explanation: "Protein is required for collagen synthesis (the structural protein of skin and connective tissue), tissue repair, and immune function. Protein deficiency — common in malnutrition — significantly impairs wound healing and increases the risk of pressure injury in people with fragile skin or existing wounds." },
      { question: "Massaging reddened areas over bony prominences to promote circulation:", options: ["Is a recommended pressure injury prevention technique", "Is now contraindicated — it increases tissue damage in already compromised areas", "Should be done for 5 minutes every repositioning", "Is recommended only for Category 1 injuries"], correctIndex: 1, explanation: "Massage over bony prominences was previously recommended but is now contraindicated by NICE and the European Pressure Ulcer Advisory Panel. In areas where microcirculatory damage has already occurred (indicated by non-blanchable redness), massage causes further damage to fragile, compromised tissues." },
      { question: "Barrier creams (containing zinc oxide or dimethicone) are used in skin care to:", options: ["Treat established pressure injuries", "Protect skin from moisture damage caused by incontinence", "Moisturise generally dry skin", "Replace the need for repositioning"], correctIndex: 1, explanation: "Barrier creams create a protective layer between the skin and urine or faeces. They prevent moisture-associated skin damage (MASD) by reducing the direct contact time between corrosive body fluids and skin. They do not treat pressure injuries or replace other preventive measures." },
      { question: "A care worker should use pH-neutral skin cleansers rather than soap because:", options: ["Soap is too expensive for routine use", "Soap (alkaline) disrupts the skin's natural acid mantle, reducing barrier function and increasing fragility", "Soap leaves a residue that attracts bacteria", "pH-neutral cleansers are better at removing body odour"], correctIndex: 1, explanation: "The skin's natural surface is slightly acidic (pH 4.5–5.5) — the 'acid mantle' — which forms part of the skin's barrier function and inhibits bacterial colonisation. Soap is alkaline and disrupts this balance, leading to increased skin pH, reduced barrier function, dryness, and greater susceptibility to damage and infection." },
    ],
  },

  // ══ COURSE 22: Diabetes Management in Home Care ═══════════════════════════

  {
    courseId: 22, title: "Understanding diabetes", orderIndex: 1,
    content: `## Understanding Diabetes

Diabetes mellitus is a chronic metabolic condition characterised by elevated blood glucose (hyperglycaemia) due to insufficient insulin production, impaired insulin action, or both. Approximately 4.3 million people in the UK have diagnosed diabetes. As a care worker, you will regularly support people with diabetes.

**CQC KLOE:** E3. NICE NG28 — Type 2 Diabetes; NICE NG17 — Type 1 Diabetes; Diabetes UK.**

## Types of Diabetes

**Type 1 diabetes**: autoimmune destruction of insulin-producing beta cells in the pancreas. No insulin is produced. Requires insulin injections or insulin pump therapy. Onset typically in childhood or young adulthood but can occur at any age.

**Type 2 diabetes**: insulin resistance (cells do not respond to insulin effectively) combined with progressive beta cell decline. Most common form (90%+ of cases). Managed initially with diet and exercise, then oral medicines, and often insulin as the condition progresses.

**Type 1.5 (LADA — Latent Autoimmune Diabetes in Adults)**: autoimmune, like Type 1, but slower onset; often initially misdiagnosed as Type 2.

**Gestational diabetes**: develops during pregnancy; usually resolves after birth but increases lifetime Type 2 risk.

## How Insulin Works

Insulin is a hormone produced by the pancreas that allows glucose from food to enter cells and be used for energy. Without adequate insulin, glucose remains in the bloodstream, causing hyperglycaemia. Over time, chronic hyperglycaemia damages blood vessels and nerves throughout the body.

## Complications of Poorly Controlled Diabetes

- **Microvascular**: retinopathy (eyes), nephropathy (kidneys), neuropathy (nerves — especially feet)
- **Macrovascular**: cardiovascular disease, stroke, peripheral arterial disease
- **Acute**: hypoglycaemia, diabetic ketoacidosis (DKA — Type 1), hyperosmolar hyperglycaemic state (HHS — Type 2)

## Your Role

Know whether your service user has Type 1 or Type 2 diabetes and what their management plan includes. Attend their prescribed HbA1c review appointments (or ensure they do). Report any new symptoms or concerns to your manager.`,
    workbook: `## Learner Workbook — Understanding Diabetes

### Activity 1 — Types of Diabetes

**1.1** What is the key difference between Type 1 and Type 2 diabetes?

Type 1: __________________________________________
Type 2: __________________________________________

**1.2** Why must a person with Type 1 diabetes always have insulin?

__________________________________________
__________________________________________

### Activity 2 — Complications

**2.1** List TWO complications of poorly controlled diabetes affecting each of the following areas.

Feet/nerves: __________________________________________
Eyes: __________________________________________
Kidneys: __________________________________________
Heart/blood vessels: __________________________________________

### Activity 3 — Your Role

**3.1** One of your service users has Type 2 diabetes. What key information about their diabetes management should be in their care plan?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Why is understanding the type of diabetes a service user has (Type 1 vs Type 2) important for the care you provide?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "What is the key difference between Type 1 and Type 2 diabetes?", options: ["Type 1 only affects older adults; Type 2 only affects children", "Type 1 involves autoimmune destruction of insulin-producing cells requiring insulin treatment; Type 2 involves insulin resistance and reduced production, often managed initially with lifestyle and oral medicines", "Type 1 is diet-controlled; Type 2 always requires insulin", "Type 2 is more serious than Type 1"], correctIndex: 1, explanation: "Type 1 is an autoimmune condition — the immune system destroys insulin-producing beta cells. No insulin is produced, so insulin therapy is always required. Type 2 involves insulin resistance and gradual beta cell decline; it is managed with lifestyle changes, oral medications, and often insulin later in the condition." },
      { question: "Chronic hyperglycaemia (persistently high blood glucose) in diabetes leads to:", options: ["Only short-term tiredness", "Damage to blood vessels and nerves throughout the body, leading to retinopathy, nephropathy, neuropathy and cardiovascular disease", "Increased immunity and infection resistance", "No long-term complications if managed with diet"], correctIndex: 1, explanation: "Persistent hyperglycaemia damages both small blood vessels (microvascular disease: retinopathy, nephropathy, neuropathy) and large blood vessels (macrovascular disease: heart attack, stroke, peripheral arterial disease). Good glycaemic control significantly reduces complication risk." },
      { question: "Which type of diabetes typically has its onset in childhood or young adulthood, though it can occur at any age?", options: ["Type 2 diabetes", "Gestational diabetes", "Type 1 diabetes", "Pre-diabetes"], correctIndex: 2, explanation: "Type 1 diabetes has its classic onset in childhood or young adulthood (hence the older term 'juvenile onset diabetes'), though it can develop at any age. It accounts for approximately 8–10% of all diabetes cases in the UK." },
      { question: "What is the role of insulin in the body?", options: ["To break down food in the stomach", "To allow glucose to enter cells to be used for energy, and to regulate blood glucose levels", "To produce red blood cells", "To filter waste from the blood"], correctIndex: 1, explanation: "Insulin is a hormone produced by beta cells in the pancreas. Its primary function is to allow glucose (from food breakdown) to enter muscle, fat, and liver cells where it can be used for energy or stored. Without adequate insulin, glucose accumulates in the bloodstream, causing hyperglycaemia." },
    ],
  },

  {
    courseId: 22, title: "Hypoglycaemia recognition and response", orderIndex: 2,
    content: `## Hypoglycaemia Recognition and Response

Hypoglycaemia (low blood glucose) is a medical emergency. In people treated with insulin or certain oral medications (sulphonylureas), hypoglycaemia can occur rapidly and become life-threatening. Confident, rapid recognition and response is a core competency for anyone supporting people with diabetes.

**CQC KLOE:** S3, E3. NICE NG28; Diabetes UK clinical guidelines.**

## What is Hypoglycaemia?

Blood glucose below 4.0 mmol/L. Hypoglycaemia is both the most common and most immediately dangerous acute complication of diabetes in people on insulin or sulphonylureas (e.g. gliclazide, glibenclamide).

## Signs and Symptoms

**Mild to moderate**:
- Trembling, shakiness
- Sweating, pallor
- Rapid heartbeat, palpitations
- Hunger
- Difficulty concentrating, confusion, slurred speech
- Anxiety, irritability
- Blurred or double vision

**Severe** (glucose <2.5 mmol/L):
- Unconsciousness
- Seizures
- Inability to swallow safely

## Treatment — Conscious Person

If blood glucose <4.0 mmol/L AND person is conscious and able to swallow:
1. **Give 15–20 g fast-acting carbohydrate immediately**:
   - 5–7 glucose tablets (e.g. GlucoTabs or Dextro-Energy)
   - 150–200 ml fruit juice or regular fizzy drink (not diet)
   - 4–5 jelly babies
2. **Wait 15 minutes** and recheck blood glucose (if testing equipment is available)
3. **If still below 4.0 mmol/L, repeat** the fast-acting carbohydrate
4. **If improved**: give a starchy snack (biscuits, banana, sandwich) to maintain glucose
5. **Inform your manager** and document
6. **If in doubt**: call your manager or NHS 111

## Treatment — Unconscious or Unable to Swallow

- **Do NOT give anything by mouth** — aspiration risk
- **Call 999 immediately**
- **Place in recovery position** if unconscious but breathing
- **Stay with the person** until ambulance arrives
- Glucagon injection if available and trained to give it`,
    workbook: `## Learner Workbook — Hypoglycaemia

### Activity 1 — Recognition

**1.1** List FIVE signs or symptoms of mild to moderate hypoglycaemia.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

**1.2** At what blood glucose level does hypoglycaemia begin?

__________________________________________

### Activity 2 — Treatment

**2.1** A service user with Type 1 diabetes is shaking, pale and confused. Their blood glucose reads 3.1 mmol/L. They are conscious and able to swallow. Walk through your treatment step by step.

Step 1: __________________________________________
Step 2: __________________________________________
Step 3: __________________________________________
Step 4: __________________________________________

**2.2** Why must you never give anything by mouth to an unconscious person with severe hypoglycaemia?

__________________________________________

### Activity 3 — Prevention

**3.1** What factors in home care might increase the risk of hypoglycaemia for a service user with diabetes?

__________________________________________
__________________________________________

### Reflection

Why does a care worker need to know exactly which diabetes medications a service user takes, and how does this affect hypoglycaemia risk?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Hypoglycaemia in diabetes is defined as blood glucose below:", options: ["6.0 mmol/L", "5.0 mmol/L", "4.0 mmol/L", "2.0 mmol/L"], correctIndex: 2, explanation: "Hypoglycaemia is defined as blood glucose below 4.0 mmol/L. Below 4 mmol/L, the brain — which is entirely dependent on glucose — begins to be deprived. Treatment must begin immediately at this threshold, not when symptoms appear (some people have reduced awareness of symptoms)." },
      { question: "What is the correct first treatment for a conscious person with blood glucose of 3.1 mmol/L?", options: ["A full meal to slowly raise blood glucose", "15–20 g of fast-acting carbohydrate such as glucose tablets or fruit juice", "Their insulin — low blood glucose means they need more", "Nothing — call 999 first and wait"], correctIndex: 1, explanation: "15–20 g of fast-acting carbohydrate is the correct first-line treatment for mild to moderate hypoglycaemia in a conscious person who can swallow safely. Fast-acting sugars (glucose tablets, juice) raise blood glucose within 10–15 minutes. Follow with a starchy snack to sustain the glucose level." },
      { question: "A service user with diabetes becomes unconscious. You suspect severe hypoglycaemia. What should you do?", options: ["Put glucose gel in their cheek to absorb quickly", "Call 999, place in recovery position, do not give anything by mouth, stay with them", "Give them fruit juice using a spoon", "Give them their insulin pen immediately"], correctIndex: 1, explanation: "An unconscious person cannot swallow safely — anything given by mouth risks aspiration (entry into the airway), which can be fatal. Call 999, place in the recovery position, and stay until help arrives. Glucagon injection (IM) can be given by trained personnel if available." },
      { question: "Which type of medication, in addition to insulin, commonly causes hypoglycaemia?", options: ["Metformin", "Sulphonylureas (e.g. gliclazide, glibenclamide)", "GLP-1 agonists (e.g. liraglutide)", "SGLT-2 inhibitors (e.g. empagliflozin)"], correctIndex: 1, explanation: "Sulphonylureas work by stimulating the pancreas to release insulin regardless of blood glucose level — this means they can cause hypoglycaemia, particularly if meals are missed or delayed. Metformin alone does not cause hypoglycaemia. GLP-1 agonists and SGLT-2 inhibitors carry very low hypoglycaemia risk when used alone." },
    ],
  },

  {
    courseId: 22, title: "Foot care and diabetes management", orderIndex: 3,
    content: `## Foot Care and Diabetes Management

Diabetic foot disease is a serious complication that accounts for more hospital bed days than any other diabetes complication. Approximately 7,000 amputations per year in England are related to diabetes — most are preventable. Excellent foot care by care workers, combined with regular specialist review, dramatically reduces this risk.

**CQC KLOE:** E3. NICE NG19 — Diabetic Foot Problems. Diabetes UK — Foot Care resources.**

## Why Diabetes Affects the Feet

**Peripheral neuropathy**: damage to sensory nerves means the person cannot feel pain, temperature, or pressure. A blister, cut, or ill-fitting shoe causes damage that goes unnoticed.

**Peripheral arterial disease (PAD)**: reduced blood supply to the feet means wounds heal poorly and infection spreads rapidly. Combined with neuropathy, a small wound can progress to a serious ulcer within days.

**Immune impairment**: elevated blood glucose impairs white blood cell function, increasing infection risk and severity.

## Foot Assessment

At every visit, observe the person's feet:
- Skin: dryness, cracks, calluses, blisters, redness
- Nails: overgrown, thickened, ingrowing, fungal infection
- Between the toes: maceration (moisture damage), cuts, or infection
- Any wounds or ulcers
- Footwear: appropriate fit; no pressure points or foreign objects inside the shoe

Report any new changes to your manager immediately.

## Daily Foot Care Principles

- Wash feet daily in lukewarm water (test temperature — neuropathy means person cannot feel scalding)
- Dry thoroughly, especially between the toes
- Apply moisturising cream to the heels and sole (not between toes — increases maceration risk)
- Inspect feet — use a mirror if needed; ask the person to check what you cannot see
- Change socks/hosiery daily
- Ensure footwear fits well; no barefoot walking

## What NOT to Do

- Never cut nails if the person has diabetes — refer to podiatry
- Never apply hot water bottles to diabetic feet
- Never burst blisters or treat corns and calluses without podiatry guidance
- Never ignore any foot problem — even small injuries become urgent`,
    workbook: `## Learner Workbook — Diabetes Foot Care

### Activity 1 — Why Diabetes Affects Feet

**1.1** Explain why peripheral neuropathy is particularly dangerous for a person with diabetes.

__________________________________________
__________________________________________

**1.2** How does peripheral arterial disease (PAD) worsen the risk of foot problems?

__________________________________________
__________________________________________

### Activity 2 — Foot Observations

**2.1** List FIVE things you should look for when inspecting a service user's feet during a care visit.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

### Activity 3 — Daily Foot Care

**3.1** Describe the correct daily foot care routine for a person with diabetes.

__________________________________________
__________________________________________
__________________________________________

**3.2** List THREE things you should NEVER do when providing foot care for a person with diabetes.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Reflection

A small blister on a diabetic person's foot might not concern a healthy person, but it can be very serious for a person with diabetes. Explain why.

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Why is peripheral neuropathy particularly dangerous for people with diabetes?", options: ["It causes vision problems that make foot care difficult", "It means the person cannot feel pain, heat, or pressure in their feet, so injuries go unnoticed", "It causes the feet to swell and become red", "It only affects people with severe uncontrolled diabetes"], correctIndex: 1, explanation: "Peripheral neuropathy — nerve damage from chronic hyperglycaemia — causes loss of sensation in the feet. This means the person cannot feel pain from a blister, cut, burn, or ill-fitting shoe. Unnoticed injuries worsen without treatment and can progress to serious ulcers and infection, sometimes requiring amputation." },
      { question: "When should the toenails of a person with diabetes be cut by a care worker?", options: ["Monthly — this is a standard care task", "After soaking in warm water to soften them", "Toenails of a person with diabetes should not be cut by an untrained care worker — refer to podiatry", "Only when they become excessively long"], correctIndex: 2, explanation: "Toenail cutting in people with diabetes carries a high risk of inadvertently breaking the skin. Even a tiny cut can become seriously infected due to impaired immune function and poor circulation. Podiatry referral is the appropriate pathway for nail care, callus removal, and corn treatment in people with diabetes." },
      { question: "Why must you use lukewarm water (not hot) when washing the feet of a person with diabetic neuropathy?", options: ["Hot water damages the skin barrier faster", "Neuropathy means they cannot feel if the water is scalding, risking thermal burns", "Lukewarm water is more effective at removing bacteria", "Hot water is contraindicated for all older adults"], correctIndex: 1, explanation: "Peripheral neuropathy means the person cannot detect extreme temperatures through sensation. Hot water that would be instinctively avoided by a healthy person can cause scalding burns in a person with neuropathy — without them feeling any pain. Always test the water temperature with your elbow or a thermometer before bathing diabetic feet." },
      { question: "You notice a small red blister between the toes of a service user with diabetes. What should you do?", options: ["Apply a plaster and monitor", "Burst it carefully with a clean needle to prevent infection", "Leave it — blisters between the toes are normal in hot weather", "Report immediately to your manager and ensure it is reviewed by a clinician the same day"], correctIndex: 3, explanation: "Any new foot problem in a person with diabetes — even a small blister — requires same-day clinical review. The combination of neuropathy, poor circulation, and impaired immune function means a minor-looking blister can progress to a serious ulcer, cellulitis, or infection within 24–48 hours if not treated." },
    ],
  },

  {
    courseId: 22, title: "Hyperglycaemia, medication and monitoring", orderIndex: 4,
    content: `## Hyperglycaemia, Medication and Monitoring

Hyperglycaemia (high blood glucose) causes long-term damage and, in severe cases, acute emergencies including diabetic ketoacidosis (DKA) and hyperosmolar hyperglycaemic state (HHS). Monitoring and medication adherence are central to preventing both.

**CQC KLOE:** E3, S2. NICE NG28. Diabetes UK clinical resources.**

## Hyperglycaemia — Signs and Causes

Blood glucose above 11 mmol/L (after eating) or above 7 mmol/L (fasting) generally indicates hyperglycaemia.

**Signs**: excessive thirst, frequent urination, fatigue, blurred vision, recurrent infections, slow healing wounds, headaches.

**Causes in home care**: missed medication, illness (any infection raises glucose), dietary excess, inactivity, new medication (steroids), equipment failure (e.g. insulin pen malfunction).

## Diabetic Ketoacidosis (DKA) — Type 1 Emergency

Without insulin, the body breaks down fat for energy, producing ketones — which are acidic. DKA develops rapidly (hours to days) and is life-threatening.

Signs: severe thirst, frequent urination, nausea and vomiting, abdominal pain, fruity breath odour (acetone), rapid deep breathing (Kussmaul breathing), confusion, drowsiness.

**Action**: call 999 immediately. DKA is a medical emergency.

## Hyperosmolar Hyperglycaemic State (HHS) — Type 2 Emergency

HHS typically occurs in older people with Type 2 diabetes during illness or dehydration. Develops slowly (days to weeks). Very high glucose without significant ketones. Signs: extreme thirst, confusion, very high glucose, severe dehydration.

**Action**: call 999. HHS is a medical emergency with high mortality.

## Common Diabetes Medications

- **Metformin**: reduces liver glucose production; taken with food; not associated with hypoglycaemia alone
- **Sulphonylureas** (gliclazide): stimulate insulin production; risk of hypoglycaemia, especially if meals missed
- **GLP-1 agonists** (liraglutide, Ozempic): injectable; reduce appetite and blood glucose
- **SGLT-2 inhibitors** (empagliflozin): increase urinary glucose excretion; increase UTI/thrush risk; must be stopped before surgery
- **Insulin**: multiple types (rapid-acting, long-acting, mixed); must be given at prescribed times

## Blood Glucose Monitoring

If you assist with blood glucose monitoring: follow the care plan; use the correct testing strips; document results; report any readings outside the agreed target range to your manager.`,
    workbook: `## Learner Workbook — Hyperglycaemia and Diabetes Medication

### Activity 1 — Hyperglycaemia

**1.1** List FOUR signs of hyperglycaemia that you might observe during a care visit.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**1.2** What are the most common causes of hyperglycaemia in a person who is normally well-controlled?

__________________________________________
__________________________________________

### Activity 2 — DKA

**2.1** What is the specific emergency that a person with Type 1 diabetes risks if they are unable to take their insulin?

__________________________________________

**2.2** List THREE signs of DKA that would prompt you to call 999.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 3 — Medication

**3.1** Match the medication to its key care consideration.

| Medication | Care consideration |
| Gliclazide (sulphonylurea) | |
| SGLT-2 inhibitor | |
| Metformin | |

(Options: Monitor for hypoglycaemia especially if meals missed / Take with food; not associated with hypo / Monitor for UTI and thrush)

### Reflection

Why is it important to know what type of diabetes medication a service user takes, even if you are not administering it yourself?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Diabetic Ketoacidosis (DKA) is a life-threatening emergency that occurs in:", options: ["All people with diabetes if they eat too much sugar", "People with Type 1 diabetes who have insufficient insulin, causing fat breakdown and ketone production", "Only people with Type 2 diabetes on insulin", "People who miss metformin doses"], correctIndex: 1, explanation: "DKA occurs when there is insufficient insulin (typically in Type 1 diabetes) to allow glucose into cells. The body breaks down fat for energy, producing ketone bodies which are acidic. DKA develops rapidly and is a life-threatening emergency requiring immediate 999 call." },
      { question: "A service user with Type 1 diabetes has fruity-smelling breath, is vomiting, and is becoming confused. What should you do?", options: ["Give them fast-acting sugar as for hypoglycaemia", "Call 999 immediately — these are signs of DKA, a medical emergency", "Give their next insulin dose and monitor", "Call the GP for a same-day appointment"], correctIndex: 1, explanation: "Fruity/acetone breath, vomiting, and confusion in a person with Type 1 diabetes are classic signs of DKA. DKA is a medical emergency that develops rapidly and can be fatal without hospital treatment. Call 999 immediately." },
      { question: "SGLT-2 inhibitors (e.g. empagliflozin) increase the risk of:", options: ["Hypoglycaemia and vision changes", "Urinary tract infections and genital thrush", "Weight gain and fluid retention", "Kidney stones and hypertension"], correctIndex: 1, explanation: "SGLT-2 inhibitors work by causing excess glucose to be excreted in the urine. This creates a glucose-rich environment in the genitourinary tract that promotes the growth of bacteria and fungi — resulting in increased UTI and genital thrush risk. Report any UTI or thrush symptoms in someone taking an SGLT-2 inhibitor to the manager." },
      { question: "When assisting with blood glucose monitoring, what should you always do with an abnormal reading?", options: ["Assume it is a meter error and repeat until you get a 'normal' reading", "Document the result and report to your manager if outside the agreed target range", "Tell the service user their reading and leave them to manage it", "Adjust their insulin dose based on the sliding scale in the care plan without calling anyone"], correctIndex: 1, explanation: "Always document blood glucose readings and report any reading outside the agreed target range (as specified in the care plan) to your manager. Adjusting insulin doses without instruction from a prescriber is outside a care worker's scope — this requires clinical oversight." },
    ],
  },

];

// ─── UPDATES FOR EXISTING LESSONS (COURSES 38–50) ────────────────────────────
// These lessons exist but have only a 1-sentence content field, no workbook, no questions.

const LESSON_UPDATES: Array<{ id: number; content: string; workbook: string; lessonQuestions: LQ[] }> = [

  // ══ COURSE 38: Personal Care & Daily Living Support ════════════════════════

  {
    id: 39, // Bathing, washing, grooming
    content: `## Bathing, Washing and Grooming

Personal hygiene care is one of the most intimate activities in home care. It requires technical skill, person-centred practice, and deep respect for dignity and privacy.

**CQC KLOE:** C1 (Are people treated with kindness, respect and compassion?), E3.

## The Right to Dignity

Every person receiving personal care has the right to:
- Privacy: close doors and draw curtains; always knock before entering
- Choice: preferred bathing times, products, routines — documented in the care plan
- Consistency: same gender carer if preferred and documented
- Control: involve the person in their care as much as possible

## Safe Bathing Practice

- Check water temperature before the person enters (use thermometer or elbow — aim for 37–38°C)
- Never leave a person unattended in a bath or wet room
- Use appropriate equipment: bath boards, hoists, non-slip mats, shower chairs — as specified in the care plan and manual handling assessment
- Complete a daily skin inspection during personal care — document and report any changes

## Grooming and Hair Care

Support with shaving, hair washing, hair styling, nail care (not toenails for people with diabetes or vascular disease — podiatry), makeup, and any other personal grooming routines that are important to the person. Ask about preferences — what matters to them, not what is convenient for you.

## Cultural and Religious Considerations

Bathing and personal care routines may be influenced by cultural and religious practices — for example, some faiths require that a woman is cared for only by a female carer; specific cleansing rituals before prayer; modesty requirements. Document and respect these preferences.`,
    workbook: bathingWorkbookChoices,
    lessonQuestions: [
      { question: "The recommended bath water temperature for safe personal care is:", options: ["As hot as the person prefers", "37–38°C — similar to body temperature", "25°C to prevent scalding", "50°C for thorough hygiene"], correctIndex: 1, explanation: "37–38°C is safe and comfortable — similar to normal body temperature. Water above this risks scalding, particularly for people with reduced sensitivity (neuropathy, cognitive impairment). Always check with a thermometer or elbow before the person enters." },
      { question: "A service user's care plan states they prefer a female carer for personal care. What does this mean for your practice?", options: ["This is an optional preference — honour it if convenient", "This is a documented care preference that must be respected and followed", "It only applies to intimate personal care, not general hygiene", "Only applicable if there is a religious reason"], correctIndex: 1, explanation: "Documented care preferences including carer gender for personal care are a legal right and must be respected. They should be honoured consistently, not just when convenient. Failing to respect documented preferences undermines dignity and is a care quality issue." },
      { question: "During bathing, you notice an unexplained bruise on a service user's inner arm. What should you do?", options: ["Ask the person about it and accept their explanation without recording", "Document the observation factually and report to your manager as a potential safeguarding concern", "Assume it is from a blood test and ignore", "Treat it with arnica cream"], correctIndex: 1, explanation: "Unexplained bruising in unusual locations during personal care requires factual documentation and reporting to your manager. It may be incidental (IV site, blood test) or may indicate physical abuse. Professional curiosity and appropriate reporting are safeguarding responsibilities." },
      { question: "Toenail cutting for a person with diabetes or peripheral vascular disease should be:", options: ["Done carefully by the care worker using rounded scissors", "Completed monthly as standard personal care", "Referred to podiatry — care workers should not cut nails in these cases", "Avoided entirely and nails left to grow naturally"], correctIndex: 2, explanation: "People with diabetes or peripheral vascular disease have a greatly increased risk of infection and poor healing from even minor cuts. Toenail cutting must be referred to a podiatrist. Care workers should not cut nails in these cases, even if the nails appear overgrown." },
    ],
  },

  {
    id: 40, // Oral care
    content: `## Oral Care in Personal Care

Oral health directly affects overall health, nutrition, and quality of life. Daily oral care is a CQC requirement and a standard that must be documented at every relevant visit.

**CQC KLOE:** S2, E3. NICE NG48 — Oral Health for Adults in Care Homes.**

## Daily Oral Care Standards

NICE NG48 requires: oral health assessment at the start of care, twice-daily brushing with fluoride toothpaste, and regular referral to a dentist.

## Technique for Natural Teeth

Position the person comfortably seated upright. Apply pea-sized amount of fluoride toothpaste. Use soft brush with small circular motions at 45° to gum line. Cover all surfaces (outer, inner, biting surfaces). Brush tongue. Spit — do not rinse if possible (fluoride remains). 2 minutes total.

## Denture Care

Remove and clean daily. Brush with soft brush and mild soap or denture paste (NOT regular toothpaste — too abrasive). Soak overnight in cold water or denture solution (NOT hot water — warps acrylic). Clean the gums and mouth when dentures are out.

## Dry Mouth and Oral Thrush

Dry mouth (xerostomia) — common from medications, increases caries and thrush risk. Encourage fluids; artificial saliva may be prescribed. Oral thrush (white patches, not easily wiped off) — report for antifungal treatment.

## Documentation

Record oral care provided at every visit. Record any observations — white patches, ulcers, broken teeth, bleeding gums. Report any concern to manager.`,
    workbook: `## Learner Workbook — Oral Care

### Activity 1 — NICE NG48

**1.1** What does NICE NG48 require for oral health in care?

__________________________________________
__________________________________________

### Activity 2 — Technique

**2.1** Describe the correct tooth brushing technique in four steps.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 3 — Observations

**3.1** During oral care, you notice white patches on the tongue that do not wipe away. What might this indicate and what should you do?

__________________________________________
__________________________________________

### Reflection

Why is oral care sometimes overlooked in home care, and what can you do to ensure it is consistently provided?

__________________________________________`,
    lessonQuestions: [
      { question: "Regular toothpaste should not be used to clean acrylic dentures because:", options: ["It contains fluoride that damages acrylic", "It is too abrasive and scratches the denture surface, harbouring bacteria", "It has no cleaning effect on acrylic", "It is too expensive for routine use"], correctIndex: 1, explanation: "Regular toothpaste contains abrasive particles designed for tooth enamel. On acrylic dentures, these create microscopic scratches that harbour bacteria, accelerate denture deterioration, and increase the risk of oral infections." },
      { question: "An oral ulcer that has been present for more than 3 weeks should:", options: ["Be treated with Bonjela and monitored", "Be referred urgently to a dentist or GP — possible oral cancer", "Be accepted as a chronic problem", "Require nothing further if not painful"], correctIndex: 1, explanation: "A mouth ulcer persisting for more than 3 weeks is a red flag for oral cancer. Early diagnosis dramatically improves survival. This requires urgent dental or GP referral." },
      { question: "Why should you not rinse the mouth with water immediately after brushing?", options: ["To save water", "Fluoride should remain on teeth for maximum protective effect", "Water reactivates bacteria", "Rinsing is not effective at removing toothpaste"], correctIndex: 1, explanation: "Rinsing immediately after brushing washes away fluoride before it has had time to remineralise and strengthen tooth enamel. The recommendation is to spit out excess toothpaste but not to rinse with water." },
      { question: "Oral care must be documented:", options: ["Only if there is a problem", "Weekly in the summary notes", "At every visit where oral care is provided, with observations", "Only by qualified nursing staff"], correctIndex: 2, explanation: "Oral care must be documented at every visit where it is provided. Documentation should include what care was given, any observations (condition of teeth, gums, dentures, oral mucosa), and any concerns. This creates an audit trail and informs care plan reviews." },
    ],
  },

  {
    id: 41, // Continence care
    content: `## Continence Care

Continence care is among the most sensitive personal care activities. Done with skill and dignity, it is an essential aspect of health maintenance. Done poorly, it causes significant harm — to physical health, self-esteem, and dignity.

**CQC KLOE:** C1, E3. NICE NG123 — Urinary Incontinence.**

## Dignity Principles

- Respond immediately to toileting requests — never make someone wait
- Always use correct terminology (not childish language)
- Never show frustration or impatience
- Maintain privacy; ensure the door is closed
- Be matter-of-fact; treat it as routine care

## Supporting Continence

**Prompted voiding**: ask every 2–3 hours if the person needs to use the toilet; assist immediately.
**Accessibility**: ensure the toilet path is clear; provide a commode if needed; use easy-to-remove clothing.
**Fluid management**: encourage 1.5–2 litres daily; reduce caffeine and alcohol (bladder irritants).
**Skin care**: change pads promptly; clean from front to back; use barrier creams as prescribed.

## Recognising Problems

Report to manager: new-onset incontinence, frequent UTIs, pain or burning on urination, blood in urine, confusion associated with urinary symptoms. These warrant GP review.

## Catheter Care (if applicable)

Follow the care plan. Never disconnect the closed drainage system. Keep bag below bladder level. Report bypassing, colour changes, or sediment.`,
    workbook: `## Learner Workbook — Continence Care

### Activity 1 — Dignity

**1.1** List THREE ways you promote dignity during continence care.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 2 — Supporting Continence

**2.1** Why should fluid intake not be restricted to manage incontinence?

__________________________________________
__________________________________________

**2.2** Describe the prompted voiding technique.

__________________________________________
__________________________________________

### Activity 3 — Reporting

**3.1** List THREE changes in continence that should be reported to your manager.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Reflection

How does responding immediately to toileting requests promote dignity and safety?

__________________________________________`,
    lessonQuestions: [
      { question: "When cleaning during continence care for a female service user, the correct direction is:", options: ["Back to front", "Front to back", "In circular motions", "Direction does not matter"], correctIndex: 1, explanation: "Cleaning from front to back prevents bacteria from the anal area being transferred to the urethra, significantly reducing UTI risk. This is essential technique in continence care and must always be followed." },
      { question: "A service user tells you they have burning pain when urinating. What should you do?", options: ["Advise them to drink more water and see if it resolves", "Report to your manager — this may indicate a UTI requiring medical treatment", "Suggest cranberry juice", "Tell them it is normal for their age"], correctIndex: 1, explanation: "Burning on urination is a classic UTI symptom. UTIs can quickly become serious, particularly in older adults, and may cause confusion and sepsis. Report to your manager so a GP can arrange a urine sample and prescribe treatment if indicated." },
      { question: "How often should continence pads be changed?", options: ["Once daily in the morning", "Only when completely saturated", "Promptly when soiled or wet — to prevent skin damage", "Only at scheduled care visit times"], correctIndex: 2, explanation: "Pads should be changed as soon as they are soiled or wet. Leaving a person in a soiled pad causes moisture-associated skin damage, increases infection risk, and is a dignity issue. Prompt changing is both a health and dignity requirement." },
      { question: "The drainage bag of a urinary catheter must be kept:", options: ["At hip level for comfortable walking", "Above bladder level to drain by gravity", "Below bladder level to prevent urine reflux", "At any level, as long as it is not full"], correctIndex: 2, explanation: "The catheter drainage bag must always be kept below bladder level. If it is above the bladder, urine can reflux back into the bladder, carrying bacteria and dramatically increasing CAUTI risk." },
    ],
  },

  {
    id: 42, // Dressing and undressing
    content: `## Dressing and Undressing

Supporting a person with dressing is not just a practical task — it is an opportunity to enable independence, express personal identity, and maintain dignity.

**CQC KLOE:** C1, R1. Care Act 2014 — enablement principle.**

## Enablement Approach

The Care Act 2014 promotes reablement — supporting people to do as much as possible for themselves. Do not rush; allow time. Provide only the assistance needed — lay items out; let the person complete each step.

Verbal prompting before physical assistance. "Would you like to try the button?" before doing it for them.

## Practical Technique

- Allow the person to choose what to wear — personal choice is fundamental
- Dress the affected side first (e.g. after stroke, dress the weaker arm/leg first)
- Undress the stronger side first
- Use adaptive clothing (velcro fastenings, front-opening, elasticated waists) where agreed
- Maintain privacy; expose only what is necessary

## Falls Risk During Dressing

Dressing and undressing are high-risk moments for falls — standing on one leg, bending. Use a chair or perching stool; never stand unsupported. Follow the manual handling assessment.

## Importance to Identity

Clothing is deeply personal. Ask what the person usually wears; note special preferences and important items in the care plan. Allowing people to wear what they choose — rather than what is easiest — significantly affects mood and self-esteem.`,
    workbook: `## Learner Workbook — Dressing and Undressing

### Activity 1 — Enablement

**1.1** What does "enablement" mean in the context of supporting someone to dress?

__________________________________________
__________________________________________

**1.2** Why should verbal prompting come before physical assistance?

__________________________________________

### Activity 2 — Practical Technique

**2.1** A service user has right-sided weakness following a stroke. Which side do you dress first, and why?

__________________________________________
__________________________________________

### Activity 3 — Identity

**3.1** How does choice in clothing affect a person's dignity, mood and sense of identity?

__________________________________________
__________________________________________

### Reflection

Think of a time when what you wore made you feel confident or important. How does this relate to the people you support?

__________________________________________`,
    lessonQuestions: [
      { question: "When helping a person with right-sided weakness to dress, you should:", options: ["Dress the right (weaker) side first", "Dress the left (stronger) side first", "Order does not matter — complete as quickly as possible", "Use the person's stronger hand to help with the weaker side"], correctIndex: 0, explanation: "When dressing, always dress the affected (weaker) side first. This avoids uncomfortable stretching of the affected limb and makes it easier to guide clothing over the arm or leg. When undressing, remove the unaffected side first." },
      { question: "The enablement principle in dressing means:", options: ["Completing the task as efficiently as possible", "Doing everything for the person to make sure it is done correctly", "Providing only the assistance needed and allowing the person to do as much as possible for themselves", "Having the person watch while you demonstrate the correct technique"], correctIndex: 2, explanation: "Enablement means supporting independence — providing the minimum assistance needed and encouraging the person to participate as fully as possible in each step. This preserves skill, confidence, and dignity, and aligns with the Care Act 2014 well-being and reablement principles." },
      { question: "Adaptive clothing (velcro fastenings, elasticated waists) should be used:", options: ["For everyone receiving personal care — it is always easier", "Only when agreed in the care plan and with the person's consent", "Without asking the person, as it reduces care time", "Only for people with dementia"], correctIndex: 1, explanation: "Adaptive clothing can support independence for people with limited dexterity — but it must be chosen with the person's consent and documented in the care plan. Imposing adaptive clothing without consent undermines choice and may compromise the person's identity and dignity." },
      { question: "During dressing, which moment poses the highest falls risk?", options: ["Putting on a top", "Standing on one leg while putting on trousers or shoes", "Choosing which clothes to wear", "Fastening buttons"], correctIndex: 1, explanation: "Standing on one leg during trouser or shoe dressing is the highest-risk moment for falls. This should always be done seated — on a chair, perching stool, or bed edge. A person should never stand unsupported during single-leg activities." },
    ],
  },

  {
    id: 43, // Supporting sexuality, dignity and privacy
    content: `## Supporting Sexuality, Dignity and Privacy

Sexuality and intimate relationships are fundamental aspects of human identity throughout life. Care workers must support the sexual and intimate wellbeing of service users in a professional, non-judgmental way, while maintaining appropriate boundaries.

**CQC KLOE:** C1, R1. Care Act 2014 — well-being principle (includes emotional wellbeing). Equality Act 2010 — sexual orientation and gender reassignment protected characteristics.**

## Why Sexuality Matters in Care

The Care Act 2014 well-being principle explicitly includes "emotional wellbeing" and "dignity" — which encompasses sexual identity and intimate relationships. Ignoring or dismissing the sexual wellbeing of service users is a care quality failure.

People in care may: have a partner or spouse; be in an LGBTQ+ relationship; wish to form new relationships; have specific sexual identity or gender expression needs.

## Your Professional Role

- Record and respect the person's relationship status, sexual orientation, and gender identity in the care plan
- Ensure privacy for partners and visitors — knock and wait; do not interrupt intimate moments
- Do not make assumptions or express judgement
- Support the person to access resources if needed (relationships counselling, sexual health services)

## Professional Boundaries

Your role does not include discussing your own sexual life, expressing opinions about the person's choices, or engaging in any physical intimacy. Maintain professional distance while being warm and respectful.

## Transgender and Non-Binary Service Users

Use correct pronouns and preferred name. Note any specific needs (e.g. regarding personal care, clothing, medical monitoring) in the care plan. Treat any misgendering as a dignity issue requiring immediate correction.`,
    workbook: `## Learner Workbook — Sexuality, Dignity and Privacy

### Activity 1 — Why It Matters

**1.1** Under the Care Act 2014 well-being principle, sexuality and intimate relationships are considered part of a person's overall well-being. Explain why ignoring this aspect of care is a quality failure.

__________________________________________
__________________________________________

### Activity 2 — Privacy in Practice

**2.1** You arrive for a visit and hear the service user's partner is visiting. How do you approach the situation?

__________________________________________
__________________________________________

**2.2** How does the Equality Act 2010 apply to your duty to support LGBTQ+ service users?

__________________________________________

### Activity 3 — Professional Boundaries

**3.1** List TWO examples of actions that would cross a professional boundary in this area.

1. __________________________________________
2. __________________________________________

### Reflection

How can a care worker be warm, non-judgmental, and professional when supporting the intimate wellbeing of service users?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "The Care Act 2014 well-being principle includes emotional wellbeing and dignity, which encompasses:", options: ["Only physical health and safety", "Sexuality, intimate relationships, and personal identity as part of holistic well-being", "Only mental health conditions", "Only the person's physical care needs"], correctIndex: 1, explanation: "The Care Act 2014 s.1 defines well-being broadly — including physical, mental, and emotional health, dignity, personal identity, and social relationships. Sexuality and intimate wellbeing are legitimately part of holistic care and cannot be ignored or dismissed as irrelevant." },
      { question: "You arrive for a visit and notice the service user has a partner visiting. What is the most appropriate action?", options: ["Enter immediately and complete the care task", "Knock and wait; ask if this is a convenient time; offer to return later if appropriate", "Complete the care task quickly and leave", "Ask the partner to wait outside during the visit"], correctIndex: 1, explanation: "Privacy is a fundamental right. Knock and wait, ask if this is a convenient time, and if intimate company is present, offer to return later or at a scheduled time. Never assume you have the right to enter regardless of what is happening in the person's home." },
      { question: "A service user identifies as transgender and uses they/them pronouns. You accidentally use incorrect pronouns. What should you do?", options: ["Nothing — pronouns are not clinically important", "Apologise briefly, correct yourself, and continue using the correct pronouns", "Explain that you find it difficult to change habits", "Ask them why they prefer those pronouns"], correctIndex: 1, explanation: "Misgendering a transgender or non-binary person is a dignity issue. The appropriate response is to apologise briefly, correct yourself, and continue using correct pronouns. Do not make it about your difficulty — focus on the person's dignity and identity." },
      { question: "Sexual orientation and gender reassignment are protected characteristics under:", options: ["The Care Act 2014", "The Equality Act 2010", "The Mental Capacity Act 2005", "The Human Rights Act 1998 only"], correctIndex: 1, explanation: "The Equality Act 2010 includes both sexual orientation and gender reassignment as protected characteristics. This means discrimination on the basis of these characteristics in the provision of a service is unlawful. Care workers must provide equal, non-discriminatory care regardless of a person's sexual orientation or gender identity." },
    ],
  },

  {
    id: 44, // Cultural and religious personal-care needs
    content: `## Cultural and Religious Personal-Care Needs

The UK is a diverse society. The people you support hold a wide range of cultural and religious backgrounds that directly affect how they wish to receive personal care. Respecting this diversity is both a legal duty and an ethical one.

**CQC KLOE:** C1, R1. Equality Act 2010 — religion and belief, race protected characteristics. Human Rights Act 1998 — Article 9 (freedom of thought, conscience and religion).**

## Why Cultural Competence Matters

Personal care — bathing, grooming, dressing, continence care — is deeply connected to cultural and religious identity. Generic, one-size-fits-all approaches fail to meet the person's actual needs. Understanding and asking about cultural preferences is part of person-centred care.

## Common Cultural and Religious Considerations

**Same-gender care**: many faiths (Islam, Sikhism, some branches of Judaism and Christianity) require that intimate personal care be provided by a carer of the same sex. This must be documented and respected consistently.

**Prayer preparation**: some faiths have specific cleansing rituals before prayer (e.g. wudu in Islam). Care visits may need to be timed to allow for prayer.

**Hair and body hair**: certain faith communities have practices regarding body hair (Sikh men's unshorn hair and beard; orthodox Jewish women's hair covering). Never cut or modify without explicit consent.

**Clothing and modesty**: document any modesty requirements in the care plan.

**Food-related care**: when supporting oral care, use products that are religiously compliant if the person requests (e.g. halal, vegan).

## Asking the Right Questions

Not all people of the same religion or ethnicity have the same practices. Ask respectfully:
"Are there any cultural or religious practices that are important to you in how you like your personal care done? I'd like to make sure we do things the right way for you."

Document everything in the care plan.`,
    workbook: `## Learner Workbook — Cultural and Religious Care Needs

### Activity 1 — Diversity in Personal Care

**1.1** Give TWO examples of cultural or religious practices that directly affect how personal care should be provided.

1. __________________________________________
2. __________________________________________

### Activity 2 — Asking and Recording

**2.1** How would you sensitively ask a new service user about any cultural or religious care preferences?

__________________________________________
__________________________________________

**2.2** Where should these preferences be documented?

__________________________________________

### Activity 3 — Legal Duties

**3.1** Which protected characteristics under the Equality Act 2010 relate most directly to cultural and religious personal care needs?

__________________________________________
__________________________________________

### Reflection

Why is it important to ask about individual preferences rather than making assumptions based on someone's cultural background?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "A service user who is Muslim requests a female carer for personal care. This request:", options: ["Can be accommodated only if it is convenient for the organisation", "Must be respected and documented as a care preference — it is a protected characteristic under the Equality Act 2010", "Is optional and can be overridden if no female carer is available", "Only applies to intimate personal care, not general hygiene"], correctIndex: 1, explanation: "Religious belief and its practical requirements are a protected characteristic under the Equality Act 2010. A request for same-gender care on religious grounds must be respected, documented, and accommodated as consistently as practically possible. This applies to all intimate personal care activities." },
      { question: "A Sikh service user has unshorn hair (kesh) as part of their religious identity. As a care worker, you should:", options: ["Cut the hair to a more manageable length to simplify personal care", "Respect the unshorn hair as a sacred religious requirement; document in care plan; adapt care routine accordingly", "Explain that hair care is simpler with shorter hair", "Ask the GP whether cutting the hair is medically necessary"], correctIndex: 1, explanation: "Kesh (unshorn hair) is one of the Five Ks of Sikhism and is a sacred religious requirement. Cutting it without explicit consent would be a serious infringement of religious rights and a significant dignity issue. The care plan must document this and care routines must be adapted to respect it." },
      { question: "How should you establish a new service user's cultural and religious personal care preferences?", options: ["Assume their preferences based on their cultural background", "Look online for general guidelines about their religion", "Ask the service user directly and respectfully, and document everything in the care plan", "Wait until they raise any concerns themselves"], correctIndex: 2, explanation: "Never assume — even people of the same faith or cultural background may have different practices and preferences. Ask directly, respectfully, and early — at the start of care. Document everything in the care plan so all carers can provide consistent, appropriate care." },
      { question: "Under Article 9 of the Human Rights Act 1998, service users have the right to:", options: ["Receive free personal care from the local authority", "Freedom of thought, conscience and religion — including the right to manifest their religion in practice", "Choose which care provider delivers their care", "Access any health treatment they request"], correctIndex: 1, explanation: "Article 9 of the Human Rights Act 1998 protects freedom of thought, conscience and religion, including the right to manifest that religion in practice — such as prayer preparation rituals, modest dress, or same-gender care requirements. Care providers must take reasonable steps to accommodate these rights." },
    ],
  },

  // ══ COURSE 39: Communication & Person-Centred Care ═════════════════════════

  {
    id: 45, // Effective communication skills
    content: `## Effective Communication Skills

Communication is at the heart of person-centred care. Every interaction — however brief — affects the quality of the relationship you build with the person you support. Good communication skills are not innate — they are developed through awareness and practice.

**CQC KLOE:** C3 (How are people supported to express their views?), C1 (Kindness, respect and compassion). Care Certificate Standard 6 — Communication.**

## Verbal Communication

- Use clear, simple language — avoid jargon
- Speak at a calm, measured pace
- Address the person by their preferred name (ask — do not assume)
- Use open questions to encourage conversation: "How are you feeling today?" rather than "Are you okay?"
- Check for understanding: "Does that make sense?" — without being condescending

## Non-Verbal Communication

Over 55% of communication is non-verbal (Mehrabian, 1971). Body language, facial expressions, eye contact, posture, and touch all communicate as powerfully as words.

- Maintain warm, open body language — do not cross arms
- Get to the person's level (kneel or sit rather than stand over them)
- Make comfortable eye contact — do not stare; do not avoid
- Your facial expression should match your words
- Use appropriate touch — a hand on the arm — with consent

## Active Listening

Listening is a skill. Show you are listening:
- Make brief verbal acknowledgements ("I see", "Yes", "Go on")
- Do not interrupt
- Summarise what you have heard: "So you're saying..."
- Allow silences — do not fill every pause
- Put down any tasks while listening to important information`,
    workbook: `## Learner Workbook — Effective Communication

### Activity 1 — Verbal Communication

**1.1** Give THREE examples of open questions you might use during a care visit.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 2 — Non-Verbal Communication

**2.1** List THREE examples of non-verbal communication that convey warmth and respect.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**2.2** Why is it important to get to the same level as a service user rather than standing over them?

__________________________________________

### Activity 3 — Active Listening

**3.1** A service user is telling you about a difficult week they have had. Describe what "active listening" looks like in practice.

__________________________________________
__________________________________________

### Reflection

Think of a time when someone truly listened to you. How did it make you feel, and how can you replicate this for the people you support?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "An open question is:", options: ["A question with a yes/no answer", "A question that invites a fuller, more expansive response", "A question that starts with 'Do you...'", "A question that assumes the answer"], correctIndex: 1, explanation: "Open questions invite the person to give a fuller response and share their thoughts, feelings and experiences. Examples: 'How has your week been?', 'What would you like to do today?'. Closed questions (yes/no) are useful for specific checks but limit conversation." },
      { question: "Mehrabian's research suggests that in communication, the majority of message impact comes from:", options: ["The words used (content)", "Non-verbal cues including body language, facial expression and tone of voice", "The volume of speech", "Written messages rather than verbal"], correctIndex: 1, explanation: "Mehrabian (1971) demonstrated that only 7% of emotional communication is conveyed through words alone — 38% comes from tone of voice and 55% from body language and facial expression. This is why non-verbal communication is so powerful in care relationships." },
      { question: "When a service user is sharing something important, you should:", options: ["Continue your care tasks while listening to save time", "Put down tasks and give your full attention", "Take notes throughout to show you are taking it seriously", "Redirect the conversation back to care tasks to stay on schedule"], correctIndex: 1, explanation: "Active listening requires full attention. Continuing to clean or prepare medication while someone speaks communicates that what they are saying is less important than the task. Put down tasks, face the person, and give your full attention when important communication is happening." },
      { question: "Addressing a service user by a diminutive ('sweetie', 'darling', 'love') is:", options: ["A sign of warmth and friendliness that most people appreciate", "Generally inappropriate and should be avoided unless the person explicitly prefers it", "Encouraged as it creates a relaxed atmosphere", "Required when caring for people with dementia"], correctIndex: 1, explanation: "Using diminutives can be experienced as patronising and infantilising — it disrespects the person's adult identity regardless of their age or condition. Always use the person's preferred name. Ask at the outset how they like to be addressed, and document it." },
    ],
  },

  {
    id: 46, // Active listening
    content: `## Active Listening

Active listening is one of the most powerful tools in care. It is not simply hearing what someone says — it is demonstrating, through your behaviour and responses, that you have understood and valued what they shared.

**CQC KLOE:** C1, C3. Care Certificate Standard 6.**

## The Components of Active Listening

**Attention**: give your full, undivided attention. Put down what you are doing. Turn to face the person. Remove distractions.

**Body language**: open posture; appropriate eye contact; nod to show understanding; lean slightly forward.

**Verbal responses**: brief acknowledgements ("I see", "That sounds difficult", "Go on"); summaries ("So what you're telling me is..."); reflections ("It sounds like that has been really hard for you").

**Silence**: comfortable silences are powerful — they give the person space to continue or gather their thoughts. Do not fill every pause with words.

**Not interrupting**: let the person complete what they are saying. Do not complete their sentences or redirect to a different topic.

**Clarifying**: ask clarifying questions if you have not understood: "Could you tell me more about...?", "When you say that, do you mean...?"

## Barriers to Active Listening

- Thinking about what to say next rather than listening
- Making assumptions about what the person means
- Environmental noise or distraction
- Time pressure
- Personal biases or prejudices
- Emotional reactions to content

## Why Active Listening Matters in Care

People who feel heard are more likely to share concerns, including safeguarding concerns. Active listening reduces anxiety, improves therapeutic relationships, and enables better assessment of needs. It is not a luxury — it is essential care practice.`,
    workbook: `## Learner Workbook — Active Listening

### Activity 1 — Components

**1.1** List FIVE components of active listening.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

### Activity 2 — Barriers

**2.1** List THREE common barriers to active listening during a home care visit, and how you would overcome each.

Barrier 1: __________ Solution: __________________________________________
Barrier 2: __________ Solution: __________________________________________
Barrier 3: __________ Solution: __________________________________________

### Activity 3 — Practice

**3.1** A service user is telling you they are worried about their memory. Write THREE responses that demonstrate active listening.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Reflection

How does active listening connect to safeguarding — why are people more likely to disclose concerns to someone who actively listens?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Which of the following demonstrates active listening?", options: ["Nodding occasionally while continuing to do care tasks", "Making eye contact, summarising what you've heard, and giving full attention", "Offering advice immediately after the person finishes speaking", "Completing the person's sentences to show you understand"], correctIndex: 1, explanation: "Active listening involves giving full attention, demonstrating engagement through body language (eye contact, nodding, open posture), summarising what you have heard to confirm understanding, and allowing the person to speak fully without interruption or unsolicited advice." },
      { question: "Comfortable silence during a conversation should be:", options: ["Filled as quickly as possible to avoid awkwardness", "Valued as space for the person to continue their thought", "Interrupted by redirecting to a care task", "Avoided by asking a new question immediately"], correctIndex: 1, explanation: "Comfortable silences are an important part of communication — they give the person time to gather thoughts, continue a difficult disclosure, or process emotion. Rushing to fill silences conveys impatience and disrupts the person's train of thought." },
      { question: "A person feels truly listened to when:", options: ["The care worker agrees with everything they say", "The care worker demonstrates understanding through responses, body language, and genuine attention", "The care worker takes detailed written notes during the conversation", "The care worker reports everything they say to the manager"], correctIndex: 1, explanation: "Feeling listened to comes from the quality of attention and responsiveness the listener shows — through body language, verbal acknowledgements, reflections, and summaries. These signals communicate that the person's words have been heard and valued." },
      { question: "Why are people who experience active listening more likely to disclose safeguarding concerns?", options: ["They assume you will keep it confidential", "They feel safe, valued and heard — and trust that what they say will be taken seriously", "They know you are legally required to report everything they tell you", "They are unaware of safeguarding processes and expect you to act"], correctIndex: 1, explanation: "Active listening creates safety and trust. When a person feels genuinely heard — not dismissed, not judged, not hurried — they are more likely to share concerns that might otherwise remain hidden. This is a direct safeguarding benefit of high-quality communication practice." },
    ],
  },

  {
    id: 47, // Validation and reassurance techniques
    content: `## Validation and Reassurance Techniques

Validation is a therapeutic approach that acknowledges a person's feelings and emotional experience as real and meaningful — without necessarily confirming the factual content of what they are saying. It is particularly important in dementia care, anxiety, and distress.

**CQC KLOE:** C1, C3. NICE NG97 — Dementia. Naomi Feil — Validation Therapy.**

## What Is Validation?

Validation means accepting where the person is — emotionally and cognitively — in that moment. It is not about agreeing with something that is factually untrue. It is about responding to the emotion and need beneath the statement.

**Example**: A person with dementia asks where their mother is. Their mother died 40 years ago. Telling them "Your mother died 40 years ago" may cause repeated fresh grief without any benefit. A validating response acknowledges the feeling: "It sounds like you're thinking about your mum. You must miss her. Tell me about her."

## Reassurance Techniques

- **Calm, gentle tone of voice**: anxiety is contagious — so is calmness
- **Physical proximity and appropriate touch**: staying close, a hand on the arm, with consent
- **Short, simple reassurances**: "You're safe here", "I'm right here with you", "Everything is being taken care of"
- **Diversion and engagement**: gently redirect to a comforting activity, memory, or topic
- **Predictability and routine**: for people with dementia or anxiety, knowing what to expect reduces distress

## When NOT to Correct

In general, it is not helpful to correct a person with dementia who is distressed. Factual correction does not reach the emotional root of the distress and often increases agitation. Respond to the feeling, not the fact.

## Grounding Techniques for Anxiety

For people experiencing anxiety (but not dementia), grounding can help:
- 5-4-3-2-1: name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, 1 you can taste
- Slow breathing: breathe in for 4; hold for 4; out for 6`,
    workbook: `## Learner Workbook — Validation and Reassurance

### Activity 1 — What Is Validation?

**1.1** In your own words, what is the difference between validating someone's emotional experience and agreeing with a factually incorrect statement?

__________________________________________
__________________________________________

### Activity 2 — Validation in Practice

**2.1** A person with dementia is very distressed, calling for her husband who died 20 years ago. Write a validating response.

__________________________________________
__________________________________________

**2.2** Why is correcting this person ("Your husband died 20 years ago") unhelpful?

__________________________________________
__________________________________________

### Activity 3 — Reassurance Techniques

**3.1** A service user with anxiety is becoming distressed during a care visit. List FOUR reassurance or grounding techniques you could use.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Reflection

How does a validating approach reflect the principle of person-centred care?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Validation therapy in dementia care involves:", options: ["Correcting factual errors firmly but kindly", "Acknowledging and responding to the emotional experience rather than the factual content", "Agreeing with everything the person says to avoid distress", "Using reality orientation to correct confusion"], correctIndex: 1, explanation: "Validation therapy responds to the feeling and need behind what a person with dementia says, rather than the factual content. It acknowledges the person's reality and emotional experience without necessarily correcting it. This reduces distress and maintains dignity." },
      { question: "A person with dementia repeatedly asks for their deceased partner. The most therapeutic response is:", options: ["Tell them clearly and firmly that their partner has died", "Respond to the emotional need: acknowledge they miss their partner and invite reminiscence", "Change the subject immediately without acknowledging the question", "Pretend their partner is at the shops"], correctIndex: 1, explanation: "Responding to the emotion (missing the partner, wanting comfort) is therapeutic. Repeated factual correction causes repeated fresh grief without any benefit. 'It sounds like you're thinking about your husband. You must love him very much — can you tell me about him?' acknowledges the feeling and engages meaningfully." },
      { question: "A grounding technique such as '5-4-3-2-1' is most appropriate for:", options: ["A person with advanced dementia in acute distress", "A person experiencing an anxiety episode who is cognitively intact", "A person who is in cardiac arrest", "A person who is unconscious"], correctIndex: 1, explanation: "The 5-4-3-2-1 grounding technique requires intact cognitive function to engage with. It helps interrupt a cycle of anxious rumination by directing attention to immediate sensory experiences. It is not appropriate for people with significant cognitive impairment or dementia." },
      { question: "Why does routine and predictability reduce distress for people with dementia?", options: ["It reduces care worker workload", "Familiar, predictable environments and routines reduce the cognitive load of navigating new information, providing security", "It prevents the person from developing new memories", "It means fewer medications are needed"], correctIndex: 1, explanation: "For people with dementia, novel situations and unexpected changes require processing of new information — which is impaired. Familiar routines, environments, and people allow the person to function within preserved memory and habit, significantly reducing anxiety and distress." },
    ],
  },

  {
    id: 48, // Life history and meaningful engagement
    content: `## Life History and Meaningful Engagement

Every person you support has a rich life history — with interests, achievements, relationships, and passions that shaped who they are. Connecting to this history is one of the most powerful tools in person-centred care, particularly for people with dementia.

**CQC KLOE:** C2 (Is there consistent positive culture that supports people?), R1 (Person-centred). NICE NG97 — Dementia.**

## Why Life History Matters

A person's life history is the foundation of their identity. Knowing who someone was — their work, hobbies, family, values, culture, important experiences — enables you to:
- Engage them in meaningful conversation
- Understand their preferences and values
- Connect to preserved long-term memories (in dementia)
- Tailor activities to what is genuinely meaningful to them
- Respond to behaviours with understanding ("He's always been an early riser — no wonder he's up at 5am")

## Life History Tools

Many organisations use a "This Is Me" document, "My Life Story" booklet, or similar life history tool — often completed by the person and family. Read these; they are gold.

If no document exists, create one gradually by asking the person and family about:
- Childhood and family
- Education and work
- Hobbies, sports, passions
- Important life events (marriage, children, travel, achievements)
- Values and beliefs
- Music, food, programmes they love

## Meaningful Engagement

Meaningful activity is not scheduled entertainment — it is anything that connects to the person's identity, values and interests. Examples:
- A former teacher may enjoy helping organise things or reading to others
- A farmer may love being in the garden or handling soil
- A musician may be soothed by specific music
- A homemaker may find comfort in familiar domestic tasks

Even simple, brief engagement — looking at old photographs, humming a familiar tune — has therapeutic value. NICE NG97 recommends structured personalised activities for all people with dementia.`,
    workbook: `## Learner Workbook — Life History and Meaningful Engagement

### Activity 1 — Why Life History Matters

**1.1** How does knowing a service user's life history help you provide better, more person-centred care?

__________________________________________
__________________________________________
__________________________________________

**1.2** Why is life history particularly important when caring for someone with dementia?

__________________________________________
__________________________________________

### Activity 2 — Life History in Practice

**2.1** A service user's life history document tells you they were a primary school teacher and loved jazz music. How would you use this information in a care visit?

__________________________________________
__________________________________________

### Activity 3 — Meaningful Activity

**3.1** For each service user below, suggest ONE meaningful activity connected to their life history.

| Service user | Meaningful activity |
| Retired gardener who is now largely housebound | |
| Former nurse who ran a ward | |
| Person who loved baking all their life | |

### Reflection

Why is it important that meaningful activities reflect the person's individual life history, rather than generic group activities offered to everyone?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Why is life history particularly valuable when caring for someone with dementia?", options: ["It provides topics for small talk during care visits", "Dementia typically affects recent memories more than long-term ones — life history connects to preserved memories and identity", "Life history documents are required by CQC for all service users", "It helps the care worker understand the person's medical diagnoses"], correctIndex: 1, explanation: "In dementia, recent memory is typically affected first while long-term episodic memories are often more preserved for longer. Engaging with life history — old photographs, familiar music, reminiscence — connects to these preserved memories, reducing anxiety, increasing communication, and supporting identity." },
      { question: "NICE NG97 recommends for people with dementia:", options: ["Standard group activities offered to all residents", "Structured personalised activities based on the individual's life history and interests", "No specific activity programme as it creates unrealistic expectations", "Activities only when the person is in the early stages of dementia"], correctIndex: 1, explanation: "NICE NG97 (Dementia: assessment, management and support for people living with dementia and their carers) recommends that personalised activities based on the individual's interests and life history are offered to all people with dementia. Generic group activities cannot replace individualised, meaningful engagement." },
      { question: "A 'This Is Me' or life history document is most useful because:", options: ["It provides a medical history of the person's conditions", "It enables care workers to understand and connect with the person as an individual beyond their care needs", "It is required for CQC registration", "It substitutes for the care plan"], correctIndex: 1, explanation: "Life history documents enable care workers to see the whole person — not just their care needs — and to engage meaningfully with who they are, what they value, and what brings them joy. This underpins person-centred care and is particularly valuable during confused or distressed episodes in dementia care." },
      { question: "A person who was a keen gardener all their life is now largely housebound. A meaningful engagement opportunity might be:", options: ["Watching gardening programmes on television only", "Handling soil or bulbs, looking at seed catalogues, caring for houseplants, or reminiscing about their garden", "Joining a craft group they have never tried before", "Any activity that keeps them occupied"], correctIndex: 1, explanation: "Meaningful engagement connects to the person's actual identity and life history — not generic activities. For a lifelong gardener, engaging with familiar sensory experiences (soil, bulbs, plant care) or reminiscing about past gardens is intrinsically meaningful and connects to their preserved sense of self." },
    ],
  },

  {
    id: 49, // Supporting people with sensory loss
    content: `## Supporting People with Sensory Loss

Sensory loss — hearing and/or vision impairment — affects millions of adults in the UK and is more prevalent with advancing age. Understanding how sensory loss affects communication and daily life is essential for providing effective, compassionate care.

**CQC KLOE:** C3, E3. Equality Act 2010 (disability). Action on Hearing Loss; Royal National Institute of Blind People (RNIB).**

## Hearing Impairment

Approximately 12 million adults in the UK have significant hearing loss. It causes social isolation, depression, and cognitive decline when unmanaged.

**Communication adaptations:**
- Get the person's attention before speaking — tap the arm gently
- Face the person directly — many lip-read to supplement impaired hearing
- Speak clearly at a moderate pace — do not shout (distorts sound)
- Reduce background noise (TV, radio) before speaking
- Use short sentences; check for understanding
- Be patient — do not give up mid-conversation

**Hearing aids:** ensure hearing aids are worn, charged, and clean at every visit. A blocked or uncharged hearing aid dramatically reduces function. If unsure, ask the person or check the care plan.

**Sign language/BSL:** if the person uses British Sign Language (BSL) and no signer is available, use written communication or visual aids.

## Visual Impairment

Over 2 million people in the UK live with significant sight loss.

**Communication and care adaptations:**
- Announce yourself when entering ("It's Sarah from the care team")
- Describe the environment and where things are placed
- Use a clock face to describe food on a plate ("Your tea is at 3 o'clock")
- Ensure spectacles are clean and worn
- Assist with orientation — guide using the sighted guide technique (person holds your arm just above the elbow)
- Good lighting reduces falls risk and supports vision`,
    workbook: `## Learner Workbook — Sensory Loss

### Activity 1 — Hearing Impairment

**1.1** List FOUR communication adaptations when supporting a person with significant hearing loss.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**1.2** You notice a service user's hearing aid appears to have a flat battery. What should you do?

__________________________________________

### Activity 2 — Visual Impairment

**2.1** Describe how you would orient a person with visual impairment to a meal you have prepared for them.

__________________________________________
__________________________________________

**2.2** What is the sighted guide technique, and how is it performed?

__________________________________________
__________________________________________

### Activity 3 — Social and Emotional Impact

**3.1** How does unmanaged sensory loss affect mental health and social wellbeing?

__________________________________________
__________________________________________

### Reflection

How would a hearing or vision impairment affect your ability to communicate and participate in daily life? How does this affect your approach to caring for people with sensory loss?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "When communicating with a person who has significant hearing loss, you should:", options: ["Shout clearly so they can hear you", "Face them directly; speak clearly at moderate pace; reduce background noise; check understanding", "Write everything down to avoid confusion", "Use very simple short words only"], correctIndex: 1, explanation: "Shouting distorts sound and can be uncomfortable for hearing aid users. Facing the person directly is important because many people with hearing loss lip-read to supplement impaired hearing. Reducing background noise and checking understanding complete the picture of effective hearing-impaired communication." },
      { question: "A care worker should announce themselves when entering a room where a visually impaired person is present because:", options: ["It is a legal requirement under the Equality Act", "It prevents startling the person and allows them to orient to who is in the room", "It helps them lip-read more effectively", "It is only required for people who are totally blind"], correctIndex: 1, explanation: "People with significant visual impairment cannot see who is entering their space. Failing to announce yourself causes startle responses, anxiety and disorientation. This is a simple, essential adaptation that respects the person's experience and supports their safety." },
      { question: "A hearing aid that is not working correctly:", options: ["Should be cleaned by the care worker using a cotton wool bud inside the device", "Should be reported to the manager and checked — a flat battery or blocked aid significantly impairs the person's ability to communicate", "Should be removed and left until the audiologist next visits", "Should be replaced by the care worker from the GP supply"], correctIndex: 1, explanation: "A blocked, flat, or malfunctioning hearing aid is a significant communication barrier. Check whether the battery needs replacing (most use standard button batteries, which care workers can often replace per the care plan), check for wax blockage, and report to your manager if the device cannot be made to work. Never attempt to repair the electronic components." },
      { question: "When guiding a visually impaired person to walk (sighted guide technique), the guide should:", options: ["Hold the person's hand and lead them from the front", "Allow the person to hold the guide's arm just above the elbow, with the guide walking half a step ahead", "Push the person's wheelchair from behind", "Hold the person's shoulder and steer them"], correctIndex: 1, explanation: "The sighted guide technique involves the visually impaired person taking hold of the sighted guide's arm just above the elbow. The guide walks half a step ahead. This allows the person to feel the guide's body movements and navigate safely — giving them control and independence rather than being directed." },
    ],
  },

  // ══ COURSE 40: Dementia & Cognitive Support ════════════════════════════════

  {
    id: 50, // Dementia awareness
    content: `## Dementia Awareness

Dementia is not a single disease — it is a syndrome (a group of symptoms) caused by disease of the brain. Approximately 900,000 people in the UK currently live with dementia, a number expected to grow to 1.6 million by 2040.

**CQC KLOE:** E3, C1. NICE NG97 — Dementia. Care Act 2014. Dementia Action Alliance.**

## What Is Dementia?

Dementia symptoms typically include:
- Memory loss (especially recent memory)
- Difficulty with language and communication
- Disorientation to time and place
- Difficulty with reasoning, planning and problem-solving
- Changes in mood, behaviour, and personality
- Loss of ability to manage daily activities

## Types of Dementia

**Alzheimer's disease** (60–70%): most common; amyloid plaques and tau tangles in the brain; typically slow, progressive course.

**Vascular dementia** (25–30%): caused by reduced blood flow to the brain from strokes or small vessel disease; often step-wise progression.

**Lewy body dementia** (10–15%): includes visual hallucinations, Parkinsonism, fluctuating cognition, and REM sleep disorder.

**Frontotemporal dementia (FTD)**: affects frontal lobes primarily; personality and behaviour changes are prominent; often affects younger people.

## Dementia Is NOT Normal Ageing

Occasional forgetfulness is a normal part of ageing. Dementia is a disease process — not inevitable, not normal. Stigma and assumptions are harmful.

## Person-Centred Dementia Care

Kitwood's personhood model (1997): people with dementia have personhood — their identity, emotions, and need for connection remain even as cognition declines. Care must respond to the whole person, not just manage symptoms.`,
    workbook: `## Learner Workbook — Dementia Awareness

### Activity 1 — What Is Dementia?

**1.1** List SIX common symptoms of dementia.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________
6. __________________________________________

### Activity 2 — Types of Dementia

**2.1** What are the two most common types of dementia, and how do they differ?

Type 1: __________ Cause/features: __________________________________________
Type 2: __________ Cause/features: __________________________________________

### Activity 3 — Person-Centred Dementia Care

**3.1** What does it mean to say that a person with dementia retains "personhood"?

__________________________________________
__________________________________________

**3.2** How does this understanding affect how you provide care?

__________________________________________
__________________________________________

### Reflection

Why is it important to distinguish dementia from normal ageing, and how does misidentification affect care?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Which is the most common type of dementia in the UK?", options: ["Vascular dementia", "Lewy body dementia", "Alzheimer's disease", "Frontotemporal dementia"], correctIndex: 2, explanation: "Alzheimer's disease accounts for 60–70% of all dementia diagnoses. It is characterised by the progressive build-up of amyloid plaques and tau tangles in the brain, causing a gradual decline in memory, thinking, and daily function." },
      { question: "Dementia is:", options: ["A normal part of ageing that affects everyone eventually", "A syndrome caused by brain disease — not inevitable and not a normal part of ageing", "The same as Alzheimer's disease", "A mental health condition that can be cured"], correctIndex: 1, explanation: "Dementia is caused by specific brain diseases and is not an inevitable or normal part of ageing. Only about 1 in 14 people over 65 have dementia. Treating dementia as 'just old age' is both factually wrong and harmful — it delays diagnosis and denies people access to appropriate support." },
      { question: "Kitwood's personhood model in dementia care emphasises that:", options: ["Cognitive decline is the defining characteristic of the person", "People with dementia retain personhood — identity, emotions and need for connection remain throughout", "Dementia care is primarily about managing problem behaviours", "The family is more important than the person in care planning"], correctIndex: 1, explanation: "Kitwood (1997) argued that people with dementia retain personhood — their sense of self, emotional needs, and capacity for relationships — even as cognitive function declines. This underpins all person-centred dementia care: responding to the whole person, not just managing symptoms." },
      { question: "A step-wise pattern of progression — with relatively stable periods followed by sudden declines — is most characteristic of:", options: ["Alzheimer's disease", "Lewy body dementia", "Vascular dementia", "Frontotemporal dementia"], correctIndex: 2, explanation: "Vascular dementia typically follows a step-wise pattern of progression — periods of stability followed by sudden step-wise decline, corresponding to further vascular events (strokes or TIAs). Alzheimer's disease follows a more gradual, continuous decline." },
    ],
  },

  {
    id: 51, // Sundowning
    content: `## Sundowning in Dementia Care

Sundowning — or late-day confusion — is a pattern of increased confusion, agitation, and behavioural change that occurs in the late afternoon and evening. It affects approximately 20% of people with dementia and can be one of the most challenging aspects of dementia care.

**CQC KLOE:** C1, E3. NICE NG97 — Dementia.**

## What Is Sundowning?

Sundowning describes a range of behaviours that appear or worsen in the late afternoon and evening:
- Increased confusion and disorientation
- Agitation, restlessness, pacing
- Suspicion and paranoia
- Calling out or shouting
- Attempts to leave the home
- Sleep-wake cycle disturbance

## Why Does Sundowning Occur?

The exact cause is not fully understood. Theories include:
- Disruption to the circadian rhythm (body clock) by dementia
- Fatigue accumulation through the day
- Reduced natural light in the evening (disorientation increases in dim light)
- Hunger, pain, thirst or other unmet needs being expressed as agitation
- Side effects of certain medications

## Practical Management Strategies

**Routine and predictability**: maintain a consistent schedule; structure the afternoon with familiar, gentle activities.

**Environment**: increase lighting in the late afternoon; reduce shadows (a source of misinterpretation). Keep curtains open until it is genuinely dark.

**Managing fatigue**: avoid over-stimulation during the day; ensure the person has adequate rest.

**Meeting unmet needs**: check for pain, hunger, thirst, need to toilet — these often drive agitation.

**Calm engagement**: gentle music the person loves; familiar objects; a reassuring presence.

**Avoid confrontation**: validation rather than correction; distraction rather than restraint.`,
    workbook: `## Learner Workbook — Sundowning

### Activity 1 — Recognising Sundowning

**1.1** List FOUR behaviours that might indicate sundowning in a person with dementia.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 2 — Contributing Factors

**2.1** List THREE possible causes of sundowning.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 3 — Management Strategies

**3.1** You arrive for an evening visit and the service user with dementia is very agitated and trying to leave the house. Walk through your response using validation and de-escalation principles.

__________________________________________
__________________________________________
__________________________________________

**3.2** List THREE environmental adjustments that might reduce sundowning.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Reflection

Why is a calm, consistent care worker presence particularly important during a sundowning episode?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Sundowning is best described as:", options: ["A medical emergency requiring immediate hospital admission", "Increased confusion, agitation and behavioural change in the late afternoon and evening in people with dementia", "Depression that only occurs at night", "A normal sleep pattern change in older adults"], correctIndex: 1, explanation: "Sundowning describes a well-recognised pattern in dementia where confusion, agitation, and behavioural changes worsen in the late afternoon and evening. While distressing, it is not a medical emergency in itself — though unmet needs (pain, infection) must be ruled out." },
      { question: "Increasing lighting in the late afternoon and keeping curtains open until dark may help because:", options: ["Bright light causes people with dementia to sleep earlier", "Reduced light increases disorientation and shadows that can be misinterpreted by people with dementia", "Natural light stimulates increased appetite in the evening", "There is no evidence that lighting affects sundowning"], correctIndex: 1, explanation: "Diminishing natural light in the evening disrupts circadian rhythm and increases the risk of shadows and misinterpretation of the visual environment. Maintaining good lighting delays the transition to darkness and can reduce sundowning behaviours." },
      { question: "A person with dementia is agitated and trying to leave the house during a sundowning episode. The best approach is:", options: ["Lock the door and tell them firmly they cannot leave", "Use validation and gentle distraction; respond to the emotional need without confrontation", "Tell them calmly that it is nighttime and they need to go to bed", "Call 999 as this is a wandering emergency"], correctIndex: 1, explanation: "Confrontation and restriction typically increase agitation. Validation (acknowledging the feeling — 'I can see you want to go somewhere'), gentle distraction (a familiar activity, music, or offer of food), and providing reassurance are effective de-escalation strategies. Physical restraint is unlawful without a Best Interest decision." },
      { question: "An important first step when a person with dementia is very agitated during a care visit is:", options: ["Administer their PRN sedation immediately", "Check for and address any unmet physical needs — pain, thirst, hunger, need to toilet", "Call for additional carers to assist", "End the visit and return later when they are calmer"], correctIndex: 1, explanation: "Agitation in dementia is frequently caused by unmet physical needs that the person cannot communicate verbally. Checking for pain, thirst, hunger, need to toilet, or discomfort before assuming the cause is dementia-related is an essential first step in all behavioural responses." },
    ],
  },

  {
    id: 52, // Distressed behaviours
    content: `## Distressed Behaviours in Dementia

The term "behavioural and psychological symptoms of dementia" (BPSD) describes a wide range of non-cognitive symptoms including agitation, aggression, repetitive behaviours, wandering, sleep disturbance, and calling out. These behaviours are communication — the person is expressing an unmet need.

**CQC KLOE:** C1, E3. NICE NG97 — Dementia. Dementia UK.**

## Behaviour as Communication

People with dementia who cannot express needs verbally or who are not understood express those needs through behaviour. Before responding to any distressed behaviour, ask:
- Could this be pain?
- Is there a toileting need?
- Are they too hot or cold?
- Are they hungry or thirsty?
- Are they frightened, bored, or lonely?
- Is the environment overstimulating or unfamiliar?
- Is there a medication side effect?

## Types of Distressed Behaviour

**Physical agitation/aggression**: often occurs during personal care when the person feels threatened or cannot understand what is happening. Approach slowly; explain each step; stop if the person becomes very distressed.

**Repetitive questioning or statements**: driven by anxiety, memory impairment, and unmet need. Respond calmly and consistently each time; do not show frustration.

**Calling out or vocalisation**: may indicate pain, distress, or unmet need. Do not ignore; assess and respond.

**Resistive behaviours**: the person resists care. Do not force. Try again later; adapt the approach.

## The ABC Framework for Understanding Behaviour

**A — Antecedent**: what happened before the behaviour? (trigger)
**B — Behaviour**: what exactly was the behaviour?
**C — Consequence**: what happened after? Did the behaviour achieve something?

Documenting A, B, C helps identify triggers and inform the care plan.`,
    workbook: `## Learner Workbook — Distressed Behaviours

### Activity 1 — Behaviour as Communication

**1.1** List FIVE possible unmet needs that might drive agitated behaviour in a person with dementia.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

### Activity 2 — Responding to Distressed Behaviour

**2.1** A service user with dementia becomes very agitated when you try to help them wash. What should you do?

__________________________________________
__________________________________________
__________________________________________

**2.2** The same service user repeatedly asks you the same question every few minutes. How should you respond each time?

__________________________________________
__________________________________________

### Activity 3 — The ABC Framework

**3.1** Using the ABC framework, document a behaviour episode you have observed or can imagine.

A — __________________________________________
B — __________________________________________
C — __________________________________________

**3.2** How does this framework help improve the care plan?

__________________________________________

### Reflection

How does understanding distressed behaviour as communication change your emotional response to it?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Behavioural and psychological symptoms of dementia (BPSD) are best understood as:", options: ["Deliberate attempts to manipulate care workers", "Communication of unmet needs by a person who lacks other means of expression", "Inevitable consequences of brain damage that cannot be managed", "Signs that the person needs antipsychotic medication"], correctIndex: 1, explanation: "BPSD are expressions of unmet needs, distress, or environmental factors that the person cannot communicate verbally. Understanding behaviour as communication leads to person-centred responses that address the root cause, rather than suppressive responses that address the symptom." },
      { question: "During personal care, a service user with dementia becomes physically aggressive. What should you do?", options: ["Restrain their arms to complete the care task safely", "Continue quickly to get it over with", "Stop; give space; try again later; adapt the approach; consider why the person is distressed", "Use a firm voice to communicate that the behaviour is unacceptable"], correctIndex: 2, explanation: "Physical aggression during personal care in dementia is almost always caused by the person feeling threatened, confused, or in pain. The correct response is to stop immediately, step back, allow the person to calm, and reassess — trying again later with a gentler approach or with a different carer if needed." },
      { question: "In the ABC framework for understanding dementia behaviour, 'A' stands for:", options: ["Aggression — the type of behaviour shown", "Antecedent — what happened before the behaviour (the trigger)", "Arousal — the person's level of agitation", "Action — what the care worker did in response"], correctIndex: 1, explanation: "ABC stands for: Antecedent (what happened before — the trigger), Behaviour (exactly what the person did), Consequence (what happened after — did the behaviour achieve something?). Identifying consistent antecedents helps pinpoint triggers and informs care plan modifications." },
      { question: "A person with dementia repeatedly asks where their husband is. Your best response is:", options: ["Tell them their husband died 10 years ago clearly each time", "Respond calmly each time, acknowledging their feeling, and redirect gently", "Say 'I've already answered that — please don't keep asking'", "Stop answering after the third repetition to discourage the behaviour"], correctIndex: 1, explanation: "Repetitive questioning is driven by anxiety and memory impairment — not attention seeking. The person genuinely cannot retain the answer. Responding calmly each time with validation and gentle redirection is therapeutic. Showing frustration or refusing to respond increases anxiety and distress." },
    ],
  },

  {
    id: 53, // Reminiscence and orientation
    content: `## Reminiscence and Orientation in Dementia Care

Reminiscence and reality orientation are two complementary — and sometimes contrasting — approaches used in dementia care to support cognitive engagement, emotional wellbeing, and communication.

**CQC KLOE:** C1, C2, E3. NICE NG97 — Dementia. Alzheimer's Society — Reminiscence resources.**

## Reminiscence Therapy

Reminiscence involves stimulating memories of the past through discussion, photographs, objects, music, smells, and other sensory triggers. It is one of the most evidence-based non-pharmacological approaches in dementia care.

**Why it works**: long-term memories are typically more preserved than recent memories in dementia. Reminiscence connects to these preserved memories, reducing anxiety and enabling positive communication.

**Techniques**:
- Use photos from the person's past — family, places, significant events
- Play music from their youth and life history ("Reminiscence bump" — vivid memories of ages 15–25)
- Use familiar objects and artefacts from their work or hobbies
- Encourage storytelling rather than testing memory
- Never correct or challenge what is recalled — the process is more important than accuracy

**Life history documentation** is the foundation of personalised reminiscence — know the person's past to facilitate effectively.

## Reality Orientation (RO)

Reality orientation involves providing information about time, place, and person to maintain orientation.

**When it helps**: in early dementia where the person has some preserved capacity to take in and use information.

**When it harms**: when used rigidly with someone in moderate-severe dementia — correcting confusion causes distress without benefit. In these situations, validation is preferable.

**Gentle RO**: clocks and calendars; orienting conversation ("Today is Tuesday — your daughter is coming this afternoon"); consistent labelling of rooms and objects.`,
    workbook: `## Learner Workbook — Reminiscence and Orientation

### Activity 1 — Reminiscence Therapy

**1.1** Why is reminiscence particularly effective for people with dementia?

__________________________________________
__________________________________________

**1.2** List THREE ways you might stimulate reminiscence during a care visit.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 2 — Reality Orientation

**2.1** When is reality orientation helpful, and when might it cause harm?

Helpful when: __________________________________________
Harmful when: __________________________________________

**2.2** Give TWO examples of gentle reality orientation you could use during a home care visit.

1. __________________________________________
2. __________________________________________

### Activity 3 — Integrating Both Approaches

**3.1** A service user in the early stages of Alzheimer's is sometimes orientated and sometimes confused. How would you decide whether to use reminiscence or reality orientation?

__________________________________________
__________________________________________

### Reflection

Why is knowing a person's life history the foundation of effective reminiscence work?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "Reminiscence therapy is effective in dementia care primarily because:", options: ["It improves short-term memory function", "Long-term memories are typically more preserved than recent memories, enabling positive engagement through past experiences", "It prevents dementia from progressing", "It is entertaining and passes the time"], correctIndex: 1, explanation: "In most forms of dementia, particularly Alzheimer's disease, recent memory is affected earliest and most severely. Long-term memories — especially from young adulthood (the 'reminiscence bump') — are often more preserved for longer, allowing meaningful engagement through reminiscence." },
      { question: "The 'reminiscence bump' refers to:", options: ["The tendency for older adults to remember only recent events", "The observation that vivid, emotionally significant memories are disproportionately concentrated in late adolescence and early adulthood (ages 15–25)", "A physical therapy technique for dementia", "The period of memory loss immediately after dementia diagnosis"], correctIndex: 1, explanation: "The reminiscence bump is the well-documented tendency for older adults to remember events from their late teens and early twenties particularly vividly. Music, events, and experiences from this period are often especially effective in reminiscence work with people who have dementia." },
      { question: "Reality orientation is most likely to cause distress rather than benefit when used with:", options: ["People in the early stages of dementia", "People in moderate-severe dementia who cannot retain or use new orientation information", "Younger people with dementia", "People who have vascular dementia specifically"], correctIndex: 1, explanation: "In moderate-severe dementia, the person may lack the cognitive capacity to understand and retain new orientation information. In this case, repeated correction of confusion ('No, it's 2024, not 1975') causes distress without therapeutic benefit. Validation is the preferred approach at this stage." },
      { question: "When facilitating reminiscence, if a person recalls an event incorrectly or with added detail:", options: ["Correct them gently to prevent false memories forming", "Allow the story — the emotional experience of reminiscing is more therapeutic than factual accuracy", "Stop the session and try a different topic", "Record the inaccuracy in the care notes as a concern"], correctIndex: 1, explanation: "In reminiscence work, the therapeutic benefit comes from the emotional experience of remembering and storytelling — not from factual accuracy. Correcting recalled details interrupts the flow, makes the person feel criticised, and removes the safety of the reminiscence space." },
    ],
  },

  {
    id: 54, // Supporting independence
    content: `## Supporting Independence in Dementia

A key principle of dementia care is enabling people to maintain their abilities and independence for as long as possible. This requires a strengths-based, patient approach — prioritising what the person CAN do, not just responding to what they cannot.

**CQC KLOE:** R1, C1. Care Act 2014 — enablement and reablement principle. NICE NG97.**

## The Strengths-Based Approach

Rather than focusing on deficits and losses, a strengths-based approach identifies remaining abilities and builds care around them:
- "What can this person still do?"
- "What do they need support with?"
- "How can I assist without taking over?"

## Practical Independence Support

**Dressing**: lay clothes out in order; allow the person to attempt each step; prompt verbally before assisting physically.

**Eating and drinking**: offer finger foods if cutlery is difficult; adapted cutlery; non-slip mats; do not take over — allow the person to eat at their own pace.

**Personal hygiene**: guide through each step with verbal prompts; allow the person to hold items (flannel, toothbrush); the goal is participation, not speed.

**Navigation in the home**: label rooms and key items; use visual cues; ensure the toilet is clearly accessible.

**Meaningful occupation**: familiar domestic tasks (folding laundry, wiping surfaces) can be done collaboratively and maintain functional skills.

## When Enabling Independence Becomes Unsafe

Capacity and risk must be assessed — the person's right to take risks must be balanced against their safety and the safety of others.

If a person wants to continue a previously safe activity (e.g. cooking, driving) but this has become unsafe, a formal capacity assessment and risk assessment are needed. A care plan update should document the decision and the rationale, involving the person and family.`,
    workbook: `## Learner Workbook — Supporting Independence

### Activity 1 — Strengths-Based Approach

**1.1** What is the difference between a deficit-based and a strengths-based approach to dementia care?

Deficit-based: __________________________________________
Strengths-based: __________________________________________

### Activity 2 — Practical Independence Support

**2.1** During a lunchtime visit, a service user with dementia is struggling to use their cutlery but becomes frustrated when you try to feed them. How would you approach this?

__________________________________________
__________________________________________
__________________________________________

**2.2** How can labelling rooms and key items support independence for a person with dementia?

__________________________________________
__________________________________________

### Activity 3 — Risk and Independence

**3.1** A person with dementia insists on using the stove to cook, but they have left it on twice recently. What process should be followed?

__________________________________________
__________________________________________

### Reflection

Why is enabling a person to take slightly longer to complete a task themselves better for their long-term wellbeing than doing it for them?

__________________________________________
__________________________________________`,
    lessonQuestions: [
      { question: "A strengths-based approach to dementia care means:", options: ["Focusing on what the person cannot do and providing all care accordingly", "Identifying and building on remaining abilities; supporting participation rather than taking over", "Only providing care for what the person explicitly asks for", "Rating the person's abilities using a validated assessment tool only"], correctIndex: 1, explanation: "A strengths-based approach asks 'what can this person still do?' and structures support to enable participation in activities. It preserves skills, dignity, and self-efficacy. Doing everything for a person erodes their remaining abilities faster and undermines their sense of agency." },
      { question: "During mealtimes for a person with dementia who struggles with cutlery, the most appropriate approach is:", options: ["Feed the person to ensure they have enough nutrition", "Remove cutlery and use only finger foods", "Try adaptive cutlery; offer finger foods as an alternative; allow the person to attempt feeding themselves at their own pace", "Rush the meal to prevent fatigue"], correctIndex: 2, explanation: "The goal is maximum independence and dignity at mealtimes. Adaptive cutlery (built-up handles, angled spoons), finger foods for people who struggle with utensils, and allowing the person adequate time — without taking over — all support independent eating. Feeding should only occur when the person is genuinely unable to manage independently." },
      { question: "When a person with dementia wants to continue an activity that has become potentially unsafe (e.g. cooking), the correct process is:", options: ["Allow it without restriction — the person has the right to make their own choices", "Immediately prevent the activity without any formal process", "Undertake a formal capacity assessment and risk assessment; involve the person and family in a best interest decision; update the care plan", "Ask the family to decide without involving the person"], correctIndex: 2, explanation: "Balancing the right to independence against safety requires a formal process. A capacity assessment determines whether the person understands the risks. A risk assessment quantifies the risk. A Best Interest decision (if the person lacks capacity) or a supported decision (if they have capacity) must be documented, involving the person and family." },
      { question: "Labelling rooms and key items in the home for a person with dementia primarily helps by:", options: ["Making the home tidier for visiting family", "Providing visual cues that compensate for memory loss and support independent navigation", "Reducing the need for care worker visits", "Helping other care workers orientate to the home"], correctIndex: 1, explanation: "Environmental labelling (bedroom, toilet, bathroom; labelled drawers and cupboards) provides compensatory cues for impaired memory. These visual prompts allow the person to use remaining reading ability and visual recognition to navigate their home more independently." },
    ],
  },

  // ══ COURSE 41: Medication & Health Monitoring ══════════════════════════════

  {
    id: 55, // Medication prompts vs administration
    content: `## Medication Prompts vs Administration

Understanding the distinction between prompting, supporting self-administration, and administering medication is fundamental to safe practice. Operating outside your authorised scope is a serious safety risk.

**Regulation 12** — Safe Care and Treatment. NICE SC1 — Medicines Optimisation.

**Prompting only**: reminding the person it is medication time; they select and take their own medicine.
**Supporting self-administration**: handing the person their blister pack or bottle; they self-administer.
**Administration**: physically giving the medicine (crushing tablets, giving liquids, applying patches, administering eye drops) — requires specific training and competency sign-off.
**Covert medication**: only lawful with a full mental capacity assessment and Best Interest decision.

Your employer must have a clear policy. You must only operate within your assessed competency. If in doubt, contact your manager before acting.`,
    workbook: `## Learner Workbook — Medication Prompts vs Administration

**1.1** Describe THREE levels of involvement a care worker might have with medication.
1. __________________________________________
2. __________________________________________
3. __________________________________________

**1.2** You are asked to administer an injection that you have not been trained for. What do you do?

__________________________________________
__________________________________________

**Reflection**: Why is operating outside your assessed medication competency a serious risk to both you and the service user?

__________________________________________`,
    lessonQuestions: [
      { question: "Administering medication (rather than prompting) requires:", options: ["Simply reminding the person it is time", "Specific training and competency sign-off from your employer", "Just reading the label", "Any care worker with a first aid certificate"], correctIndex: 1, explanation: "Administration requires training specific to each route (oral, topical, patch, etc.) and a competency assessment sign-off by your employer. Without this, a care worker must not physically give medication." },
      { question: "Covert medication is lawful only when:", options: ["The service user has dementia", "A family member requests it", "A formal MCA assessment and Best Interest decision authorise it", "A GP recommends it verbally"], correctIndex: 2, explanation: "Covert medication requires: a capacity assessment confirming the person lacks capacity to consent to that medicine; a properly documented Best Interest decision involving the prescriber, pharmacist and family; and documentation in the care plan." },
      { question: "The MAR chart must be signed:", options: ["Before the medicine is given", "At the end of the shift", "Immediately after giving the medicine", "By the GP"], correctIndex: 2, explanation: "Signing before giving is falsification of a legal document. Sign immediately after each medicine is given to ensure accuracy." },
      { question: "A service user refuses their afternoon medicine. You should:", options: ["Add it to their drink", "Force it — they need it", "Respect the refusal, document it, inform your manager", "Give it at the next visit instead"], correctIndex: 2, explanation: "A person with capacity has the right to refuse medication. Document the refusal using the correct MAR code, record in care notes, and inform your manager." },
    ],
  },

  {
    id: 56, // MAR chart accuracy
    content: `## MAR Chart Accuracy

The MAR chart is a legal document. Every entry must be accurate, timely, and attributable. Inaccuracies are a leading cause of medication errors and a frequent CQC enforcement finding.

**Regulation 17** — Good Governance.

The 5 Rights: Right person / Right medicine / Right dose / Right route / Right time.

Recording codes: ✓ = given; R = refused; NH = not at home; U = unavailable; S = self-administered. Use black or blue pen. Single line through errors; write "error"; sign and date. Never use Tipp-Ex.

Sign immediately after giving — never in advance.`,
    workbook: `## Learner Workbook — MAR Chart Accuracy

**1.1** List the 5 Rights check that must be completed before administering any medicine.

1. __ 2. __ 3. __ 4. __ 5. __

**1.2** How do you correct an error on a MAR chart?

__________________________________________

**Reflection**: Why is signing before giving a medicine a serious professional and legal concern?

__________________________________________`,
    lessonQuestions: [
      { question: "Which code is used on the MAR chart when a service user is not home for their medication visit?", options: ["R", "D", "NH", "U"], correctIndex: 2, explanation: "NH (Not at home) is the correct code. Document in the care notes and inform your manager." },
      { question: "A writing error on a MAR chart should be corrected by:", options: ["Correction fluid", "Overwriting in darker ink", "Single line through error, 'error' written, signed and dated", "Removing and rewriting the page"], correctIndex: 2, explanation: "Correction fluid is never acceptable on a legal record. A single line preserves the original entry, maintains document integrity, and shows what was changed." },
      { question: "You witness a colleague sign the MAR for a medicine they did not give. You should:", options: ["Ignore it", "Correct it yourself", "Report it immediately to your manager", "Speak to the colleague privately and leave it at that"], correctIndex: 2, explanation: "Falsification of a legal record is a serious disciplinary matter. You have a professional duty to report it to your manager without delay." },
      { question: "The 5 Rights check verifies correct person, medicine, dose, route and:", options: ["Care worker", "Time", "Pharmacy", "Expiry date"], correctIndex: 1, explanation: "The fifth Right is Right Time — confirming the medicine is being given within the correct administration window." },
    ],
  },

  {
    id: 57, // Side-effect awareness
    content: `## Side-Effect Awareness

All medicines can have side effects. As the person who sees the service user most regularly, you are best placed to notice early signs of adverse effects.

Common side effects by drug class:
- Antihypertensives: dizziness, falls (postural hypotension)
- Diuretics: dehydration, frequent urination
- Opioids: constipation, drowsiness, nausea
- Antidepressants: nausea (initially), drowsiness or agitation
- Antipsychotics: movement disorders (tardive dyskinesia), sedation
- Anticoagulants (warfarin): increased bleeding risk
- NSAIDs: stomach irritation, renal impairment

Report any new or worsening symptoms following medication changes to your manager promptly.`,
    workbook: `## Learner Workbook — Side-Effect Awareness

**1.1** A service user started a new blood pressure medication last week and is now very dizzy when standing. What should you do?

__________________________________________
__________________________________________

**1.2** List THREE side effects of opioid painkillers.

1. __ 2. __ 3. __

**Reflection**: Why are care workers well-placed to detect medication side effects early?

__________________________________________`,
    lessonQuestions: [
      { question: "A service user who takes a diuretic (water tablet) is showing signs of dehydration. This might indicate:", options: ["A urinary tract infection", "A possible side effect of the diuretic requiring GP review", "Normal ageing", "They need to eat more"], correctIndex: 1, explanation: "Diuretics increase urine output and can cause dehydration, especially in hot weather or if fluid intake is poor. Signs of dehydration (dark urine, thirst, confusion) in someone on a diuretic should be reported for GP review." },
      { question: "A service user on warfarin (an anticoagulant) has an unexplained bruise. You should:", options: ["Apply a warm compress", "Ignore it — bruises are common in older adults", "Report it to your manager — warfarin increases bleeding risk", "Stop the warfarin until they see the GP"], correctIndex: 2, explanation: "Anticoagulants like warfarin increase bleeding risk. Unexplained bruising may indicate the INR is too high. Report to your manager for GP review — never stop or alter anticoagulant doses without medical instruction." },
      { question: "Postural hypotension — dizziness on standing — is most associated with:", options: ["Antidepressants causing nausea", "Antihypertensive (blood pressure) medications", "Anticoagulants", "Antihistamines"], correctIndex: 1, explanation: "Antihypertensive medications can cause an excessive drop in blood pressure on standing (postural hypotension), increasing falls risk. Report new dizziness on standing following any blood pressure medication change." },
      { question: "Your role when you observe a new symptom that may be a medication side effect is:", options: ["Adjust the medication timing yourself to try to manage the symptom", "Document the symptom and report it to your manager for clinical review", "Tell the service user to stop taking the medicine", "Wait until the service user's next GP appointment"], correctIndex: 1, explanation: "Your role is to observe, document, and report — not to adjust medication independently. Report new symptoms to your manager promptly so clinical review can be arranged." },
    ],
  },

  {
    id: 58, // Pain recognition
    content: `## Pain Recognition

Pain is often undertreated in people receiving home care — particularly those who cannot communicate verbally. Unrecognised pain drives behaviour change, causes suffering, and affects quality of life.

**CQC KLOE:** S3, E3.

Pain is the fifth vital sign. Use pain assessment tools appropriate to the individual:
- **NRS (Numerical Rating Scale)**: 0–10 scale for cognitively intact people
- **PAINAD (Pain Assessment in Advanced Dementia)**: observational tool for non-verbal people
- **Abbey Pain Scale**: for people with advanced dementia who cannot self-report

Signs of pain in people with dementia: grimacing, flinching, crying, guarding a body part, resistant behaviour during personal care, unusual agitation or withdrawal, refusing food.

Report new or worsening pain to your manager. Document using the person's own words if they can self-report.`,
    workbook: `## Learner Workbook — Pain Recognition

**1.1** List FIVE non-verbal signs that might indicate pain in a person with dementia.

1. __ 2. __ 3. __ 4. __ 5. __

**1.2** A service user winces and pulls away when you help them move their right arm. What should you do?

__________________________________________
__________________________________________

**Reflection**: Why is pain the most commonly undertreated condition in people who cannot self-report?

__________________________________________`,
    lessonQuestions: [
      { question: "The PAINAD tool is used to assess pain in:", options: ["People who can use a 1–10 scale", "People with advanced dementia who cannot self-report pain", "Children only", "Post-operative patients in hospital"], correctIndex: 1, explanation: "PAINAD (Pain Assessment in Advanced Dementia) is an observational tool that assesses breathing, vocalisation, facial expression, body language, and consolability. It is used for people who cannot verbally self-report pain." },
      { question: "A person with dementia who is normally calm becomes very resistant during personal care and cries out. This may indicate:", options: ["Deliberate non-compliance", "Pain or discomfort — assess for a physical cause before interpreting as behavioural", "They dislike you specifically", "Progression of their dementia only"], correctIndex: 1, explanation: "Behaviour change during personal care — especially resistance, crying out, or facial grimacing — frequently indicates pain. Assess for physical causes (joint pain, skin condition, infection) before interpreting as a purely behavioural issue." },
      { question: "Pain documentation should include:", options: ["Only the care worker's estimate of severity", "The person's own words where possible, location, severity, and what was done", "Simply 'pain noted'", "Only what medication was given"], correctIndex: 1, explanation: "Good pain documentation includes: the person's own words (in quotes); location; severity (using the appropriate scale); what makes it better or worse; and what action was taken. This informs clinical review and enables monitoring of treatment effectiveness." },
      { question: "Undertreated pain in people with dementia most commonly presents as:", options: ["Increased sleep and quiet withdrawal only", "Behaviour change — agitation, resistance, calling out, facial grimacing", "Improved cooperation during care", "No change — people with dementia do not experience pain"], correctIndex: 1, explanation: "People with dementia experience pain just as acutely as people without dementia, but many cannot communicate it verbally. Untreated pain frequently drives behavioural changes that are misinterpreted as 'challenging behaviour'. Treating the underlying pain often resolves the behaviour." },
    ],
  },

  {
    id: 59, // Recognising deterioration (soft signs)
    content: `## Recognising Deterioration

Early recognition of deterioration prevents serious harm. As the person most regularly in contact with the service user, you are uniquely positioned to notice subtle changes that clinical staff may not see.

**CQC KLOE:** S3, E3. **Sepsis Trust — Think Sepsis.** NHS Deteriorating Patient guidance.

## Soft Signs of Deterioration

Soft signs are early, subtle changes that precede overt illness:
- New confusion or unusual behaviour (especially in older adults — this is often the first sign of infection, including UTI and sepsis)
- Increased fatigue or weakness
- Reduced appetite or fluid intake
- Pallor or greyish skin colour
- Increased breathlessness on minimal exertion
- New incontinence or worsening of existing incontinence
- Reduced urine output
- Reporting "feeling different" or "not right"

## The Sepsis Concern

Sepsis is a life-threatening response to infection. In older adults, sepsis may present without classic signs — instead: confusion, reduced consciousness, mottled skin, rapid breathing, extreme weakness.

If you are concerned about sepsis, do not wait — call 999. Time is critical.

## Your Action

Report any new or worsening soft signs to your manager immediately. Contact 999 if the person is acutely unwell. Do not wait until the next visit.

Document: what you observed, time, the person's condition, who you called and when.`,
    workbook: `## Learner Workbook — Recognising Deterioration

**1.1** List FIVE soft signs of deterioration you should report to your manager.

1. __ 2. __ 3. __ 4. __ 5. __

**1.2** An 82-year-old service user with no known infection is suddenly more confused than usual. What should you do?

__________________________________________
__________________________________________

**Reflection**: Why are care workers often the first to notice deterioration before clinical staff or family?

__________________________________________`,
    lessonQuestions: [
      { question: "New confusion in an older adult who is normally orientated is most likely to indicate:", options: ["Normal ageing", "A possible infection (including UTI) or other acute medical condition — requires same-day reporting and review", "Side effects of long-term medications", "Nothing of concern"], correctIndex: 1, explanation: "New confusion in a previously orientated older adult is a medical red flag — often the first sign of a UTI, chest infection, sepsis, or other acute condition. Report same-day for GP or urgent review." },
      { question: "Sepsis in older adults may present as:", options: ["High fever and shaking chills (always)", "Confusion, reduced consciousness, rapid breathing, extreme weakness — without classic signs", "Only after a visible wound is infected", "A gradual worsening over several days"], correctIndex: 1, explanation: "Sepsis in older adults frequently presents atypically — without high fever. New confusion, reduced responsiveness, mottled skin, rapid breathing, and extreme weakness are common presentations. Any suspicion of sepsis requires immediate 999 call — time is critical." },
      { question: "Which of the following would concern you most during a home care visit?", options: ["A service user who is tired after a bad night's sleep", "A service user who is suddenly confused, has mottled skin and is breathing rapidly", "A service user who refused breakfast because they were not hungry", "A service user whose blood pressure is within their normal range"], correctIndex: 1, explanation: "Sudden confusion, mottled skin, and rapid breathing are signs of possible sepsis or another acute medical emergency. Call 999 immediately." },
      { question: "After observing signs of deterioration during a home care visit, you should:", options: ["Complete the visit and note it in the records at the end of the shift", "Document immediately; report to manager; call 999 if acutely unwell; do not leave if concerned", "Wait for the person's next scheduled GP appointment", "Call the pharmacy to check if medication is causing this"], correctIndex: 1, explanation: "Do not delay or minimise. Document what you observed, report to your manager immediately, and call 999 if there are signs of acute deterioration. Never leave a person who you believe is acutely unwell without ensuring appropriate help is on the way." },
    ],
  },

  {
    id: 60, // Vital signs awareness (non-clinical)
    content: `## Vital Signs Awareness (Non-Clinical)

Vital signs give objective information about a person's physiological state. In home care, your role is awareness and observation — not clinical interpretation. Know the normal ranges; recognise when something falls outside them; report promptly.

**CQC KLOE:** E3, S3.

| Vital sign | Normal range (adult) | When to report |
| Blood pressure | 90–139/60–89 mmHg | <90 systolic or >180 systolic |
| Pulse (heart rate) | 60–100 bpm | <50 or >110 bpm |
| Respiratory rate | 12–20 breaths/min | <8 or >25 breaths/min |
| Temperature | 36.1–37.2°C | <36°C or >38°C |
| Oxygen saturation (SpO2) | 95–100% | <95% (or <88% in chronic lung disease) |
| Blood glucose | 4–11 mmol/L | <4 or >15 mmol/L |

Only use monitoring equipment you have been trained to use. Document readings. Report abnormal findings immediately.`,
    workbook: `## Learner Workbook — Vital Signs

**1.1** Fill in the normal ranges.

Temperature: ___°C to ___°C
Heart rate: ___ to ___ bpm
Oxygen saturation: ___% to ___%

**1.2** A service user's temperature reads 38.5°C. What does this indicate and what should you do?

__________________________________________
__________________________________________

**Reflection**: Why should care workers never interpret vital signs clinically, but must still know normal ranges?

__________________________________________`,
    lessonQuestions: [
      { question: "An oxygen saturation (SpO2) reading of 91% in a person without known chronic lung disease indicates:", options: ["A normal reading — 91% is acceptable", "Low oxygen saturation requiring immediate reporting and possible 999 call", "Equipment malfunction — repeat three times", "Mild dehydration"], correctIndex: 1, explanation: "Normal SpO2 is 95–100%. A reading of 91% in someone without chronic lung disease indicates significant hypoxia requiring urgent attention. Report immediately — this may need a 999 call depending on the person's condition and clinical context." },
      { question: "A service user's blood glucose reading is 3.1 mmol/L. This is:", options: ["High blood glucose (hyperglycaemia)", "Normal blood glucose", "Low blood glucose (hypoglycaemia) — treat immediately if conscious", "A meaningless number without clinical context"], correctIndex: 2, explanation: "Blood glucose below 4.0 mmol/L is hypoglycaemia. 3.1 mmol/L requires immediate treatment with fast-acting carbohydrate if the person is conscious and able to swallow. Below 4 mmol/L, the brain begins to be deprived of glucose." },
      { question: "Your role with vital signs monitoring is:", options: ["Clinically interpreting all readings and adjusting care independently", "Observing, documenting, and reporting abnormal findings promptly — not clinical interpretation", "Deciding whether abnormal readings require treatment", "Performing all vital signs at every visit regardless of care plan"], correctIndex: 1, explanation: "Care workers observe, document, and report. Clinical interpretation, diagnosis, and treatment decisions are the responsibility of registered healthcare professionals. Only perform monitoring you have been trained for and that is within your care plan." },
      { question: "A service user's respiratory rate is 26 breaths per minute. This is:", options: ["Normal — 26 is within the 20–30 normal range", "Above the normal range (12–20) — report to your manager urgently", "Fast, but only a concern if the person is in pain", "Only significant if their oxygen saturation is also low"], correctIndex: 1, explanation: "Normal respiratory rate is 12–20 breaths per minute. A rate of 26 is significantly elevated (tachypnoea) and may indicate respiratory distress, infection, pain, or anxiety. Combined with other deterioration signs, this is a red flag requiring immediate reporting." },
    ],
  },

  // ══ COURSE 42: Nutrition & Hydration ══════════════════════════════════════

  {
    id: 61, // Safe eating and drinking
    content: `## Safe Eating and Drinking

Supporting safe eating and drinking is one of the most frequent and important activities in home care. Malnutrition and dehydration are prevalent among people receiving care and are associated with increased mortality, delayed recovery, and pressure injuries.

**CQC KLOE:** E3. NICE CG32 — Nutrition Support in Adults. MUST screening tool (BAPEN).**

Key principles:
- Position upright at 90° during meals; maintain upright for 30 minutes after
- Remove distractions; allow time and privacy
- Serve meals at correct temperature; present attractively
- Monitor food and fluid intake; document concerns
- Encourage — never force
- Use adapted utensils, crockery (non-slip mats, built-up handles, lipped plates) as in care plan
- Report poor intake to manager for dietitian referral`,
    workbook: `## Learner Workbook — Safe Eating and Drinking

**1.1** Why should a service user remain upright for 30 minutes after a meal?

__________________________________________

**1.2** A service user is eating less than half their meals consistently. What should you do?

__________________________________________
__________________________________________

**Reflection**: How does the presentation and environment of mealtimes affect a person's appetite and dignity?

__________________________________________`,
    lessonQuestions: [
      { question: "A service user should remain upright for at least 30 minutes after eating to:", options: ["Aid digestion through exercise", "Reduce aspiration risk by allowing gravity to assist food moving to the stomach", "Prevent pressure injuries", "Monitor their vital signs"], correctIndex: 1, explanation: "Remaining upright after eating reduces the risk of aspiration — food or fluid entering the airway — particularly in people with dysphagia or reflux. 30 minutes is the minimum recommended post-meal positioning time." },
      { question: "MUST (Malnutrition Universal Screening Tool) is used to:", options: ["Measure the weight of the service user", "Screen for malnutrition risk to identify people who need nutritional support", "Record daily food intake", "Calculate BMI only"], correctIndex: 1, explanation: "MUST is a validated five-step screening tool used to identify adults at risk of malnutrition. It considers BMI, unplanned weight loss, and acute disease effect. People scoring at risk should be referred for dietary assessment." },
      { question: "What does a lipped plate help with during mealtimes?", options: ["Keeping food warm for longer", "Enabling a person to scoop food against the lip using a spoon — supports independent eating", "Making meals look more appealing", "Reducing portion size"], correctIndex: 1, explanation: "A lipped plate (or plate with a raised rim) allows a person with limited hand/arm function or coordination to scoop food against the lip rather than spilling it off a flat plate. It is an adaptive utensil that supports independent eating." },
      { question: "Forcing a person to eat or drink when they are refusing is:", options: ["Acceptable if they are at nutritional risk", "A form of physical abuse that is never acceptable", "Permitted if the GP recommends it", "Required when a person lacks capacity"], correctIndex: 1, explanation: "Forcing food or drink is never acceptable and constitutes physical abuse. A person with capacity has the right to refuse. If there are concerns about capacity or nutritional risk, report to your manager for clinical and ethical review — never force." },
    ],
  },

  {
    id: 62, // Choking awareness
    content: `## Choking Awareness

Choking is a medical emergency. It is particularly prevalent in older adults, people with dysphagia, and people with neurological conditions. Care workers are often the only person present when it occurs.

**Resuscitation Council UK — Choking Guidelines. NICE NG23 — Dysphagia.**

Mild choking: person can speak and cough effectively — encourage coughing. Do NOT intervene.
Severe choking: cannot speak, breathe or cough effectively.
1. **5 back blows** — lean forward; firm blows between shoulder blades with heel of hand
2. **5 abdominal thrusts** — fist between navel and chest; pull sharply up and inward
3. Repeat cycles until cleared or unconscious
4. If unconscious: lower to floor, call 999, begin CPR, look in mouth before each breath

For people with known dysphagia: follow SALT recommendations precisely — modified food textures and thickened fluids are prescribed to reduce choking risk.`,
    workbook: `## Learner Workbook — Choking Awareness

**1.1** Describe the difference between mild and severe choking.

Mild: __________________________________________
Severe: __________________________________________

**1.2** Describe the correct position for giving back blows.

__________________________________________
__________________________________________

**Reflection**: How does following SALT-prescribed food and fluid textures prevent choking in a person with dysphagia?

__________________________________________`,
    lessonQuestions: [
      { question: "A person with known dysphagia is prescribed IDDSI Level 4 (puréed) food. You serve minced meat instead because they prefer it. This is:", options: ["Acceptable — their preference should be respected", "A clinical risk — SALT prescriptions must be followed; serve puréed food as prescribed", "Fine as long as they eat slowly", "Only a concern if they start coughing"], correctIndex: 1, explanation: "SALT food texture and fluid thickening prescriptions are clinical safety instructions. Deviating from them — even at the person's request — significantly increases aspiration and choking risk. If the person wants a different texture, this must be reviewed by the SALT, not decided unilaterally." },
      { question: "During the Heimlich manoeuvre, your fist should be positioned:", options: ["On the sternum (chest bone)", "Between the navel and the base of the chest", "On the person's lower back", "At the level of the hips"], correctIndex: 1, explanation: "The fist should be positioned between the navel and the xiphoid (base of sternum). A sharp inward-and-upward thrust creates pressure in the chest cavity, forcing air upward to dislodge the obstruction." },
      { question: "If a person who is choking becomes unconscious, you should:", options: ["Continue abdominal thrusts while they are on the floor", "Lower them carefully to the floor; call 999; begin CPR; check mouth before each breath", "Roll them on their side and wait for the ambulance", "Give rescue breaths only — no compressions"], correctIndex: 1, explanation: "If a choking person becomes unconscious: lower them to the floor to prevent injury from falling, call 999, and begin CPR. Before each rescue breath attempt, look in the mouth for the obstruction — only remove it if clearly visible. CPR compressions may also help dislodge the obstruction." },
      { question: "A mild choking episode should be managed by:", options: ["Giving back blows immediately", "Attempting the Heimlich manoeuvre", "Encouraging effective coughing and not interfering", "Calling 999 immediately as a precaution"], correctIndex: 2, explanation: "Mild choking — where the person can speak, cough, and breathe — is best managed by encouraging the person to keep coughing. Effective coughing generates more force than back blows or abdominal thrusts. Intervening with back blows can convert a mild obstruction into a severe one." },
    ],
  },

  {
    id: 63, // Fortified diets
    content: `## Fortified Diets

Fortification is a strategy to increase caloric and nutrient density of food and drinks without increasing volume — important for people with poor appetite, swallowing difficulties, or malnutrition risk.

**NICE CG32 — Nutrition Support. BAPEN — Malnutrition guidance.**

Common fortification strategies:
- Add butter, cream, cheese, or olive oil to savoury foods
- Add full-fat milk powder, cream, or honey to drinks and cereals
- Use full-fat dairy products in cooking
- Offer nutritious snacks between meals (cheese and biscuits, milk-based drinks, peanut butter on toast)
- Commercial nutritional supplements (e.g. Ensure, Fortisip) — prescribed by GP or dietitian

Fortification must be documented in the care plan. Report poor intake to manager for dietitian referral.`,
    workbook: `## Learner Workbook — Fortified Diets

**1.1** Why are fortified diets used instead of simply increasing portion size?

__________________________________________

**1.2** Give THREE practical ways to fortify a service user's lunch.

1. __ 2. __ 3. __

**Reflection**: How can you make fortified meals appealing and dignified for the service user?

__________________________________________`,
    lessonQuestions: [
      { question: "A fortified diet is used to:", options: ["Reduce calorie intake", "Increase nutrient density without increasing food volume", "Treat a specific vitamin deficiency only", "Improve food texture for people with dysphagia"], correctIndex: 1, explanation: "Fortification adds calories and nutrients to existing foods without increasing volume — important when a person has a small appetite or swallowing difficulties. A small amount of cream in mashed potato, for example, adds significant calories." },
      { question: "Commercial nutritional supplements (Ensure, Fortisip) should be:", options: ["Purchased from the supermarket by the care worker", "Prescribed by the GP or dietitian and documented in the care plan", "Given instead of all meals", "Stored at room temperature always"], correctIndex: 1, explanation: "Oral nutritional supplements must be prescribed by a GP or dietitian after assessment. They are not to be purchased independently by care workers or families. They should supplement — not replace — food where possible." },
      { question: "Which of the following is a practical fortification strategy for a service user with a poor appetite?", options: ["Serving smaller portions of a low-calorie diet", "Adding butter, cream, or cheese to savoury foods to increase calorie density", "Restricting fluids to make more room for food", "Serving three large meals a day instead of multiple smaller ones"], correctIndex: 1, explanation: "Adding high-calorie ingredients (butter, cream, olive oil, cheese, full-fat milk) to existing foods increases calorie density without increasing the amount the person needs to eat — crucial when appetite is poor." },
      { question: "A service user's care plan includes a dietitian-prescribed fortified diet. You should:", options: ["Follow the care plan and document intake at every visit", "Adapt it as you see fit based on what they prefer on that day", "Stop it if the service user says they are not hungry", "Only follow it on days when the dietitian is involved"], correctIndex: 0, explanation: "A prescribed fortified diet must be followed as documented in the care plan. Document intake at every visit. Any concerns about the person's intake or compliance should be reported to your manager and the dietitian, not resolved independently." },
    ],
  },

  {
    id: 64, // Thickened fluids
    content: `## Thickened Fluids

Thickened fluids are prescribed for people with dysphagia (swallowing difficulties) to reduce the risk of aspiration. The consistency is prescribed by a Speech and Language Therapist (SALT) following assessment.

**IDDSI (International Dysphagia Diet Standardisation Initiative) Framework** — now the UK standard.

**IDDSI fluid levels**:
- Level 0: Thin (water, most drinks — default)
- Level 1: Slightly thick
- Level 2: Mildly thick
- Level 3: Moderately thick (liquidised)
- Level 4: Extremely thick (puréed)

The person's care plan must specify the exact IDDSI level. Never make assumptions — always follow the prescription. Wrong consistency can cause aspiration pneumonia or choking.

Thickening powder is added to drinks. Follow instructions precisely — too thin or too thick both carry risk.`,
    workbook: `## Learner Workbook — Thickened Fluids

**1.1** Why are thickened fluids prescribed for people with dysphagia?

__________________________________________

**1.2** A service user's care plan prescribes IDDSI Level 3 thickened fluids. What does this mean, and what must you follow?

__________________________________________
__________________________________________

**Reflection**: What are the consequences of not following the prescribed IDDSI fluid level?

__________________________________________`,
    lessonQuestions: [
      { question: "Thickened fluids are prescribed because:", options: ["They are more nutritious than thin fluids", "They reduce aspiration risk by slowing the flow of fluid, giving the swallowing mechanism more time to respond", "They are easier to prepare", "They taste better"], correctIndex: 1, explanation: "Thickening slows the flow rate of fluids, giving the pharyngeal swallowing mechanism more time to protect the airway. In dysphagia, thin fluids flow too fast — they reach the airway before the swallow reflex has time to close the larynx." },
      { question: "The IDDSI (International Dysphagia Diet Standardisation Initiative) framework:", options: ["Is optional — care workers can use their own judgement on fluid consistency", "Provides a standardised 8-level framework for food textures and fluid consistencies, now used across the UK", "Only applies in hospital settings", "Is administered by the GP, not a SALT"], correctIndex: 1, explanation: "IDDSI is the international standard for categorising food textures and fluid consistencies in dysphagia management. It ensures consistent communication between health professionals, care providers, and caterers. The UK adopted IDDSI as the national standard." },
      { question: "If a service user with a SALT-prescribed fluid thickness says they don't like the thickened drinks and wants them thin again, you should:", options: ["Respect their preference and provide thin fluids", "Mix thin fluids with a small amount of thickener as a compromise", "Report this to your manager — the SALT must review the prescription before any change is made", "Provide thin fluids on alternate days only"], correctIndex: 2, explanation: "A SALT prescription must not be altered by a care worker unilaterally, even at the service user's request. Report the preference to your manager so the SALT can review — they may consider a formal trial of thinner fluids with appropriate monitoring, or explore alternative drink options." },
      { question: "Too little thickening powder (thinner than prescribed) carries the risk of:", options: ["Constipation and bloating", "Aspiration — fluid entering the airway, causing aspiration pneumonia", "The drink becoming unpalatable", "Dehydration"], correctIndex: 1, explanation: "If the fluid is thinner than prescribed, it flows faster than the person's dysphagia can safely manage, increasing aspiration risk. Aspiration pneumonia is a major cause of morbidity and mortality in people with dysphagia. Always follow the preparation instructions precisely." },
    ],
  },

  {
    id: 65, // Malnutrition and dehydration signs
    content: `## Recognising Malnutrition and Dehydration

Malnutrition and dehydration are both prevalent and preventable in people receiving home care. Early recognition enables timely intervention.

**CQC KLOE:** E3. NICE CG32. BAPEN — MUST. NHS England — Hydration in care settings.**

## Malnutrition Signs

- Unexplained weight loss (>5% in 3–6 months)
- Reduced muscle mass (thin arms and legs)
- Poor wound healing
- Fatigue and weakness
- Pale, dry, or fragile skin
- Oedema (swollen ankles — paradoxically, can occur with malnutrition)
- Depression, irritability, reduced cognitive function
- Pressure injuries

## Dehydration Signs

- Dark, concentrated urine (aim for pale straw colour)
- Dry mouth and lips
- Thirst (a late sign in older adults — do not rely on it)
- Headache, dizziness, confusion
- Rapid heartbeat
- Reduced skin turgor (skin "tents" when pinched)
- Reduced urine output
- Constipation

Risk factors for dehydration: older age (reduced thirst sensation), cognitive impairment (forgets to drink), mobility issues (cannot access drinks independently), hot weather, illness, diuretics.

Aim: 6–8 cups or glasses (1.5–2 litres) daily. Offer regularly — do not wait to be asked.`,
    workbook: `## Learner Workbook — Malnutrition and Dehydration

**1.1** List FOUR signs of malnutrition.

1. __ 2. __ 3. __ 4. __

**1.2** List FOUR signs of dehydration.

1. __ 2. __ 3. __ 4. __

**1.3** A service user always says they're not thirsty and rarely drinks during your visits. What should you do?

__________________________________________
__________________________________________

**Reflection**: Why do care workers have an important role in preventing malnutrition and dehydration?

__________________________________________`,
    lessonQuestions: [
      { question: "Thirst is:", options: ["Always a reliable early indicator of dehydration in older adults", "A late and unreliable sign in older adults — do not rely on thirst to prompt fluid intake", "A sign of hyperglycaemia only", "Not relevant in people over 65"], correctIndex: 1, explanation: "Thirst sensation diminishes with age. Older adults may be significantly dehydrated before feeling thirsty. Care workers should proactively offer fluids regularly throughout the visit rather than waiting for the person to request a drink." },
      { question: "Dark amber urine in a care recipient indicates:", options: ["Concentrated, dehydrated urine — increase fluid intake and report", "Normal — urine colour is not clinically significant", "A kidney condition requiring blood tests", "The person is drinking too much fluid"], correctIndex: 0, explanation: "Pale straw-coloured urine indicates adequate hydration. Dark amber or brown urine indicates concentrated urine — a sign of inadequate fluid intake or dehydration. Report to your manager and encourage fluid intake." },
      { question: "Which of the following best describes malnutrition?", options: ["Only present in people who are underweight by BMI", "A state of deficiency in energy, protein, or other nutrients causing measurable adverse effects on health", "The same as anorexia nervosa", "Only relevant in people over 80"], correctIndex: 1, explanation: "Malnutrition is a state of nutrient deficiency that adversely affects health. It can occur in people with normal or even high BMI if specific nutrient needs are not met. MUST screening identifies risk regardless of body weight." },
      { question: "The recommended daily fluid intake for most adults is approximately:", options: ["500 ml–1 litre", "1.5–2 litres (6–8 cups or glasses)", "3–4 litres", "It varies so much that no recommendation can be made"], correctIndex: 1, explanation: "The general recommendation is 1.5–2 litres (6–8 cups or glasses) of fluid daily for most adults. In hot weather, during illness, or with certain medications (diuretics), more may be needed. Individual needs vary — follow the care plan and clinical advice." },
    ],
  },

  // ══ COURSE 43: Skin Integrity & Pressure Care ══════════════════════════════

  {
    id: 66, // Pressure sore prevention
    content: `## Pressure Sore Prevention

Pressure injuries are largely preventable. Their development in a care setting is treated as a significant care quality failure by CQC. Prevention requires a systematic, consistent, multi-component approach.

**CQC KLOE:** S2, S3. NICE NG89 — Pressure Ulcers. NHSI Patient Safety Alerts.**

Prevention elements:
1. **Risk assessment** (Waterlow/Braden) at start of care and after any change
2. **Skin inspection** at every personal care visit
3. **Repositioning** per the care plan (typically every 2–4 hours)
4. **Pressure-relieving equipment** as prescribed (mattress, cushion, heel protectors)
5. **Nutrition and hydration** — protein, vitamin C, zinc, adequate fluids
6. **Moisture management** — barrier creams for incontinence; prompt pad changes
7. **Documentation** — record repositioning, skin condition, any concerns

A Category 1 (non-blanchable redness) requires immediate escalation. Do not wait for it to worsen.`,
    workbook: `## Learner Workbook — Pressure Sore Prevention

**1.1** List the SEVEN components of a comprehensive pressure injury prevention approach.

1. __ 2. __ 3. __ 4. __ 5. __ 6. __ 7. __

**1.2** A service user's sacrum shows non-blanchable redness. What should you do?

__________________________________________
__________________________________________

**Reflection**: Why is pressure injury prevention considered everyone's responsibility, not just nursing staff?

__________________________________________`,
    lessonQuestions: [
      { question: "A Category 1 pressure injury is:", options: ["A wound requiring a dressing", "Non-blanchable redness of intact skin — the first sign of tissue damage from pressure", "A superficial blister", "Purple discolouration indicating deep tissue injury"], correctIndex: 1, explanation: "Category 1 is non-blanchable erythema — the earliest, most reversible stage. When you press the redness with a finger, it does not turn white. This indicates capillary occlusion and early tissue damage. Immediate action prevents progression." },
      { question: "Massage over bony prominences for pressure injury prevention is:", options: ["Recommended every 2 hours", "Contraindicated — it causes further damage to already compromised tissue", "Effective for Category 1 injuries only", "Recommended when the area is blanching"], correctIndex: 1, explanation: "Previous recommendations to massage over reddened bony prominences are now contraindicated. Massage increases trauma to microcirculatory structures in areas that are already compromised. Current NICE guidance is not to massage." },
      { question: "The main nutritional components important for pressure injury prevention and wound healing are:", options: ["Carbohydrates and iron only", "Protein, vitamin C, zinc, and adequate hydration", "Calcium and vitamin D only", "Fat-soluble vitamins only"], correctIndex: 1, explanation: "Protein (for tissue repair and collagen synthesis), vitamin C (for collagen formation), zinc (for immune function and skin integrity), and adequate hydration (for skin elasticity and resilience) are the key nutritional factors in pressure injury prevention and wound healing." },
      { question: "Pressure-relieving mattresses and cushions must be:", options: ["Changed monthly regardless of condition", "Used correctly per care plan — a non-functioning mattress increases risk", "Used only when a pressure injury is already present", "Chosen by the care worker based on what is available"], correctIndex: 1, explanation: "Pressure-relieving equipment must be used correctly. A deflated air mattress, an incorrectly set mattress, or a cushion used the wrong way round provides no benefit and may increase risk. Report any equipment malfunction immediately." },
    ],
  },

  {
    id: 67, // Repositioning
    content: `## Repositioning for Pressure Relief

Repositioning reduces the duration of pressure on vulnerable areas before tissue damage occurs. Repositioning must be individualised, documented, and done correctly.

**NICE NG89. Manual Handling Operations Regulations 1992.**

Key principles:
- Frequency determined by risk assessment (typically every 2–4 hours); more frequent for high-risk individuals
- The 30° tilt (lateral) distributes weight more evenly than full 90° lateral
- Heels must be offloaded — elevate on pillows or use approved heel protectors
- Seating: reposition or return to bed every hour for high-risk individuals
- Document every reposition: time, position, skin observations
- Two-person technique or hoist for dependent people — do not drag; use slide sheets

Common pressure points to check: sacrum, heels, trochanters (hips), ischial tuberosities, elbows, occiput, ears, ankles.`,
    workbook: `## Learner Workbook — Repositioning

**1.1** Why is the 30° tilt position preferred over a full 90° lateral position?

__________________________________________

**1.2** A service user's sacrum and heels are their highest-risk areas. How would you document and manage this in a care visit?

__________________________________________
__________________________________________

**Reflection**: What are the consequences of failing to document repositioning accurately?

__________________________________________`,
    lessonQuestions: [
      { question: "Heels are a high-risk pressure point that should be managed by:", options: ["Keeping them warm with a hot water bottle", "Elevating them off the bed surface using pillows or approved heel protectors", "Massaging them regularly to improve circulation", "Wrapping them in cotton wool bandages"], correctIndex: 1, explanation: "Heels must be offloaded — elevated off the mattress surface — to remove all pressure from the heel bone (calcaneum). Pillow elevation or approved heel offloading devices are the correct methods. Hot water bottles are contraindicated (burn risk, especially in people with neuropathy)." },
      { question: "Repositioning documentation should include:", options: ["Only the time of repositioning", "Time, position used, and skin condition observations", "Only observations of any pressure areas found", "Nothing — repositioning is a routine task that does not need documenting"], correctIndex: 1, explanation: "Every repositioning episode must be documented with the time, the position used, and observations of the skin condition. This creates evidence of care delivered and an audit trail for CQC. It also enables clinical review if skin changes are noted." },
      { question: "What is the recommended method for moving a dependent service user in bed to prevent skin damage?", options: ["Drag them across the bed using a draw sheet", "Ask them to shuffle themselves with minimal assistance", "Use slide sheets to reduce friction; use a hoist where required; two-person technique for heavier dependent transfers", "Always use a single-person technique to save time"], correctIndex: 2, explanation: "Dragging causes significant friction and shear — two of the main mechanical causes of pressure injury. Slide sheets reduce friction. Hoists eliminate manual handling risk. Two-person techniques for dependent individuals reduce injury risk for both the person and the care worker." },
      { question: "Sitting in a chair for extended periods is a significant pressure injury risk because:", options: ["Chairs are always uncomfortable", "Weight is concentrated on the ischial tuberosities and sacrum; pressure accumulates without repositioning", "People in chairs always develop leg ulcers", "Chair-based pressure injuries only affect people over 90"], correctIndex: 1, explanation: "In a seated position, pressure is concentrated on the ischial tuberosities (sitting bones) and, if the person slumps, the sacrum. Without regular repositioning or pressure-relieving cushions, tissue damage can occur within 1–2 hours. High-risk individuals should be repositioned or returned to bed at least hourly." },
    ],
  },

  {
    id: 68, // Moisture-associated skin damage
    content: `## Moisture-Associated Skin Damage (MASD)

MASD is skin damage caused by prolonged exposure to urine, faeces, wound exudate, or perspiration. It is often confused with pressure injury but has different causes, appearances, and management.

**NICE NG89. Wound Care Society guidelines.**

MASD types:
- **Incontinence-Associated Dermatitis (IAD)**: from urinary and/or faecal incontinence — the most common
- **Intertriginous dermatitis**: from skin-on-skin friction in skin folds
- **Peristomal moisture-associated skin damage**: from leakage around a stoma

MASD vs pressure injury:
- MASD: diffuse, poorly defined borders, shallow, typically in areas exposed to moisture
- Pressure injury: well-defined borders, over a bony prominence, deeper damage

Prevention:
- Prompt continence management — change pads/clothing promptly
- Structured skin care: gentle cleansing with pH-neutral product; apply moisture barrier cream
- Check and reapply barrier cream at every care visit
- Report persistent skin damage for clinical review`,
    workbook: `## Learner Workbook — MASD

**1.1** What is the difference between MASD and a pressure injury?

MASD: __________________________________________
Pressure injury: __________________________________________

**1.2** How do you prevent IAD during a home care visit?

__________________________________________
__________________________________________

**Reflection**: Why is prompt continence management a skin care responsibility as well as a dignity issue?

__________________________________________`,
    lessonQuestions: [
      { question: "MASD (Moisture-Associated Skin Damage) is primarily caused by:", options: ["Pressure over a bony prominence", "Prolonged exposure of skin to moisture from urine, faeces, wound exudate, or sweat", "Friction from bed linen", "Poor circulation"], correctIndex: 1, explanation: "MASD is caused by moisture — not pressure — damaging the skin. The most common form is Incontinence-Associated Dermatitis (IAD), caused by prolonged contact with urine or faeces. It is distinct from pressure injury in cause, appearance, and location." },
      { question: "MASD typically appears as:", options: ["A well-defined wound over a bony prominence", "Diffuse, poorly bordered redness and skin breakdown in areas exposed to moisture", "Purple discolouration of intact skin", "A blister over a joint"], correctIndex: 1, explanation: "MASD presents as diffuse redness with poorly defined borders, often over a broad area — this distinguishes it from pressure injury (well-defined borders, over a bony prominence). Both can coexist." },
      { question: "Moisture barrier creams are applied to:", options: ["Treat established pressure injuries", "Protect intact skin from irritation by urine, faeces, or wound exudate", "Replace repositioning in pressure injury prevention", "Moisturise generally dry skin only"], correctIndex: 1, explanation: "Moisture barrier creams (containing zinc oxide, dimethicone, or petrolatum) create a protective layer between skin and corrosive body fluids. They prevent MASD by reducing direct contact time between irritants and skin. They do not replace other preventive measures." },
      { question: "pH-neutral skin cleansers are preferred over soap because:", options: ["They are cheaper", "Soap is alkaline and disrupts the skin's acid mantle, reducing barrier function", "They smell better", "Soap causes allergic reactions in most people"], correctIndex: 1, explanation: "The skin's surface is naturally slightly acidic (pH 4.5–5.5). This acid mantle is part of the skin's barrier function. Soap (alkaline pH) disrupts this, causing increased vulnerability to irritation, infection, and damage. pH-neutral cleansers maintain the acid mantle." },
    ],
  },

  {
    id: 69, // Equipment use (cushions, mattresses)
    content: `## Pressure-Relieving Equipment Use

Pressure-relieving equipment reduces interface pressure between skin and support surfaces. Used correctly, it significantly reduces pressure injury risk. Used incorrectly — or not at all — it increases risk.

**NICE NG89. NHS Supply Chain pressure ulcer prevention guidance.**

**Mattress types**:
- **Standard foam**: no pressure relief (not suitable for at-risk individuals)
- **Static foam (pressure-relieving)**: high-specification foam; suitable for low-to-medium risk
- **Alternating air (dynamic)**: cells inflate and deflate alternately, continuously shifting pressure; for medium-to-high risk
- **Low air loss**: for very high-risk individuals; additional moisture management feature

**Cushion types**:
- **Foam**: low risk
- **Gel**: medium risk; provides greater pressure redistribution
- **Air**: high risk; most effective pressure redistribution
- **Combination**: combines materials

**Key rules**:
- Only use equipment prescribed for the individual (documented in care plan)
- Check alternating mattress is plugged in and operating (listen for pump; check indicator)
- Never use extra pillows or duvets on top of a dynamic mattress (reduces effectiveness)
- Report any equipment malfunction immediately
- Heel elevators must be approved offloading devices — not all heel protectors prevent pressure`,
    workbook: `## Learner Workbook — Equipment Use

**1.1** What is the difference between a static foam pressure-relieving mattress and a dynamic alternating air mattress?

Static: __________________________________________
Dynamic: __________________________________________

**1.2** You notice the alternating air mattress is completely flat. What should you do?

__________________________________________
__________________________________________

**Reflection**: Why should a care worker never place extra pillows or a duvet on top of an alternating air mattress?

__________________________________________`,
    lessonQuestions: [
      { question: "An alternating air mattress works by:", options: ["Providing a very firm, flat surface", "Alternately inflating and deflating air cells to continuously redistribute pressure", "Keeping the person cool through ventilation", "Absorbing moisture from the skin"], correctIndex: 1, explanation: "Alternating air mattresses work by alternately inflating and deflating cells in a cycle. As cells deflate under a body area, pressure is relieved for that period. This continuous redistribution of pressure prevents sustained loading that causes tissue damage." },
      { question: "Placing a duvet or extra pillows on top of an alternating air mattress is problematic because:", options: ["It creates a fire hazard", "It increases the interface pressure and reduces the effectiveness of the alternating mattress", "It is only a concern if the mattress is plugged in", "It means the person will get too warm"], correctIndex: 1, explanation: "Extra layers on top of an alternating mattress significantly increase the interface pressure between the skin and the surface, negating much of the pressure-relieving benefit. Patients should lie directly on the mattress cover, without additional bedding between them and the mattress." },
      { question: "Which type of pressure-relieving equipment is appropriate for a high-risk individual who spends most of their time in a chair?", options: ["Standard foam cushion — used for everyone", "A prescribed air or gel cushion appropriate to their assessed risk", "A rolled towel placed under the cushion", "No additional cushioning is needed if they are repositioned regularly"], correctIndex: 1, explanation: "High-risk individuals spending extended time in a chair need a prescribed pressure-relieving cushion — typically an air or gel cushion rather than foam. The prescription should be based on a formal assessment and documented in the care plan." },
      { question: "When you observe that a service user's prescribed alternating air mattress is not inflating, your immediate action should be:", options: ["Try to repair the pump yourself", "Move the person to a chair while waiting for the mattress to be repaired", "Report immediately to your manager — a non-functioning mattress significantly increases pressure injury risk", "Continue as normal — alternating mattresses sometimes cycle off briefly"], correctIndex: 2, explanation: "A non-functioning alternating mattress provides no pressure relief and the person is at high risk of rapid tissue damage. Report to your manager immediately so the mattress can be repaired or replaced. If the person must wait, implement manual repositioning on a more frequent schedule." },
    ],
  },

  // ══ COURSE 44: Mobility & Manual Handling ══════════════════════════════════

  {
    id: 70, // Safe transfers
    content: `## Safe Transfers

A transfer is any movement of a person from one position or location to another — bed to chair, chair to toilet, car to home. Transfers are high-risk moments for both the person (falls, pressure injury, pain) and the care worker (musculoskeletal injury).

**Manual Handling Operations Regulations 1992. NICE CG161 — Falls. Moving and Handling people guidance.**

Key principles:
- Never attempt a transfer without reading the moving and handling assessment first
- Two-person transfers for dependent individuals
- Use prescribed equipment (hoist, stand aid, transfer belt) as specified
- Eliminate manual lifting where possible — use equipment
- Assess on the day — the person's ability may vary
- Communicate throughout; inform the person of each step; encourage participation
- Plan the move before starting — clear the path; adjust the height of surfaces
- Post-transfer: reposition correctly; check comfort; check skin if able`,
    workbook: `## Learner Workbook — Safe Transfers

**1.1** Before any transfer, what should you always read?

__________________________________________

**1.2** A service user who normally transfers independently seems very unsteady today. What should you do?

__________________________________________
__________________________________________

**Reflection**: Why does encouraging a person's participation during transfers benefit both their safety and their dignity?

__________________________________________`,
    lessonQuestions: [
      { question: "Before any transfer, a care worker must:", options: ["Estimate the person's weight and proceed", "Read the current moving and handling assessment for that individual", "Use the same technique as for the previous service user", "Begin the transfer and adapt if problems arise"], correctIndex: 1, explanation: "Each person's moving and handling assessment specifies the correct technique, equipment, and number of staff required for that individual. Reading it before each transfer ensures you are using the assessed-safe approach for that person on that day." },
      { question: "A person's ability to participate in transfers:", options: ["Remains constant once assessed", "May vary from day to day — always assess the person's ability at the time of the transfer", "Only changes if their diagnosis changes", "Should be assumed based on their age"], correctIndex: 1, explanation: "A person's ability to weight-bear and participate in transfers can vary significantly from day to day — affected by pain, fatigue, medication, illness, or time of day. Always assess at the time of the transfer rather than assuming based on the last visit." },
      { question: "Manual lifting of a person (one care worker physically lifting someone) is:", options: ["Acceptable for light individuals", "The preferred method when a hoist is unavailable", "To be avoided — use mechanical aids; manual lifting is a last resort in genuine emergencies only", "Required for transfers from the floor"], correctIndex: 2, explanation: "Manual lifting of people is associated with significant musculoskeletal injury to care workers and risk of injury to the person. The Manual Handling Operations Regulations 1992 require employers to minimise manual handling through risk assessment and use of equipment. Hoists, stand aids, and slide sheets are the standard approach." },
      { question: "Informing the person of each step during a transfer is important because:", options: ["It is a legal requirement in all care settings", "It enables the person to participate, reduces fear and startle responses, and maintains dignity", "It is only required when using a hoist", "It slows down the transfer process unnecessarily"], correctIndex: 1, explanation: "Communicating throughout a transfer enables the person to participate (increasing safety), reduces anxiety and startle responses, maintains dignity by respecting autonomy, and improves the therapeutic relationship." },
    ],
  },

  {
    id: 71, // Hoist training
    content: `## Hoist Training and Safe Use

A hoist is a mechanical device for lifting and transferring people who cannot bear weight. Hoists are used when manual transfers are unsafe. They must be used correctly — incorrect use causes serious injury and death.

**LOLER (Lifting Operations and Lifting Equipment Regulations 1998) — hoists must be thoroughly examined every 6 months. Provision and Use of Work Equipment Regulations 1997 (PUWER). Manual Handling Operations Regulations 1992.**

You must only use a hoist if you have received training and been assessed as competent for the specific hoist and sling type.

Key safety rules:
- Check hoist equipment before use: battery charge; condition of sling (tears, frayed stitching)
- Use the correct sling for the person (size, type) — documented in care plan
- Never leave a person suspended in a hoist
- Two-person operation for all hoist transfers
- Maximum safe working load must not be exceeded — check the hoist label
- Report any equipment fault immediately; do not use faulty equipment
- LOLER 6-monthly examination must be current — check the sticker`,
    workbook: `## Learner Workbook — Hoist Use

**1.1** List FOUR safety checks you must complete before using a hoist.

1. __ 2. __ 3. __ 4. __

**1.2** You are about to use a hoist and notice the sling has a small tear in the fabric. What should you do?

__________________________________________
__________________________________________

**Reflection**: Why must two people always be present during a hoist transfer, even for a small or light service user?

__________________________________________`,
    lessonQuestions: [
      { question: "LOLER (Lifting Operations and Lifting Equipment Regulations) requires that hoists are thoroughly examined:", options: ["Annually", "Every 6 months", "Every 3 months", "Only when they appear faulty"], correctIndex: 1, explanation: "LOLER requires that hoists used to lift people are thoroughly examined by a competent person every 6 months. The examination sticker showing the date must be current. A hoist without a valid LOLER examination sticker should not be used." },
      { question: "You find a tear in the fabric of a person's sling before a hoist transfer. You should:", options: ["Use it for this one transfer and report afterwards", "Patch it with tape temporarily", "Do not use the sling; report the fault; arrange an alternative transfer method", "Only use it if the tear is small"], correctIndex: 2, explanation: "A torn sling must not be used under any circumstances. A structural failure during a transfer could result in the person falling from height with potentially fatal consequences. Report the fault immediately and identify a safe alternative transfer method." },
      { question: "A person should never be left suspended in a hoist because:", options: ["They will become uncomfortable after 10 minutes", "Prolonged suspension can cause positional asphyxia, restricted circulation, and psychological distress", "It is only a concern if they are confused", "CQC counts time suspended against inspection scores"], correctIndex: 1, explanation: "Positional asphyxia (compression of the airway in certain positions) and restricted circulation are serious risks of leaving someone suspended. Suspension also causes anxiety and distress. Transfers should be completed promptly without leaving the person suspended." },
      { question: "Which regulation requires employers to ensure that hoist equipment is appropriate, well-maintained, and only used by trained workers?", options: ["Manual Handling Regulations 1992 only", "PUWER (Provision and Use of Work Equipment Regulations 1997) and LOLER (1998)", "Health and Safety at Work Act 1974 only", "CQC fundamental standards only"], correctIndex: 1, explanation: "PUWER requires that all work equipment is suitable for purpose, properly maintained, and that workers are trained for its safe use. LOLER adds specific requirements for lifting equipment. Both regulations apply to hoists in care settings." },
    ],
  },

  {
    id: 72, // Slide sheets
    content: `## Slide Sheets and Moving Aids

Slide sheets are moving aids that reduce friction when repositioning or transferring people in bed. They allow one or two workers to move a person safely without manual lifting.

**Manual Handling Operations Regulations 1992. Moving and Handling people — Skills for Care guidance.**

Types:
- **Flat slide sheet**: two sheets placed one on top of the other; person moved by sliding the sheets
- **Tubular slide sheet**: a tube of slippery material; used for lateral turns and repositioning
- **Transfer board**: rigid board bridging two surfaces; used for seated lateral transfers
- **Banana board / curve board**: a curved transfer board for transfers where a straight board won't work

Key rules:
- Use the correct slide sheet for the task (care plan specifies)
- Never drag a person directly on a sheet — always use slide technique
- Two-person technique for all lateral repositioning
- Communicate at every step
- Ensure slide sheets are intact and clean before use
- Remove and store correctly after use`,
    workbook: `## Learner Workbook — Slide Sheets

**1.1** Why are slide sheets used instead of directly moving the person on the bed surface?

__________________________________________

**1.2** Describe a situation where a flat slide sheet vs a tubular slide sheet would each be used.

Flat: __________________________________________
Tubular: __________________________________________

**Reflection**: How does using slide sheets protect both the service user and the care worker?

__________________________________________`,
    lessonQuestions: [
      { question: "Slide sheets reduce friction primarily to:", options: ["Make the transfer more comfortable for the care worker", "Prevent skin shear and friction injury to the person being moved, while protecting the care worker from musculoskeletal injury", "Speed up the transfer process", "Allow single-person repositioning of dependent individuals"], correctIndex: 1, explanation: "Dragging a person across a surface — even a sheet — causes shear forces that can damage skin tissue, contributing to pressure injuries. Slide sheets dramatically reduce friction, protecting the person's skin while also significantly reducing the physical force required by the care worker." },
      { question: "When using a slide sheet for lateral repositioning, you should:", options: ["Slide the person as fast as possible to reduce discomfort", "Communicate at every step; two-person technique; smooth coordinated movements", "Use one person only to maintain consistency", "Only slide the upper body first, then the lower body"], correctIndex: 1, explanation: "Slide sheet repositioning requires two people who communicate throughout. Movements should be slow, coordinated, and controlled — on an agreed signal. Moving the upper and lower body asynchronously can cause spinal injury." },
      { question: "Slide sheets should be checked before use for:", options: ["Their colour and brand", "Tears, holes, or contamination that could reduce effectiveness or cause hygiene issues", "The correct brand specified in the care plan only", "Only their size"], correctIndex: 1, explanation: "Torn or damaged slide sheets may fail during use — either reducing effectiveness (allowing friction to build up) or catching on the person's skin. Contaminated slide sheets should be laundered before use. Check both sheets (if using a pair) before every transfer." },
      { question: "A transfer board (banana board) is used to:", options: ["Support repositioning in bed", "Bridge two surfaces to enable a seated lateral transfer (e.g. wheelchair to chair)", "Replace a hoist for very dependent individuals", "Assist with standing up from a chair"], correctIndex: 1, explanation: "A transfer board (including curved or banana-shaped boards) bridges two surfaces at similar heights to enable a person to slide across in a seated position. It is used for wheelchair-to-bed, bed-to-wheelchair, or similar lateral seated transfers in people with some trunk stability." },
    ],
  },

  {
    id: 73, // Falls prevention
    content: `## Falls Prevention

Falls are the most common cause of injury-related death in older adults in the UK. Most falls are preventable through a multifactorial approach. As a care worker, you play a central role in falls prevention.

**NICE CG161 — Falls in Older People. NHS Patient Safety — falls reduction programme.**

Risk factors for falls:
- History of previous falls (strongest predictor)
- Muscle weakness and poor balance
- Vision impairment
- Medications (especially: antihypertensives, diuretics, sedatives, antidepressants, antipsychotics, opioids)
- Cognitive impairment
- Dizziness on standing (postural hypotension)
- Foot pain or inappropriate footwear
- Environmental hazards (poor lighting, loose rugs, clutter, wet floors)

Prevention strategies:
- **Environmental assessment**: remove hazards; improve lighting; secure loose rugs
- **Footwear**: encourage well-fitting, non-slip shoes — not slippers or bare feet
- **Medication review**: antihypertensives and sedatives are common falls contributors — report concerns
- **Exercise**: encourage balance and strength exercises (GP/physio referral)
- **Post-fall review**: after every fall, identify contributing factors and update the care plan`,
    workbook: `## Learner Workbook — Falls Prevention

**1.1** List FIVE risk factors for falls in older adults.

1. __ 2. __ 3. __ 4. __ 5. __

**1.2** You notice a loose rug in the service user's hallway and poor lighting on the stairs. What should you do?

__________________________________________
__________________________________________

**Reflection**: Why is a history of previous falls the strongest predictor of future falls?

__________________________________________`,
    lessonQuestions: [
      { question: "Which of the following medications most commonly contributes to falls risk in older adults?", options: ["Paracetamol and ibuprofen", "Antihypertensives, diuretics, sedatives, and opioids", "Vitamin D and calcium supplements", "Antibiotics"], correctIndex: 1, explanation: "Antihypertensives cause postural hypotension (dizziness on standing); diuretics cause dehydration and electrolyte imbalances; sedatives and opioids cause drowsiness and poor balance — all increase falls risk significantly. Report any new dizziness or falls following medication changes to your manager." },
      { question: "After a service user has a fall, what should happen to their care plan?", options: ["Nothing unless the person is injured", "A post-fall review should identify contributing factors and the care plan updated accordingly", "The care plan is automatically reviewed by the GP at the next appointment", "Only update if the person falls again within one week"], correctIndex: 1, explanation: "Every fall should trigger a post-fall review to identify contributing factors (medication, environment, task, time of day) and update the care plan with preventive strategies. NICE CG161 recommends a multifactorial assessment after any fall." },
      { question: "The most appropriate footwear for a service user at risk of falls is:", options: ["Loose-fitting slippers for comfort", "Bed socks — grip is not important indoors", "Well-fitting, firm-soled, non-slip footwear", "Bare feet — any footwear increases falls risk"], correctIndex: 2, explanation: "Well-fitting, firm-soled, non-slip footwear significantly reduces falls risk. Loose slippers are one of the most common footwear-related falls causes — they can catch on carpet or slip off the foot. Bare feet are also a falls risk on smooth or wet surfaces." },
      { question: "Environmental falls hazards in the home include:", options: ["A fitted carpet that is in good condition", "Loose rugs, poor lighting, clutter on floors, wet bathroom surfaces, and trailing wires", "A telephone in the bedroom", "A commode next to the bed"], correctIndex: 1, explanation: "Common environmental hazards include: loose mats and rugs (should be removed or secured), poor lighting (particularly on stairs), clutter on floors and pathways, wet bathroom surfaces (non-slip mats needed), and trailing electrical wires. As a care worker, you should identify and report these hazards." },
    ],
  },

  {
    id: 74, // Posture and body mechanics
    content: `## Posture and Body Mechanics

Musculoskeletal injuries are the most common cause of work-related absence in health and social care. Protecting your back and joints through correct body mechanics is not just good practice — it is a legal and professional obligation.

**Manual Handling Operations Regulations 1992. Health and Safety at Work Act 1974. HSE — Manual handling guidance.**

Key principles:
- **Avoid manual lifting wherever possible** — use equipment
- **Stable base**: feet shoulder-width apart; one foot forward; face the direction of movement
- **Bend knees, not back**: use leg muscles to power movement; keep the spine neutral
- **Keep the load close**: keep people or objects close to the body during any movement
- **No twisting**: turn with your feet, not your back
- **Team lifting**: use two or more people for heavier loads
- **Assess before moving**: check your own ability — if you have a back injury, report before attempting manual handling

Employer's duties: provide training; risk assessments; equipment; supervision. Your duties: follow training; use equipment; report risks and injuries; do not take shortcuts.`,
    workbook: `## Learner Workbook — Body Mechanics

**1.1** List FOUR principles of correct body mechanics when assisting with a transfer.

1. __ 2. __ 3. __ 4. __

**1.2** You have developed back pain. What are your responsibilities before carrying out manual handling tasks?

__________________________________________
__________________________________________

**Reflection**: How does protecting your own musculoskeletal health enable you to provide better care for longer?

__________________________________________`,
    lessonQuestions: [
      { question: "The most important principle of safe manual handling is:", options: ["Move quickly to reduce the time in an awkward position", "Bend from the back to see the load clearly", "Avoid manual lifting wherever possible and use mechanical aids", "Always work alone for efficiency"], correctIndex: 2, explanation: "The Manual Handling Operations Regulations 1992 require employers to avoid hazardous manual handling where possible. The hierarchy is: avoid, then assess, then reduce risk through equipment and technique. Mechanical aids (hoists, slide sheets) should replace manual lifting." },
      { question: "When assisting a person to move, twisting the spine is dangerous because:", options: ["It slows the transfer down", "Twisting under load is a primary cause of intervertebral disc injury and lower back pain", "It makes the person uncomfortable", "It is only dangerous for taller care workers"], correctIndex: 1, explanation: "Twisting the spine — particularly when bearing a load — creates asymmetric compressive forces on intervertebral discs, significantly increasing the risk of disc herniation and lower back injury. Always turn with your feet, facing the direction of movement." },
      { question: "You develop sudden lower back pain during a care visit. What should you do?", options: ["Complete the visit and mention it to the manager later", "Stop any manual handling activity; inform your manager immediately; seek medical assessment if needed", "Continue working but avoid the heaviest tasks until it resolves", "Apply heat and complete the day"], correctIndex: 1, explanation: "Back pain during a care visit is a work-related injury concern. Stop manual handling activities immediately to prevent further injury. Inform your manager — they must know of any injury or near miss. Seek medical assessment if pain is significant." },
      { question: "Your employer's duty under the Manual Handling Operations Regulations includes:", options: ["Training care workers to lift using correct technique instead of using equipment", "Providing risk assessments, training, appropriate equipment, and supervision", "Ensuring care workers exercise regularly to strengthen their backs", "Only providing hoists in care homes — not in home care settings"], correctIndex: 1, explanation: "Employers must: avoid hazardous manual handling where reasonably practicable; assess remaining risks; reduce risks through equipment, workplace design, training, and supervision. This duty applies in all care settings including home care." },
    ],
  },

  // ══ COURSE 45: Safeguarding & Professional Boundaries ═════════════════════

  {
    id: 75, // Types of abuse
    content: `## Types of Abuse in Safeguarding

Understanding the 10 Care Act 2014 categories of abuse is fundamental to recognising and responding to safeguarding concerns in home care.

**Care Act 2014 s.42. CQC KLOE: S1.**

The 10 categories: physical, psychological/emotional, financial/material, sexual, neglect and acts of omission, discriminatory, organisational/institutional, domestic abuse (Domestic Abuse Act 2021), modern slavery (Modern Slavery Act 2015), self-neglect.

Abuse can be perpetrated by anyone: paid carers, family members, partners, neighbours, professionals. Most abuse involves someone known to the victim. Report all concerns — you do not need proof; you need reasonable grounds for concern.`,
    workbook: `## Learner Workbook — Types of Abuse

**1.1** List all 10 categories of abuse under the Care Act 2014.

1-5: __________________________________________
6-10: __________________________________________

**1.2** Give ONE practical example of organisational/institutional abuse in home care.

__________________________________________

**Reflection**: Why is it important to know that family members can be perpetrators of abuse?

__________________________________________`,
    lessonQuestions: [
      { question: "The Care Act 2014 identifies how many categories of abuse?", options: ["5", "7", "10", "13"], correctIndex: 2, explanation: "The Care Act 2014 identifies 10 categories: physical, psychological, financial, sexual, neglect, discriminatory, organisational, domestic abuse, modern slavery, and self-neglect." },
      { question: "Organisational/institutional abuse in home care could include:", options: ["A service user refusing personal care", "Rigid care routines that ignore individual preferences, lack of choice, and undignified care practices", "A GP prescribing inappropriate medication", "A service user mismanaging their finances"], correctIndex: 1, explanation: "Organisational abuse occurs when the systems, processes, or culture of an organisation cause harm — including rigid routines, lack of choice, poor care quality, and failure to listen to people's wishes." },
      { question: "You do not need proof of abuse to report a safeguarding concern. You report when:", options: ["You have incontrovertible evidence", "You have reasonable grounds for concern — something doesn't feel right", "The service user has made a formal complaint", "You have witnessed the abuse directly"], correctIndex: 1, explanation: "Safeguarding reporting requires reasonable grounds for concern — not proof. You observe, document factually, and report. Investigation is carried out by safeguarding professionals, not care workers." },
      { question: "Modern slavery indicators in a home care setting include:", options: ["A person preferring to stay indoors", "A person who appears controlled, cannot speak freely, seems frightened, or is poorly nourished", "A person refusing care from certain workers", "A person with limited mobility"], correctIndex: 1, explanation: "Signs of modern slavery include: appearing controlled by another, not allowed to speak for themselves, fearful, malnourished, poorly clothed, with few personal possessions. Report to manager immediately." },
    ],
  },

  {
    id: 76, // Professional curiosity
    content: `## Professional Curiosity in Safeguarding

Professional curiosity is the approach of actively noticing and gently questioning when something seems concerning — rather than accepting surface appearances. It is one of the most important safeguarding skills.

**CQC KLOE: S1. Social Care Institute for Excellence (SCIE) — safeguarding guidance.**

Key behaviours:
- Do not take the first explanation at face value
- Ask gently but directly if something seems wrong
- Observe the whole picture — not just what you came to do
- Trust your instincts; if something feels wrong, explore it
- Document observations factually and report concerns

Example: a service user has unexplained bruising on their arm. Their daughter offers an explanation. A care worker with professional curiosity notes the explanation doesn't fully account for the injury type and location, documents factually, and reports to their manager.

Professional curiosity is not investigation — it is observation and questioning leading to reporting.`,
    workbook: `## Learner Workbook — Professional Curiosity

**1.1** What is professional curiosity in safeguarding?

__________________________________________

**1.2** During a visit, you notice the service user looks frightened when they mention their neighbour. Write TWO questions you might gently ask.

1. __________________________________________
2. __________________________________________

**Reflection**: What might happen if care workers always accepted the first explanation offered for signs of possible abuse?

__________________________________________`,
    lessonQuestions: [
      { question: "Professional curiosity in safeguarding means:", options: ["Investigating abuse yourself", "Actively noticing and gently questioning when something seems wrong, rather than accepting surface appearances", "Only reporting what you directly observe", "Asking service users probing personal questions regularly"], correctIndex: 1, explanation: "Professional curiosity means being alert, noticing inconsistencies, and asking gentle questions when something doesn't feel right. It is not investigation — it leads to observation, documentation, and reporting." },
      { question: "A service user has an unexplained bruise. Their explanation is that they fell, but the bruise location is inconsistent with a fall. You should:", options: ["Accept the explanation and move on", "Document factually what you observed and the explanation given; report your concern to your manager", "Confront the person you suspect of causing it", "Tell the service user you think they are lying"], correctIndex: 1, explanation: "Document factually — the bruise location, appearance, and the explanation given — and report your concern to your manager. You do not need to decide whether abuse occurred; that is for safeguarding professionals." },
      { question: "Which of the following best demonstrates professional curiosity?", options: ["Completing the care task and leaving promptly without engaging with concerns", "Noticing an unexplained change in mood, asking a gentle question, and documenting and reporting your observations", "Waiting until the service user specifically asks for help", "Carrying out your own investigation before reporting"], correctIndex: 1, explanation: "Professional curiosity involves noticing (the change in mood), engaging (asking a gentle question), and reporting (documenting and informing your manager). It is not passive acceptance and it is not independent investigation." },
      { question: "Documentation following a professional curiosity concern should:", options: ["Include your opinion about who is responsible", "Be factual and objective — describing what you saw, heard, and observed in concrete terms", "Only be written if you are certain abuse has occurred", "Be shared directly with the local safeguarding board"], correctIndex: 1, explanation: "Safeguarding documentation must be factual and objective — describing what was seen (bruise location and appearance), what was heard (the explanation given), and what was observed (the person's demeanour). Opinions and interpretations should be separated from observed facts." },
    ],
  },

  {
    id: 77, // Self-neglect
    content: `## Self-Neglect

Self-neglect is a safeguarding category under the Care Act 2014. It occurs when a person fails — or refuses — to care for themselves in a way that threatens their health or safety.

**Care Act 2014 s.42. Mental Capacity Act 2005. SCIE — self-neglect guidance.**

Self-neglect may include: refusing essential medical treatment, living in squalid conditions, not eating adequately, extreme hoarding, poor personal hygiene, neglected wounds.

A person with mental capacity has the right to make decisions that others consider harmful — including the decision to self-neglect. You cannot force intervention. However:
- You have a duty to report and document your concerns
- Ensure the person knows what support is available
- Assess whether capacity is an issue — involve your manager
- Maintain a therapeutic relationship; do not withdraw care due to non-compliance
- A multi-agency approach (social care, GP, mental health) is often needed

Hoarding disorder: recognised as a mental health condition; associated with significant self-neglect risk. A sensitive, non-judgmental approach is essential.`,
    workbook: `## Learner Workbook — Self-Neglect

**1.1** Give THREE examples of self-neglect.

1. __ 2. __ 3. __

**1.2** A service user with apparent mental capacity refuses all personal care and is living in very poor conditions. What are your responsibilities?

__________________________________________
__________________________________________

**Reflection**: How can you maintain a therapeutic relationship with a person who is self-neglecting while still fulfilling your safeguarding duty?

__________________________________________`,
    lessonQuestions: [
      { question: "Self-neglect is included in the Care Act 2014 as a category of abuse because:", options: ["It is rare and requires specialist intervention only", "The impact on the person's health and safety warrants the same safeguarding response as other forms of abuse", "Self-neglect only occurs in people with dementia", "It requires police involvement in all cases"], correctIndex: 1, explanation: "Self-neglect can cause significant harm — malnutrition, untreated medical conditions, fire risk, social isolation — and is included as a Care Act 2014 category precisely because it warrants a coordinated safeguarding response, even when the person appears to have capacity." },
      { question: "A person with capacity refuses all personal care and healthcare. You should:", options: ["Respect their decision and take no further action", "Force the care as it is in their best interests", "Report and document concerns, ensure they know what support is available, and maintain the care relationship", "Withdraw your service as they are non-compliant"], correctIndex: 2, explanation: "A person with capacity has the right to make unwise decisions. You cannot force care. However, your safeguarding duty requires you to report concerns, document them, ensure the person is aware of available support, and continue providing what care is accepted. Never withdraw care as a response to self-neglect." },
      { question: "Hoarding disorder:", options: ["Is a lifestyle choice and not a safeguarding concern", "Is a recognised mental health condition associated with significant self-neglect risk requiring a sensitive, non-judgmental approach", "Is only a concern if it creates fire risk", "Should be reported to environmental health only"], correctIndex: 1, explanation: "Hoarding disorder is recognised in the DSM-5 and ICD-11 as a mental health condition. It is associated with self-neglect risk (inability to clean, cook safely, or access the home) and requires a sensitive, patient, non-judgmental multi-agency approach." },
      { question: "Your safeguarding duty when a service user is self-neglecting includes:", options: ["Reporting once and then leaving the matter to social services", "Reporting and documenting concerns; monitoring and reviewing; ensuring the person knows what help is available; contributing to multi-agency planning", "Only acting if the person requests help", "Removing unsafe items from the home without permission"], correctIndex: 1, explanation: "Your role in self-neglect cases is ongoing: report and document your concerns, continue monitoring and reporting changes, ensure the person knows what help is available, and contribute to multi-agency case conferences or review meetings as requested." },
    ],
  },

  {
    id: 78, // Domestic abuse
    content: `## Domestic Abuse

Domestic abuse is abuse perpetrated by an intimate partner or family member. The Domestic Abuse Act 2021 widened the definition to include coercive control, economic abuse, and psychological abuse — not just physical violence.

**Domestic Abuse Act 2021. Care Act 2014. CQC KLOE: S1.**

Indicators in home care:
- Partner or family member always present during visits; service user unable to speak privately
- Service user appears fearful in the presence of a specific person
- Unexplained injuries; inconsistent explanations
- Partner/family member controls finances, social contacts, or medical appointments
- Service user seems controlled, apologetic, or gives scripted-sounding responses
- Withdrawing from friends, family, services

Your role:
- Create opportunities for private conversation (ask if you can complete a task in another room)
- If the person discloses: listen without judgement; do not promise confidentiality; report
- Do not challenge the abuser directly — this puts the victim at greater risk
- The person's safety comes first; never force the person to leave or take action they are not ready for
- Refer to DASH (Domestic Abuse, Stalking and Honour-based Violence) risk indicator if trained`,
    workbook: `## Learner Workbook — Domestic Abuse

**1.1** Under the Domestic Abuse Act 2021, domestic abuse includes more than physical violence. List THREE other forms.

1. __ 2. __ 3. __

**1.2** You suspect a service user is experiencing domestic abuse. How do you create a private opportunity to speak with them?

__________________________________________
__________________________________________

**Reflection**: Why is it important never to challenge the alleged abuser directly during a care visit?

__________________________________________`,
    lessonQuestions: [
      { question: "The Domestic Abuse Act 2021 expanded the definition of domestic abuse to include:", options: ["Only physical violence between intimate partners", "Coercive control, economic abuse, psychological abuse, and physical violence", "Only abuse between married couples", "Only abuse that results in physical injury"], correctIndex: 1, explanation: "The Domestic Abuse Act 2021 includes: coercive and controlling behaviour, economic abuse (controlling finances), psychological and emotional abuse, and physical and sexual abuse. The relationship can be intimate partners or family members." },
      { question: "A service user's partner is always present during care visits and answers questions on the service user's behalf. This is:", options: ["A sign of caring and supportive family involvement", "A possible indicator of coercive control — the service user should be seen privately", "Normal — family members often help communicate during care visits", "Only a concern if the partner is also receiving care"], correctIndex: 1, explanation: "A partner or family member consistently speaking on behalf of the service user and preventing private contact is a potential indicator of coercive control. Create an opportunity for private conversation — for example, by asking to complete a task in another room." },
      { question: "A service user discloses domestic abuse. You should:", options: ["Tell them to leave the relationship immediately", "Listen without judgement; do not promise confidentiality; report to your manager; ensure their immediate safety", "Confront the alleged abuser when you next see them", "Advise the service user to contact the police themselves"], correctIndex: 1, explanation: "When receiving a disclosure: listen calmly; acknowledge; do not promise confidentiality ('I need to share this with my manager to keep you safe'); report to your manager; ensure immediate safety. Never tell the person what decision to make — they have the right to determine the pace and nature of their response." },
      { question: "Why should you never directly challenge or confront an alleged domestic abuser during a care visit?", options: ["It is not your professional responsibility", "Confrontation puts the victim at greater immediate risk — the abuser may escalate their behaviour", "You might be wrong about the abuse", "It would be against the service user's wishes"], correctIndex: 1, explanation: "Directly challenging an abuser during a home visit significantly increases the immediate danger to the victim. Abusers frequently escalate violence in response to being challenged. Your role is to report to your manager and support the victim in accessing specialist help through appropriate channels." },
    ],
  },

  {
    id: 79, // Whistleblowing
    content: `## Whistleblowing in Care

Whistleblowing is raising a concern about wrongdoing, malpractice, or risk in the public interest. In care settings, it is a professional and moral duty. The Public Interest Disclosure Act 1998 protects care workers who raise genuine concerns in good faith.

**Public Interest Disclosure Act 1998. Care Act 2014. CQC — Freedom to Speak Up.**

You should whistleblow when you observe or suspect:
- Abuse or neglect of service users
- Risks to health and safety
- Criminal activity
- Cover-up of wrongdoing
- Failure to comply with a legal obligation

How to raise a concern:
1. Internal: your manager, or their manager, or safeguarding lead
2. If internal routes fail or are compromised: CQC; local authority safeguarding team; NHS England; professional regulators; police
3. External: Protect (formerly Public Concern at Work) — free whistleblowing advice

You must NOT be subjected to dismissal, demotion, or any detriment for raising a genuine concern. If you are, this is unlawful under PIDA 1998.`,
    workbook: `## Learner Workbook — Whistleblowing

**1.1** The Public Interest Disclosure Act 1998 protects workers who raise concerns. What protection does it provide?

__________________________________________

**1.2** You report a safeguarding concern to your manager who dismisses it and says "don't mention this again". What are your options?

__________________________________________
__________________________________________

**Reflection**: What might prevent a care worker from whistleblowing, and how can organisations reduce these barriers?

__________________________________________`,
    lessonQuestions: [
      { question: "The Public Interest Disclosure Act 1998 protects care workers who:", options: ["Complain about their shift patterns", "Raise genuine concerns about wrongdoing, risks, or malpractice in good faith", "Refuse to do tasks they dislike", "Discuss service user information with friends"], correctIndex: 1, explanation: "PIDA 1998 protects workers from dismissal or detriment when they make a 'qualifying disclosure' in the public interest — including concerns about abuse, neglect, criminal activity, cover-ups, or health and safety risks. The protection applies when raised in good faith." },
      { question: "If your manager dismisses a genuine safeguarding concern, your next step is:", options: ["Accept their decision — they know best", "Escalate to CQC, local authority safeguarding, or another appropriate body", "Raise it informally with colleagues only", "Document it and wait"], correctIndex: 1, explanation: "You have a professional duty to escalate concerns that are not addressed. CQC, local authority safeguarding adults teams, and NHS England are all appropriate external escalation routes. Whistleblowing protections apply." },
      { question: "CQC's 'Freedom to Speak Up' initiative promotes:", options: ["A specific care quality inspection process", "A culture where all care workers feel safe to raise concerns about quality and safety without fear of reprisal", "A process for reporting poor service user outcomes only", "Training for senior managers only"], correctIndex: 1, explanation: "Freedom to Speak Up is about embedding a culture in care organisations where speaking up is normal, encouraged, and protected. Care workers at all levels should feel safe to raise concerns, challenge poor practice, and escalate when internal routes fail." },
      { question: "A care worker is dismissed after raising a concern about a colleague abusing a service user. This is:", options: ["A justified response if the concern turned out to be unfounded", "A potential breach of the Public Interest Disclosure Act 1998 — unlawful retaliation", "The employer's right — employment can be ended for any reason", "Only unlawful if the worker was employed for more than 2 years"], correctIndex: 1, explanation: "Dismissal for making a qualifying public interest disclosure is automatically unfair and unlawful under PIDA 1998 — regardless of the length of employment. The worker should contact an employment solicitor and the Protect charity for advice." },
    ],
  },

  {
    id: 80, // Lone-working safety
    content: `## Lone-Working Safety

Home care workers work alone in private households — a unique setting that creates specific risks. The Health and Safety at Work Act 1974 places a duty on employers to manage lone working risks. You also have a duty to take care of your own safety.

**Health and Safety at Work Act 1974. Management of Health and Safety at Work Regulations 1999.**

Employer responsibilities:
- Lone working policy; risk assessments for lone workers
- Check-in/check-out system
- Personal alarms or lone working devices
- Access to management support at all times
- Training on recognising and managing risk

Your responsibilities:
- Follow your employer's lone working policy
- Use the check-in/check-out system at every visit
- Report any concerns to your manager immediately
- Trust your instincts — if a situation feels unsafe, leave and call your manager
- Do not enter a property if you have concerns about safety
- Keep your phone charged; ensure emergency numbers are accessible

Managing risk during visits:
- Always tell someone your schedule
- Be aware of the environment — note exits on arrival
- If a service user becomes aggressive: stay calm; de-escalate; create distance; leave if necessary
- Never put yourself at physical risk to provide care`,
    workbook: `## Learner Workbook — Lone-Working Safety

**1.1** List THREE things you must do as a lone worker before and during each visit.

1. __ 2. __ 3. __

**1.2** You arrive for a visit and something feels unsafe. What should you do?

__________________________________________
__________________________________________

**Reflection**: Why do care workers sometimes feel unable to leave an unsafe situation, and what can organisations do to support them?

__________________________________________`,
    lessonQuestions: [
      { question: "A lone worker's check-in/check-out system is used to:", options: ["Monitor productivity and travel time", "Ensure employers know where workers are and can quickly respond if contact is lost", "Track mileage for payroll purposes", "Record all conversations with service users"], correctIndex: 1, explanation: "Check-in/check-out systems ensure the employer knows where each lone worker is, when they arrive and leave each visit, and can trigger an emergency response if a worker fails to check out at the expected time." },
      { question: "You arrive for a visit and feel something is wrong — perhaps the environment seems threatening or a third party is present who makes you uncomfortable. You should:", options: ["Enter and complete the visit — your professional duty requires it", "Trust your instinct; do not enter if you feel unsafe; contact your manager immediately", "Complete the essential tasks quickly and leave", "Call the service user from outside and ask them to confirm it is safe"], correctIndex: 1, explanation: "Your safety is paramount. Trust your instincts — if something feels wrong, do not enter. Contact your manager immediately. Your employer has a duty to support you and should have protocols for exactly this situation." },
      { question: "If a service user becomes aggressive during a home care visit, you should:", options: ["Restrain them to protect yourself", "Stay calm; de-escalate if possible; create distance; leave if necessary; call your manager", "Continue with the care task to establish routine", "Phone 999 immediately regardless of severity"], correctIndex: 1, explanation: "De-escalation (calm voice, giving space, removing yourself from immediate proximity) is the first response. If you feel physically at risk, you have the right and duty to leave the property and call your manager. Never put yourself at physical risk to complete a care task." },
      { question: "Under the Health and Safety at Work Act 1974, lone workers have a responsibility to:", options: ["Accept all risks as part of the job", "Take reasonable care of their own health and safety and report risks to their employer", "Manage all risks independently without troubling management", "Only report risks after they have resulted in an incident"], correctIndex: 1, explanation: "The Health and Safety at Work Act 1974 places duties on both employers (to provide safe systems of work) and employees (to take reasonable care of their own health and safety and cooperate with employer safety measures, including reporting risks)." },
    ],
  },

  // ══ COURSE 46: Mental Capacity & Consent ══════════════════════════════════

  {
    id: 81, // MCA principles
    content: `## MCA Principles in Practice

The Mental Capacity Act 2005 (MCA) is the legal framework for decisions made on behalf of adults who may lack capacity. Every care worker must understand and apply its five principles.

**Mental Capacity Act 2005. MCA Code of Practice 2007. CQC KLOE: R1, S1.**

The 5 Principles:
1. **Presume capacity**: everyone aged 16+ is assumed to have capacity unless assessed otherwise
2. **Support decision-making**: take all practical steps to help before concluding lack of capacity
3. **Right to make unwise decisions**: capacity ≠ making "good" decisions
4. **Best interests**: any action for a person lacking capacity must be in their best interests
5. **Least restrictive**: the least restrictive option must be chosen

Capacity is: time-specific and decision-specific. A person may have capacity for some decisions but not others. Capacity may fluctuate.`,
    workbook: `## Learner Workbook — MCA Principles

**1.1** Write out the 5 principles of the MCA 2005 in your own words.

1. __ 2. __ 3. __ 4. __ 5. __

**1.2** A service user with dementia refuses a bath. Does this automatically mean they lack capacity for this decision?

__________________________________________
__________________________________________

**Reflection**: How does presuming capacity support dignity and self-determination for people with cognitive impairment?

__________________________________________`,
    lessonQuestions: [
      { question: "The Mental Capacity Act 2005 applies to:", options: ["Adults and children of any age", "Adults aged 16 and over", "Only people with a formal dementia diagnosis", "Only people in care homes or hospitals"], correctIndex: 1, explanation: "The MCA 2005 applies to anyone aged 16 or over. It provides the legal framework for assessing capacity and making decisions for those who lack it." },
      { question: "A person with capacity makes a decision that their doctor considers medically unwise. Under the MCA, the person:", options: ["Can be overridden if the risk to health is significant", "Retains the right to make that decision — capacity does not require making 'good' decisions", "Must have their capacity formally reassessed", "Can only be overridden with a court order"], correctIndex: 1, explanation: "Principle 3 of the MCA 2005 states that a person is not to be treated as lacking capacity merely because they make an unwise decision. Capacity is about the ability to make a decision, not the decision itself." },
      { question: "Capacity under the MCA 2005 is:", options: ["Permanent once assessed as 'lacking capacity'", "Time-specific and decision-specific — it can fluctuate and must be assessed for each decision", "Determined once annually by a GP", "The same for all decisions the person faces"], correctIndex: 1, explanation: "Capacity is decision-specific (a person may have capacity for simple decisions but not complex ones) and time-specific (capacity can fluctuate due to medication, illness, time of day). Each capacity assessment relates to a specific decision at a specific time." },
      { question: "If a decision is made on behalf of a person lacking capacity, it must be:", options: ["The most convenient option for the care team", "In the person's best interests and the least restrictive option", "What the family wants", "Whatever the GP recommends"], correctIndex: 1, explanation: "Any decision made for a person who lacks capacity must satisfy two criteria: it must be in the person's best interests (considering their values, wishes, and wellbeing) and it must be the least restrictive option available." },
    ],
  },

  {
    id: 82, // Best-interest decisions
    content: `## Best Interest Decisions

When a person lacks capacity to make a specific decision, a Best Interest decision must be made on their behalf. This is a legal process, not a clinical opinion.

**Mental Capacity Act 2005 s.4. MCA Code of Practice Chapter 5.**

Best interest decision process:
- Consider all relevant circumstances
- Consult the person — what did they previously want? What do they now say?
- Consider the person's values, beliefs, and past expressed wishes
- Consult family members, carers, and friends who can represent the person's interests
- Do not be motivated by resource constraints or others' convenience
- Choose the least restrictive option
- Document the decision and the process

Who makes Best Interest decisions: the decision maker is whoever is responsible for the action or decision in question. For medical treatment: the clinician. For social care decisions: the care manager or social worker. For day-to-day care: the care worker within their scope.

IMCA (Independent Mental Capacity Advocate): must be instructed when a person who lacks capacity has no family or friends to consult on serious decisions.`,
    workbook: `## Learner Workbook — Best Interest Decisions

**1.1** List FIVE factors that must be considered when making a Best Interest decision.

1. __ 2. __ 3. __ 4. __ 5. __

**1.2** What is an IMCA and when must they be instructed?

__________________________________________
__________________________________________

**Reflection**: Why is consulting the person themselves — even if they lack capacity — part of the Best Interest process?

__________________________________________`,
    lessonQuestions: [
      { question: "A Best Interest decision must be made by:", options: ["A doctor in all cases", "The person responsible for the decision or action in question — the decision maker varies with context", "The family members who know the person best", "A solicitor"], correctIndex: 1, explanation: "The 'decision maker' for a Best Interest decision is whoever is responsible for the action or decision. For medical treatment, this is the clinician. For social care decisions, it may be a social worker or care manager. For day-to-day care decisions, it may be the care worker within their scope." },
      { question: "When making a Best Interest decision, the person who lacks capacity should:", options: ["Be excluded to avoid distress", "Still be consulted and involved as much as possible — their current and past views must be considered", "Only be consulted if they have an LPA in place", "Only be consulted once they regain capacity"], correctIndex: 1, explanation: "Even when a person lacks capacity, the MCA requires that they are involved in the decision-making process as much as possible. Their current views (even if not fully informed), past expressed wishes, values, and beliefs must all be considered." },
      { question: "An Independent Mental Capacity Advocate (IMCA) must be instructed when:", options: ["Any person with dementia needs medical treatment", "A person who lacks capacity has no family or friends to consult on serious decisions (such as medical treatment or a change of accommodation)", "A person refuses medical treatment", "A GP requests one for a patient"], correctIndex: 1, explanation: "IMCA services are available for 'unbefriended' people — those who lack capacity and have no family members or friends to consult on serious decisions. Instructing an IMCA is a legal requirement in specified circumstances under the MCA 2005 and the Health and Social Care Act." },
      { question: "A Best Interest decision should never be motivated by:", options: ["The person's previously expressed values and wishes", "Resource constraints, the convenience of staff, or the preferences of family members who have conflicting interests", "The least restrictive option available", "The consultation process with relevant people"], correctIndex: 1, explanation: "The MCA Code of Practice explicitly states that Best Interest decisions must not be motivated by a desire to bring about death, resource constraints, or what is convenient for staff or others. The focus must be on the person's best interests — their wellbeing, values, and wishes." },
    ],
  },

  {
    id: 83, // Covert medication awareness
    content: `## Covert Medication Awareness

Covert medication — giving medicine hidden in food or drink — is a serious legal and ethical matter. It is only ever lawful when a specific process has been followed.

**Mental Capacity Act 2005. CQC KLOE: S2, R1. NICE SC1 — Medicines Optimisation.**

Covert medication is lawful only when ALL of the following apply:
1. A formal mental capacity assessment has been completed confirming the person lacks capacity to consent to that specific medication
2. A Best Interest decision has been made and documented
3. The prescriber (GP), a pharmacist, and relevant others have been involved in the decision
4. The method of administration is safe (the pharmacist has confirmed the medication can be given covertly)
5. It is documented in the care plan as the agreed approach

Covert medication is NOT lawful when:
- A family member "agrees" without a capacity assessment
- A carer decides independently that it would be easier
- A GP recommends it informally without documentation

Report any request to give covert medication without this process to your manager immediately.`,
    workbook: `## Learner Workbook — Covert Medication

**1.1** List the FIVE conditions that must ALL be met before covert medication is lawful.

1. __ 2. __ 3. __ 4. __ 5. __

**1.2** A colleague suggests hiding a service user's tablet in their yoghurt because they always refuse it. No capacity assessment has been done. What do you do?

__________________________________________
__________________________________________

**Reflection**: Why is giving covert medication without the correct process both unlawful and a safeguarding concern?

__________________________________________`,
    lessonQuestions: [
      { question: "Covert medication is lawful only when:", options: ["A family member has given verbal permission", "A GP recommends it", "A capacity assessment, a documented Best Interest decision, and pharmacist involvement have all occurred", "The service user has dementia"], correctIndex: 2, explanation: "Covert medication requires all of: a capacity assessment confirming lack of capacity for that specific medicine; a documented Best Interest decision involving the prescriber and pharmacist; confirmation the medication can be safely administered covertly. Family agreement alone is insufficient." },
      { question: "Giving medication covertly without the correct MCA process is:", options: ["Acceptable if the person needs the medicine", "An unlawful act and a safeguarding concern — a potential form of abuse", "A clinical decision the care worker can make", "Only unlawful for controlled drugs"], correctIndex: 1, explanation: "Administering medication without consent and without the lawful MCA process is an assault. It is a potential form of abuse (medication misuse) and must be reported to your manager. The correct process exists to protect the person's rights while enabling necessary treatment." },
      { question: "A pharmacist's involvement in covert medication decisions is important because:", options: ["They can give legal authority for covert medication instead of a capacity assessment", "They can advise whether the medication can be safely given covertly — some medications must not be crushed or mixed", "They manage the supply of covert medication directly", "They are required to inform the Care Quality Commission"], correctIndex: 1, explanation: "Pharmacists advise on the safety of administering medication covertly — not all tablets can be crushed (some are modified release or have coatings that must not be broken) and some medications interact with certain foods. This clinical safety check is a required part of the covert medication process." },
      { question: "A service user with dementia consistently refuses their antidepressant. A family member says 'just put it in her tea, that's fine'. What should you do?", options: ["Put it in her tea — the family has agreed", "Refuse; explain the correct process is needed; report to your manager", "Ask the GP by phone before doing anything", "Do it this once and document it as the family's decision"], correctIndex: 1, explanation: "Family agreement alone does not make covert medication lawful. You must refuse, explain the correct process (capacity assessment, Best Interest decision, prescriber and pharmacist involvement), and report to your manager so the correct pathway can be initiated if appropriate." },
    ],
  },

  {
    id: 84, // Supporting decision-making
    content: `## Supporting Decision-Making

The MCA 2005 requires that all practical steps are taken to help a person make their own decision before any assessment of lacking capacity. This is a legal requirement — not just good practice.

**Mental Capacity Act 2005 s.1(3). MCA Code of Practice Chapter 3.**

Ways to support decision-making:
- **Timing**: present decisions at the best time of day for the person (when they are at their cognitive best)
- **Communication format**: use simple language; visual aids; pictures; symbol-based tools
- **Location**: a familiar, calm environment; remove distractions
- **Support person**: include a trusted person who can help communicate
- **Information**: break complex information into smaller pieces; repeat as needed
- **Time**: allow adequate processing time; do not rush
- **Address barriers**: ensure hearing aids and glasses are in place; manage pain or distress first

Only if the person still cannot make a decision after all practical support has been provided should a capacity assessment be considered.

Advocacy: if the person would benefit from independent support in making decisions, consider an advocate. Advocacy services help people understand information and express their wishes.`,
    workbook: `## Learner Workbook — Supporting Decision-Making

**1.1** List FIVE practical ways to support a person in making their own decision.

1. __ 2. __ 3. __ 4. __ 5. __

**1.2** A service user with early dementia needs to decide whether to have a minor medical procedure. How would you help them make that decision?

__________________________________________
__________________________________________

**Reflection**: Why is the duty to support decision-making placed before the assessment of capacity in the MCA 2005?

__________________________________________`,
    lessonQuestions: [
      { question: "The MCA 2005 requires that before concluding a person lacks capacity, you must:", options: ["Wait for a GP to make the assessment", "Take all practical steps to support them to make the decision themselves", "Ask a family member to decide", "Assume they lack capacity if they have a dementia diagnosis"], correctIndex: 1, explanation: "MCA Principle 2 requires that 'all practicable steps' are taken to help the person make the decision before concluding they lack capacity. Only if the person still cannot make the decision after appropriate support has been provided should a formal capacity assessment be considered." },
      { question: "Which of the following is a practical step to support decision-making?", options: ["Presenting the decision at a time when the person is most fatigued", "Using the person's preferred communication format and giving adequate time to process", "Making the decision for them to reduce stress", "Asking a senior colleague to explain the decision quickly and efficiently"], correctIndex: 1, explanation: "Practical support includes: choosing the right time of day, using appropriate communication formats (visual aids, simple language), providing a calm familiar environment, allowing time, involving a trusted support person, and addressing physical barriers (pain, hearing aids, glasses)." },
      { question: "An advocate in the context of supported decision-making:", options: ["Makes decisions on behalf of the person", "Independently helps the person understand information and express their own wishes", "Represents the organisation's interests", "Only operates in hospital settings"], correctIndex: 1, explanation: "An advocate works to support the person in understanding information, exploring their options, and expressing their own views and wishes. The advocate does not make decisions for the person — they support the person's own decision-making process." },
      { question: "The correct order of the MCA decision-making process is:", options: ["Assess capacity, then support decision-making if they pass", "Support decision-making first; only assess capacity if the person cannot make the decision despite all support", "Consult family first, then assess capacity", "Make a Best Interest decision immediately when a person has dementia"], correctIndex: 1, explanation: "The MCA 2005 Principle 2 places support for decision-making before capacity assessment. You must first take all practical steps to help the person decide. Only if they still cannot make the decision should a formal two-stage capacity assessment occur." },
    ],
  },

  // ══ COURSE 47: End-of-Life & Palliative Care ══════════════════════════════

  {
    id: 85, // Comfort care
    content: `## Comfort Care at End of Life

Palliative and end-of-life care focuses on quality of life — relieving suffering and ensuring comfort, dignity, and meaning in the final period of life. CQC expects all registered care services to be able to support a good death.

**NICE NG142 — Care of Dying Adults. Care Act 2014. Marie Curie; Hospice UK.**

The Gold Standards Framework (GSF) is used in UK care to identify people approaching the end of life and coordinate their care.

Comfort care priorities:
- **Pain management**: work with the clinical team; monitor for signs of pain (non-verbal); report changes promptly; ensure prescribed pain relief is administered correctly and on time
- **Position and skin care**: regular repositioning (pressure injury risk is high at end of life); skin care; oral care
- **Hydration and nutrition**: small amounts; sips; ice chips; do not force; oral care prevents discomfort from dry mouth
- **Environment**: warm, calm, familiar; preferred music; lighting; meaningful objects nearby
- **Dignity**: dressed appropriately; clean; respecting modesty throughout
- **Family presence**: facilitate as the person wishes; family need support too`,
    workbook: `## Learner Workbook — Comfort Care

**1.1** List FOUR priorities of comfort care at end of life.

1. __ 2. __ 3. __ 4. __

**1.2** A service user at end of life refuses to eat or drink. How should you respond?

__________________________________________
__________________________________________

**Reflection**: Why do care workers sometimes struggle with end-of-life care, and what support helps?

__________________________________________`,
    lessonQuestions: [
      { question: "A service user at end of life is not eating or drinking. The appropriate response is:", options: ["Encourage them firmly to maintain nutrition", "Insert a feeding tube without clinical direction", "Respect the person's wishes; offer small sips and oral care; report the change to your manager", "Give IV fluids instead"], correctIndex: 2, explanation: "At end of life, reduced eating and drinking is a normal physiological process — not a care failure. Forcing food or fluid can cause discomfort and aspiration. Respect the person's wishes; offer sips and ice chips; maintain oral care to prevent dry mouth discomfort; report to your manager." },
      { question: "The Gold Standards Framework (GSF) in end-of-life care is used to:", options: ["Assess cognitive function in older adults", "Identify people approaching end of life and coordinate their care across the team", "Set minimum care standards for palliative care units", "Certify care workers in end-of-life care"], correctIndex: 1, explanation: "The Gold Standards Framework is a UK framework used to identify patients likely to die within 12 months, facilitate advance care planning, and improve coordination of end-of-life care across health and social care teams." },
      { question: "Oral care at end of life is important primarily to:", options: ["Prevent dental decay", "Prevent discomfort from dry mouth — a common symptom at end of life", "Support nutritional intake", "Prevent aspiration pneumonia"], correctIndex: 1, explanation: "Dry mouth is one of the most distressing symptoms at end of life, particularly for people who are not taking oral fluids. Oral care (using damp sponge sticks, lip balm, mouth moisturisers, or small sips) significantly reduces this discomfort." },
      { question: "NICE NG142 (Care of Dying Adults) emphasises that care at end of life must:", options: ["Prioritise life-prolonging treatment above comfort", "Focus on the person's individual needs, wishes and dignity, with involvement of the person and family", "Follow a standard protocol regardless of individual preference", "Be led entirely by medical staff — care workers play no role"], correctIndex: 1, explanation: "NICE NG142 emphasises personalised, person-centred care at end of life — with the individual's needs, wishes and preferences at the centre. Care workers play a vital direct role in delivering comfort care and supporting families." },
    ],
  },

  {
    id: 86, // Emotional support
    content: `## Emotional Support at End of Life

Supporting a person and their family through death and dying is one of the most profound responsibilities in care work. Emotional support does not require specialist training — it requires presence, empathy, and honesty.

**CQC KLOE: C1, C2. Hospice UK — psychological care at end of life.**

Supporting the dying person:
- Presence — being there is often more important than anything you say
- Active listening — what does this person need to say or hear right now?
- Acknowledging feelings — "This is incredibly hard", "Of course you feel frightened"
- Honesty — do not give false reassurances; be truthful without being blunt
- Spiritual needs — not necessarily religious; what gives this person meaning? Facilitate chaplain/spiritual care if requested
- Allow expression of grief, fear, or anger without trying to fix it

Supporting families:
- Keep them informed of what they can expect (physical changes at end of life)
- Acknowledge their grief and fear
- Facilitate presence — flexing visits, allowing family to be involved in care
- Practical support — refreshments, comfortable seating, directing to family liaison support
- Bereavement — signpost to bereavement support services after the death

Your own emotional needs:
- End-of-life care is emotionally demanding. Use supervision and peer support.
- Your employer should offer access to bereavement support after the death of a service user.`,
    workbook: `## Learner Workbook — Emotional Support

**1.1** A service user tells you they are frightened about dying. How would you respond?

__________________________________________
__________________________________________

**1.2** A family member breaks down crying during your visit. What should you do?

__________________________________________
__________________________________________

**Reflection**: How do you take care of your own emotional wellbeing when caring for someone who is dying?

__________________________________________`,
    lessonQuestions: [
      { question: "When a person at end of life expresses fear or anger, the most appropriate response is:", options: ["Change the subject to avoid distressing them further", "Acknowledge and validate their feelings without trying to fix them", "Reassure them that everything will be fine", "Ask them to stay positive for the sake of their family"], correctIndex: 1, explanation: "Acknowledging feelings (validation) is more therapeutic than reassurance or distraction. Saying 'It sounds like you're really frightened — that makes complete sense' validates the person's experience and creates space for them to continue. Trying to 'fix' difficult feelings can feel dismissive." },
      { question: "Spiritual needs at end of life:", options: ["Are only relevant for people with a religious faith", "May include any source of meaning, purpose, connection, or transcendence — not necessarily religious", "Should not be discussed by care workers", "Are managed exclusively by chaplains"], correctIndex: 1, explanation: "Spiritual needs at end of life encompass existential concerns about meaning, identity, relationships, and transcendence — not exclusively religious practice. Care workers can explore these through conversation, facilitating connection with loved ones, and respecting what gives the person meaning and comfort." },
      { question: "Your role in supporting a grieving family member during a care visit is:", options: ["To provide grief counselling", "To be present, acknowledge their feelings, provide practical support, and signpost to bereavement services", "To discourage emotional expression as it may distress the service user", "To document the family member's distress in the care records"], correctIndex: 1, explanation: "You do not need to provide counselling — your role is presence, acknowledgement, and practical support. Making time to listen, acknowledging the difficulty, offering practical comfort (a cup of tea, a chair), and signposting to bereavement support services are all appropriate care worker responses." },
      { question: "After the death of a service user, care workers should:", options: ["Continue immediately with the next visit without break", "Access the supervision and peer support offered by their employer; seek bereavement support if needed", "Not discuss the death with colleagues", "Document their emotional reactions in the care records"], correctIndex: 1, explanation: "The death of a service user, particularly one well-known to the care worker, can have a significant emotional impact. Employers have a duty to support workers through bereavement — supervision, peer support, and bereavement counselling access should be available." },
    ],
  },

  {
    id: 87, // Recognising final days
    content: `## Recognising the Final Days of Life

As death approaches, the body undergoes predictable physiological changes. Recognising these changes allows you to anticipate needs, adjust care, prepare families, and ensure a peaceful death.

**NICE NG142 — Care of Dying Adults in the Last Days of Life. GMC — Treatment and Care Towards the End of Life.**

Signs that death may be approaching within hours to days:
- **Increased sleeping and reduced responsiveness**: the person spends most of their time sleeping; harder to rouse
- **Changes in breathing**: Cheyne-Stokes respiration (periods of deep breathing alternating with shallow or absent breaths); the 'death rattle' (gurgling sound from secretions in the throat)
- **Changes in colour**: pallor, mottling (purple/red blotching on skin, especially knees and feet), cyanosis
- **Extremity cooling**: hands and feet become cold and discoloured while the trunk remains warm
- **Reduced urine output**: the kidneys are reducing function; dark, scanty urine
- **Withdrawal from the world**: reduced interest in surroundings and people
- **Reduced food and fluid intake**

These are normal, expected processes — not emergencies requiring intervention. Communicate what is normal to the family. Ensure medications for comfort (pain, secretions, anxiety) are available and prescribed.

A DNACPR must be in place and respected if it exists. Call 999 is NOT appropriate for an expected, natural death where a DNACPR is in place and appropriate end-of-life plans are documented.`,
    workbook: `## Learner Workbook — Recognising Final Days

**1.1** List FIVE signs that death may be approaching within hours or days.

1. __ 2. __ 3. __ 4. __ 5. __

**1.2** A family member is distressed by the 'death rattle' sound their mother is making. How would you explain and support them?

__________________________________________
__________________________________________

**Reflection**: Why is it important to document your observations during the final days of life carefully and promptly?

__________________________________________`,
    lessonQuestions: [
      { question: "Mottling of the skin at the knees and feet near the end of life is:", options: ["A sign of a blood clot requiring urgent treatment", "A normal physiological sign of reducing circulation as death approaches", "A pressure injury", "An allergic reaction to medication"], correctIndex: 1, explanation: "Mottling — purple/red blotching, especially on the knees, feet, and hands — is a normal sign of peripheral vasoconstriction as circulation fails in the final hours or days. It does not indicate pain or distress and does not require treatment." },
      { question: "The 'death rattle' near end of life is caused by:", options: ["Pain and should be treated urgently", "Secretions in the throat that the person can no longer clear — normal and not distressing to the person", "An airway obstruction requiring suction", "A medication side effect"], correctIndex: 1, explanation: "The 'death rattle' (gurgling or crackling sound during breathing) is caused by secretions pooling in the throat as the swallow reflex diminishes. It is typically not distressing to the dying person. Medication (hyoscine) can reduce secretions if it is causing significant concern. Family reassurance is essential." },
      { question: "When a person with a DNACPR in place and an expected, natural death dies during a care visit, you should:", options: ["Attempt CPR in case they can be saved", "Call 999 immediately", "Contact your manager; call the GP or out-of-hours service; do not call 999 if the death was expected and DNACPR is in place", "Call an ambulance to certify the death"], correctIndex: 2, explanation: "For an expected death with a DNACPR in place, the correct action is to contact your manager, stay with the person and any family present, and notify the GP (or out-of-hours service) who will attend or direct you on the next steps. Calling 999 is not appropriate for an expected natural death with appropriate end-of-life plans." },
      { question: "Reduced urine output and dark urine in the final days of life indicates:", options: ["A urinary tract infection requiring antibiotics", "The kidneys reducing function as part of the normal dying process", "Dehydration that requires IV fluids", "A medication side effect to report urgently"], correctIndex: 1, explanation: "As death approaches, the kidneys reduce function — resulting in reduced and eventually absent urine output. This is a normal part of the dying process and does not require intervention. Do not attempt to force fluid intake. Report to your manager and document your observations." },
    ],
  },

  {
    id: 88, // Supporting families
    content: `## Supporting Families Through End of Life

Family members and close friends face profound loss when someone they love is dying. As a care worker, you are often a consistent, trusted presence during this time. How you support families matters enormously.

**CQC KLOE: C1, C2. NICE NG142. Carers UK — supporting family carers.**

Common family needs at end of life:
- Information: what is happening physiologically; what to expect; what is normal
- Permission to be there: some families need permission to stay overnight, to hold the person's hand, to just be present
- Practical support: refreshments, comfortable environment, directing to practical services
- Spiritual and cultural support: facilitate chaplaincy, religious rituals, or cultural practices
- Preparation for death: helping family understand what death may look like (normalising)
- Bereavement support: signposting to GP, Cruse Bereavement Care, or other local services

After death:
- What to do after a death at home — inform your manager; the GP certifies death; the funeral director can be contacted
- The family may need practical guidance on next steps
- Your own support needs — access supervision

Cultural diversity at end of life: washing, dressing, and preparation of the body; specific religious rituals; who can be present — all must be respected and facilitated. Document cultural and religious preferences in the care plan in advance.`,
    workbook: `## Learner Workbook — Supporting Families

**1.1** List THREE common needs families have during the final days of a loved one's life.

1. __ 2. __ 3. __

**1.2** A family member asks you how they will know when the person has died. How would you respond compassionately and honestly?

__________________________________________
__________________________________________

**Reflection**: Why is supporting families considered as important as caring for the dying person?

__________________________________________`,
    lessonQuestions: [
      { question: "A family member says they are afraid to be alone with their loved one when they die. The most appropriate response is:", options: ["Tell them they must manage it as it is part of life", "Acknowledge their fear; explore what would help; offer to be present where possible; contact your manager to discuss", "Reassure them that the person will definitely die during the night", "Advise them to wait in another room"], correctIndex: 1, explanation: "Fear of being present at death is common and understandable. Acknowledging the feeling, exploring what they need, and liaising with your manager to ensure someone can be present if possible is the right response. Some families simply need permission and reassurance." },
      { question: "What is the first action when a person dies at home?", options: ["Call 999 immediately", "Contact your manager immediately and inform them", "Begin CPR unless a DNACPR is in place", "Contact the funeral director directly"], correctIndex: 1, explanation: "Contact your manager immediately when a person dies. They will guide you through the next steps — which typically include informing the GP (who will certify the death), staying with the body and family until appropriate support arrives, and completing incident documentation." },
      { question: "Religious and cultural practices around death and dying should:", options: ["Be accommodated only if they do not affect care delivery", "Be identified, documented in the care plan in advance, and facilitated as fully as possible", "Be arranged solely by the family without care worker involvement", "Only be acknowledged after death, not before"], correctIndex: 1, explanation: "Cultural and religious practices around end of life — including rituals, specific requirements around who can be present, how the body is treated, and post-death preparation — should be identified and documented in the care plan in advance, and facilitated as fully as possible." },
      { question: "What is the recommended resource for families needing bereavement support after a death?", options: ["The Care Quality Commission", "Their GP and Cruse Bereavement Care (or other local bereavement services)", "Their care worker, who should provide ongoing counselling", "The hospital social work team only"], correctIndex: 1, explanation: "The GP is the first point of contact for bereaved individuals who need support. Cruse Bereavement Care offers specialist bereavement support nationally. Local hospices and community services also provide bereavement support. Care workers signpost to these services rather than providing ongoing bereavement counselling themselves." },
    ],
  },

  // ══ COURSE 48: Record Keeping & Documentation ══════════════════════════════

  {
    id: 89, // Accurate daily notes
    content: `## Accurate Daily Notes

Daily care notes are a legal document. They provide evidence of care delivered, enable continuity across the care team, and are scrutinised by CQC. Inaccurate or incomplete records are a care quality failure.

**CQC KLOE: W3, S2. Regulation 17 — Good Governance. Data Protection Act 2018/UK GDPR.**

Good daily notes:
- Written promptly after each visit
- Factual and objective — what you saw, heard, and did
- Specific — "ate half the pasta and all the yoghurt" not "ate well"
- Use the person's own words in quotes where relevant
- Record: care provided; any changes from normal; concerns; communication with manager; any incidents or near misses
- Signed, dated, and timed

What not to write:
- Personal opinions or judgements ("She was being difficult")
- Speculation ("He looked as though he had been drinking")
- Assumptions about causes ("The redness is probably just a heat rash")
- Information about third parties not relevant to care

All care notes may be read by the service user (Data Protection Act 2018 — subject access rights), their family (with consent), and CQC during inspection.`,
    workbook: `## Learner Workbook — Accurate Daily Notes

**1.1** List FIVE things that must be included in daily care notes.

1. __ 2. __ 3. __ 4. __ 5. __

**1.2** Rewrite the following poor care note entry to make it factual and professional:

"She was in a bad mood and didn't eat anything, probably because her family hadn't visited."

Better version: __________________________________________
__________________________________________

**Reflection**: Why is it important to remember that service users have the right to read their care notes?

__________________________________________`,
    lessonQuestions: [
      { question: "Care notes should be written:", options: ["At the end of the working day when all visits are complete", "As soon as possible after the visit while details are fresh", "Weekly in a summary format", "Only when something concerning happens"], correctIndex: 1, explanation: "Notes should be completed as soon as possible after the visit. Memory fades quickly — details recalled hours later are less accurate and can be challenged legally. If there is a concern or incident, notes should be written before leaving the property if at all possible." },
      { question: "The entry 'She was being awkward about her personal care today' should be replaced with:", options: ["'She was experiencing behavioural difficulties today'", "'She required additional prompting during personal care and expressed a preference not to have her hair washed today'", "'Personal care was challenging as usual'", "'She refused care again'"], correctIndex: 1, explanation: "Good documentation is factual and specific. Describing what actually happened (what prompting was needed; what the person said) is objective and useful. 'Awkward' and 'difficult' are subjective judgements that have no place in a legal care record." },
      { question: "Under the Data Protection Act 2018, a service user has the right to:", options: ["Request copies of their daily care notes (subject access request)", "Demand that care notes about them are destroyed", "Prevent care workers from documenting observations about them", "View only the care notes written in the last 30 days"], correctIndex: 0, explanation: "Under the Data Protection Act 2018 and UK GDPR, individuals have the right to access personal data held about them — including care notes. Care workers should write with this in mind: factual, objective, professional, and free from personal opinions." },
      { question: "If you notice a factual error in care notes you have written, you should:", options: ["Use correction fluid to amend it", "Write over the error in heavier ink", "Draw a single line through the error; write 'error'; sign, date, and time; write the correct information", "Delete the entry and rewrite from scratch"], correctIndex: 2, explanation: "The correct way to amend an error in care notes is the same as for a MAR chart: single line through the error, 'error' written, signed, dated, and timed. This preserves the original entry and maintains document integrity." },
    ],
  },

  {
    id: 90, // Incident reporting
    content: `## Incident Reporting

An incident is any unplanned event that has caused or could have caused harm to a person, staff member, or visitor. Reporting incidents enables learning, prevents recurrence, and is a regulatory requirement.

**Regulation 18 — CQC Notification of Incidents. Regulation 17 — Good Governance. RIDDOR (Reporting of Injuries, Diseases and Dangerous Occurrences Regulations 2013).**

Types of incidents in home care:
- Falls (including near misses)
- Medication errors
- Injuries (to service user or care worker)
- Safeguarding concerns
- Property damage
- Behavioural incidents
- Near misses — events that nearly caused harm but did not

All incidents and near misses must be reported through your organisation's incident reporting system.

What to include in an incident report:
- Date, time, and location
- Persons involved
- What happened (factual description of events)
- Immediate actions taken
- Witnesses
- Outcome (injuries, damage)
- Your signature and date

Serious incidents: certain incidents must be notified to CQC (Regulation 18), including deaths, serious injuries, and outbreaks of infection. Your manager coordinates this.`,
    workbook: `## Learner Workbook — Incident Reporting

**1.1** List FIVE types of incidents that should be reported.

1. __ 2. __ 3. __ 4. __ 5. __

**1.2** List SIX elements that must be included in an incident report.

1. __ 2. __ 3. __ 4. __ 5. __ 6. __

**Reflection**: Why are near-miss incidents just as important to report as incidents where harm occurred?

__________________________________________`,
    lessonQuestions: [
      { question: "A near miss (an event that nearly caused harm but did not) should be:", options: ["Not reported — no harm occurred", "Reported as soon as possible through the incident reporting system", "Only reported if witnessed by a manager", "Documented in personal notes but not formally reported"], correctIndex: 1, explanation: "Near misses reveal vulnerabilities in the system that, under slightly different circumstances, would have caused harm. Reporting near misses enables learning and preventive action — they are at least as important as reporting actual incidents." },
      { question: "Under Regulation 18, providers must notify CQC of:", options: ["All falls regardless of severity", "Certain specified serious incidents including deaths, serious injuries, and outbreaks of infection", "All medication errors", "Any incident involving police attendance"], correctIndex: 1, explanation: "Regulation 18 of the Health and Social Care Act 2008 (Regulated Activities) Regulations 2014 requires registered providers to notify CQC of specified serious incidents. Your manager coordinates this statutory notification — your role is to complete an accurate incident report." },
      { question: "The primary purpose of incident reporting is:", options: ["To apportion blame to the person responsible", "To enable learning, identify system failures, and prevent recurrence", "To create a legal document for insurance purposes", "To monitor individual care worker performance"], correctIndex: 1, explanation: "Good incident reporting has a learning and improvement purpose. The focus should be on system factors (what processes failed?) rather than individual blame. A blame-free reporting culture enables more complete reporting and better organisational learning." },
      { question: "RIDDOR (Reporting of Injuries, Diseases and Dangerous Occurrences Regulations 2013) requires employers to report to the HSE when:", options: ["Any care worker is injured", "A care worker sustains a specified serious injury or is absent from work for more than 7 days due to a workplace injury", "Any service user is injured", "Any incident is recorded"], correctIndex: 1, explanation: "RIDDOR requires employers to report specified serious injuries (e.g. fractures, loss of consciousness) and absences of more than 7 consecutive days due to workplace injury or illness. Your manager coordinates RIDDOR reporting — your role is to report the injury promptly." },
    ],
  },

  {
    id: 91, // Communication logs
    content: `## Communication Logs and Handovers

Effective communication between care workers, and with families and clinical teams, is essential for continuity of care. Poor handovers and incomplete communication logs are a significant cause of care failures.

**Regulation 17 — Good Governance. Care Act 2014 — integrated care. NICE — person-centred care.**

Types of care communication:
- **Daily care notes** (covered in previous lesson)
- **Handover notes**: information passed at shift changeover or between care workers; key concerns, changes, and tasks for the next visit
- **Telephone/verbal handover**: always followed up in writing; document who you spoke to, when, and what was said
- **Communication with clinical teams**: GP, district nurse, pharmacist — document all contacts, the reason, and the outcome
- **Communication with families**: with consent; document what was shared and with whom

Key principles:
- Verbal communication must always be confirmed in writing
- SBAR format (Situation, Background, Assessment, Recommendation) is useful for clinical escalation
- "If it's not written, it didn't happen" — document all significant communication`,
    workbook: `## Learner Workbook — Communication Logs

**1.1** You call the district nurse about a wound concern. What should you document?

__________________________________________
__________________________________________

**1.2** What is SBAR and when is it used?

__________________________________________
__________________________________________

**Reflection**: Why does the principle "if it's not written, it didn't happen" matter so much in care?

__________________________________________`,
    lessonQuestions: [
      { question: "After a telephone conversation with a GP about a service user's deteriorating condition, you should:", options: ["Trust your memory to recall the conversation later", "Document immediately: date, time, who you spoke to, what was discussed, and any agreed actions", "Only document if the GP changes the medication", "Ask the GP to send a written confirmation before documenting"], correctIndex: 1, explanation: "All significant verbal communications must be documented immediately. Include: date and time; who you spoke to; the reason for contact; what was said and agreed. This creates an accurate record and ensures information is available to all members of the care team." },
      { question: "SBAR (Situation, Background, Assessment, Recommendation) is most usefully applied when:", options: ["Writing routine daily care notes", "Escalating a clinical concern to a GP, nurse, or manager", "Completing a MAR chart", "Recording a handover between care workers"], correctIndex: 1, explanation: "SBAR is a structured communication tool particularly effective for clinical escalation — when you need to communicate a deteriorating or concerning situation clearly and efficiently to a clinician. S: what is happening now; B: relevant background; A: your assessment of the situation; R: what action you are recommending or requesting." },
      { question: "Information about a service user's care should be shared with their family:", options: ["Always — families have an automatic right to information", "With the service user's consent, and only information relevant to their care", "Never — care information is strictly confidential", "Only with a written request from the family"], correctIndex: 1, explanation: "Service users have a right to confidentiality. Information should be shared with family members only with the service user's consent, and only information relevant to their care. Document what was shared and with whom." },
      { question: "A handover note to the next care worker should include:", options: ["A summary of the person's entire care history", "Key changes since the last visit, any outstanding concerns, and specific tasks for the next visit", "Only information about medication", "Everything you observed during your entire relationship with the person"], correctIndex: 1, explanation: "Handover notes should be focused and relevant: what has changed, what is concerning, what needs to happen next. An effective handover enables seamless continuity without overwhelming the next worker with information they already know." },
    ],
  },

  {
    id: 92, // Confidentiality and GDPR
    content: `## Confidentiality and UK GDPR

Every person receiving care has a right to confidentiality. Information about them is personal data protected by the Data Protection Act 2018 and UK GDPR. Breaching confidentiality is a disciplinary, regulatory, and potentially criminal matter.

**Data Protection Act 2018. UK GDPR. Care Act 2014. CQC KLOE: W3.**

Key GDPR principles (applied to care records):
- **Lawfulness**: you must have a lawful basis for using personal data (usually care delivery — explicit consent or legitimate interest)
- **Purpose limitation**: only use data for the purpose it was collected
- **Data minimisation**: only collect what is needed
- **Accuracy**: keep records accurate and up to date
- **Storage limitation**: records are not kept longer than necessary
- **Security**: protect data from unauthorised access

What this means in practice:
- Never discuss a service user in a public place (elevator, supermarket, social media)
- Do not share personal data with family without consent
- Use secure digital platforms — never personal email or WhatsApp for care information
- Report data breaches immediately to your manager
- Service users can request copies of their care records (subject access request — respond within 1 month)

Exceptions: you may share information without consent when there is a genuine safeguarding risk or risk to life. Document any such disclosure and the reason for it.`,
    workbook: `## Learner Workbook — Confidentiality and GDPR

**1.1** List THREE key principles of UK GDPR that apply to care records.

1. __ 2. __ 3. __

**1.2** You overhear two care workers discussing a service user's personal details in the supermarket. What should you do?

__________________________________________
__________________________________________

**Reflection**: When is it permissible to share information about a service user without their explicit consent?

__________________________________________`,
    lessonQuestions: [
      { question: "Sharing information about a service user with their family member requires:", options: ["No special process — families always have a right to know", "The service user's consent, unless there is a genuine safeguarding or life risk", "Only the family member to verbally confirm their relationship", "A written request from the family"], correctIndex: 1, explanation: "Family members do not have an automatic right to access information about an adult service user. Information can only be shared with their consent, or without consent in specific circumstances (safeguarding, imminent risk to life). Always document sharing and the basis for it." },
      { question: "A data breach (unauthorised disclosure of personal data) must be reported to:", options: ["The ICO (Information Commissioner's Office) directly by the care worker", "Your manager immediately — they will assess whether ICO notification is required", "The service user's GP", "CQC only"], correctIndex: 1, explanation: "Data breaches must be reported to your manager immediately. Depending on the severity, the organisation must report to the ICO within 72 hours if the breach is likely to result in a risk to individuals' rights and freedoms. Individual care workers report to their manager — not directly to the ICO." },
      { question: "The 'purpose limitation' principle of UK GDPR means:", options: ["Care records can only be kept for a limited time", "Personal data collected for care delivery must not be used for other purposes (e.g. research, marketing)", "Only managers can access care records", "Care records must be minimised in length"], correctIndex: 1, explanation: "Purpose limitation requires that personal data is only used for the specific purpose for which it was collected. Care records collected to provide care must not be used for other purposes without additional legal basis — such as research, staff training materials, or marketing." },
      { question: "A service user makes a Subject Access Request (SAR) for copies of their care records. You must respond within:", options: ["3 days", "1 month", "3 months", "No time limit is specified"], correctIndex: 1, explanation: "UK GDPR requires that Subject Access Requests are responded to within 1 calendar month of receipt. In complex cases, this can be extended to 3 months with notification to the requester. Your manager will handle the SAR — your role is to ensure your records are complete and accurate." },
    ],
  },

  // ══ COURSE 49: Specialist Conditions ══════════════════════════════════════

  {
    id: 93, // Parkinson's
    content: `## Parkinson's Disease in Home Care

Parkinson's disease is a progressive neurological condition caused by loss of dopamine-producing cells. The classic triad of tremor, rigidity, and bradykinesia (slowness) significantly affects daily function. Medication timing is critical.

**NICE NG71 — Parkinson's Disease. Parkinson's UK.**

Key care considerations:
- **Medication timing is a patient safety priority**: even 30 minutes late can cause the person to 'freeze'. Never delay Parkinson's medication.
- **Dysphagia**: progressive swallowing difficulty — SALT assessment essential
- **Falls**: high risk due to balance problems, freezing, festinating gait (shuffling, accelerating steps)
- **Fatigue**: can be profound — work with energy peaks
- **Freezing episodes**: momentary inability to move. Strategies: visual cues on the floor (horizontal lines), auditory rhythms, metronome, counting; do not rush or push
- **Communication**: hypophonia (quiet voice), dysarthria — face-to-face communication; reduce background noise
- **Non-motor symptoms**: depression, anxiety, constipation, drooling, sleep disorder, cognitive changes (including Parkinson's dementia)`,
    workbook: `## Learner Workbook — Parkinson's Disease

**1.1** Why is medication timing a patient safety priority in Parkinson's disease?

__________________________________________

**1.2** A service user experiences a freezing episode when walking to the bathroom. What strategies might help?

__________________________________________
__________________________________________

**Reflection**: How can a care worker adapt their communication to support a person with Parkinson's who has a very quiet voice?

__________________________________________`,
    lessonQuestions: [
      { question: "The three primary motor symptoms of Parkinson's disease are:", options: ["Ataxia, spasticity, and hemiparesis", "Tremor, rigidity, and bradykinesia (slowness of movement)", "Chorea, dystonia, and myoclonus", "Weakness, pain, and fatigue"], correctIndex: 1, explanation: "The classic triad of Parkinson's disease is: resting tremor (often 'pill-rolling'), rigidity (muscular stiffness), and bradykinesia (slowing of movement, difficulty initiating and stopping movements). These are caused by dopamine depletion in the substantia nigra." },
      { question: "A service user with Parkinson's has a freezing episode in the hallway. The most helpful strategy is:", options: ["Hold their arm and pull them forward", "Tell them to relax and wait for it to pass", "Use a visual or auditory cue — ask them to step over an imaginary line or count a rhythm", "Call for a second care worker before doing anything"], correctIndex: 2, explanation: "Freezing — a sudden temporary inability to initiate or continue movement — is helped by external cues. Visual cues (lines on the floor, a carer's foot placed in front as a step to aim for), auditory cues (counting, a metronome, music), or tactile cues can break the freezing episode. Never push or pull." },
      { question: "Why must you never crush Parkinson's medication without pharmacist approval?", options: ["It makes the tablets taste unpleasant", "Some Parkinson's medications are modified-release formulations that must not be crushed — crushing changes the release profile and can cause toxicity or inadequate dosing", "It is against all MAR chart regulations", "Crushing is only a concern for injections"], correctIndex: 1, explanation: "Many Parkinson's medications (particularly levodopa/carbidopa combinations) are available in modified-release formulations. Crushing these tablets releases the entire dose at once rather than gradually, potentially causing toxicity (dyskinesia) or inadequate dosing. Always check with a pharmacist before crushing any Parkinson's medication." },
      { question: "Non-motor symptoms of Parkinson's disease include:", options: ["Only tremor and rigidity in advanced disease", "Depression, anxiety, constipation, drooling, sleep disorder, and cognitive changes", "High blood pressure and diabetes", "Only symptoms directly related to movement"], correctIndex: 1, explanation: "Parkinson's is a whole-body condition. Non-motor symptoms — depression, anxiety, autonomic dysfunction (constipation, urinary problems, drooling, sweating), sleep disorders, cognitive changes, and pain — are common and often as disabling as motor symptoms. Comprehensive care addresses both." },
    ],
  },

  {
    id: 94, // Stroke
    content: `## Stroke — Long-Term Support

Stroke causes a wide range of lasting impairments depending on which area of the brain is affected. Supporting recovery and maximising function requires patient, skilled, person-centred care.

**NICE CG68 — Stroke. Stroke Association.**

Key post-stroke care needs:
- **Hemiplegia/hemiparesis**: weakness or paralysis of one side. Transfer technique: dress affected side first; support the weaker side during transfers
- **Aphasia**: language difficulties — use short sentences; yes/no questions; picture boards; never complete sentences; give time
- **Dysphagia**: SALT-prescribed textures must be followed exactly
- **Fatigue**: profound post-stroke fatigue is neurological, not laziness; work within energy peaks
- **Depression**: affects approximately 33% of stroke survivors — monitor mood; report changes
- **Emotional lability**: involuntary laughing or crying not matching emotional state — normalise for families
- **Cognitive changes**: memory, planning, concentration — adapt care accordingly
- Reinforce the prescribed rehabilitation programme at every opportunity; enable independence`,
    workbook: `## Learner Workbook — Post-Stroke Support

**1.1** List TWO communication strategies for a service user with aphasia.

1. __ 2. __

**1.2** How does post-stroke fatigue differ from ordinary tiredness?

__________________________________________

**Reflection**: Why is enabling independence — even when it takes longer — central to post-stroke care?

__________________________________________`,
    lessonQuestions: [
      { question: "Aphasia following a stroke is best managed by:", options: ["Finishing the person's sentences to help them", "Short sentences, yes/no questions, picture boards, and giving plenty of time without interruption", "Referring all communication to a family member", "Speaking loudly and clearly at all times"], correctIndex: 1, explanation: "Aphasia requires adapted communication — short sentences, closed questions, visual supports, time, and patience. Never complete the person's sentences without invitation — this is disrespectful and may not accurately represent what they are trying to say." },
      { question: "Post-stroke depression affects approximately:", options: ["5% of stroke survivors", "33% of stroke survivors", "Over 80% of stroke survivors", "Only people with a history of depression"], correctIndex: 1, explanation: "Depression affects approximately 33% (one in three) of people who have had a stroke. It may present with classic low mood or with atypical features. It is important to monitor mood, report changes to your manager, and ensure appropriate mental health support is accessed." },
      { question: "Emotional lability (involuntary laughing or crying) after stroke is:", options: ["A sign of the person being manipulative", "A direct neurological consequence of brain damage — not deliberate or controllable", "A side effect of antidepressant medication", "A sign that the person needs psychiatric review"], correctIndex: 1, explanation: "Emotional lability is caused by damage to the neural circuits that regulate emotional expression. The person may cry when they feel happy or laugh at an inappropriate time — they cannot control these responses. Families need to understand this is neurological, not behavioural." },
      { question: "When dressing a person with right-sided hemiparesis after a stroke, you should:", options: ["Dress the left (unaffected) side first for ease", "Dress the right (affected) side first, then the unaffected side", "Always use adaptive clothing to avoid any dressing sequence", "Start with whatever item the person reaches for first"], correctIndex: 1, explanation: "When dressing a person with hemiparesis, dress the affected side first — this avoids uncomfortable stretching of an already compromised limb. When undressing, remove the unaffected side first." },
    ],
  },

  {
    id: 95, // Diabetes
    content: `## Diabetes — Ongoing Home Care

Diabetes management in home care involves medication monitoring, blood glucose awareness, foot care, and supporting the person to maintain as much independence as possible.

**NICE NG28 — Type 2 Diabetes. Diabetes UK.**

Daily care responsibilities:
- **Medication**: insulin must be stored in the fridge (opened insulin at room temperature for up to 28 days — follow manufacturer's instructions); sulphonylureas carry hypoglycaemia risk
- **Hypoglycaemia**: below 4.0 mmol/L; treat conscious person with 15–20 g fast-acting carbohydrate; call 999 if unconscious
- **Hyperglycaemia**: excessive thirst, frequent urination, fatigue, blurred vision; report to manager
- **Foot care**: daily visual inspection; lukewarm water; dry between toes; moisturise (not between toes); never cut nails — podiatry
- **Blood glucose monitoring**: document results; report out-of-range readings
- **Diet**: balanced diet; regular meals — especially important for people on insulin or sulphonylureas`,
    workbook: `## Learner Workbook — Diabetes Care

**1.1** Describe the immediate treatment for a conscious person with blood glucose of 2.9 mmol/L.

__________________________________________
__________________________________________

**1.2** Why should care workers never cut the toenails of a person with diabetes?

__________________________________________

**Reflection**: How does daily foot inspection by a care worker reduce the risk of amputation in diabetes?

__________________________________________`,
    lessonQuestions: [
      { question: "Opened insulin (in current use) should be stored at:", options: ["In the fridge at all times", "At room temperature for up to 28 days (check manufacturer's instructions)", "Frozen to extend shelf life", "Above 25°C to ensure it remains liquid"], correctIndex: 1, explanation: "Insulin pens/vials in current use can typically be stored at room temperature (below 25°C) for up to 28 days, depending on the type and manufacturer. Unopened insulin is stored in the fridge (2–8°C). Cold insulin injected straight from the fridge is painful — allowing it to come to room temperature is clinically appropriate." },
      { question: "During a home care visit, you observe a service user with diabetes has dark amber urine, is very thirsty, and seems more tired than usual. This suggests:", options: ["Hypoglycaemia — give glucose immediately", "Possible hyperglycaemia or dehydration — report to your manager for clinical review", "A UTI only", "A normal variation for their diabetes"], correctIndex: 1, explanation: "Excessive thirst, dark urine, and fatigue are signs of hyperglycaemia (high blood glucose) or dehydration. These require reporting to your manager so the GP can review glucose levels and management." },
      { question: "The most common cause of preventable amputation in people with diabetes is:", options: ["High blood glucose alone", "Undetected or poorly managed diabetic foot ulcers resulting from neuropathy and poor circulation", "High blood pressure", "Inadequate insulin therapy"], correctIndex: 1, explanation: "The combination of peripheral neuropathy (inability to feel damage), peripheral arterial disease (poor healing), and impaired immune function means small, undetected wounds can progress rapidly to serious ulcers and infection. Daily foot inspection and prompt reporting of any foot change is the most important preventive action." },
      { question: "A service user with diabetes is unconscious and you suspect severe hypoglycaemia. You should:", options: ["Give glucose gel from their emergency kit orally", "Call 999; place in recovery position; do not give anything by mouth; stay until help arrives", "Give their insulin as low blood glucose means they need more", "Call the GP for advice before doing anything"], correctIndex: 1, explanation: "An unconscious person cannot safely swallow. Call 999 immediately, place in the recovery position, and do not give anything by mouth. Glucagon injection (if available and trained) may be given. Do not give insulin — this would worsen hypoglycaemia." },
    ],
  },

  {
    id: 96, // COPD
    content: `## COPD in Home Care

Chronic Obstructive Pulmonary Disease (COPD) is a progressive lung condition causing breathlessness, chronic cough, and limited activity tolerance. It is common in older adults and is a leading cause of hospitalisation.

**NICE NG115 — COPD. British Thoracic Society.**

Key care considerations:
- **Inhaler technique**: critical for medication effectiveness; incorrect technique is the most common cause of poor control. Observe and encourage correct use; spacers improve delivery
- **Breathlessness**: pursed lip breathing (breathe in through nose, out slowly through pursed lips) reduces breathlessness; fan directed at the face reduces sensation of breathlessness
- **Energy conservation**: plan activities during periods of best breathing; prioritise; use rest breaks
- **Panic during breathlessness**: reassurance; calm voice; forward lean position (leaning on arms opens chest); pursed lip breathing
- **Sputum**: report changes in colour (clear to green/yellow indicates infection) or blood; report sudden worsening of breathlessness
- **Pulmonary rehabilitation**: encourage adherence to prescribed exercise programmes
- **Oxygen**: if prescribed, must be used as directed; no smoking near oxygen`,
    workbook: `## Learner Workbook — COPD

**1.1** A service user with COPD is very breathless during a care visit. List THREE immediate strategies to help.

1. __ 2. __ 3. __

**1.2** The service user's sputum has changed from clear to green and they feel worse. What should you do?

__________________________________________
__________________________________________

**Reflection**: How can energy conservation strategies help a person with COPD maintain independence?

__________________________________________`,
    lessonQuestions: [
      { question: "The most important technique to teach and reinforce for a person with COPD is:", options: ["Deep breathing and sighing", "Pursed lip breathing — breathe in through nose, out slowly through pursed lips", "Rapid shallow breaths to maximise oxygen intake", "Holding breath to build lung capacity"], correctIndex: 1, explanation: "Pursed lip breathing slows exhalation, which prevents airway collapse and helps exhale trapped air from over-inflated lungs. It is the most effective non-pharmacological breathing technique for COPD breathlessness and can be used during any activity." },
      { question: "A directed fan during severe breathlessness works by:", options: ["Increasing oxygen levels in the room", "Stimulating receptors in the face that reduce the sensation of breathlessness", "Cooling the person's temperature", "Improving posture during breathing"], correctIndex: 1, explanation: "A fan directed at the face stimulates cold receptors in the V2 distribution of the trigeminal nerve, which modulates dyspnoea (breathlessness) perception in the brain. This is an evidence-based non-pharmacological intervention for breathlessness." },
      { question: "A service user with COPD produces sputum that has changed from clear to green/yellow. This suggests:", options: ["Normal variation in COPD", "A possible chest infection requiring GP review — report to your manager", "The person needs more inhaler medication", "They have not been using their inhaler correctly"], correctIndex: 1, explanation: "A change in sputum colour from clear/white to yellow or green indicates bacterial infection — a common trigger for COPD exacerbations. This requires prompt GP review and possible antibiotic treatment. Report to your manager." },
      { question: "If a service user with prescribed home oxygen has family members who smoke in the house, you should:", options: ["Accept this as the family's right in their own home", "Immediately call the fire service", "Report this safety concern to your manager — smoking near oxygen is a serious fire and explosion risk", "Ask the family to only smoke outside when you are not present"], correctIndex: 2, explanation: "Smoking near medical oxygen is a serious fire and explosion hazard. This must be reported to your manager as a safety concern. The family should be advised not to smoke in the home while oxygen is in use, and the oxygen supplier may need to be informed." },
    ],
  },

  {
    id: 97, // Heart failure
    content: `## Heart Failure in Home Care

Heart failure occurs when the heart cannot pump blood efficiently to meet the body's needs. Approximately 920,000 people in the UK have heart failure. It is a complex condition requiring careful monitoring in home care.

**NICE NG106 — Chronic Heart Failure. British Heart Foundation.**

Key care considerations:
- **Daily weight monitoring**: a weight gain of more than 2 kg in 24–48 hours (or per care plan) may indicate fluid retention and the need for diuretic adjustment — report promptly
- **Fluid restriction**: some people have prescribed fluid restrictions (commonly 1.5 litres/day) — monitor intake; document
- **Breathlessness**: report worsening breathlessness, particularly if worse lying flat (orthopnoea) — suggests worsening fluid on the lungs
- **Ankle oedema**: increasing ankle swelling indicates worsening fluid retention — report
- **Fatigue**: profound fatigue is a feature; plan activities accordingly
- **Medications**: ACE inhibitors, beta-blockers, diuretics, spironolactone — all require careful monitoring
- **Red flag symptoms requiring urgent action**: severe breathlessness at rest, pink frothy sputum, sudden weight gain, chest pain, signs of confusion`,
    workbook: `## Learner Workbook — Heart Failure

**1.1** Why is daily weight monitoring important for a person with heart failure?

__________________________________________

**1.2** During a visit, you notice a service user is much more breathless than usual and their ankles are very swollen. What should you do?

__________________________________________
__________________________________________

**Reflection**: How does a care worker's monitoring role prevent hospital admissions for people with heart failure?

__________________________________________`,
    lessonQuestions: [
      { question: "A service user with heart failure has gained 2.5 kg since their last weight check 48 hours ago. This should be:", options: ["Expected — weight fluctuates normally", "Monitored for a further 48 hours before reporting", "Reported to your manager immediately — this level of weight gain may indicate worsening fluid retention", "Treated by reducing their fluid intake that day"], correctIndex: 2, explanation: "A weight gain of 2 kg or more in 24–48 hours in a person with heart failure typically indicates fluid retention and possible decompensation. This triggers a clinical review and possible diuretic adjustment. Report to your manager immediately — early intervention prevents hospitalisation." },
      { question: "Orthopnoea (breathlessness that is worse when lying flat) in a person with heart failure indicates:", options: ["The person needs a more comfortable mattress", "Worsening pulmonary oedema (fluid on the lungs) — report urgently", "Normal variation — they may need a different sleeping position", "A side effect of their diuretic medication"], correctIndex: 1, explanation: "Orthopnoea is caused by fluid redistribution to the lungs when the person lies flat, increasing the work of breathing. Worsening orthopnoea indicates decompensating heart failure with increasing pulmonary oedema — a clinical red flag requiring urgent reporting." },
      { question: "Pink frothy sputum in a person with heart failure is a sign of:", options: ["A chest infection requiring antibiotics", "Acute pulmonary oedema — a life-threatening emergency requiring immediate 999 call", "Normal secretions from increased humidity", "COPD rather than heart failure"], correctIndex: 1, explanation: "Pink frothy sputum indicates severe acute pulmonary oedema — fluid in the alveoli mixing with air. This is a life-threatening emergency. Call 999 immediately." },
      { question: "Why might a person with heart failure have a prescribed fluid restriction?", options: ["To reduce blood pressure", "To prevent excess fluid accumulating in the body — including the lungs and legs", "To improve appetite", "To reduce the need for diuretic medication"], correctIndex: 1, explanation: "In heart failure, the weakened heart has difficulty handling fluid loads. Excess fluid accumulates in the lungs (causing breathlessness), legs (causing oedema), and abdomen. Fluid restriction limits the amount of fluid the body has to manage, reducing the burden on the heart." },
    ],
  },

  {
    id: 98, // Learning disabilities
    content: `## Learning Disabilities in Home Care

A learning disability is a significantly reduced ability to understand new or complex information and to learn new skills, combined with reduced ability to cope independently. It is present from childhood.

**CQC KLOE: E3, R1. Equality Act 2010. Mental Capacity Act 2005. NHS Long Term Plan — LD commitments.**

Key care principles:
- **Never assume**: learning disabilities vary widely in severity and nature — always assess the individual
- **Communication adaptations**: plain language; visual supports and symbols; Makaton; objects of reference; allow processing time; check understanding with open questions
- **Annual health checks**: all adults with a learning disability (aged 14+) are entitled to an annual health check with their GP — support attendance; flag concerns
- **Diagnostic overshadowing**: the dangerous tendency to attribute all symptoms to the learning disability — physical health problems are frequently missed in this way. New symptoms should be investigated, not assumed to be related to the learning disability
- **Reasonable adjustments**: the Equality Act 2010 requires all services to make reasonable adjustments for people with disabilities
- **Person-centred care**: the person is the expert in their own life; involve them in all decisions at every level of support need`,
    workbook: `## Learner Workbook — Learning Disabilities

**1.1** What is "diagnostic overshadowing" and why is it dangerous?

__________________________________________
__________________________________________

**1.2** List THREE communication adaptations for supporting a person with a learning disability.

1. __ 2. __ 3. __

**Reflection**: How does a person-centred approach ensure people with learning disabilities retain their rights and autonomy?

__________________________________________`,
    lessonQuestions: [
      { question: "Diagnostic overshadowing in learning disability care refers to:", options: ["Diagnosing a learning disability where none exists", "Attributing all symptoms or behaviour changes to the learning disability — causing physical health conditions to be missed", "Over-medication of people with learning disabilities", "Providing excessive support that reduces independence"], correctIndex: 1, explanation: "Diagnostic overshadowing is the dangerous tendency to attribute all symptoms (pain, behaviour change, deterioration) to a person's learning disability without investigating physical causes. Physical health problems are significantly under-diagnosed in people with learning disabilities because of this bias." },
      { question: "Adults with a learning disability are entitled to which NHS service annually?", options: ["A free dental check", "An annual health check with their GP", "A free mental health assessment", "A home visit from a community nurse"], correctIndex: 1, explanation: "All adults aged 14 and over with a learning disability registered with a GP are entitled to a free annual health check. These checks identify unmet health needs and are associated with significantly improved health outcomes. Care workers should support attendance and flag any health concerns in advance." },
      { question: "When checking understanding with a person with a learning disability after explaining something, you should:", options: ["Ask 'do you understand?' and accept a yes/no answer", "Use open questions ('can you tell me what that means for you?') to check genuine understanding", "Assume they have understood if they do not raise questions", "Complete a written test"], correctIndex: 1, explanation: "Asking 'do you understand?' typically elicits a 'yes' from people who want to please — regardless of actual comprehension. Open questions ('What does that mean for you?', 'Can you show me how you would do that?') reveal genuine understanding." },
      { question: "The Equality Act 2010 requires service providers to make 'reasonable adjustments' for people with disabilities. In a care context, this means:", options: ["Providing identical services to everyone", "Adapting communication, care planning, and service delivery to meet the individual needs of people with disabilities", "Only making adjustments if the person requests them", "Providing separate, specialist services only"], correctIndex: 1, explanation: "Reasonable adjustments are proactive changes to remove barriers — not just reactive responses to requests. In care settings, this includes adapted communication (Easy Read materials, Makaton), additional time, modified environments, and person-centred care planning that genuinely reflects the person's needs and preferences." },
    ],
  },

  {
    id: 99, // Autism awareness
    content: `## Autism in Home Care

Autism Spectrum Condition (ASC) is a lifelong neurodevelopmental condition characterised by differences in social communication, sensory processing, and pattern of interests and behaviours. The person is the expert in their own autism.

**Autism Act 2009. Equality Act 2010. NICE NG148 — Autism (Adults). CQC KLOE: E3, R1.**

Key care principles:
- **Routine and predictability**: changes to routine cause genuine anxiety. Always prepare in advance; give notice of any changes; be consistent
- **Sensory sensitivities**: particular textures, sounds, smells, lights, or temperatures can be intensely distressing — know the individual's sensory profile
- **Literal communication**: avoid idioms, sarcasm, ambiguity; be direct and clear
- **Processing time**: many autistic people need more time to process what has been said — allow this without pressure
- **Meltdowns and shutdowns**: both are responses to overwhelm. Meltdown: outward distress behaviour. Shutdown: withdrawal, becoming non-verbal. Both require: reduce stimulation; provide calm quiet space; do not demand engagement
- **Special interests**: connecting with the person's passions and interests is valuable and therapeutic
- **Asking the person**: every autistic person is different — ask what works for them and document it`,
    workbook: `## Learner Workbook — Autism

**1.1** What is the difference between a meltdown and a shutdown?

Meltdown: __________________________________________
Shutdown: __________________________________________

**1.2** You are about to start supporting a new service user with autism who has a very structured routine. Their previous care worker always arrived at 9am exactly. Your shift means you will arrive at 9:15am. How would you manage this?

__________________________________________
__________________________________________

**Reflection**: Why is it important to ask the autistic person themselves what works for them rather than applying general rules?

__________________________________________`,
    lessonQuestions: [
      { question: "The most important principle when changing a routine for an autistic service user is:", options: ["Change it without notice to help them become more flexible", "Give advance warning as far as possible and explain the change clearly and simply", "Changes to routine do not affect autistic people significantly", "Only change routine if medically necessary"], correctIndex: 1, explanation: "Predictability and routine are central to the wellbeing of many autistic people. Changes — even seemingly minor ones — can cause significant anxiety. Advance notice, clear explanation, and a consistent response to the transition significantly reduces distress." },
      { question: "A care worker supporting a person with autism should:", options: ["Assume all autistic people have the same needs", "Ask the person themselves what communication and care approaches work for them and document this", "Focus solely on the clinical care tasks", "Avoid discussing the autism unless the person raises it"], correctIndex: 1, explanation: "Every autistic person is different — autism is a spectrum in the truest sense. The person themselves is the primary expert in what works for them. Asking, listening, and documenting individual preferences enables genuinely person-centred care." },
      { question: "Sensory sensitivities in autism may mean that a person finds certain textures, sounds, or smells:", options: ["Mildly unpleasant — the same as most people", "Intensely distressing — causing real physiological responses", "Only distressing in clinical environments", "Unpleasant only if they are in a 'bad mood'"], correctIndex: 1, explanation: "Sensory sensitivities in autism are neurological — not a choice or an overreaction. Certain sensory inputs can trigger genuine, intense distress. Knowing a person's sensory profile (documented in their care plan) enables care workers to avoid triggers and adapt the care environment accordingly." },
      { question: "A shutdown in autism is characterised by:", options: ["Outward distress behaviour including shouting and physical agitation", "Withdrawal, becoming non-verbal or uncommunicative — a response to overwhelm", "A medical emergency requiring immediate intervention", "Deliberate non-compliance with care"], correctIndex: 1, explanation: "A shutdown is a response to sensory or cognitive overwhelm where the person withdraws inward — becoming non-verbal, appearing unresponsive, or shutting down communication. It is not deliberate. The correct response is to reduce stimulation, provide a calm and quiet space, and avoid demanding engagement." },
    ],
  },

  // ══ COURSE 50: Professional Skills ════════════════════════════════════════

  {
    id: 100, // Time management
    content: `## Time Management in Home Care

Effective time management enables you to provide quality care within each visit, complete all required tasks, and maintain your own wellbeing. Poor time management leads to rushed care, corners being cut, and increased stress.

**Care Act 2014 — quality care. HSE — work-related stress.**

Principles for home care time management:
- **Prioritise essential tasks**: identify what must be done in this visit vs what can wait
- **Plan the visit**: know the schedule before you arrive; read care notes in advance
- **Communicate**: if a visit is overrunning, contact your manager — never rush care to compensate
- **Flexible routine**: person-centred care means adapting to the individual's pace, not imposing your schedule
- **Documentation**: write notes promptly after each visit; do not allow a backlog
- **Travel time**: allow realistic travel time; report if schedules are unmanageable

What to do when time pressure conflicts with care quality:
- Never rush personal care or medication
- Contact your manager if you cannot complete care safely within the allocated time
- Do not omit tasks without documentation and manager notification
- Advocate for the person's right to adequate care time`,
    workbook: `## Learner Workbook — Time Management

**1.1** A visit is running over time and you will be late for the next service user. What should you do?

__________________________________________
__________________________________________

**1.2** List THREE strategies for managing time effectively across a day of home care visits.

1. __ 2. __ 3. __

**Reflection**: How does rushing personal care affect both the quality and the dignity of the care experience?

__________________________________________`,
    lessonQuestions: [
      { question: "If an allocated visit time is consistently insufficient to provide safe, quality care, you should:", options: ["Rush the care to stay on schedule", "Complete care to the best of your ability and say nothing", "Document concerns and report to your manager — this is an advocacy and safety responsibility", "Cancel some tasks without documenting"], correctIndex: 2, explanation: "If visit times are systematically insufficient, this must be reported to your manager. Inadequate time for care affects quality, safety, and dignity. You have a responsibility to advocate for the people you support. Document which tasks were not completed and why." },
      { question: "When a visit is overrunning and you are late for the next service user, you should:", options: ["Rush the current visit to make up time", "Omit documentation to save time", "Contact your manager to inform them and agree on the best approach", "Skip the next visit entirely"], correctIndex: 2, explanation: "Always contact your manager when visits overrun significantly. They can inform the next service user, assess whether tasks can be rescheduled, and help you manage your schedule safely. Never rush care, omit documentation, or skip visits without communication." },
      { question: "Person-centred time management in home care means:", options: ["Completing all tasks as quickly as possible so the person has more time to themselves", "Adapting to the individual's pace and needs rather than imposing a rigid schedule", "Spending as much time as possible at each visit", "Only completing the tasks listed in the care plan and nothing else"], correctIndex: 1, explanation: "Person-centred care adapts to the individual — their pace, preferences, energy levels, and mood on that day. Imposing a rigid schedule that ignores the person's needs undermines the personhood of the person and compromises care quality." },
      { question: "Completing documentation as a backlog at the end of the day (rather than promptly after each visit) is problematic because:", options: ["It is technically not allowed", "Memory fades, details blur between visits, and errors and omissions increase", "It is not time-efficient", "Managers cannot read it at the end of the day"], correctIndex: 1, explanation: "Prompt documentation while memory is fresh ensures accuracy. Leaving documentation to the end of the day means recalling six or more visits — with increasing risk of confusion between individuals, missed details, and errors that may have clinical significance." },
    ],
  },

  {
    id: 101, // Lone-working safety (Professional Skills course)
    content: `## Lone-Working Safety — Professional Skills

Home care workers enter private residences alone. This creates unique safety risks that must be managed through employer policy, personal awareness, and professional judgement.

**Health and Safety at Work Act 1974. Management of Health and Safety at Work Regulations 1999.**

Your employer must provide: a lone working policy; a check-in/check-out system; training on risk assessment and de-escalation; personal safety devices or apps where needed; a point of contact at all times.

Your responsibilities: follow the lone working policy; use check-in/check-out systems; report risks before they become incidents; trust your instincts; never put yourself in danger to complete a care task.

Managing risk in the home:
- Note exits on arrival; check for hazards
- Trust your instincts — if something feels unsafe, leave and contact your manager
- If a service user or family member becomes threatening: stay calm; de-escalate; create distance; leave if necessary
- After any threatening incident, report immediately`,
    workbook: `## Learner Workbook — Lone-Working Safety

**1.1** What are THREE things your employer must provide to manage lone working risk?

1. __ 2. __ 3. __

**1.2** You arrive for a visit and there is an unknown person present who makes you feel unsafe. What do you do?

__________________________________________
__________________________________________

**Reflection**: Why do care workers sometimes hesitate to report feeling unsafe, and what can be done to change this?

__________________________________________`,
    lessonQuestions: [
      { question: "A check-in/check-out lone working system ensures:", options: ["The care worker's travel time is monitored for efficiency", "The employer knows where the worker is at all times and can respond quickly if contact is lost", "Mileage is accurately recorded", "All conversations with service users are recorded"], correctIndex: 1, explanation: "Check-in/check-out systems are a safety mechanism — they ensure the employer knows where each lone worker is and can trigger an emergency response if the worker fails to check out as expected. They are not primarily productivity monitoring tools." },
      { question: "You enter a service user's home and find the service user's adult son who is visibly intoxicated and appears aggressive. You should:", options: ["Continue with the care visit quickly before the situation escalates", "Stay calm; do not provoke; leave if you feel unsafe; contact your manager immediately", "Ask the son to leave the property", "Call the police without first leaving the property"], correctIndex: 1, explanation: "Your safety comes before care delivery. If you feel physically unsafe, leave the property immediately. Do not attempt to manage an aggressive intoxicated person alone. Contact your manager immediately to agree next steps — which may include police involvement if appropriate." },
      { question: "The most important personal safety principle for a lone home care worker is:", options: ["Always complete the visit regardless of safety concerns", "Trust your instincts — if something feels wrong, prioritise your safety", "Never contact your manager during a visit to avoid appearing incompetent", "Accept risk as an inherent part of care work"], correctIndex: 1, explanation: "Instinct is a powerful safety tool. The discomfort response is the result of unconscious processing of environmental cues. If something feels wrong, it may well be wrong. Your safety is paramount — you cannot provide care if you are harmed." },
      { question: "After experiencing a threatening or aggressive incident during a home visit, you should:", options: ["Move on to the next visit and report at the end of the day", "Report immediately to your manager, complete an incident report, and access support if needed", "Not report unless you were physically injured", "Only report if the police were called"], correctIndex: 1, explanation: "All threatening or aggressive incidents must be reported immediately — regardless of whether physical harm occurred. Your manager needs to know; an incident report must be completed; and debriefing/support should be offered. This also informs risk assessment for future visits." },
    ],
  },

  {
    id: 102, // Professional boundaries (Professional Skills)
    content: `## Professional Boundaries

Professional boundaries define the appropriate limits of the relationship between a care worker and the people they support. They protect both parties.

**CQC KLOE: W3, C1. Code of Conduct for Healthcare Support Workers.**

Examples of boundary crossings:
- Sharing your personal phone number or social media with service users
- Accepting gifts of significant value (follow your organisation's gifts policy)
- Borrowing money from service users
- Forming romantic or sexual relationships with service users or their families
- Providing care outside your employment agreement
- Sharing information about other service users
- Discussing personal problems at length with service users

Dual relationships (where the person is both a service user and a friend or acquaintance) are complex and must be disclosed to your manager.

Maintaining boundaries does not mean being cold — you can be warm, genuinely caring, and professional simultaneously. Boundaries protect the therapeutic relationship, not constrain it.`,
    workbook: `## Learner Workbook — Professional Boundaries

**1.1** List FOUR examples of professional boundary violations in home care.

1. __ 2. __ 3. __ 4. __

**1.2** A service user you have known for two years gives you a £100 note as a birthday present. What do you do?

__________________________________________
__________________________________________

**Reflection**: Why do professional boundaries protect the service user as well as the care worker?

__________________________________________`,
    lessonQuestions: [
      { question: "Accepting a gift from a service user:", options: ["Is always acceptable as a mark of their appreciation", "Should follow your organisation's gifts and gratuities policy — significant amounts must be declined and reported", "Is acceptable if it is a birthday or Christmas gift", "Is a personal choice that does not need to be reported"], correctIndex: 1, explanation: "All gifts should be handled according to your organisation's policy. Small tokens (a piece of cake, a thank-you card) may be acceptable. Cash or items of significant value should be declined politely, and the offer should be reported to your manager to ensure transparency." },
      { question: "Giving a service user your personal mobile phone number is problematic because:", options: ["It may increase your phone bill", "It blurs the boundary between your professional and personal life and may lead to dependency or exploitation", "It is against all care regulations", "It is only a concern if the service user has dementia"], correctIndex: 1, explanation: "Providing personal contact details creates a dual role — simultaneously professional carer and personal contact. This risks exploitation (being called at all hours), inappropriate dependency, and compromise of your personal privacy. Use only your employer's contact channels." },
      { question: "You have a friend who you subsequently discover is also a service user of your organisation. You should:", options: ["Provide their care as normal without mentioning it", "Disclose the dual relationship to your manager so it can be managed appropriately", "Refuse to provide care to them", "End the friendship to maintain professional boundaries"], correctIndex: 1, explanation: "Dual relationships must be disclosed to your manager — they can then make an informed decision about whether you should provide care to this person, and ensure appropriate supervision and monitoring is in place. Disclosure protects both you and the service user." },
      { question: "Professional boundaries mean:", options: ["You cannot be genuinely warm or caring with service users", "Clear limits on the scope and nature of the care relationship — protecting both parties without preventing genuine care", "Keeping a clinical distance at all times", "Only communicating during scheduled care tasks"], correctIndex: 1, explanation: "Professional boundaries are compatible with warmth, genuine interest, and compassionate care. They define the limits of the relationship — what is appropriate — not its emotional temperature. You can be fully engaged, caring, and present while maintaining professional boundaries." },
    ],
  },

  {
    id: 103, // Managing challenging conversations
    content: `## Managing Challenging Conversations

Care workers regularly face difficult conversations — communicating bad news, addressing conflict, raising concerns, or supporting people through distressing situations. Skills in these conversations significantly improve care quality.

**CQC KLOE: C1, W3.**

Types of challenging conversations:
- Raising a concern with a service user or family member
- Communicating bad news
- Managing complaints
- Addressing non-adherence to care plans
- Conversations about deterioration or end of life

Key skills:
- **Preparation**: know what you need to say; think about the timing and environment
- **SOLER** (skilled body language): Squarely face; Open posture; Lean slightly forward; Eye contact; Relax
- **Empathy**: acknowledge the other person's perspective before your own
- **Clarity**: say what you mean; avoid vague or euphemistic language
- **Active listening**: hear their response without interrupting
- **Escalation**: know when to involve your manager — you do not have to manage everything alone`,
    workbook: `## Learner Workbook — Challenging Conversations

**1.1** A service user's family member is very angry about a perceived change in the quality of care. Describe how you would manage this conversation.

__________________________________________
__________________________________________
__________________________________________

**1.2** When should you involve your manager in a challenging conversation?

__________________________________________
__________________________________________

**Reflection**: How does your own emotional state affect your ability to manage challenging conversations professionally?

__________________________________________`,
    lessonQuestions: [
      { question: "When a family member is expressing strong anger about care, the most effective first response is:", options: ["Defend yourself and your practice", "Acknowledge their concern and feelings before explaining your perspective", "Refer them immediately to your manager without engaging", "Leave the conversation to avoid conflict"], correctIndex: 1, explanation: "Acknowledgement — 'I can hear how concerned you are about your mother's care, and I want to understand what has happened' — reduces defensiveness and creates space for productive conversation. Defending immediately increases conflict. Acknowledgement is not the same as agreement." },
      { question: "SOLER body language in challenging conversations includes:", options: ["Sitting sideways, open posture, leaning back, avoiding eye contact, relaxed", "Sitting squarely facing, open posture, leaning slightly forward, comfortable eye contact, relaxed", "Standing, crossed arms, direct eye contact, formal", "Sitting at a desk with notes between you"], correctIndex: 1, explanation: "SOLER (Squarely, Open, Lean, Eye contact, Relax) describes the body language of skilled listening — it communicates attentiveness, warmth, and openness. This physical orientation significantly affects how the other person experiences the conversation." },
      { question: "When should you involve your manager in a challenging conversation?", options: ["Never — managing conversations is part of the care worker role", "When it involves a complaint, a safeguarding concern, or is beyond your scope to resolve", "Only when the conversation has already gone wrong", "Always — no challenging conversations should happen without manager presence"], correctIndex: 1, explanation: "Care workers should be skilled in routine challenging conversations (concern raising, non-adherence, distress). However, formal complaints, safeguarding concerns, significant conflict, or conversations beyond your scope should involve your manager. Knowing the limits of your role is professional competence." },
      { question: "Euphemistic language (e.g. 'passed on' instead of 'died') in conversations about death:", options: ["Is always more respectful and compassionate", "May cause confusion — clear, kind language (using the person's own preferred terms) is often better", "Is required in care settings to protect vulnerable people", "Is only appropriate with family, not with the dying person"], correctIndex: 1, explanation: "Euphemisms can cause genuine confusion (particularly in dementia) and can feel like avoidance to the person or family. Clear, compassionate language — using the person's own preferred terms and being direct without being blunt — is generally more helpful." },
    ],
  },

  {
    id: 104, // Stress management and resilience
    content: `## Stress Management and Resilience

Care work is inherently emotionally and physically demanding. Building resilience — the capacity to adapt positively to adversity — enables care workers to sustain compassionate practice and protect their own wellbeing.

**HSE — Work-related stress. NICE PH22 — Wellbeing at work. CQC KLOE: W3 (culture of support).**

Signs of work-related stress: feeling overwhelmed; sleep disturbance; irritability; increased errors; social withdrawal; physical symptoms (headaches, fatigue); compassion fatigue.

Strategies for resilience:
- **Reflective practice**: regular structured reflection on challenging experiences — what happened, what you felt, what you learned
- **Supervision**: use professional supervision to discuss difficult cases and emotions safely
- **Peer support**: normalise talking to colleagues about the emotional demands of the work
- **Work-life boundaries**: protect time outside work; avoid excessive overtime
- **Physical self-care**: sleep, exercise, nutrition
- **Seek help early**: contact your GP, OH team, or EAP (Employee Assistance Programme) when you notice signs

Your employer has a duty of care to you:
- Reasonable workloads
- Access to supervision and support
- EAP or counselling access
- Absence policies that support recovery rather than punish illness`,
    workbook: `## Learner Workbook — Stress and Resilience

**1.1** List FOUR signs that a care worker may be experiencing work-related stress.

1. __ 2. __ 3. __ 4. __

**1.2** What is an Employee Assistance Programme (EAP) and what support does it typically provide?

__________________________________________
__________________________________________

**Reflection**: What does "resilience" mean to you in the context of your own care work, and what do you do to maintain it?

__________________________________________`,
    lessonQuestions: [
      { question: "Compassion fatigue in care workers is characterised by:", options: ["Increased motivation and enthusiasm", "Emotional detachment, reduced empathy, and physical exhaustion from sustained exposure to others' distress", "Strong emotional responses to every service user", "Only affecting workers in hospice settings"], correctIndex: 1, explanation: "Compassion fatigue develops gradually from sustained exposure to suffering and distress. Signs include emotional numbing, detachment, cynicism, reduced job satisfaction, and physical exhaustion. It is distinct from burnout (general work exhaustion) — it is specific to the emotional cost of empathic caregiving." },
      { question: "Professional supervision in care work is primarily for:", options: ["Performance management and monitoring productivity", "Providing a safe space to reflect on difficult cases, manage emotional responses, and develop practice", "Recording attendance and timekeeping", "Discussing pay and conditions"], correctIndex: 1, explanation: "Professional supervision is a structured, supportive process for reflecting on complex and emotionally demanding work. It enables care workers to process difficult experiences, receive guidance, and develop their practice — all within a confidential and supportive relationship." },
      { question: "Reflective practice involves:", options: ["Completing mandatory training only", "Structured thinking about experiences — what happened, how you felt, what you learned, what you would do differently", "Writing in a personal journal for your own benefit only", "Reviewing care records to check for errors"], correctIndex: 1, explanation: "Reflective practice (Gibbs, 1988; Schön, 1983) is a structured process of learning from experience — examining what happened, your emotional response, your analysis, and what you would do differently. It is a professional learning tool that develops competence and resilience." },
      { question: "An Employee Assistance Programme (EAP) typically provides:", options: ["Financial bonuses for care workers", "Confidential counselling, mental health support, and practical advice — free and independent of your employer", "Occupational health screening only", "Union representation in disciplinary proceedings"], correctIndex: 1, explanation: "An EAP offers free, confidential, 24/7 support — typically including telephone counselling, face-to-face counselling sessions, financial advice, legal advice, and mental health support. It is provided by an independent third party and is confidential from your employer." },
    ],
  },
];

// ─── COURSE FINAL QUIZZES (all 44 published courses) ──────────────────────────

const LEGACY_COURSE_QUIZZES: Array<{ courseId: number; passingScore: number; questions: QQ[] }> = [
  {
    courseId: 7,
    passingScore: 70,
    questions: [
      { questionText: "What does RACE stand for in a fire emergency?", options: ["Run, Alert, Call, Evacuate", "Rescue, Alarm, Contain, Extinguish/Evacuate", "React, Assess, Control, Escape", "Report, Act, Close, Exit"], correctAnswer: 1 },
      { questionText: "Which class of fire involves electrical equipment?", options: ["Class A", "Class B", "Class C", "Class E (electrical)"], correctAnswer: 3 },
      { questionText: "A CO2 extinguisher is best used on:", options: ["Wood and paper fires", "Cooking oil fires", "Electrical and flammable liquid fires", "Metal fires"], correctAnswer: 2 },
      { questionText: "When evacuating a building during a fire, you should:", options: ["Use the lift to speed up evacuation", "Stop to collect personal belongings", "Close doors behind you and use designated escape routes", "Wait for someone else to raise the alarm first"], correctAnswer: 2 },
      { questionText: "How often should fire drills typically take place in a care setting?", options: ["Once every 5 years", "Once a year at minimum", "Every 6 months", "Only when required by the fire service"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 8,
    passingScore: 70,
    questions: [
      { questionText: "Palliative care aims to:", options: ["Cure the underlying illness as quickly as possible", "Relieve pain and other distressing symptoms, and support quality of life for people with life-limiting illness and their families", "Provide life-prolonging treatment at all costs", "Focus exclusively on physical symptoms and exclude emotional needs"], correctAnswer: 1 },
      { questionText: "An Advance Decision to Refuse Treatment (ADRT) is:", options: ["A request for specific treatments to be given at end of life", "A document appointing a family member to make all healthcare decisions", "A legally binding decision made by a person with capacity, refusing a specific treatment in a future situation where they may lack capacity", "A care plan completed by the GP on behalf of the patient"], correctAnswer: 2 },
      { questionText: "Which of the following is a recognised sign that a person may be in the last hours or days of life?", options: ["Increased appetite and energy levels", "Mottling of the skin, cold extremities, changes in breathing pattern, and reduced consciousness", "Improved blood pressure and stronger pulse", "Increased interest in conversation and activity"], correctAnswer: 1 },
      { questionText: "When a person at end of life expresses distress about dying, you should:", options: ["Change the subject to avoid upsetting them further", "Tell them not to worry because everything will be fine", "Listen with compassion, acknowledge their feelings, and let your manager and the clinical team know", "Leave the room to give them privacy"], correctAnswer: 2 },
      { questionText: "Why is accurate documentation especially important at end of life?", options: ["It is only needed if the family request a copy", "It ensures the person's wishes, symptoms, and care are clearly communicated to all involved, supports continuity of care, and protects staff if decisions are questioned", "Documentation is less important at end of life as the focus is on comfort only", "It is only required by the coroner after death"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 9,
    passingScore: 70,
    questions: [
      { questionText: "The most effective single measure to prevent the spread of infection is:", options: ["Wearing gloves at all times", "Regular hand washing with soap and water", "Using antibacterial spray on surfaces", "Wearing a mask during all care tasks"], correctAnswer: 1 },
      { questionText: "The correct order for donning (putting on) PPE is:", options: ["Gloves, apron, mask, eye protection", "Apron, mask, eye protection, gloves", "Mask, gloves, apron, eye protection", "Eye protection, apron, gloves, mask"], correctAnswer: 1 },
      { questionText: "Standard precautions apply to:", options: ["All blood and body fluids regardless of diagnosis", "Only patients known to have infectious diseases", "Blood but not other body fluids", "Situations where infection is suspected only"], correctAnswer: 0 },
      { questionText: "A sharps injury should first be managed by:", options: ["Squeezing the wound to remove blood", "Encouraging bleeding, washing under running water, and reporting immediately", "Applying a tourniquet above the injury", "Ignoring minor punctures and continuing work"], correctAnswer: 1 },
      { questionText: "Chain of infection can be broken by:", options: ["Identifying the susceptible host only", "Cleaning and decontamination, hand hygiene, PPE, and safe disposal of waste", "Giving the service user antibiotics prophylactically", "Avoiding all contact with service users"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 10,
    passingScore: 70,
    questions: [
      { questionText: "Under the Health and Safety at Work Act 1974, employees have a duty to:", options: ["Report all incidents to the HSE directly", "Take reasonable care for their own and others' health and safety, and cooperate with their employer", "Refuse any task they consider hazardous", "Carry out risk assessments independently"], correctAnswer: 1 },
      { questionText: "A risk assessment involves:", options: ["Identifying hazards and the harm they could cause, who is at risk, and controls to reduce risk", "Completing an accident form after an incident", "Recording daily tasks in a care plan", "Carrying out physical checks on equipment monthly"], correctAnswer: 0 },
      { questionText: "COSHH stands for:", options: ["Control of Serious Health Hazards", "Control of Substances Hazardous to Health", "Care of Staff and Hazardous Handling", "Compliance with Safety, Health and Hygiene"], correctAnswer: 1 },
      { questionText: "A RIDDOR-reportable incident must be reported to the HSE within:", options: ["24 hours for all incidents", "10 days for specified injuries, 15 days for over-7-day absence", "7 days for all incidents", "28 days for all incidents"], correctAnswer: 1 },
      { questionText: "The purpose of a risk assessment is to:", options: ["Eliminate all risk in the workplace", "Identify risks and put proportionate controls in place to reduce risk to an acceptable level", "Decide whether a task should never be done", "Assign blame when an accident occurs"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 11,
    passingScore: 70,
    questions: [
      { questionText: "The six main categories of adult abuse are:", options: ["Physical, emotional, financial, sexual, institutional, discriminatory", "Physical, emotional, sexual, financial, neglect, self-neglect, organisational, discriminatory, domestic abuse, modern slavery — 10 categories under the Care Act", "Violence, neglect, financial, psychological, sexual, and cultural", "Assault, theft, coercion, manipulation, isolation, and abandonment"], correctAnswer: 1 },
      { questionText: "If you suspect a service user is being abused, your first action should be:", options: ["Investigate and gather evidence before reporting", "Confront the suspected abuser", "Report your concern to your designated safeguarding lead immediately", "Discuss it with colleagues to confirm your suspicions first"], correctAnswer: 2 },
      { questionText: "Making Safeguarding Personal means:", options: ["Conducting safeguarding without involving the service user to avoid distress", "Placing the person at the centre of safeguarding decisions and respecting their wishes", "Making the safeguarding process as quick as possible", "Prioritising family wishes over the service user's own views"], correctAnswer: 1 },
      { questionText: "The Safeguarding Adults Review (SAR) process is used to:", options: ["Prosecute care workers found to have caused harm", "Learn lessons when a person with care needs has died or been seriously harmed", "Review care plans annually for all service users", "Assess staffing levels in care homes"], correctAnswer: 1 },
      { questionText: "Modern slavery in a care context could include:", options: ["Service users choosing to stay at home rather than attend day centres", "Care workers being brought to the UK, having documents withheld, and being forced to work for little or no pay", "Employing care workers on zero-hours contracts", "Service users refusing care from agency staff"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 12,
    passingScore: 70,
    questions: [
      { questionText: "The six rights of medication administration are:", options: ["Right person, right drug, right dose, right time, right route, right documentation", "Right person, right drug, right dose, right time, right staff, right review", "Right consent, right drug, right dose, right route, right storage, right disposal", "Right person, right prescription, right amount, right time, right effect, right record"], correctAnswer: 0 },
      { questionText: "A medication error must be:", options: ["Handled internally without paperwork if no harm occurred", "Reported to your manager and documented as an incident, and the prescriber informed", "Kept confidential to protect the care worker involved", "Only reported if the service user complains of symptoms"], correctAnswer: 1 },
      { questionText: "Before administering any medication you must check:", options: ["That the medication looks the same as last time", "The MAR chart, that the prescription is valid, the person's identity, and obtain consent", "That sufficient stock is available", "That the GP was last contacted within 30 days"], correctAnswer: 1 },
      { questionText: "Controlled drugs in the community must be:", options: ["Stored in any locked cupboard", "Stored in a locked, non-portable controlled drug cabinet and recorded in a CD register", "Kept with the service user at all times for easy access", "Discarded after 28 days regardless of expiry date"], correctAnswer: 1 },
      { questionText: "Covert medication administration (hiding medicines in food) requires:", options: ["Agreement from the family only", "A capacity assessment, best interests decision, prescriber involvement, and full documentation", "Only the manager's verbal agreement", "It is never permissible under any circumstances"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 13,
    passingScore: 70,
    questions: [
      { questionText: "What are the six safeguarding principles set out in the Care Act 2014 statutory guidance?", options: ["Identify, Report, Record, Refer, Review, and Respond", "Empowerment, Prevention, Proportionality, Protection, Partnership, and Accountability", "Prevent, Protect, Pursue, Prosecute, Participate, and Review", "Safety, Dignity, Respect, Consent, Confidentiality, and Compliance"], correctAnswer: 1 },
      { questionText: "Which of the following are all recognised categories of adult abuse and neglect under the Care Act 2014?", options: ["Only physical abuse, financial abuse, and neglect in registered care homes", "Physical, domestic, sexual, psychological, financial or material, modern slavery, discriminatory, organisational, neglect and acts of omission, and self-neglect", "Physical and verbal abuse only, provided the person has made a formal complaint", "Any disagreement between a service user and their family about daily routines"], correctAnswer: 1 },
      { questionText: "What does 'Making Safeguarding Personal' mean in domiciliary care?", options: ["Asking the service user to investigate the concern themselves before staff report it", "Putting the adult at the centre of safeguarding decisions, focusing on their wishes, feelings, and desired outcomes rather than a tick-box process", "Keeping all safeguarding referrals confidential from the service user so they are not upset", "Following the same fixed safeguarding checklist regardless of what the person wants"], correctAnswer: 1 },
      { questionText: "If you suspect or witness abuse or neglect of a service user during a home care visit, what must you do?", options: ["Wait until the next staff meeting or supervision to mention it informally", "Ensure the person's immediate safety, record factual observations accurately, and report the concern immediately to the Registered Manager and/or the local authority safeguarding team (or call 999 in an emergency)", "Confront the suspected perpetrator directly before deciding whether to report", "Only report the concern if you have witnessed the abuse yourself with proof"], correctAnswer: 1 },
      { questionText: "When a service user discloses abuse or you notice signs of possible abuse, how should you handle questioning and evidence?", options: ["Question the person in detail to prove who is responsible and tidy the scene afterwards", "Listen calmly without asking leading questions, do not investigate the allegation yourself, and preserve any physical or written evidence for the safeguarding team or police", "Promise complete secrecy so the person feels safe telling you more", "Delete or rewrite any earlier care notes that look unclear before reporting"], correctAnswer: 1 },
      { questionText: "When should a care worker use the organisation's whistleblowing procedure (or report externally to the CQC or local authority)?", options: ["Only after leaving the organisation so there is no conflict at work", "When you suspect poor practice, abuse, neglect, or cover-up within the service — especially if raising the concern internally has not been acted upon or involves a manager", "Only if a service user's family asks you to contact the CQC on their behalf", "Never, because employment confidentiality overrides safeguarding concerns"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 14,
    passingScore: 70,
    questions: [
      { questionText: "The preferred priorities of care document records:", options: ["A person's GP's medical instructions for end of life", "A person's own expressed wishes and priorities for their care at end of life", "The legal next of kin for decision-making purposes", "The medical team's care plan for the terminal phase"], correctAnswer: 1 },
      { questionText: "The Gold Standards Framework is used to:", options: ["Rate the quality of hospices nationally", "Identify people in the last year of life and plan proactive, coordinated care", "Assess staff competencies in palliative care settings", "Set minimum standards for controlled drug prescribing"], correctAnswer: 1 },
      { questionText: "A DNACPR (Do Not Attempt Cardiopulmonary Resuscitation) form:", options: ["Means care is being withdrawn and the person will not be treated", "Is a clinical decision that CPR should not be attempted — all other care continues", "Must be signed by the next of kin to be valid", "Applies to all treatment decisions once signed"], correctAnswer: 1 },
      { questionText: "After a service user dies in their home, the care worker should:", options: ["Call 999 immediately in all circumstances", "Contact the family, your manager, and follow your organisation's deceased service user policy", "Leave the home immediately without recording anything", "Attempt resuscitation unless a valid DNACPR is in place"], correctAnswer: 1 },
      { questionText: "Palliative care aims to:", options: ["Hasten death to relieve suffering", "Improve the quality of life of people with life-limiting illness through symptom control and holistic support", "Replace curative treatment in all cases", "Focus only on physical pain management"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 15,
    passingScore: 70,
    questions: [
      { questionText: "Dementia is:", options: ["A normal part of ageing", "A syndrome of progressive cognitive decline caused by brain disease", "A mental health condition treatable with antidepressants", "Confined to memory loss only"], correctAnswer: 1 },
      { questionText: "The most common form of dementia is:", options: ["Vascular dementia", "Lewy body dementia", "Alzheimer's disease", "Frontotemporal dementia"], correctAnswer: 2 },
      { questionText: "Person-centred dementia care involves:", options: ["Focusing on the cognitive deficits and managing behaviours", "Knowing the person's life history, preferences, and relationships and building care around these", "Treating all people with dementia the same way", "Prioritising safety over the person's preferences in all cases"], correctAnswer: 1 },
      { questionText: "Behaviours that challenge in dementia are best understood as:", options: ["Deliberate manipulation by the person", "A communication of unmet needs, pain, or distress", "A symptom requiring immediate medication", "A result of poor care from family members"], correctAnswer: 1 },
      { questionText: "A life story/biography tool in dementia care helps by:", options: ["Providing legal identity documentation", "Enabling carers to know the person as an individual and tailor care to their preferences and history", "Assessing the stage of dementia progression", "Recording incidents for the CQC"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 16,
    passingScore: 70,
    questions: [
      { questionText: "Type 1 diabetes differs from Type 2 in that:", options: ["Type 1 is less serious", "Type 1 is an autoimmune condition requiring insulin; Type 2 is related to insulin resistance and may be managed with lifestyle and oral medication", "Type 2 only affects older people", "Type 1 can be cured with diet alone"], correctAnswer: 1 },
      { questionText: "Signs of hypoglycaemia (low blood sugar) include:", options: ["Thirst, frequent urination, and slow onset of symptoms", "Shaking, sweating, confusion, pallor, and rapid onset", "Flushed face, deep breathing, and fruity breath", "High energy and mood elevation"], correctAnswer: 1 },
      { questionText: "If a person with diabetes becomes hypoglycaemic and is conscious, you should:", options: ["Give them their insulin immediately", "Offer 15-20g of fast-acting glucose (e.g. glucose tablets, fruit juice) and call your manager", "Withhold food until their GP arrives", "Lay them flat and do not give anything by mouth"], correctAnswer: 1 },
      { questionText: "Foot care is particularly important in diabetes because:", options: ["Diabetics prefer not to walk long distances", "Peripheral neuropathy and poor circulation increase infection risk; minor injuries can become serious", "Diabetes affects the ankles specifically", "Foot care is a CQC requirement for all service users"], correctAnswer: 1 },
      { questionText: "When supporting a person with diabetes with meals, you should:", options: ["Avoid all carbohydrates as they raise blood sugar", "Follow their individual care plan and dietary advice from their dietitian or GP", "Ensure they eat three large meals per day regardless of preference", "Add extra sugar to improve taste, as diabetics need more energy"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 17,
    passingScore: 70,
    questions: [
      { questionText: "A tonic-clonic seizure is characterised by:", options: ["Staring spells and brief unresponsiveness only", "Loss of consciousness, stiffening (tonic phase) followed by rhythmic jerking (clonic phase)", "Sudden falls without loss of consciousness", "Repetitive automatic movements with preserved awareness"], correctAnswer: 1 },
      { questionText: "During a convulsive seizure you should:", options: ["Restrain the person to prevent injury", "Hold their tongue to prevent swallowing it", "Protect the head, time the seizure, remove hazards, and do not restrain", "Give water immediately when the seizure ends"], correctAnswer: 2 },
      { questionText: "You should call 999 during a seizure if:", options: ["It is the person's first known seizure, lasts over 5 minutes, or they do not recover", "The person has a known diagnosis of epilepsy", "The seizure involves any movement", "The person falls to the ground"], correctAnswer: 0 },
      { questionText: "A seizure diary is used to:", options: ["Record medication costs", "Track seizure frequency, duration, type, and triggers to help optimise treatment", "Provide evidence for insurance claims", "Monitor staff response times"], correctAnswer: 1 },
      { questionText: "The recovery position is used after a seizure because:", options: ["It prevents further seizures", "It maintains an open airway and allows fluids to drain, reducing the risk of aspiration", "It reduces pain from muscle contractions", "It is required by law after any seizure"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 18,
    passingScore: 70,
    questions: [
      { questionText: "An adult typically needs how much fluid per day to avoid dehydration?", options: ["500ml–1 litre", "1.5–2 litres", "3–4 litres", "Only as much as they feel thirsty for"], correctAnswer: 1 },
      { questionText: "Signs of dehydration in an older adult include:", options: ["Increased urine output and pink mucous membranes", "Concentrated dark urine, confusion, dry mouth, and dizziness", "Excessive appetite and weight gain", "Cold extremities and low heart rate"], correctAnswer: 1 },
      { questionText: "A MUST score assesses:", options: ["Dementia progression", "Malnutrition risk using BMI, unintentional weight loss, and acute disease effect", "Medication compliance", "Falls risk"], correctAnswer: 1 },
      { questionText: "When a service user refuses food, the care worker should:", options: ["Force feed to ensure nutrition", "Record the refusal, offer alternatives, and report to the manager if it is persistent", "Remove all food from the home to prevent waste", "Immediately refer to the GP without trying alternatives"], correctAnswer: 1 },
      { questionText: "Modified texture diets (e.g. IDDSI Level 4/5) are used for people who:", options: ["Prefer softer food for personal taste", "Have dysphagia — difficulty swallowing — where normal textures pose an aspiration risk", "Are following a weight management plan", "Have diabetes and need controlled carbohydrate intake"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 19,
    passingScore: 70,
    questions: [
      { questionText: "Falls in older adults are significant because:", options: ["They always indicate a serious underlying illness", "They are the leading cause of injury-related death and hospital admission in people over 65", "They are almost entirely preventable with sufficient supervision", "They are mainly caused by negligence of care staff"], correctAnswer: 1 },
      { questionText: "A post-fall protocol should include:", options: ["Moving the person immediately to prevent embarrassment", "Assess for injury before moving, call for help if injured, document the fall, and review the risk assessment", "Completing an incident form only if the person requests it", "Waiting 30 minutes before reporting to see if the person recovers unaided"], correctAnswer: 1 },
      { questionText: "Environmental factors that increase falls risk include:", options: ["Adequate lighting, non-slip flooring, and clear walkways", "Loose rugs, poor lighting, clutter, and slippery floors", "Presence of grab rails and hoists", "Regular exercise programmes"], correctAnswer: 1 },
      { questionText: "Which medication group is strongly associated with increased falls risk?", options: ["Antibiotics", "Psychotropic drugs (hypnotics, antidepressants, antipsychotics) and antihypertensives", "Vitamins and supplements", "Topical creams and ointments"], correctAnswer: 1 },
      { questionText: "A falls risk assessment should be reviewed:", options: ["Only annually as part of the care plan review", "After every fall and whenever the person's condition changes", "When the service user requests it", "Only when a new care worker takes over the case"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 20,
    passingScore: 70,
    questions: [
      { questionText: "A pressure ulcer is caused by:", options: ["Bacterial infection entering through the skin", "Prolonged pressure, shear, or friction that restricts blood flow to skin and tissue", "Allergic reaction to bedding materials", "Viral infection in immunocompromised individuals"], correctAnswer: 1 },
      { questionText: "A category 2 pressure ulcer presents as:", options: ["Non-blanchable redness of intact skin", "Partial thickness skin loss — a shallow open ulcer or intact or ruptured blister", "Full thickness skin loss with visible subcutaneous tissue", "Full thickness tissue loss with exposed bone, tendon or muscle"], correctAnswer: 1 },
      { questionText: "The SKIN bundle for pressure ulcer prevention stands for:", options: ["Safety, Kinaesthetics, Inspection, Nutrition", "Surface, Keep moving, Incontinence management, Nutrition and hydration", "Standard care, Keeping records, Infection control, Nursing assessment", "Skin inspection, Key turning, Intake of fluids, Nutritional supplements"], correctAnswer: 1 },
      { questionText: "Repositioning schedules for immobile service users should be:", options: ["Every 8 hours during the day only", "Based on individual risk assessment — typically every 2 hours or more frequently for high-risk individuals", "Only when the service user requests a position change", "Every 30 minutes for all service users with pressure areas"], correctAnswer: 1 },
      { questionText: "A new category 3 pressure ulcer in a care setting must be:", options: ["Treated with over-the-counter dressings without specialist involvement", "Reported as a serious incident and a wound care plan initiated with tissue viability nurse involvement", "Documented but does not require immediate escalation", "Referred only if it worsens to category 4"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 21,
    passingScore: 70,
    questions: [
      { questionText: "Continence care should be:", options: ["Standardised — all service users placed on a 2-hourly toileting schedule", "Individualised, based on the person's pattern, preferences, and an assessment by a continence specialist if needed", "Managed primarily through use of pads to avoid risk", "Only addressed when the service user raises it themselves"], correctAnswer: 1 },
      { questionText: "Promoting dignity in continence care means:", options: ["Completing personal care tasks as quickly as possible", "Ensuring privacy, using respectful language, and involving the person in decisions about their own care", "Using clinical terms at all times to maintain professionalism", "Leaving the person alone during care to preserve privacy"], correctAnswer: 1 },
      { questionText: "Catheter care in the community includes:", options: ["Changing the catheter bag weekly regardless of fill level", "Maintaining a closed drainage system, regular meatal hygiene, adequate hydration, and monitoring for CAUTI signs", "Clamping the catheter overnight to reduce urine output", "Applying antibiotic cream routinely to prevent infection"], correctAnswer: 1 },
      { questionText: "Signs of a urinary tract infection (UTI) in an older adult may include:", options: ["Always presenting with classic symptoms of burning and frequent urination", "Confusion, agitation, or behaviour change — often without classic UTI symptoms in older people", "High fever as the primary or only symptom", "Only detected by urine dipstick testing"], correctAnswer: 1 },
      { questionText: "When should a continence assessment be performed?", options: ["Only when the service user has been incontinent for over 3 months", "At the start of care and whenever continence changes, to identify the type and cause", "Annually as part of the care plan review only", "Only when requested by the GP"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 22,
    passingScore: 70,
    questions: [
      { questionText: "COPD (Chronic Obstructive Pulmonary Disease) is characterised by:", options: ["Reversible airway obstruction triggered by allergens", "Progressive, largely irreversible airflow limitation causing breathlessness, cough, and sputum production", "A bacterial infection of the lungs treatable with antibiotics", "Acute episodes of breathlessness with complete recovery between attacks"], correctAnswer: 1 },
      { questionText: "The target oxygen saturation range for most people with COPD is:", options: ["98–100% (same as the general population)", "88–92%, due to risk of hypercapnic respiratory failure with excessive oxygen", "94–96%, monitored continuously", "Below 85% as a normal finding in COPD"], correctAnswer: 1 },
      { questionText: "Pursed lip breathing helps people with COPD by:", options: ["Increasing oxygen intake rapidly", "Slowing exhalation, reducing air trapping, and relieving breathlessness", "Strengthening the diaphragm only", "Preventing coughing during exertion"], correctAnswer: 1 },
      { questionText: "A service user with asthma uses a reliever inhaler (blue). When should you encourage them to use it?", options: ["Daily at a fixed time regardless of symptoms", "When symptoms occur — wheeze, breathlessness, chest tightness, or cough", "Only if symptoms persist for over 30 minutes", "Before every meal to prevent post-meal breathlessness"], correctAnswer: 1 },
      { questionText: "You should call 999 for a person with a respiratory condition if:", options: ["They use their reliever inhaler twice in one day", "They are acutely breathless, cannot complete sentences, have blue lips, or their reliever is not helping", "Their oxygen saturation drops to 95%", "They cough productively in the morning"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 23,
    passingScore: 70,
    questions: [
      { questionText: "The Care Certificate was introduced to ensure:", options: ["All care workers have a nursing qualification", "New health and social care workers achieve a consistent baseline of knowledge, skills, and behaviours", "Care workers pass an annual government inspection", "Agency staff receive higher pay than permanent staff"], correctAnswer: 1 },
      { questionText: "The Care Certificate has how many standards?", options: ["10", "12", "15", "20"], correctAnswer: 2 },
      { questionText: "Your role as a care worker is governed by:", options: ["Your own personal values only", "Your job description, your organisation's policies, your code of conduct, and relevant legislation", "The instructions of service users' families", "Informal agreements with your manager"], correctAnswer: 1 },
      { questionText: "A code of conduct for health and social care workers requires you to:", options: ["Follow orders from any senior member of staff regardless of safety concerns", "Act in the best interests of service users, maintain confidentiality, and report concerns", "Complete only tasks listed in your original job description", "Avoid any personal interaction with service users"], correctAnswer: 1 },
      { questionText: "Understanding your own role and responsibility means:", options: ["Doing whatever is needed even if it is outside your competence", "Knowing the limits of your role and escalating tasks beyond your competence to an appropriate person", "Following instructions from service users rather than managers", "Working independently without reference to policies"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 24,
    passingScore: 70,
    questions: [
      { questionText: "A personal development plan (PDP) is used to:", options: ["Document incidents and complaints", "Identify training needs and set learning goals to support professional growth", "Record daily care tasks", "Apply for promotion"], correctAnswer: 1 },
      { questionText: "Reflective practice in care means:", options: ["Completing mandatory training only", "Thinking critically about your practice — what went well, what you would do differently, and what you have learned", "Writing in a personal diary for private use only", "Reviewing care records to check for errors"], correctAnswer: 1 },
      { questionText: "Supervision in health and social care is:", options: ["A performance management tool used only when there are problems", "A regular, supportive process to reflect on practice, identify learning needs, and receive guidance", "Only required for newly qualified staff", "The same as an appraisal or performance review"], correctAnswer: 1 },
      { questionText: "Continuing professional development (CPD) is important because:", options: ["It is required to maintain your pay grade", "It ensures your knowledge and skills remain current and you continue to provide safe, effective care", "It is only required for registered professionals", "It replaces the need for supervision"], correctAnswer: 1 },
      { questionText: "Your employer's responsibility regarding your development includes:", options: ["Providing all training you personally request without question", "Providing induction, regular supervision, appraisal, and access to training to keep your skills current", "Only providing training required by law", "Funding university qualifications for all staff"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 25,
    passingScore: 70,
    questions: [
      { questionText: "Duty of care means:", options: ["You must do everything a service user asks", "You have a legal and professional obligation to act in the best interests of service users and avoid harm", "You are responsible for outcomes beyond your control", "You must only follow written instructions"], correctAnswer: 1 },
      { questionText: "A conflict between a service user's right to make their own choices and duty of care should be managed by:", options: ["Always prioritising safety and overriding the service user's choice", "Respecting autonomous decisions by people with capacity, while assessing risk and escalating where serious harm is likely", "Refusing care until the person agrees with your assessment", "Reporting to the CQC immediately"], correctAnswer: 1 },
      { questionText: "Duty of candour means:", options: ["Sharing confidential information freely within the team", "Being open and honest with service users when something goes wrong, apologising, and explaining what happened", "Reporting all incidents to the police", "Documenting every decision you make"], correctAnswer: 1 },
      { questionText: "When a service user makes a decision you believe is unwise, you should:", options: ["Override their decision for their own good", "Ensure they have capacity, provide relevant information, record their decision, and respect it if they have capacity", "Immediately involve their family to change their mind", "Refuse to support the decision under any circumstances"], correctAnswer: 1 },
      { questionText: "A concern about a colleague's practice should be:", options: ["Ignored if you like the colleague personally", "Raised with your manager, following your organisation's whistleblowing policy if necessary", "Discussed only with other colleagues to gather opinions first", "Reported directly to the CQC as a first step"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 26,
    passingScore: 70,
    questions: [
      { questionText: "The Equality Act 2010 protects people from discrimination based on:", options: ["Age, disability, gender reassignment, marriage/civil partnership, pregnancy/maternity, race, religion/belief, sex, and sexual orientation", "Age, disability, race, and sex only", "Any characteristic the employer defines as protected", "Protected characteristics defined by individual local authorities"], correctAnswer: 0 },
      { questionText: "Direct discrimination means:", options: ["Treating someone less favourably because of a protected characteristic", "Applying a rule that disproportionately disadvantages a group", "Failing to make a reasonable adjustment for a disabled person", "Verbal abuse based on a protected characteristic"], correctAnswer: 0 },
      { questionText: "Person-centred care supports equality and diversity by:", options: ["Treating all service users identically to avoid claims of favouritism", "Recognising each person as an individual with unique needs, preferences, and background", "Following only the cultural practices that the care organisation endorses", "Avoiding discussion of religion or culture during care"], correctAnswer: 1 },
      { questionText: "An unconscious bias is:", options: ["A deliberate decision to treat someone unfairly", "An automatic association or preference that influences decisions without the person being aware of it", "A policy that inadvertently disadvantages a group", "A formal complaint about discriminatory treatment"], correctAnswer: 1 },
      { questionText: "When a service user requests care from a worker of a specific gender for personal care, you should:", options: ["Refuse as this is discriminatory", "Try to accommodate the request as far as possible, as it relates to dignity and cultural values", "Tell them this is not possible for scheduling reasons without exploring alternatives", "Document the request but take no action"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 27,
    passingScore: 70,
    questions: [
      { questionText: "Person-centred care is defined as:", options: ["Care that the professional believes is best for the service user", "Care that treats the person as an individual, involving them in planning and delivery, respecting their preferences and values", "Care that focuses on clinical outcomes above all else", "Care that is identical for all people with the same condition"], correctAnswer: 1 },
      { questionText: "When reviewing a care plan with a service user, you should:", options: ["Read it out and ask them to sign it", "Actively involve them in reviewing and updating it, ensuring it reflects their current wishes", "Complete it based on your observations without involving the person to avoid tiring them", "Ask the family to complete it on their behalf"], correctAnswer: 1 },
      { questionText: "Respecting a service user's cultural and spiritual needs means:", options: ["Only accommodating needs listed in the care plan", "Proactively asking about and supporting their cultural practices, dietary requirements, and religious observances", "Following your own cultural practices when unsure of the service user's preferences", "Referring all cultural needs to a specialist worker"], correctAnswer: 1 },
      { questionText: "Independence in care means:", options: ["Leaving the service user to manage alone", "Supporting the person to do as much for themselves as they are able and wish to, building on their strengths", "Reducing the number of care calls to encourage independence", "Only intervening when the person asks for help"], correctAnswer: 1 },
      { questionText: "A care plan should be:", options: ["Fixed at assessment and reviewed annually only", "A living document reviewed regularly and whenever the person's needs change", "Written by the care manager without input from the service user", "Generic, covering common needs rather than individual preferences"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 28,
    passingScore: 70,
    questions: [
      { questionText: "Active listening involves:", options: ["Waiting for your turn to speak", "Giving full attention, using open body language, reflecting back, and checking understanding", "Nodding continuously to show agreement", "Only responding when asked a direct question"], correctAnswer: 1 },
      { questionText: "Augmentative and alternative communication (AAC) is used when:", options: ["A service user speaks a different language", "A person has difficulty communicating verbally — using picture boards, communication apps, or signing", "Care notes need to be translated", "A care worker has poor spoken English"], correctAnswer: 1 },
      { questionText: "Confidentiality in communication means:", options: ["Never sharing any information about a service user with anyone", "Sharing personal information only with those who have a legitimate need to know, and with the person's consent where applicable", "Keeping all records in a locked cabinet at home", "Discussing service users only in team meetings"], correctAnswer: 1 },
      { questionText: "When communicating with a person with dementia, you should:", options: ["Use complex sentences to stimulate cognitive function", "Use short, simple sentences, speak slowly and clearly, use their preferred name, and allow time to respond", "Finish their sentences for them to speed up the conversation", "Avoid eye contact to reduce anxiety"], correctAnswer: 1 },
      { questionText: "An interpreter should be used when:", options: ["The service user has a slight accent", "A service user does not speak or understand English well enough for safe care communication", "A family member offers to translate for convenience", "The care worker prefers not to use non-verbal communication"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 29,
    passingScore: 70,
    questions: [
      { questionText: "Privacy in care means:", options: ["The service user's right to live alone without any care input", "The right of the person to have their personal information, body, and space respected", "Only closing the curtains during personal care tasks", "Refusing to share any information with the care team"], correctAnswer: 1 },
      { questionText: "Dignity in care includes:", options: ["Completing care tasks as efficiently as possible regardless of the person's preferences", "Treating each person with respect, maintaining their privacy, promoting their autonomy, and supporting their sense of worth", "Using technical language during care to maintain professionalism", "Ensuring the person always dresses in a way carers consider appropriate"], correctAnswer: 1 },
      { questionText: "Knocking before entering a service user's room demonstrates:", options: ["Legal compliance only", "Respect for the person's privacy and autonomy — their home is their private space", "A formal procedure required by the CQC", "That the care worker is uncertain whether the person is present"], correctAnswer: 1 },
      { questionText: "The 10 Point Dignity Challenge (Dignity in Care) includes which principle?", options: ["Care workers should minimise conversation to focus on physical tasks", "People should be treated as individuals and enabled to make their own choices", "Efficiency in care delivery should always take priority over dignity", "Service users should share rooms to reduce isolation"], correctAnswer: 1 },
      { questionText: "When providing personal care, you can support dignity by:", options: ["Inviting colleagues to assist without checking with the service user first", "Explaining what you are going to do, gaining consent, ensuring privacy, and covering the person as much as possible during care", "Completing the care task quickly to minimise embarrassment", "Using gloves at all times regardless of whether they are needed"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 30,
    passingScore: 70,
    questions: [
      { questionText: "A MUST (Malnutrition Universal Screening Tool) score of 2 or more indicates:", options: ["Low risk — rescreen in 1 month", "High risk — refer to dietitian and initiate care plan", "Medium risk — observe and document intake for 3 days", "Normal nutritional status — no action required"], correctAnswer: 1 },
      { questionText: "Dysphagia means:", options: ["Difficulty breathing when eating", "Difficulty swallowing", "Lack of appetite due to depression", "Discomfort from acid reflux"], correctAnswer: 1 },
      { questionText: "A fluid balance chart records:", options: ["The person's fluid preferences and mealtimes", "All fluid intake and urine output to identify fluid imbalances", "The type of drinks offered each day", "Only prescribed fluids given during a shift"], correctAnswer: 1 },
      { questionText: "Food fortification is used to:", options: ["Improve the flavour of hospital meals", "Increase the calorie and protein content of food without increasing volume — used when a person cannot eat large amounts", "Comply with dietary legislation for care homes", "Manage diabetes by reducing sugar content"], correctAnswer: 1 },
      { questionText: "If a service user consistently refuses food or fluid, the care worker should:", options: ["Document the refusal and take no further action", "Respect the refusal, offer alternatives, document fully, and escalate to the manager if the pattern continues or the person is at risk", "Insist the person eats to meet their nutritional needs", "Contact the family to ensure they eat during family visits instead"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 31,
    passingScore: 70,
    questions: [
      { questionText: "The Care Act 2014 duty to safeguard applies to adults who:", options: ["Are over 60 with any support needs", "Have care and support needs and are unable to protect themselves from abuse or neglect due to those needs", "Live in registered care settings only", "Have been subject to a previous safeguarding enquiry"], correctAnswer: 1 },
      { questionText: "Section 42 of the Care Act 2014 requires local authorities to make enquiries when:", options: ["Any adult reports a concern about another person", "An adult with care and support needs may be experiencing or at risk of abuse or neglect", "A provider receives a CQC warning notice", "A service user raises a complaint about their care"], correctAnswer: 1 },
      { questionText: "The six safeguarding principles under the Care Act are:", options: ["Prevent, Protect, Pursue, Prosecute, Participate, and Prevent recurrence", "Empowerment, Prevention, Proportionality, Protection, Partnership, and Accountability", "Identify, Report, Record, Refer, Review, and Respond", "Alert, Investigate, Assess, Plan, Act, and Evaluate"], correctAnswer: 1 },
      { questionText: "When a service user discloses abuse to you, you should:", options: ["Promise confidentiality before they tell you more", "Listen without interrupting, not promise confidentiality, explain you must report it, and then do so immediately", "Investigate the allegation yourself before reporting", "Delay reporting until you have written evidence"], correctAnswer: 1 },
      { questionText: "Financial abuse can include:", options: ["A service user spending their own money freely as they choose", "Theft, misuse of power of attorney, pressure to change a will, or inappropriate charges for care", "Family members managing finances with the person's consent and knowledge", "A person donating to charity voluntarily"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 32,
    passingScore: 70,
    questions: [
      { questionText: "The Care Act 2014 duty to safeguard applies to adults who:", options: ["Are over 60 with any support needs", "Have care and support needs and are unable to protect themselves from abuse or neglect due to those needs", "Live in registered care settings only", "Have been subject to a previous safeguarding enquiry"], correctAnswer: 1 },
      { questionText: "Section 42 of the Care Act 2014 requires local authorities to make enquiries when:", options: ["Any adult reports a concern about another person", "An adult with care needs may be experiencing or at risk of abuse or neglect", "A provider receives a CQC warning notice", "A service user raises a complaint about their care"], correctAnswer: 1 },
      { questionText: "The safeguarding principles under the Care Act are:", options: ["Prevent, Protect, Pursue, Prosecute, Participate, and Prevent recurrence", "Empowerment, Prevention, Proportionality, Protection, Partnership, and Accountability", "Identify, Report, Record, Refer, Review, and Respond", "Alert, Investigate, Assess, Plan, Act, and Evaluate"], correctAnswer: 1 },
      { questionText: "When a service user discloses abuse to you, you should:", options: ["Promise confidentiality before they tell you more", "Listen without interrupting, not promise confidentiality, explain you must report it, and then do so immediately", "Investigate the allegation yourself before reporting", "Delay reporting until you have written evidence"], correctAnswer: 1 },
      { questionText: "Financial abuse can include:", options: ["A service user spending their own money freely as they choose", "Theft, misuse of power of attorney, pressure to change a will, or inappropriate charges for care", "Family members managing finances with the person's consent and knowledge", "A person donating to charity voluntarily"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 33,
    passingScore: 70,
    questions: [
      { questionText: "In England, under Working Together to Safeguard Children (2018, updated 2023), Local Safeguarding Partnerships (Safeguarding Partners) coordinate:", options: ["Ofsted inspections of schools", "Local agencies working together to safeguard and promote the welfare of children in the area", "Youth offending teams and youth justice services", "Adoption and fostering processes"], correctAnswer: 1 },
      { questionText: "A care worker who has concerns about a child in a service user's household should:", options: ["Ask the service user's permission before reporting", "Report the concern to your manager and follow your organisation's safeguarding children policy", "Contact the school or health visitor directly", "Only act if the child discloses abuse directly to you"], correctAnswer: 1 },
      { questionText: "The signs of possible child abuse include:", options: ["A child who is talkative and well-presented", "Unexplained injuries, changes in behaviour, fear of a particular person, or age-inappropriate sexual knowledge", "A child who is noisy and active", "Normal developmental behaviour for the child's age"], correctAnswer: 1 },
      { questionText: "Female genital mutilation (FGM) is:", options: ["A legally protected cultural practice in the UK", "Illegal in the UK; a mandatory report must be made to police if a professional discovers it has been carried out on a girl under 18", "Only a safeguarding concern if the child is under 10 years old", "Something that must be reported to the CQC"], correctAnswer: 1 },
      { questionText: "Working Together to Safeguard Children (2018, updated 2023) is:", options: ["Guidance for schools only", "Statutory guidance setting out how Safeguarding Partners and local agencies must work together to safeguard and promote children's welfare", "Voluntary guidance that organisations may choose to follow", "A code of conduct for foster carers"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 34,
    passingScore: 70,
    questions: [
      { questionText: "The correct order for CPR in an unresponsive adult (non-healthcare lay responder) is:", options: ["30 compressions : 2 rescue breaths, call 999", "Call 999 (or ask someone to), 30 compressions, 2 breaths — repeat until AED arrives or person recovers", "2 breaths : 15 compressions, repeat until help arrives", "Check pulse, then begin compressions at 120 per minute"], correctAnswer: 1 },
      { questionText: "Effective chest compressions require:", options: ["Compressing 2cm at 60 beats per minute", "Compressing the centre of the chest 5–6cm at 100–120 per minute, allowing full recoil", "Compressing 5cm at 80 per minute with a 1 second pause between compressions", "Compressing the lower sternum 3–4cm at 60–80 per minute"], correctAnswer: 1 },
      { questionText: "An AED (automated external defibrillator) should be applied:", options: ["Only by paramedics", "As soon as available — it analyses the rhythm and only shocks if appropriate, so is safe for trained lay people to use", "Only after 5 minutes of CPR", "Only in hospital settings"], correctAnswer: 1 },
      { questionText: "The recovery position is used when:", options: ["A person is unconscious but breathing normally", "A person has stopped breathing and has no pulse", "CPR is in progress", "A person is conscious and injured"], correctAnswer: 0 },
      { questionText: "For a choking adult who is conscious, you should first:", options: ["Attempt finger sweeps in the mouth to remove the obstruction", "Give up to 5 sharp back blows, then up to 5 abdominal thrusts — repeat and call 999 if ineffective", "Lay them flat and start CPR", "Give water to help dislodge the obstruction"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 35,
    passingScore: 70,
    questions: [
      { questionText: "The Health and Safety at Work Act 1974 places a general duty on employers to:", options: ["Fund all health and safety training from the company profits", "Ensure, so far as is reasonably practicable, the health, safety, and welfare of all employees", "Guarantee zero accidents in the workplace", "Employ a dedicated health and safety officer in all organisations"], correctAnswer: 1 },
      { questionText: "COSHH regulations require employers to:", options: ["Ban all hazardous substances from the workplace", "Assess risks from hazardous substances and put controls in place to protect workers", "Provide PPE only when requested by staff", "Report all hazardous substance use to the Environment Agency"], correctAnswer: 1 },
      { questionText: "When should you use a personal alarm in lone working?", options: ["At the start and end of every shift as a matter of routine", "When you feel at risk — and follow your organisation's lone working check-in protocol", "Only when visiting new service users for the first time", "When you are more than 1 mile from the office"], correctAnswer: 1 },
      { questionText: "The main purpose of a workplace risk assessment is:", options: ["To document all activities carried out by care workers", "To identify hazards, evaluate risks, and put controls in place to reduce harm", "To provide evidence for insurance purposes only", "To assign responsibility for accidents to specific staff members"], correctAnswer: 1 },
      { questionText: "Slips, trips, and falls are the most common cause of workplace injuries. They are reduced by:", options: ["Warning all staff verbally about hazards", "Good housekeeping, adequate lighting, prompt cleaning of spills, and appropriate footwear", "Wearing PPE during all tasks", "Conducting daily written risk assessments"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 36,
    passingScore: 70,
    questions: [
      { questionText: "The UK GDPR (General Data Protection Regulation) requires that personal data is:", options: ["Kept indefinitely to ensure a complete record", "Processed lawfully, fairly, and transparently; used for specified purposes; minimised; accurate; stored securely; and not kept longer than necessary", "Shared freely within the NHS and social care sector", "Encrypted only when transmitted externally"], correctAnswer: 1 },
      { questionText: "Information about a person's health is classified under UK GDPR as:", options: ["Standard personal data", "Special category data requiring additional lawful basis and protections", "Confidential data exempt from all data subject rights", "Public interest data freely shareable within care teams"], correctAnswer: 1 },
      { questionText: "A data breach involving service user records must be reported to the ICO within:", options: ["7 days if it is likely to result in risk to individuals", "72 hours of becoming aware, if it is likely to result in a risk to individuals' rights and freedoms", "28 days", "Only when instructed to by the provider's legal team"], correctAnswer: 1 },
      { questionText: "Care notes should be:", options: ["Stored in the care worker's personal vehicle for ease of access", "Kept securely, accessed only by authorised people, and disposed of using confidential waste processes", "Retained indefinitely by the care worker who wrote them", "Photographed for backup on the care worker's personal phone"], correctAnswer: 1 },
      { questionText: "A person's right to access their own care records is:", options: ["Only available if they make a formal Subject Access Request in writing", "A right under UK GDPR — they can request a copy and the organisation must respond within one calendar month", "Restricted for people who lack mental capacity", "Limited to summary information rather than full records"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 37,
    passingScore: 70,
    questions: [
      { questionText: "In England, under Working Together to Safeguard Children (2018, updated 2023), Local Safeguarding Partnerships (Safeguarding Partners) coordinate:", options: ["Ofsted inspections of schools", "Local agencies working together to safeguard and promote the welfare of children in the area", "Youth offending teams and youth justice services", "Adoption and fostering processes"], correctAnswer: 1 },
      { questionText: "A care worker who has concerns about a child in a service user's household should:", options: ["Ask the service user's permission before reporting", "Report the concern to your manager and follow your organisation's safeguarding children policy", "Contact the school or health visitor directly", "Only act if the child discloses abuse directly to you"], correctAnswer: 1 },
      { questionText: "The signs of possible child abuse include:", options: ["A child who is talkative and well-presented", "Unexplained injuries, changes in behaviour, fear of a particular person, or age-inappropriate sexual knowledge", "A child who is noisy and active", "Normal developmental behaviour for the child's age"], correctAnswer: 1 },
      { questionText: "Female genital mutilation (FGM) is:", options: ["A legally protected cultural practice in the UK", "Illegal in the UK; a mandatory report must be made to police if a professional discovers it has been carried out on a girl under 18", "Only a safeguarding concern if the child is under 10 years old", "Something that must be reported to the CQC"], correctAnswer: 1 },
      { questionText: "Working Together to Safeguard Children (2018, updated 2023) is:", options: ["Guidance for schools only", "Statutory guidance setting out how Safeguarding Partners and local agencies must work together to safeguard and promote children's welfare", "Voluntary guidance that organisations may choose to follow", "A code of conduct for foster carers"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 38,
    passingScore: 70,
    questions: [
      { questionText: "The UK GDPR applies to:", options: ["Only large organisations with over 250 employees", "All organisations that process personal data of individuals in the UK, regardless of size", "Only organisations that process special category data", "Government bodies and the NHS only"], correctAnswer: 1 },
      { questionText: "The six principles of UK GDPR require data to be:", options: ["Shared freely within the public sector", "Lawful, fair and transparent; purpose limited; minimised; accurate; storage limited; and processed with integrity and confidentiality", "Kept in paper format to enable auditing", "Shared with the ICO monthly"], correctAnswer: 1 },
      { questionText: "A Subject Access Request (SAR) must be responded to within:", options: ["7 days", "28 days", "One calendar month (extendable by 2 months for complex requests)", "3 months"], correctAnswer: 2 },
      { questionText: "Lawful basis for processing special category health data in social care includes:", options: ["The care worker's professional judgment", "Explicit consent or, where consent cannot be obtained, processing necessary for health or social care purposes under Article 9(2)(h)", "Any written agreement with the service user's family", "Management approval alone"], correctAnswer: 1 },
      { questionText: "When you no longer need personal data, you should:", options: ["Archive it permanently as a backup", "Dispose of it securely according to your organisation's data retention policy and in line with UK GDPR storage limitation", "Keep it indefinitely in case of future legal proceedings", "Transfer it to a personal device for safekeeping"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 39,
    passingScore: 70,
    questions: [
      { questionText: "Lone working in care refers to:", options: ["Working without any training or supervision", "Working in situations where you cannot be seen or immediately assisted by a colleague", "Providing care to a service user who lives alone", "Working from home"], correctAnswer: 1 },
      { questionText: "Before visiting an unknown or high-risk address alone, you should:", options: ["Take a personal alarm but otherwise proceed as normal", "Inform your manager of your visit plan, estimated duration, and check-in arrangements", "Ask the service user to meet you outside", "Carry out the visit and report any concerns afterwards"], correctAnswer: 1 },
      { questionText: "A dynamic risk assessment in lone working means:", options: ["Completing a risk assessment form before every visit", "Continuously reassessing risks as the situation changes during a visit and adjusting your response accordingly", "Only assessing risk at the start of a new placement", "Delegating risk assessment to the service user"], correctAnswer: 1 },
      { questionText: "If you feel unsafe in a service user's home, you should:", options: ["Continue care to avoid being seen as unprofessional", "Trust your instincts — make an excuse to leave if needed, call for help, and report the situation to your manager", "Call a friend for advice before leaving", "Only leave if you witness a direct threat"], correctAnswer: 1 },
      { questionText: "Your organisation's lone working policy is designed to:", options: ["Limit the tasks you can perform alone", "Protect your safety by ensuring your whereabouts are known and establishing escalation procedures if you do not make contact", "Reduce care costs by minimising two-worker visits", "Replace the need for dynamic risk assessment"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 40,
    passingScore: 70,
    questions: [
      { questionText: "The PLAN model for de-escalation stands for:", options: ["Prepare, Listen, Act, Notify", "Pause, Listen, Acknowledge, Navigate", "Position, Language, Assess, Neutralise", "Prevent, Lower voice, Attend, Negotiate"], correctAnswer: 1 },
      { questionText: "When a person is becoming agitated, the most effective immediate response is:", options: ["Speak louder to ensure they hear and understand you", "Maintain a calm tone, give space, acknowledge their feelings, and reduce demands", "Insist on completing the care task to maintain routine", "Call for police assistance immediately"], correctAnswer: 1 },
      { questionText: "Conflict in care settings most commonly arises from:", options: ["Care workers deliberately provoking service users", "Unmet needs, poor communication, loss of control, environmental factors, or pain and distress", "Insufficient staffing levels alone", "Service users with criminal backgrounds"], correctAnswer: 1 },
      { questionText: "Physical intervention should:", options: ["Be a first resort when verbal de-escalation fails", "Only be used as a last resort to prevent serious harm, be proportionate, and be reported and reviewed", "Be used whenever a service user raises their voice", "Never be used under any circumstances"], correctAnswer: 1 },
      { questionText: "After a conflict incident, you should:", options: ["Return immediately to your normal duties without discussing it", "Complete an incident report, debrief with your manager, and access support if the incident was distressing", "Only report if a physical injury occurred", "Discuss the incident publicly with colleagues for advice"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 41,
    passingScore: 70,
    questions: [
      { questionText: "Equality means:", options: ["Treating everyone identically regardless of their needs", "Ensuring everyone has access to the same opportunities — which may require different levels of support for different people", "Prioritising disadvantaged groups over all others", "Ignoring differences between people to be fair"], correctAnswer: 1 },
      { questionText: "Inclusion in health and social care means:", options: ["Only supporting people who share mainstream cultural values", "Actively removing barriers so that all people can participate and receive care appropriate to their individual needs", "Placing people in groups based on their protected characteristics", "Treating diversity as a compliance requirement rather than a value"], correctAnswer: 1 },
      { questionText: "Institutional discrimination is:", options: ["Discrimination by a single individual within an organisation", "Discrimination embedded in the policies, procedures, and culture of an organisation — often unintentional", "Discrimination that has been formally investigated and proven", "Only applicable to the police service"], correctAnswer: 1 },
      { questionText: "The Accessible Information Standard requires care providers to:", options: ["Provide all care plans in large print only", "Identify and meet the communication needs of service users with disabilities or sensory loss", "Employ a sign language interpreter full-time", "Only use digital communication for people under 65"], correctAnswer: 1 },
      { questionText: "When you witness a colleague making a discriminatory comment about a service user, you should:", options: ["Ignore it to avoid conflict", "Challenge the behaviour appropriately in the moment, and report it to your manager if it continues", "Join in to maintain team cohesion", "Only report it if the service user was present"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 42,
    passingScore: 70,
    questions: [
      { questionText: "Mental health problems affect approximately:", options: ["1 in 100 people in the UK", "1 in 4 people in the UK in any given year", "Only people over 65", "Only people with a family history of mental illness"], correctAnswer: 1 },
      { questionText: "Recovery in mental health means:", options: ["Complete absence of all mental health symptoms", "Living a meaningful and satisfying life alongside or beyond mental health challenges — not necessarily symptom-free", "Returning to work full-time", "Only achievable with long-term medication"], correctAnswer: 1 },
      { questionText: "If a service user discloses thoughts of suicide, you should:", options: ["Change the subject to reduce distress", "Take it seriously, stay calm, listen, don't leave them alone if risk is immediate, and contact your manager or emergency services", "Reassure them that things will improve without further action", "Only act if they have made a specific plan"], correctAnswer: 1 },
      { questionText: "Stigma around mental health can result in:", options: ["People seeking help earlier due to social awareness", "People delaying help-seeking, social exclusion, and poor physical health outcomes", "Better understanding of mental health conditions across the population", "Reduced need for mental health services"], correctAnswer: 1 },
      { questionText: "A mental health crisis is:", options: ["Any expression of anxiety or low mood", "A time when a person's mental health deteriorates rapidly, posing a risk to themselves or others, requiring urgent support", "Only a crisis if the person has been previously diagnosed", "Only relevant to care workers supporting people in mental health settings"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 43,
    passingScore: 70,
    questions: [
      { questionText: "Autism is best described as:", options: ["A mental illness that can be cured with the right treatment", "A lifelong neurodevelopmental condition affecting social communication and interaction, and characterised by restricted and repetitive patterns of behaviour", "A learning disability caused by brain injury", "A condition that only affects children"], correctAnswer: 1 },
      { questionText: "Sensory sensitivities in autism may mean:", options: ["The person is seeking attention by reacting strongly to stimuli", "Sounds, lights, textures, or smells that others find manageable cause significant distress or discomfort", "The person has hearing or vision impairment requiring specialist referral", "Sensory issues always reduce with age"], correctAnswer: 1 },
      { questionText: "To support an autistic person effectively in their care, you should:", options: ["Follow the standard care plan without adaptation", "Learn their individual sensory needs, communication preferences, and routines, and adapt your approach accordingly", "Encourage flexibility by regularly varying routines", "Assume their family knows best about their communication needs"], correctAnswer: 1 },
      { questionText: "Meltdowns in autism are:", options: ["Deliberate behaviour to manipulate carers", "An involuntary, intense response to overwhelming sensory or emotional input — not a temper tantrum", "Always preceded by a shutdown phase", "Only experienced by autistic people with learning disabilities"], correctAnswer: 1 },
      { questionText: "The neurodiversity approach to autism views it as:", options: ["A disorder to be treated and cured", "A natural variation in human brain development, with strengths as well as challenges", "A safeguarding risk requiring enhanced monitoring", "A psychiatric condition requiring medication management"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 44,
    passingScore: 70,
    questions: [
      { questionText: "A learning disability is defined as:", options: ["Below-average academic performance at school", "A significantly reduced ability to understand new or complex information, learn new skills, and cope independently — present before adulthood", "Any cognitive condition acquired after a brain injury in adulthood", "Difficulty reading and writing (dyslexia)"], correctAnswer: 1 },
      { questionText: "Supported decision-making for people with learning disabilities means:", options: ["Making decisions on their behalf as their capacity is always limited", "Providing information in accessible formats, allowing time, exploring options together, and supporting the person to make their own decisions", "Involving family members in all decisions regardless of the person's preferences", "Applying for deputyship to make all significant decisions"], correctAnswer: 1 },
      { questionText: "Total Communication for people with learning disabilities includes:", options: ["Only British Sign Language (BSL)", "All available means of communication — speech, signs, symbols, objects, pictures, body language, and technology — tailored to the individual", "Email and written communication only", "Formal speech and language therapy sessions"], correctAnswer: 1 },
      { questionText: "Health inequalities for people with learning disabilities mean:", options: ["They require less healthcare than the general population", "They experience worse health outcomes, diagnostic overshadowing, and barriers to accessing healthcare", "Their health needs are identical to the general population", "They are entitled to additional NHS funding to address their needs"], correctAnswer: 1 },
      { questionText: "Diagnostic overshadowing occurs when:", options: ["A person with a learning disability is given too many diagnoses", "Physical or mental health symptoms are wrongly attributed to the learning disability rather than investigated as a separate condition", "A care worker assumes the person's GP has addressed all health concerns", "A person receives a learning disability diagnosis late in adulthood"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 45,
    passingScore: 70,
    questions: [
      { questionText: "Substance misuse in a care context may include misuse of:", options: ["Only illegal drugs", "Alcohol, prescribed medications, over-the-counter drugs, and illegal substances", "Alcohol only if consumed daily", "Only substances that cause visible intoxication"], correctAnswer: 1 },
      { questionText: "A service user who misuses substances has the right to:", options: ["Receive care only if they stop misusing substances", "Non-judgemental care and support, with their risks managed appropriately within their care plan", "Be discharged from care if they refuse treatment for addiction", "Have their substance use reported to the police"], correctAnswer: 1 },
      { questionText: "Harm reduction strategies in substance misuse include:", options: ["Encouraging complete abstinence in all cases", "Needle exchange programmes, supervised consumption, education about safer use, and treating associated health conditions", "Refusing to engage until the person is in recovery", "Involving the police as a deterrent"], correctAnswer: 1 },
      { questionText: "Signs that a service user may be experiencing substance misuse issues include:", options: ["Being talkative and energetic", "Changes in behaviour, confusion, financial difficulties, physical signs of intoxication, or withdrawal symptoms", "Sleeping more than usual only", "Requesting additional care visits"], correctAnswer: 1 },
      { questionText: "Your role when supporting a service user with substance misuse is:", options: ["To assist them in obtaining substances to prevent withdrawal", "To provide non-judgemental care, follow the care plan, report concerns to your manager, and signpost to specialist support services", "To detain them if they appear to be under the influence", "To manage withdrawal without specialist involvement"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 46,
    passingScore: 70,
    questions: [
      { questionText: "Personal safety in lone working is best protected by:", options: ["Working faster to reduce time in risky environments", "Carrying out dynamic risk assessments, following check-in procedures, trusting your instincts, and knowing your exit strategy", "Relying on service users to keep you safe", "Never working after dark"], correctAnswer: 1 },
      { questionText: "If you are followed to your car after a visit, you should:", options: ["Confront the person to resolve the situation", "Drive to a safe public location, call your manager or the police, and do not return to the address alone", "Return to the service user's home for safety", "Ignore it as it is likely coincidental"], correctAnswer: 1 },
      { questionText: "Aggression from a service user's family member should be:", options: ["Accepted as part of the care role", "Recorded as an incident, reported to your manager, and if it constitutes a threat, reported to the police", "Managed without involving your manager unless physical contact occurs", "Tolerated if the family member is under stress"], correctAnswer: 1 },
      { questionText: "A personal alarm or lone worker device should be:", options: ["Kept in your bag and only used after an incident", "Activated when you feel at risk — it alerts your employer or a monitoring centre to your location", "Only used during evening or night visits", "Tested monthly and never actually activated"], correctAnswer: 1 },
      { questionText: "Street awareness when travelling between visits includes:", options: ["Wearing headphones to pass the time safely", "Staying alert, keeping your phone out of sight, knowing your route, and being aware of your surroundings", "Using your mobile phone openly to deter thieves", "Carrying personal safety spray as a first resort"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 47,
    passingScore: 70,
    questions: [
      { questionText: "Effective communication in care requires:", options: ["Speaking clearly and loudly to all service users", "Adapting your communication style to the individual — considering language, sensory needs, cognitive ability, and emotional state", "Using technical language to maintain professionalism", "Keeping communication to care tasks only"], correctAnswer: 1 },
      { questionText: "Non-verbal communication includes:", options: ["Written records and care notes", "Facial expressions, body language, tone of voice, gestures, and eye contact", "Sign language and Makaton only", "Any communication that occurs outside of the home"], correctAnswer: 1 },
      { questionText: "When a service user becomes upset during a conversation, you should:", options: ["Continue the conversation quickly to minimise the distress", "Acknowledge their feelings, allow time, offer reassurance, and ask if they would prefer to continue later", "Change the subject immediately to distract them", "Leave the room to give them space without checking they are safe"], correctAnswer: 1 },
      { questionText: "A communication passport is used to:", options: ["Verify the identity of care staff", "Document an individual's communication needs, preferences, and strategies — used to ensure consistent, effective communication across the care team", "Record the languages spoken in a household", "Apply for an accessible information standard assessment"], correctAnswer: 1 },
      { questionText: "Jargon and acronyms in care communication should be:", options: ["Used to demonstrate professional knowledge", "Avoided with service users and families unless terms are explained — plain language is more inclusive and clearer", "Only explained if directly asked", "Used in written records for brevity but avoided verbally"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 48,
    passingScore: 70,
    questions: [
      { questionText: "Care records must be:", options: ["Completed at the end of each working week", "Accurate, factual, contemporaneous (written as soon as possible after the event), and legible", "Written in shorthand to save time", "Only completed when something unusual happens"], correctAnswer: 1 },
      { questionText: "A care record should include:", options: ["Only physical care tasks completed", "What care was provided, the person's response, any concerns noted, and what action was taken — signed and dated by the worker", "Only exceptions and concerns — not routine care", "The care worker's personal opinions about the service user's compliance"], correctAnswer: 1 },
      { questionText: "Subjective language in care records should be:", options: ["Used freely to convey the full picture", "Avoided — records should use objective, factual descriptions rather than personal judgements", "Only used when quoting the service user directly", "Permitted when describing the person's emotional state"], correctAnswer: 1 },
      { questionText: "The Data Protection Act 2018 affects care records by:", options: ["Requiring all care records to be destroyed after 3 years", "Regulating how personal data is stored, accessed, shared, and disposed of — ensuring care records are kept securely", "Allowing all staff to access all records equally", "Exempting care records from subject access requests"], correctAnswer: 1 },
      { questionText: "When you make an error in a handwritten care record, you should:", options: ["Use correction fluid (Tipp-Ex) to cover the mistake", "Draw a single line through the error, write the correction, sign, and date it — never use correction fluid", "Start a new record and destroy the incorrect one", "Leave the error and add a note at the bottom of the page"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 49,
    passingScore: 70,
    questions: [
      { questionText: "Professional boundaries in care protect:", options: ["Only the care worker from complaints", "Both the care worker and the service user — defining the appropriate scope of the care relationship", "Only the service user from exploitation", "The organisation from legal liability only"], correctAnswer: 1 },
      { questionText: "Accepting a significant cash gift from a service user:", options: ["Is acceptable as a mark of their appreciation", "Should be declined politely and reported to your manager in line with your organisation's gifts policy", "Is a personal decision that need not be disclosed", "Is only acceptable if the service user has no family"], correctAnswer: 1 },
      { questionText: "Using social media to contact or befriend service users:", options: ["Is acceptable outside working hours as it is personal time", "Blurs professional boundaries and is not appropriate — service users should only be contacted through professional channels", "Is acceptable with manager permission", "Is only a problem if the service user initiates contact"], correctAnswer: 1 },
      { questionText: "Over-involvement with a service user (e.g. visiting on days off) is a concern because:", options: ["It is inefficient use of care worker time", "It blurs professional and personal boundaries, may lead to dependency or exploitation, and removes the professional protections for both parties", "It increases the cost to the care organisation", "It is only a problem if other service users complain"], correctAnswer: 1 },
      { questionText: "If you discover a service user is a personal acquaintance, you should:", options: ["Continue to provide their care without mentioning the connection", "Disclose the dual relationship to your manager immediately so it can be managed appropriately", "Refuse to provide care and transfer the case without explanation", "Ask the service user to keep the connection confidential"], correctAnswer: 1 },
    ],
  },
  {
    courseId: 50,
    passingScore: 70,
    questions: [
      { questionText: "Compassion fatigue differs from burnout in that:", options: ["Burnout only affects managers", "Compassion fatigue is specifically related to the emotional cost of empathic caregiving, while burnout is general work exhaustion", "Compassion fatigue is less serious and resolves without intervention", "They are the same condition described differently"], correctAnswer: 1 },
      { questionText: "Signs of work-related stress in a care worker include:", options: ["Increased motivation and focus", "Persistent fatigue, irritability, social withdrawal, increased errors, and sleep disturbance", "Requesting additional shifts to stay busy", "Improved efficiency in care tasks"], correctAnswer: 1 },
      { questionText: "Resilience in care work is built through:", options: ["Ignoring emotional reactions to difficult situations", "Reflective practice, supervision, peer support, physical self-care, and seeking help early when struggling", "Working longer hours to demonstrate commitment", "Avoiding contact with service users' families"], correctAnswer: 1 },
      { questionText: "An Employee Assistance Programme (EAP) offers:", options: ["Financial bonuses for staff with good attendance", "Free, confidential counselling, mental health support, and practical advice — independent of your employer", "Occupational health assessments only", "Management coaching for team leaders"], correctAnswer: 1 },
      { questionText: "Your employer's duty of care to you as a care worker includes:", options: ["Guaranteeing you will never experience a difficult situation", "Providing reasonable workloads, supervision, access to support, and absence policies that support recovery", "Funding private healthcare for all staff", "Assigning a personal mentor to every care worker"], correctAnswer: 1 },
    ],
  },
];

export type SeedQuiz = {
  courseTitle: string;
  passingScore: number;
  questions: QQ[];
};

function getLegacyQuizByFirstQuestion(firstQuestion: string): QQ[] {
  const quiz = LEGACY_COURSE_QUIZZES.find(
    ({ questions }) => questions[0]?.questionText === firstQuestion,
  );

  if (!quiz) {
    throw new Error(`Could not find the verified quiz beginning "${firstQuestion}"`);
  }

  return quiz.questions;
}

// These questions already matched their course and lesson subjects during the full
// catalogue audit. They are keyed by title so inserts cannot drift when course IDs change.
const MATCHING_LEGACY_QUIZZES: SeedQuiz[] = [
  {
    courseTitle: "Medication Administration & Safety",
    passingScore: 70,
    questions: getLegacyQuizByFirstQuestion("The six rights of medication administration are:"),
  },
  {
    courseTitle: "Care Certificate Standard 1 — Understanding Your Role",
    passingScore: 70,
    questions: getLegacyQuizByFirstQuestion("The Care Certificate was introduced to ensure:"),
  },
  {
    courseTitle: "Care Certificate Standard 2 — Your Personal Development",
    passingScore: 70,
    questions: getLegacyQuizByFirstQuestion("A personal development plan (PDP) is used to:"),
  },
  {
    courseTitle: "Care Certificate Standard 3 — Duty of Care",
    passingScore: 70,
    questions: getLegacyQuizByFirstQuestion("Duty of care means:"),
  },
  {
    courseTitle: "Care Certificate Standard 4 — Equality and Diversity",
    passingScore: 70,
    questions: getLegacyQuizByFirstQuestion("The Equality Act 2010 protects people from discrimination based on:"),
  },
  {
    courseTitle: "Care Certificate Standard 5 — Person-Centred Care",
    passingScore: 70,
    questions: getLegacyQuizByFirstQuestion("Person-centred care is defined as:"),
  },
  {
    courseTitle: "Care Certificate Standard 6 — Communication",
    passingScore: 70,
    questions: getLegacyQuizByFirstQuestion("Active listening involves:"),
  },
  {
    courseTitle: "Care Certificate Standard 7 — Privacy and Dignity",
    passingScore: 70,
    questions: getLegacyQuizByFirstQuestion("Privacy in care means:"),
  },
  {
    courseTitle: "Care Certificate Standard 8 — Fluids and Nutrition",
    passingScore: 70,
    questions: getLegacyQuizByFirstQuestion("A MUST (Malnutrition Universal Screening Tool) score of 2 or more indicates:"),
  },
  {
    courseTitle: "Record Keeping & Documentation",
    passingScore: 70,
    questions: getLegacyQuizByFirstQuestion("Care records must be:"),
  },
];

export const COURSE_QUIZZES: SeedQuiz[] = [
  ...QUIZ_CORRECTIONS.map(({ title, questions }) => ({
    courseTitle: title,
    passingScore: 70,
    questions,
  })),
  ...MATCHING_LEGACY_QUIZZES,
];

const PERSONAL_CARE_LESSON_TITLES: Record<number, string> = {
  40: "Oral care",
  41: "Continence care",
  42: "Dressing and undressing",
  43: "Supporting sexuality, dignity and privacy",
  44: "Supporting people with cultural or religious personal-care needs",
};

const WORKBOOK_COURSE_TITLES: Record<number, string> = {
  12: "Medication Administration & Safety",
  13: "Safeguarding Adults",
  14: "Infection Prevention & Control",
  15: "First Aid & Emergency Response",
  16: "Mental Health Awareness",
  17: "Stroke & Neurological Care",
  18: "Stoma Care Fundamentals",
  19: "Catheter Care & Continence Support",
  20: "Oral Health & Personal Care",
  21: "Pressure Area Care & Prevention",
  22: "Diabetes Management in Home Care",
};

// Preserve the exact seed workbook strings for guarded, exact-match upgrades.
export const originalNewLessonWorkbooks = NEW_LESSONS.map(({ courseId, title, workbook }) => ({
  courseTitle: WORKBOOK_COURSE_TITLES[courseId],
  lessonTitle: title,
  workbook,
}));

export const originalLessonUpdateWorkbooks = LESSON_UPDATES.map(({ id, workbook }) => ({
  id,
  workbook,
}));

export async function seedLessonContent(): Promise<void> {
  // Idempotency: if any quiz already exists, content has been seeded
  const existingQuizzes = await db.select().from(quizzesTable).limit(1);
  if (existingQuizzes.length > 0) {
    logger.info("seedLessonContent: quizzes already present — skipping");
    return;
  }

  logger.info("seedLessonContent: seeding new lessons, lesson updates, and course quizzes...");

  // 1. Insert new lessons for courses 12–22
  for (const lesson of NEW_LESSONS) {
    await db.insert(lessonsTable).values({
      courseId: lesson.courseId,
      title: lesson.title,
      orderIndex: lesson.orderIndex,
      content: lesson.content,
      contentType: "text",
      workbook: expandMedicationWorkbook(
        lesson.courseId === 12 ? "Medication Administration & Safety" : "",
        lesson.title,
        lesson.workbook,
      ),
      lessonQuestions: lesson.lessonQuestions,
    });
  }
  logger.info(`seedLessonContent: inserted ${NEW_LESSONS.length} new lessons`);

  // 2. Update existing lessons for courses 38–50 with workbook + questions
  for (const update of LESSON_UPDATES) {
    await db
      .update(lessonsTable)
      .set({
        content: update.content,
        workbook: personalCareWorkbook(PERSONAL_CARE_LESSON_TITLES[update.id] ?? "",
          expandMedicationWorkbook(
            update.id === 55 || update.id === 56 || update.id === 57 ? "Medication & Health Monitoring" : "",
            update.id === 55 ? "Medication prompts vs administration" : update.id === 56 ? "MAR chart accuracy" : update.id === 57 ? "Side-effect awareness" : "",
            update.workbook,
          )),
        lessonQuestions: update.lessonQuestions,
      })
      .where(eq(lessonsTable.id, update.id));
  }
  logger.info(`seedLessonContent: updated ${LESSON_UPDATES.length} existing lessons`);

  // 3. Insert final quizzes for all 44 published courses by stable course title.
  if (COURSE_QUIZZES.length !== 44) {
    throw new Error(`Expected 44 course quizzes, found ${COURSE_QUIZZES.length}`);
  }

  const globalCourses = await db
    .select({ id: coursesTable.id, title: coursesTable.title })
    .from(coursesTable)
    .where(isNull(coursesTable.clientId));

  validateAuditedQuizCatalogue(
    COURSE_QUIZZES.map(({ courseTitle, questions }) => ({
      title: courseTitle,
      questions,
    })),
    globalCourses.map(({ title }) => title),
  );

  for (const quiz of COURSE_QUIZZES) {
    const course = globalCourses.find(({ title }) => title === quiz.courseTitle);
    if (!course) {
      throw new Error(
        `Final assessment for "${quiz.courseTitle}" does not match any global course title`,
      );
    }

    await db.insert(quizzesTable).values({
      courseId: course.id,
      passingScore: quiz.passingScore,
      questions: quiz.questions,
    });
  }
  logger.info(`seedLessonContent: inserted ${COURSE_QUIZZES.length} course quizzes`);

  logger.info("seedLessonContent: complete");
}

// Existing published courses are skipped by the original one-time seeder.
// Upgrade only unchanged original workbooks, never an admin's edited copy.
export async function refreshMedicationWorkbooks(): Promise<void> {
  const courses = await db
    .select({ id: coursesTable.id, title: coursesTable.title })
    .from(coursesTable)
    .where(isNull(coursesTable.clientId));

  let updated = 0;
  for (const courseTitle of ["Medication Administration & Safety", "Medication & Health Monitoring"]) {
    const course = courses.find((item) => item.title === courseTitle);
    if (!course) continue;
    const lessons = await db.select().from(lessonsTable).where(eq(lessonsTable.courseId, course.id));
    for (const addition of medicationWorkbookAdditions.filter((item) => item.courseTitle === courseTitle)) {
      const lesson = lessons.find((item) => item.title === addition.lessonTitle);
      if (!lesson || typeof lesson.workbook !== "string") continue;
      const expanded = lesson.workbook + addition.addition;
      if (lesson.workbook.endsWith(addition.addition)) continue;
      const hash = createHash("md5").update(lesson.workbook).digest("hex");
      if (hash !== addition.originalHash) {
        logger.warn(`Medication workbook "${courseTitle} / ${addition.lessonTitle}" was edited; leaving it unchanged`);
        continue;
      }
      const changed = await db.update(lessonsTable)
        .set({ workbook: expanded })
        .where(and(eq(lessonsTable.id, lesson.id), eq(lessonsTable.workbook, lesson.workbook)))
        .returning({ id: lessonsTable.id });
      updated += changed.length;
    }
  }
  logger.info(`Medication workbooks: expanded ${updated} unchanged lessons`);
}

export const personalCareBaseOriginalWorkbooks = LESSON_UPDATES
  .filter(({ id }) => id in PERSONAL_CARE_LESSON_TITLES)
  .map(({ id, workbook }) => ({ title: PERSONAL_CARE_LESSON_TITLES[id], workbook }));

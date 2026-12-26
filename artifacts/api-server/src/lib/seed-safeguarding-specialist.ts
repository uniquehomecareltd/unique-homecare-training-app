import { db } from "@workspace/db";
import { lessonsTable, quizzesTable, coursesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };
type QQ = { questionText: string; options: string[]; correctAnswer: number };

// ══ SAFEGUARDING & PROFESSIONAL BOUNDARIES ════════════════════════════════

const SG_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Types of abuse": {
    content: `## Types of Abuse and Neglect

Safeguarding adults means protecting people's right to live in safety, free from abuse and neglect. As a care worker, you have a legal and professional duty to recognise and report any concern about abuse — regardless of who is causing it.

**Care Act 2014** — Section 42. **Safeguarding Adults Boards.** **CQC KLOE:** S1. **Care Certificate Standard 10** — Safeguarding Adults.

## The Ten Categories of Adult Abuse

The Care Act 2014 identifies ten categories:

| Category | Description and examples |
|---|---|
| **Physical** | Hitting, pushing, restraining; inappropriate use of medication; rough handling |
| **Psychological / emotional** | Threats, humiliation, coercion, isolation, controlling behaviour |
| **Sexual** | Any sexual contact without consent; sexual exploitation |
| **Financial / material** | Theft, fraud, misuse of benefits, coercing someone to change a will |
| **Neglect and acts of omission** | Failure to provide food, medication, personal care, or medical treatment |
| **Self-neglect** | Failure to self-care to a degree that threatens health and safety |
| **Domestic violence / abuse** | Abuse between intimate partners or family members; includes honour-based violence |
| **Modern slavery** | Trafficking, forced labour, debt bondage |
| **Discriminatory** | Abuse motivated by race, religion, gender, disability, or other characteristics |
| **Organisational / institutional** | Neglect within a care setting; rigid routines overriding individual needs |

## Who Can Be an Abuser?

Abuse can be carried out by:
- Family members or carers
- Friends, neighbours, or acquaintances
- **Other care workers** — colleagues or from other agencies
- **Strangers** — including scams and telephone fraud
- Professionals — including health workers

This means you must report concerns about **anyone** — including colleagues. Abuse by a colleague is not something you should handle informally.

## Signs and Indicators

Signs are rarely definitive on their own. Look for patterns of change:
- **Physical:** unexplained injuries, bruising inconsistent with the explanation given, fear of specific people
- **Psychological:** withdrawal, anxiety, depression, low self-esteem, flinching
- **Financial:** unpaid bills, missing possessions, unfamiliar people managing money, sudden changes to wills
- **Neglect:** poor hygiene, inadequate clothing, severe weight loss, untreated medical conditions
- **Sexual:** inappropriate sexual knowledge, unexplained genital injury, withdrawal from physical contact

## Abuse by Care Workers

Signs that a colleague may be abusing:
- Rough handling observed or heard
- Service users expressing fear of a specific worker
- Unexplained injuries
- Discrepancies in financial accounts for service users
- Unkind or demeaning language

If you witness or suspect abuse by a colleague, you have a duty to report it to your manager (or to a higher level if the manager is involved). This is protected by the whistleblowing framework.`,

    workbook: `## Learner Workbook — Types of Abuse and Neglect

---

### Activity 1 — Category identification

Identify the category of abuse for each scenario:

| Scenario | Category |
|---|---|
| A care worker shouts at and belittles a service user daily | |
| A family member is taking the service user's pension money | |
| A service user is found unwashed and in dirty clothes for several days | |
| A care worker handles a service user roughly during personal care | |
| A service user is prevented from speaking to friends or family by their partner | |

---

### Activity 2 — Signs and indicators

For a service user who normally greets you cheerfully, list five changes in behaviour or appearance that might indicate abuse or neglect:

1.
2.
3.
4.
5.

---

### Activity 3 — Reflection

Why is it important that care workers can report concerns about colleagues? What protections exist for doing so?`,

    lessonQuestions: [
      {
        question: "A service user tells you their son has been taking money from their bank account without permission. This is:",
        options: ["A family matter — do not interfere", "Financial abuse — document and report to your manager as a safeguarding concern", "Acceptable if the family need the money more", "Potentially acceptable if the service user agreed at some point"],
        correctIndex: 1,
        explanation: "Taking money from a vulnerable person without consent is financial abuse. It is a safeguarding matter regardless of the family relationship. Document and report immediately.",
      },
      {
        question: "The Care Act 2014 identifies how many categories of adult abuse?",
        options: ["Six", "Eight", "Ten", "Twelve"],
        correctIndex: 2,
        explanation: "The Care Act 2014 identifies ten categories of abuse: physical, psychological, sexual, financial, neglect, self-neglect, domestic violence, modern slavery, discriminatory, and organisational/institutional.",
      },
      {
        question: "You witness a colleague handle a service user roughly and speak to them unkindly. What is your duty?",
        options: ["Speak to the colleague privately and leave it at that", "Ignore it — it is not your business", "Report what you witnessed to your manager as a safeguarding concern", "Write a note and give it to the colleague"],
        correctIndex: 2,
        explanation: "You have a legal and professional duty to report witnessed abuse — including abuse by colleagues. Handling it informally is not sufficient. Report to your manager or a higher level if your manager is the subject.",
      },
    ],
  },

  "Professional curiosity": {
    content: `## Professional Curiosity

Professional curiosity means not accepting the first explanation, not taking things at face value, and asking the right questions when something does not feel right. It is one of the key safeguarding skills identified in serious case reviews as an area where practitioners could have intervened earlier.

**CQC KLOE:** S1. **Care Certificate Standard 10.** **SCIE Safeguarding Adults guidance.**

## What Is Professional Curiosity?

Professional curiosity is the practice of:
- **Noticing** — observing and registering things that do not fit
- **Asking** — probing respectfully beyond the obvious explanation
- **Checking** — comparing what you are told with what you observe
- **Sharing** — passing on concerns even when you are uncertain

It is the opposite of:
- Accepting the most innocent explanation without question
- Assuming it is "not your place" to ask
- Not wanting to cause offence or upset
- Normalising concerning situations ("she's always like that")

## Why Professional Curiosity Matters in Care

Many serious case reviews following a death or serious harm in a care setting have identified that:
- Warning signs were visible but not acted upon
- Professionals accepted explanations without probing
- Concerns were seen individually rather than as a pattern

You are often the person who sees a service user most frequently. You are in the best position to notice change over time.

## Practical Examples

| What you notice | Professional curiosity asks |
|---|---|
| Service user seems fearful when their son visits | "Is there anything happening at home that worries you?" |
| Unexplained bruise that does not match the given explanation | "Can you tell me more about how that happened?" |
| Service user seems more withdrawn and anxious than usual | "How are you feeling in yourself lately? Is there anything worrying you?" |
| Financial documents and mail are handled by a family member | "Do you manage your own finances or does someone help you with that?" |
| Service user has lost significant weight in the past month | "Have you been eating okay? Is someone helping you with meals?" |

## How to Ask Difficult Questions

- Use **open-ended questions** — *"How are things going at home?"*
- Do not lead — avoid suggesting an answer: *"Someone hasn't been hurting you, have they?"* is leading
- **Normalise the question** — *"I ask everyone about this..."*
- Choose a **private moment** — not in front of the person you are concerned about
- Listen carefully and **document the person's exact words**

## When to Escalate

If something feels wrong — even if you cannot articulate exactly what — report it to your manager. You do not need evidence to report a concern. The safeguarding process will investigate.

*"I don't want to get it wrong"* is not a reason not to report. Failing to report is a more serious error than reporting a concern that turns out to be unfounded.`,

    workbook: `## Learner Workbook — Professional Curiosity

---

### Activity 1 — Noticing

During a visit, you notice a service user is wearing long sleeves in hot weather, is reluctant to make eye contact, and gives a vague answer when you ask how she is.

What would professional curiosity look like in this situation? Write two open-ended questions you could ask:

1.
2.

---

### Activity 2 — Curiosity vs acceptance

For each explanation, write the professional curiosity follow-up:

1. Service user: "I fell — that's how I got the bruise."
   Follow-up question:

2. Service user: "My daughter looks after my money — she knows best."
   Follow-up question:

---

### Activity 3 — Reflection

Think of a time when you noticed something felt "not quite right" with a service user. What did you do? What would professional curiosity have looked like?`,

    lessonQuestions: [
      {
        question: "A service user has a large bruise on their arm. Their family member quickly explains 'they bumped it on the door.' A professionally curious care worker would:",
        options: ["Accept the explanation and move on", "Document the bruise accurately and the explanation given, and report to the manager for assessment", "Directly challenge the family member's account", "Assume it is true — family members know the person best"],
        correctIndex: 1,
        explanation: "Professional curiosity means documenting the observation (bruise — size, colour, location) and the explanation given, and reporting. The safeguarding team will assess. You do not need to investigate or challenge directly.",
      },
      {
        question: "Professional curiosity is best described as:",
        options: ["Being suspicious of all service users and their families", "Actively noticing, asking appropriate questions, and reporting concerns rather than accepting surface explanations without thought", "Formal investigation skills required only by managers", "Being nosy about people's personal lives"],
        correctIndex: 1,
        explanation: "Professional curiosity is a structured, compassionate approach to noticing and questioning. It is not suspicion or nosiness — it is professional engagement that protects vulnerable people.",
      },
      {
        question: "You have a vague feeling that something is not right with a service user, but you cannot identify specifically what. You should:",
        options: ["Wait until you have evidence before reporting", "Report your concern to your manager even without certainty — the safeguarding process will assess it", "Ask the service user directly if they are being abused", "Research safeguarding alone before involving anyone"],
        correctIndex: 1,
        explanation: "A gut feeling or sense that something is not right is a valid trigger for reporting. You do not need evidence — the safeguarding assessment process will investigate. Failing to report because of uncertainty is a common error identified in serious case reviews.",
      },
    ],
  },

  "Self-neglect": {
    content: `## Self-Neglect

Self-neglect is one of the most challenging safeguarding situations in home care because it sits at the intersection of a person's right to make their own choices and the care worker's duty to protect wellbeing. Getting the balance right requires understanding the legal framework.

**Care Act 2014** — self-neglect included as a category of abuse since 2014. CQC KLOE: S1.

## What Is Self-Neglect?

Self-neglect occurs when a person fails to care for themselves to a degree that threatens their health and safety. It includes:
- Refusing personal hygiene to the point of skin breakdown or infection
- Hoarding to the degree that the home is unsafe (structural risk, fire risk, rodent infestation)
- Refusing medical treatment for serious, deteriorating conditions
- Not eating or drinking, to the point of malnutrition or dehydration
- Refusal to engage with services intended to help

**It is different from choosing an unusual lifestyle.** Self-neglect involves significant harm to health or safety, not simply unconventional choices.

## Capacity and Self-Neglect

The key question in self-neglect is: **does this person have capacity to make this choice?**

- **If they have capacity:** they have the right to make choices that others consider unwise — including refusing care — as long as they understand the consequences. Your role is to ensure they have all the information to make that choice, document it, and report any concern about their safety.
- **If they lack capacity:** a best-interest process applies. You cannot override their wishes without a legal framework (MCA, Court of Protection).

Never assume that self-neglect automatically means a person lacks capacity.

## Signs of Self-Neglect

- Severe and chronic lack of personal hygiene
- Extremely poor home conditions — squalor, hoarding, structural hazards
- Serious untreated wounds or medical conditions
- Extreme weight loss
- Social withdrawal and complete disengagement from services
- Stockpiling or misusing medication

## Your Role

You are not expected to manage self-neglect on your own. Your role is:
1. **Observe and document** — describe what you see objectively (not judgementally)
2. **Engage compassionately** — build trust; do not lecture or shame
3. **Offer support** — *"I'm here if you want any help with..."*
4. **Report** — to your manager; the wider safeguarding team can arrange a multi-disciplinary approach

## Making Safeguarding Personal (MSP)

The Care Act principle of Making Safeguarding Personal means involving the person in decisions about their own safety — finding out what outcomes they want, and working with them rather than imposing solutions. Even in self-neglect, the person's voice must be central.`,

    workbook: `## Learner Workbook — Self-Neglect

---

### Activity 1 — Capacity and choice

Mrs B (76, mild dementia) refuses personal care and has been wearing the same clothes for two weeks. She is losing weight and her home is very cold.

Consider:
1. Does she likely have capacity to make these choices?
2. What action should you take?
3. Who else should be involved?

---

### Activity 2 — Self-neglect vs lifestyle choice

For each situation, decide if it is likely self-neglect (S) or an unusual lifestyle choice (L):

| Situation | S or L |
|---|---|
| Service user chooses to eat the same meal every day | |
| Service user has not washed in months and has open skin sores | |
| Service user hoards newspapers but the home is safe and clean | |
| Service user refuses all food and has lost 20% of body weight in 3 months | |

---

### Activity 3 — MSP approach

Write a sentence that demonstrates the Making Safeguarding Personal approach — how you would talk to a service user about a self-neglect concern while respecting their autonomy:`,

    lessonQuestions: [
      {
        question: "A service user with full capacity repeatedly refuses personal hygiene support. According to the MCA, you should:",
        options: ["Proceed with personal care regardless — hygiene is a health need", "Respect their choice, document the refusal and your response, ensure they understand the risks, and report to your manager", "Contact their family to override their decision", "Stop visiting as no care can be provided"],
        correctIndex: 1,
        explanation: "A person with capacity has the right to make decisions others consider unwise, including refusing care. Document, report, and ensure they have the information to understand the consequences. The wider team may explore mental health or other support.",
      },
      {
        question: "Self-neglect was formally included as a category of adult abuse under:",
        options: ["The Mental Capacity Act 2005", "The Health and Social Care Act 2008", "The Care Act 2014", "The Safeguarding Vulnerable Groups Act 2006"],
        correctIndex: 2,
        explanation: "Self-neglect was added as a formal category of abuse under the Care Act 2014, requiring local authorities to consider it under their safeguarding duties. Before this it was not formally included.",
      },
      {
        question: "What does 'Making Safeguarding Personal' (MSP) mean in practice?",
        options: ["Keeping safeguarding decisions confidential from the person concerned", "Involving the person in decisions about their own safety and working with them to achieve their desired outcomes", "Making decisions about the person on their behalf", "Prioritising staff safety over the person's preferences"],
        correctIndex: 1,
        explanation: "MSP is a Care Act principle that places the person at the centre of safeguarding. It means finding out what outcomes the person wants from a safeguarding process and working with them — not doing things to them.",
      },
    ],
  },

  "Domestic abuse": {
    content: `## Domestic Abuse

Domestic abuse affects people of all ages, genders, sexualities, and backgrounds. As a care worker visiting people in their homes, you may be uniquely positioned to recognise when a service user is living in an abusive situation — and to be the person they choose to disclose to.

**Domestic Abuse Act 2021.** **CQC KLOE:** S1. **Care Certificate Standard 10.**

## Definition

The Domestic Abuse Act 2021 defines domestic abuse as abusive behaviour by one person aged 16 or over towards another, where both are personally connected. It includes:
- Physical abuse
- Sexual abuse
- Coercive and controlling behaviour
- Psychological and emotional abuse
- Economic (financial) abuse
- Harassment and stalking

Domestic abuse occurs between **intimate partners** (including ex-partners) and **family members.** It does not require physical violence.

## Recognising Signs in Service Users

Service users in abusive relationships may:
- Appear anxious, withdrawn, or depressed — especially when a particular person is present
- Have injuries not consistent with their explanation
- Have a partner or family member who speaks for them, answers questions on their behalf, or will not leave them alone
- Express fear about going home or about a specific person visiting
- Have limited access to money or their own finances
- Minimise or excuse the abuser's behaviour

## Honour-Based Violence and Forced Marriage

Some people, particularly from certain communities, face honour-based violence (HBV) or forced marriage. Warning signs include:
- Isolation from friends and community
- Family surveillance of the person's movements
- Disclosures of threats related to family honour

HBV must be reported as a safeguarding concern through standard channels. **Do not approach the family** — this can significantly increase the risk to the person.

## When Someone Discloses Domestic Abuse

- **Listen carefully** — let them tell their story without interrupting
- **Believe them** — validate their experience: *"Thank you for telling me. I believe you."*
- **Do not promise confidentiality** — you have a duty to report
- **Do not judge or give advice** about whether to leave the relationship — this is their decision
- **Document the person's exact words** — their account is evidence
- **Report immediately** to your manager
- **Do not confront the abuser** — this increases risk to the person

## Supporting Safe Disclosure

Many people do not disclose immediately. Create space by:
- Visiting alone (without the potential abuser present)
- Using a private moment: *"If you ever feel unsafe at home, I'm someone you can talk to."*
- Knowing your local domestic abuse helpline number (National DA Helpline: 0808 2000 247)`,

    workbook: `## Learner Workbook — Domestic Abuse

---

### Activity 1 — Signs recognition

You visit a service user and her partner is present throughout. He answers all your questions on her behalf, and she does not make eye contact. When he briefly leaves the room she whispers, "He monitors everything I do."

What do you do in the moment? What do you do after the visit?

---

### Activity 2 — Responding to disclosure

A service user discloses that her adult son has been hitting her. Write what you would say to her and your next steps:

What you say:

Next steps:

---

### Activity 3 — What NOT to do

List three things you should NOT do when a service user discloses domestic abuse:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "A service user discloses that their partner has been hitting them. The most important thing to say first is:",
        options: ["'You should leave — this is not acceptable'", "'Thank you for telling me. I believe you' — and then explain you need to report it", "'Are you sure this is what happened?'", "'I will keep this between us'"],
        correctIndex: 1,
        explanation: "Validation is the first response — believe them and thank them for telling you. Promising confidentiality is wrong — you must report. Advising them to leave is not your role — this is their decision and can increase risk if poorly timed.",
      },
      {
        question: "You suspect domestic abuse is occurring but the person has not disclosed it. What should you do?",
        options: ["Do nothing until they tell you directly", "Look for an opportunity to speak to them privately, document observations, and report your concerns to your manager", "Confront the suspected abuser", "Tell the service user's family about your concerns"],
        correctIndex: 1,
        explanation: "Waiting for a disclosure is not required for reporting. Observed indicators and concerns are sufficient to raise a safeguarding concern. Speaking privately creates a safer space for disclosure.",
      },
      {
        question: "Domestic abuse under the Domestic Abuse Act 2021 includes:",
        options: ["Only physical violence between intimate partners", "A range of abusive behaviours including psychological, financial, and coercive control, between intimate partners and family members", "Only abuse between romantic couples", "Only abuse that leaves physical marks"],
        correctIndex: 1,
        explanation: "The Domestic Abuse Act 2021 has a broad definition covering psychological, financial, coercive, and sexual abuse as well as physical. It applies to family members and intimate partners including ex-partners.",
      },
    ],
  },

  "Whistleblowing": {
    content: `## Whistleblowing

Whistleblowing is the process of raising concerns about wrongdoing in the workplace — including abuse, unsafe care, fraud, or other illegal activities. As a care worker, you have both a professional duty and a legal right to whistleblow without fear of detriment.

**Public Interest Disclosure Act 1998 (PIDA).** **CQC KLOE:** S1. **Care Certificate Standard 10.**

## What Is Whistleblowing?

Whistleblowing means raising concerns in the public interest — specifically where you believe an action, omission, or situation puts people at risk or involves wrongdoing. In care, this typically involves:
- Abuse or neglect by a colleague
- Unsafe staffing levels or care standards
- Fraudulent reporting in care records
- Financial abuse of service users
- Pressure to cover up incidents or not report
- Poor practice that is being tolerated

Whistleblowing is different from a personal employment grievance — it is about public interest, not your personal working conditions.

## Your Legal Protection

The **Public Interest Disclosure Act 1998** protects workers who make qualifying disclosures in good faith. A qualifying disclosure is information that you reasonably believe shows:
- A criminal offence
- Breach of a legal obligation
- A miscarriage of justice
- A health or safety risk
- Environmental damage
- Deliberate concealment of any of the above

If you are dismissed or subjected to any detriment (demotion, harassment, victimisation) as a result of a protected disclosure, you may have a claim for unfair dismissal regardless of your length of service.

## How to Raise a Concern

**Step 1 — Internal:** Report to your line manager (or a more senior manager if your manager is the subject of the concern).

**Step 2 — Internal escalation:** If not resolved, escalate to a director or designated safeguarding lead.

**Step 3 — External:** If the concern is not addressed or you believe it will be covered up, report to an external body:
- **CQC** (Care Quality Commission) — concerns about regulated care
- **Local authority safeguarding team** — concerns about adult abuse
- **SCIE** or the **Disclosure and Barring Service (DBS)** — concerns about a specific person's fitness to work with vulnerable adults

**You are not required to use internal channels first** if you believe the concern will be suppressed or if there is imminent risk to someone.

## Creating a Culture of Speaking Up

Speaking up is not easy. Common barriers include:
- Fear of not being believed
- Fear of consequences for your career
- Loyalty to colleagues
- Uncertainty about whether the concern is "serious enough"

Remember: it is always better to raise a concern that turns out to be unfounded than to fail to raise one that causes serious harm. The organisation's whistleblowing policy should make this clear.

## Documentation

If you raise a whistleblowing concern, make a written record:
- Date and time
- What you witnessed or observed
- Who you reported to
- The response you received

Keep a copy for yourself.`,

    workbook: `## Learner Workbook — Whistleblowing

---

### Activity 1 — When to whistleblow

For each scenario, decide if this warrants a whistleblowing concern (Y/N) and to whom you would report:

| Scenario | Whistleblow? | Report to |
|---|---|---|
| A colleague speaks unkindly to a service user | | |
| You are asked to falsify care records | | |
| You disagree with how a colleague makes tea | | |
| A manager tells you not to document a fall | | |

---

### Activity 2 — Legal protection

What does the Public Interest Disclosure Act 1998 protect you from if you make a qualifying disclosure in good faith?

---

### Activity 3 — Reflection

What would prevent you from whistleblowing in your current workplace? What would help you overcome that barrier?`,

    lessonQuestions: [
      {
        question: "You witness a colleague falsifying a care record. You should:",
        options: ["Speak to the colleague privately and leave it at that", "Report to your manager as a whistleblowing concern; if your manager is involved, escalate higher or report to the CQC", "Say nothing — it is not your business", "Ask the service user if they mind"],
        correctIndex: 1,
        explanation: "Falsifying care records is a criminal offence and a breach of professional standards. This is a qualifying disclosure under PIDA. Report internally first; escalate externally if the concern is not addressed.",
      },
      {
        question: "The Public Interest Disclosure Act 1998 protects workers who make qualifying disclosures from:",
        options: ["Any legal action taken against them", "Dismissal and detriment as a result of the protected disclosure", "All negative consequences in the workplace", "Only dismissal, not other detriment"],
        correctIndex: 1,
        explanation: "PIDA protects workers from being dismissed or subjected to any detriment (demotion, harassment, victimisation) for making a protected disclosure in good faith. This protection applies regardless of length of service.",
      },
      {
        question: "You believe a concern will be covered up if you raise it internally. What should you do?",
        options: ["Drop the concern — you have done your part by trying internally", "Report directly to an external body (CQC, local authority safeguarding team) without having to go through internal channels first", "Wait and see if another colleague raises it", "Speak to the person subject to the concern"],
        correctIndex: 1,
        explanation: "You are not required to use internal channels if you reasonably believe the concern will be suppressed. External regulators — CQC, local authority safeguarding — can be contacted directly. PIDA still protects you.",
      },
    ],
  },

  "Lone-working safety": {
    content: `## Lone-Working Safety

Home care is inherently a lone-working role. You work in private homes, often alone with one vulnerable person, sometimes in unfamiliar neighbourhoods, at all hours. Understanding how to manage personal safety is essential — for yourself and indirectly for the people you support.

**Health and Safety at Work Act 1974.** **CQC KLOE:** S1 (safe staffing and working practices). **Care Certificate Standard 13.**

## Risk Assessment Before Lone Visits

Before any new visit, your manager should provide you with:
- Information about the service user and their household
- Any known risk factors (history of aggression, pets, environmental hazards)
- Emergency contact details
- The visit schedule and check-in protocol

If you are going to a new or unfamiliar address:
- Map the location before you go
- Know where your nearest A&E is
- Have your manager's and emergency contact numbers saved on your phone

## During the Visit

### On arrival
- Check the environment briefly as you enter — exits, other people present
- Trust your instincts — if something feels very wrong, you are not obliged to enter

### If you feel unsafe
- **Stay calm and de-escalate** — avoid confrontation
- **Create distance** — move towards an exit
- **Leave if necessary** — your safety is the priority
- **Call 999 if you are in immediate danger**
- **Call your manager immediately after leaving**

### Aggression from a service user
Aggression may be caused by dementia, fear, pain, or confusion — it is not always directed at you personally. Strategies:
- Speak calmly and slowly
- Do not argue or raise your voice
- Do not physically restrain unless life is immediately at risk (and never alone)
- Give space and time
- If you cannot de-escalate, leave and call your manager

## Check-In Protocols

Your employer should have a lone-working check-in system:
- Logging in and out of visits on a digital system
- Calling in if a visit is running significantly late
- Triggering an alert if a check-in is missed

Use the system every time — it exists to protect you.

## Travelling Safely

- Park in well-lit areas at night
- Be aware of your surroundings when returning to your car
- Do not leave care records, medication, or personal documents visible in the car
- Keep your phone charged and accessible (but in your pocket, not in your hand while walking)

## Documentation After an Incident

After any safety incident:
- Document exactly what happened — time, people involved, your response
- Report to your manager immediately
- Complete an incident report
- If you have been physically assaulted, you may also report to the police`,

    workbook: `## Learner Workbook — Lone-Working Safety

---

### Activity 1 — Risk assessment

Before a first visit to a new service user, list five pieces of information you would want from your manager:

1.
2.
3.
4.
5.

---

### Activity 2 — Scenario

You arrive at a service user's home and there is an unfamiliar man at the door who says he is visiting. He lets you in. The service user seems frightened and the man stands close to you throughout the visit. What would you do?

---

### Activity 3 — Check-in protocol

Write a brief description of how the check-in system at your organisation works (or how an ideal system would work if you are not sure):`,

    lessonQuestions: [
      {
        question: "You arrive at a service user's home and your instincts tell you something is very wrong. You should:",
        options: ["Enter and assess once inside", "Trust your instincts — you are not obliged to enter if you feel seriously unsafe; leave, call 999 if needed, and contact your manager", "Call your manager from outside before entering", "Ask a passing member of the public to come in with you"],
        correctIndex: 1,
        explanation: "Your safety comes first. You are not obliged to enter a situation you believe is dangerous. Trusting professional instincts is recognised as a key safety skill. Leave, ensure your safety, then report.",
      },
      {
        question: "A service user with dementia becomes physically aggressive during personal care. The most appropriate response is:",
        options: ["Restrain them to complete the essential care task", "Stop the task, create space, speak calmly, and leave if the aggression escalates — report to manager", "Call 999 immediately", "Continue the task as quickly as possible to minimise the duration"],
        correctIndex: 1,
        explanation: "Restraint without specific legal and clinical justification is unlawful and dangerous. De-escalation (calm tone, space, stopping the triggering task) is the correct approach. Leave if safety is at risk. Never continue a task that is triggering serious escalation.",
      },
      {
        question: "Your employer's lone-working check-in system requires you to log out of each visit. You forget to log out. This is:",
        options: ["A minor administrative issue with no safety impact", "A safety concern — a missed check-in may trigger a welfare concern response; your manager may try to contact you", "Acceptable occasionally", "Something to mention at your next supervision"],
        correctIndex: 1,
        explanation: "Check-in systems are safety-critical. A missed check-in may trigger an alert and a welfare response — meaning colleagues or a manager may visit or call your emergency contact. Use the system every time.",
      },
    ],
  },
};

export const SG_QUIZ: QQ[] = [
  { questionText: "How many categories of adult abuse are identified in the Care Act 2014?", options: ["Six", "Eight", "Ten", "Twelve"], correctAnswer: 2 },
  { questionText: "Financial abuse includes:", options: ["Only theft of cash", "Theft, fraud, misuse of benefits, and coercing someone to change a will", "Only actions by strangers", "Managing a relative's money with their permission"], correctAnswer: 1 },
  { questionText: "Professional curiosity means:", options: ["Being suspicious of all service users and families", "Actively noticing, asking appropriate questions, and not accepting surface explanations without thought", "Investigating allegations yourself", "Only asking questions when a concern is certain"], correctAnswer: 1 },
  { questionText: "When a service user discloses domestic abuse, you should first:", options: ["Advise them to leave", "Promise to keep it confidential", "Thank them for telling you, believe them, and explain you need to report it", "Contact the abuser to hear their side"], correctAnswer: 2 },
  { questionText: "Self-neglect was included as a formal category of adult abuse under:", options: ["MCA 2005", "HSCA 2008", "Care Act 2014", "GDPR 2018"], correctAnswer: 2 },
  { questionText: "The Public Interest Disclosure Act 1998 protects workers who whistleblow from:", options: ["All legal consequences", "Dismissal and detriment as a result of the protected disclosure", "Having their identity revealed", "Only dismissal"], correctAnswer: 1 },
  { questionText: "If you feel unsafe arriving at a service user's home, you should:", options: ["Enter and assess once inside", "Trust your instincts — leave if necessary, call 999 if in immediate danger, and report to manager", "Call your family for advice", "Always enter — service users' needs come first"], correctAnswer: 1 },
  { questionText: "Abuse can be carried out by:", options: ["Strangers only", "Family members only", "Anyone including colleagues, family, strangers, and other professionals", "Only people in a formal caring role"], correctAnswer: 2 },
  { questionText: "Making Safeguarding Personal (MSP) means:", options: ["Keeping safeguarding decisions confidential from the person", "Involving the person in safeguarding decisions and working towards their desired outcomes", "Making decisions for the person in their best interests only", "Prioritising safety over the person's wishes always"], correctAnswer: 1 },
  { questionText: "You need firm evidence of abuse before reporting a safeguarding concern.", options: ["True — evidence is required before reporting", "False — concerns and suspicions should be reported; you do not need evidence", "True — unless the abuse is physical", "False — but only for financial abuse"], correctAnswer: 1 },
];

// ══ END-OF-LIFE & PALLIATIVE CARE ════════════════════════════════════════

const EOL_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Comfort care": {
    content: `## Comfort Care in End-of-Life Care

Comfort care — also called palliative or end-of-life care — focuses on maximising quality of life when curative treatment is no longer possible or desired. As a care worker, you are often with the person in their final weeks, days, and hours.

**CQC KLOE:** C1, C2, W1. **Care Certificate Standard 15** — End-of-Life Care. **NICE NG31** — Care of dying adults.

## Principles of Comfort-Focused Care

- **Symptom management over cure** — the priority is comfort, dignity, and quality of life
- **Person-centred** — what matters most to this person? Their preferences about place of death, visitors, music, rituals?
- **Holistic** — physical, emotional, social, and spiritual needs
- **Advance care planning** — knowing the person's wishes (DNACPR, preferred place of care, advance decisions)

## Common Symptoms and Your Role

### Pain
- People at end of life may have prescribed regular pain relief (often opioid-based)
- Prompt medication promptly; document if refused or if you observe signs of uncontrolled pain
- Report any signs of distress or pain to your manager or the district nurse

### Breathlessness
- Breathlessness is common and very distressing
- Position upright or at a comfortable angle (care plan)
- Open a window — fresh air can help
- Fan directed at the face can reduce the sensation of breathlessness
- Reassure calmly; your presence is itself comforting

### Mouth care
- People at end of life often stop drinking; mouth care remains essential
- Use moistened foam swabs (not toothbrushes) to keep lips and mouth moist
- Apply lip balm to prevent cracking
- Ice chips (if the person can manage) can provide relief

### Skin care
- Repositioning becomes critical — skin integrity deteriorates rapidly at end of life
- Handle with extreme gentleness — skin may be very fragile and painful
- Report any changes to the district nurse

### Nutrition
- Reduced appetite is normal and expected; do not force food
- Small, frequent, favourite foods may be accepted
- Thirst can be managed with sips and mouth care

## The Four Aspects of Care

The palliative care framework addresses:
- **Physical** — symptom management
- **Psychological** — emotional support for person and family
- **Social** — relationships, dignity, meaningful contact
- **Spiritual** — what gives meaning to the person's life; religious or cultural rituals

You do not need specialist training to address these — your presence, kindness, and attention to the person's specific wishes fulfil much of this.

## Advance Care Plans and DNACPR

Know whether the service user has:
- A **Do Not Attempt Cardiopulmonary Resuscitation (DNACPR)** order — this means if their heart stops, resuscitation should not be attempted. If a DNACPR is in place, do NOT begin CPR; call 999 and inform them of the DNACPR
- A **preferred place of death** — many people wish to die at home; ensure this is documented and known to all involved
- An advance decision to refuse treatment (ADRT)

Ask your manager if you are unsure about any of these for a specific service user.`,

    workbook: `## Learner Workbook — Comfort Care

---

### Activity 1 — Comfort measures

List a comfort measure for each symptom common at end of life:

| Symptom | Comfort measure |
|---|---|
| Pain | |
| Breathlessness | |
| Dry mouth | |
| Skin fragility | |

---

### Activity 2 — DNACPR awareness

A service user has a DNACPR in place. During your visit they collapse and appear to have stopped breathing.

What do you do? What do you NOT do?

---

### Activity 3 — Reflection

Think about what a "good death" at home might look like. What would matter to you? How does this inform the care you want to provide?`,

    lessonQuestions: [
      {
        question: "A service user at end of life has a DNACPR in place. They collapse and appear to have stopped breathing. You should:",
        options: ["Begin CPR immediately", "Call 999, inform them of the DNACPR, and comfort the person; do not start CPR", "Call your manager and wait for instructions", "Begin CPR until you can confirm the DNACPR is valid"],
        correctIndex: 1,
        explanation: "A valid DNACPR means CPR should not be attempted. Call 999 and inform them of the DNACPR. Stay with the person and provide comfort. Starting CPR against a DNACPR goes against the person's documented wishes.",
      },
      {
        question: "A service user at end of life has a very dry mouth but is not able to swallow fluids safely. The most appropriate mouth care is:",
        options: ["Give sips of water to keep the mouth moist", "Use moistened foam swabs to moisten the lips and mouth, and apply lip balm", "Do not provide mouth care as they cannot swallow", "Use a toothbrush with toothpaste as normal"],
        correctIndex: 1,
        explanation: "Moistened foam swabs are safe for people who cannot swallow. They keep the mouth comfortable without aspiration risk. This is a core comfort care skill at end of life.",
      },
      {
        question: "A service user at end of life is eating very little. Their family is distressed and wants you to encourage them to eat more. You should:",
        options: ["Follow the family's wishes and encourage eating at every meal", "Explain that reduced appetite is normal and expected at end of life; offer small amounts of preferred foods without pressure; involve the palliative care team if the family need support", "Refer for a dietitian review immediately", "Force feed to maintain nutrition"],
        correctIndex: 1,
        explanation: "Reduced appetite is a natural part of dying. Forcing food causes distress and does not extend life. Small amounts of preferred foods without pressure respects the person's experience. The family may benefit from guidance from the palliative care team.",
      },
    ],
  },

  "Emotional support": {
    content: `## Emotional Support at End of Life

Dying is not only a physical process. The person facing death — and those who love them — experience a profound range of emotions: fear, sadness, anger, relief, peace, regret, and love. Providing emotional support at end of life is one of the most human and important aspects of your role.

**CQC KLOE:** C1, C2. **Care Certificate Standard 15.** NICE NG31.

## Emotional Responses to Dying

There is no single way to face death. People may experience:
- **Fear** — of pain, of what comes after, of losing control
- **Grief** — for their life, relationships, and identity
- **Anger** — at the situation, at God, at family
- **Sadness and depression**
- **Anxiety** — about their family's wellbeing after they die
- **Peace and acceptance** — especially when pain is well controlled and relationships are reconciled
- **Spirituality** — increased prayer, reflection, desire to see particular people or return to a specific place

All of these are normal. Your role is not to fix them but to bear witness.

## Providing Emotional Support

### Your presence
Often the most powerful support is simply being present, calm, and unhurried. Do not fill every silence with words. A comfortable silence communicates: *"I am here with you."*

### Active listening
Let the person talk about their fears, memories, and regrets without offering solutions. Reflect back what you hear: *"It sounds like that relationship meant a great deal to you."*

### Spiritual care
You do not need to share the person's beliefs to respect them. If a person wants to pray or wants religious items close, support this. If a person wants their clergy present, report this to the care team so it can be arranged.

### What NOT to say
- *"You'll be fine"* — dismisses their reality
- *"At least you've had a good life"* — minimises their grief
- *"I know how you feel"* — you cannot know
- *"Everything happens for a reason"* — may be hurtful or not aligned with their beliefs

Instead: *"I'm here with you."* *"That must be very difficult."* *"Tell me more about what's worrying you."*

## Supporting Families

Families face anticipatory grief — grieving before the death occurs. They may:
- Be angry — at medical staff, at each other, at the system
- Want to make every decision
- Be in denial
- Want to "do something" — pushing for active treatment when comfort is the care plan

Your role:
- Listen to family members with empathy
- Do not take sides in family disagreements
- Reinforce what the service user's wishes are
- Report family concerns or conflicts to your manager

## Your Own Emotional Wellbeing

End-of-life care is deeply emotionally demanding. It is normal to feel sad, to cry, or to need to process what you experience.

- Discuss your feelings in supervision
- Use peer support from colleagues
- Maintain your own activities outside work that restore your wellbeing
- Know when to ask for help — contact your GP if you are experiencing persistent low mood or burnout`,

    workbook: `## Learner Workbook — Emotional Support at End of Life

---

### Activity 1 — Things not to say

For each inappropriate phrase, write a more compassionate alternative:

1. "You'll be fine — don't think about it."
   Better response:

2. "At least you've had a good long life."
   Better response:

3. "I know exactly how you feel."
   Better response:

---

### Activity 2 — Reflection — your experience

Think of a time you provided care to someone who was unwell or distressed. What did you do or say that helped? What might you do differently now?

---

### Activity 3 — Your own wellbeing

List three ways you protect your own emotional wellbeing when working in emotionally demanding care situations:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "A service user at end of life says they are frightened of dying. The most appropriate response is:",
        options: ["Reassure them there is nothing to be afraid of", "Sit with them, acknowledge their fear, and listen without rushing to fix it: 'It's okay to feel frightened. I'm here with you.'", "Call the GP as this indicates a mental health crisis", "Tell them to focus on the positive time they have left"],
        correctIndex: 1,
        explanation: "Fear of dying is a normal response. Acknowledging it without dismissing or minimising it — and being present — is the most therapeutic response. Rushing to reassure or fix it denies the person's genuine experience.",
      },
      {
        question: "A family member is angry and says the care team are not doing enough to save their loved one. You should:",
        options: ["Agree and promise to raise it with the manager", "Listen with empathy, acknowledge their distress, and explain you will pass their concerns to your manager for the team to address", "Defend the care team's decisions", "Suggest the person be moved to hospital"],
        correctIndex: 1,
        explanation: "Families in anticipatory grief may express this through anger. Listening, acknowledging, and passing concerns to the manager is the right approach. Do not defend or dismiss, and do not make promises about care decisions.",
      },
      {
        question: "After a service user you supported for a long time dies, you feel very sad. What is the appropriate response?",
        options: ["Suppress your feelings — this is unprofessional", "Seek support through supervision, peer support, or your GP if the feelings are persistent", "Request to only work with new service users in future", "Take immediate sick leave"],
        correctIndex: 1,
        explanation: "Grief after losing a service user is a normal, human response. Using supervision and peer support is healthy and professional. Persistent low mood warrants GP assessment. The organisation has a duty to support staff wellbeing.",
      },
    ],
  },

  "Recognising final days": {
    content: `## Recognising the Final Days and Hours

The final days and hours of life have characteristic signs that allow the care team to anticipate death and prepare both the person and their family. Recognising these signs helps you provide appropriate care and ensures families are supported at the right time.

**NICE NG31** — Care of dying adults in the last days of life. **Care Certificate Standard 15.**

## Signs That Death May Be Near

No person dies exactly the same way — but common signs that suggest the final days or hours include:

### Changes in consciousness and cognition
- Increasing drowsiness — sleeping for most of the day
- Difficult to rouse or unresponsive
- Confusion or seeing people not present (terminal restlessness)
- Withdrawal from interaction

### Changes in breathing
- **Cheyne-Stokes breathing** — irregular pattern with periods of no breathing (apnoea)
- Noisy, rattling breathing ("death rattle") — due to secretions the person can no longer clear; not painful for the person but distressing for family
- Slower and shallower breathing

### Changes in circulation
- **Mottling** — a bluish-purple, blotchy discolouration of the skin, typically starting in the legs and knees; indicates circulatory shutdown
- Cold, clammy skin; colour changes
- Cyanosis (bluish tinge to lips and fingertips)

### Other signs
- Reduced or absent urine output
- Loss of ability to swallow
- Jaw relaxed and slightly open
- Eyes may be partially open

## What To Do When You Observe These Signs

1. **Do not panic** — these signs are expected in the dying process
2. **Contact your manager and the district nurse** (or the palliative care team) — they will guide next steps, including contacting the GP
3. **Inform the family** — if the service user has consented to family involvement; this is usually a manager or nurse communication but you should know who is being informed
4. **Continue comfort care** — mouth care, position, warmth, calm presence
5. **Respect the DNACPR** — do not start CPR if one is in place

## Supporting Family in the Final Hours

- Encourage family to speak to the person — hearing is believed to be one of the last senses to fade; words of love and permission to go can be meaningful
- Ensure privacy and dignity
- Be present but not intrusive — offer to stay or to give them private time
- After the death: call your manager; do not move the body until a clinician has confirmed death; contact the family with compassion

## After a Death at Home

After a service user dies at home:
- Call your manager immediately
- Do not leave until the manager advises — a doctor or nurse needs to confirm the death
- Complete care records accurately
- You may be asked to support the family in the immediate aftermath`,

    workbook: `## Learner Workbook — Recognising the Final Days

---

### Activity 1 — Signs of approaching death

List five signs that suggest a person may be in the final days or hours of life:

1.
2.
3.
4.
5.

---

### Activity 2 — Mottling and Cheyne-Stokes

Describe:
1. What mottling looks like and what it indicates:
2. What Cheyne-Stokes breathing sounds and looks like:

---

### Activity 3 — Supporting family

A family member is sitting with their dying mother and asks you, "Is she suffering?" What would you say and do?`,

    lessonQuestions: [
      {
        question: "You notice bluish-purple blotchy discolouration spreading across a service user's legs and knees. This is called:",
        options: ["Cyanosis", "Incontinence-associated dermatitis", "Mottling — indicating circulatory shutdown and a sign the person may be in their final hours or days", "Pressure damage from lying in one position"],
        correctIndex: 2,
        explanation: "Mottling is a recognised sign of imminent death — circulatory shutdown causes this distinctive discolouration. Report to your manager and the district nurse/palliative team so family can be informed and appropriate support arranged.",
      },
      {
        question: "A family member is distressed by the noisy, rattling breathing of their dying relative. You should:",
        options: ["Suction the throat to clear the secretions", "Explain that this is a normal part of the dying process and does not mean the person is in distress; offer calm reassurance and comfort", "Call 999 as this indicates respiratory distress", "Reposition the person onto their back"],
        correctIndex: 1,
        explanation: "The 'death rattle' is caused by secretions the person can no longer clear. It is more distressing for observers than it is for the dying person. Reassure family, report to the nurse, and continue comfort care. Suctioning is a clinical task.",
      },
      {
        question: "After a service user dies at home, your immediate action should be:",
        options: ["Move the body to a more dignified position and call the undertaker", "Call your manager and stay until advised — a clinician must confirm the death before any other steps", "Leave immediately out of respect for the family", "Complete the incident report and leave"],
        correctIndex: 1,
        explanation: "After a death at home you must call your manager immediately and stay until a doctor or nurse confirms the death. The body should not be moved before this confirmation. Your continued presence supports the family.",
      },
    ],
  },

  "Supporting families": {
    content: `## Supporting Families After a Death

The period immediately after a death — and in the days that follow — is one of the most difficult experiences a family faces. As a care worker who may have known the service user well, you have a meaningful role in supporting families with compassion, professionalism, and appropriate boundaries.

**CQC KLOE:** C1, C2. **Care Certificate Standard 15.**

## Immediately After the Death

**Your responsibilities:**
- Call your manager — this is your primary immediate action
- Remain calm and professional
- Ensure the person is treated with dignity — covered appropriately, in a peaceful setting
- Be available to the family — offer a presence, a seat, a glass of water
- Do not discuss your own opinions about the death, medical decisions, or what "should have" been different

**What happens next:**
- A doctor or nurse must confirm the death — do not call the funeral director until this occurs
- Your manager will coordinate the next steps
- The GP will be informed and will issue or arrange a death certificate

## Emotional Support for the Bereaved

Grief is not predictable. Family members may cry, be angry, be silent, be in shock, or seem outwardly calm. All of these are normal.

**What to offer:**
- Quiet, compassionate presence
- Practical support: *"Can I get you a cup of tea?"*
- Let them lead — if they want to talk about the person, listen
- Do not minimise: *"At least they are not suffering"* is not comforting to someone in acute grief
- Do not rush to leave — unless the family need privacy

**What NOT to do:**
- Do not share details of the death with non-family members
- Do not discuss the service user's care records with the family (data protection applies after death)
- Do not take personal items from the home
- Do not engage in conversations about inheritance, finances, or property

## Signposting Support

Bereaved families may need:
- Information about the death registration and funeral process — your manager can guide this
- Bereavement support services — Cruse Bereavement Support (0808 808 1677), Marie Curie, hospice bereavement services
- GP support — especially if family members are showing severe grief reactions

You can mention these services compassionately without pushing.

## Your Own Grief After a Death

It is normal and healthy to grieve the death of someone you have cared for. Allow yourself:
- To feel sad
- To discuss your feelings with a trusted colleague or in supervision
- To acknowledge the relationship you had

Unexplained sadness, difficulty sleeping, or difficulty carrying out your role after a bereavement warrants a conversation with your GP.

## Ongoing Contact with the Family

After the service user dies, your professional relationship with the family usually ends. Your manager will advise about any final visit to collect equipment or discharge care responsibilities. Avoid ongoing personal contact with the family — maintain professional boundaries even after a caring relationship.`,

    workbook: `## Learner Workbook — Supporting Families After a Death

---

### Activity 1 — Appropriate responses

For each thing a family member says, write a compassionate response:

1. "I don't know what to do — I can't think straight."
   Response:

2. "Did she suffer? Was she in pain?"
   Response:

3. "I'm so angry — why didn't the doctor do more?"
   Response:

---

### Activity 2 — What to do immediately after a death

List your three immediate actions after a service user dies in the home:

1.
2.
3.

---

### Activity 3 — Signposting

Write a simple, compassionate way to mention a bereavement support service to a family member who seems to be struggling:`,

    lessonQuestions: [
      {
        question: "Immediately after a service user dies at home, your first action is:",
        options: ["Call the funeral director", "Call your manager immediately and stay until a clinician confirms the death", "Leave the family alone for privacy", "Document the time of death in the care record"],
        correctIndex: 1,
        explanation: "Calling your manager immediately is the first action. A clinician must confirm the death before anything else can proceed (funeral director, death certificate, etc.). Stay and support the family.",
      },
      {
        question: "A bereaved family member asks you about care records from their relative's final months. You should:",
        options: ["Share what you remember — it will help them process the death", "Explain that care records are confidential and direct them to your manager or the organisation", "Provide a summary of observations you made", "Tell them to contact the GP for a copy"],
        correctIndex: 1,
        explanation: "Data protection applies to care records after death. Sharing record content without authorisation breaches confidentiality. Direct formal requests to your manager or the organisation's data controller.",
      },
      {
        question: "A family member you supported through a service user's death wants to maintain a friendship and stay in contact. You should:",
        options: ["Accept — the relationship has moved beyond professional", "Maintain professional boundaries; your role has ended; ongoing personal contact with family is not appropriate", "Ask your manager's permission", "Exchange personal contact details but keep it casual"],
        correctIndex: 1,
        explanation: "Professional boundaries apply even after a death. Maintaining ongoing personal relationships with the families of service users crosses a professional line. Be warm, be kind, but redirect — and do not give your personal contact details.",
      },
    ],
  },
};

export const EOL_QUIZ: QQ[] = [
  { questionText: "The primary aim of comfort (palliative) care is:", options: ["To cure the underlying illness", "To maximise quality of life and manage symptoms", "To prolong life at all costs", "To prepare for hospital admission"], correctAnswer: 1 },
  { questionText: "A service user has a DNACPR in place and collapses. You should:", options: ["Begin CPR immediately", "Call 999, inform them of the DNACPR, stay with the person; do not start CPR", "Call your manager and wait", "Begin CPR while calling for help"], correctAnswer: 1 },
  { questionText: "Mottling of the skin in a dying person indicates:", options: ["A pressure ulcer forming", "A skin infection requiring treatment", "Circulatory shutdown — a sign the person may be in their final hours", "Incontinence-associated dermatitis"], correctAnswer: 2 },
  { questionText: "The most appropriate mouth care for someone at end of life who cannot swallow is:", options: ["Normal toothbrush and toothpaste", "Moistened foam swabs and lip balm", "No mouth care — they cannot swallow so it is not needed", "Sips of water through a straw"], correctAnswer: 1 },
  { questionText: "Cheyne-Stokes breathing is:", options: ["Rapid, shallow breathing", "An irregular pattern with periods of apnoea — common in the final hours", "Noisy rattling from secretions", "Normal in sleeping older adults"], correctAnswer: 1 },
  { questionText: "Immediately after a service user dies at home, your first call should be to:", options: ["The funeral director", "Your manager", "The coroner", "The family GP"], correctAnswer: 1 },
  { questionText: "A bereaved family member asks about the content of care records. You should:", options: ["Share what you remember to help them", "Explain records are confidential and direct them to your manager or the organisation", "Provide a written summary", "Contact the GP to share records"], correctAnswer: 1 },
  { questionText: "When a family member is angry after a death, the best response is:", options: ["Defend the care team's decisions", "Dismiss the anger — it is irrational grief", "Listen with empathy, acknowledge their distress, and pass concerns to your manager", "Suggest they contact the CQC"], correctAnswer: 2 },
  { questionText: "Reduced appetite at end of life should be managed by:", options: ["Encouraging eating at every opportunity", "Offering small amounts of preferred foods without pressure; explaining it is expected", "Arranging a dietitian review urgently", "Fortifying all foods without discussing it with the person"], correctAnswer: 1 },
  { questionText: "After a service user's death, ongoing personal friendship with the bereaved family is:", options: ["Acceptable if the relationship was close", "Not appropriate — professional boundaries apply after the professional role has ended", "Acceptable with manager permission", "Expected as good practice"], correctAnswer: 1 },
];

// ══ RECORD KEEPING & DOCUMENTATION ═══════════════════════════════════════

const RK_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Accurate daily notes": {
    content: `## Accurate Daily Care Notes

Care notes are the written record of every visit, observation, and interaction. They are a legal document, a communication tool, and a safety mechanism. Poor care notes cause harm; excellent care notes protect service users and care workers.

**CQC KLOE:** S1, S2. **Regulation 17** — Good Governance. **Care Certificate Standard 14.**

## Why Accurate Notes Matter

- **Continuity of care** — the next care worker relies on your notes to understand what happened
- **Legal document** — care notes can be requested in legal proceedings, safeguarding enquiries, and CQC inspections
- **Safety** — missed deterioration, undocumented refusals, or absent observations can cause serious harm
- **Accountability** — care notes show what care was provided and by whom

## What Makes a Good Care Note?

### The 5 characteristics of good notes

| Characteristic | What it means |
|---|---|
| **Factual** | Record what you observed or was said — not your interpretation or diagnosis |
| **Objective** | Use neutral language; avoid value judgements |
| **Accurate** | Get details right — time, amounts, side, location |
| **Timely** | Write as soon as possible after the visit; never backdate |
| **Person-centred** | Write about the person as a whole, not just the task completed |

### What to include

- Date, time, and your name/signature
- What care was provided
- Service user's response and participation
- Any observations — physical, emotional, behavioural
- Any concerns and what you did about them
- Any refusals and your response
- Any medication prompted or administered
- Fluid and nutrition intake (as care-planned)
- Any communications with family, manager, or other professionals

## Examples

**Poor note:** *"All care done. OK."*
— No detail. No observations. Not useful to anyone.

**Better note:** *"08:15 — attended for morning call. Mr B was responsive and in good spirits. Assisted with full strip wash — he declined to wash his own face today. Noted redness (approx 2cm diameter) on right heel, non-blanching — photographed and reported to Chloe (manager) at 08:45, who has arranged district nurse visit today. Oral care completed. Breakfast offered — ate approximately half portion of toast and porridge, drank one cup of tea. MAR chart signed for morning medication (2 x Amlodipine 5mg). Left at 09:10. — J. Smith"*

## Common Mistakes

- **Jargon or abbreviations** that others may not understand — write in full
- **Leaving notes blank** — "nothing to report" is not an acceptable entry; describe the visit
- **Copying from previous entries** — every visit is different; every entry should reflect this visit
- **Writing notes hours later** — accuracy reduces with time; memory is not reliable
- **Sharing care notes with people who are not authorised** — data protection`,

    workbook: `## Learner Workbook — Accurate Daily Notes

---

### Activity 1 — Evaluating a care note

Read this care note and identify three things wrong with it:

*"10am — visited Mr K. Did his care. He seemed fine. Gave tablets. Left 10:30."*

Problems:
1.
2.
3.

Rewrite the note with the same information but in a properly detailed format:

---

### Activity 2 — Objectivity check

Rewrite each subjective statement as an objective observation:

1. "He was in a terrible mood today."
   →

2. "She didn't eat much — she never does."
   →

3. "He seemed drunk or something."
   →

---

### Activity 3 — Key elements checklist

List eight things that should be included in every care note:

1.
2.
3.
4.
5.
6.
7.
8.`,

    lessonQuestions: [
      {
        question: "Which of the following is an objective care note entry?",
        options: ["'She was in a bad mood — probably tired.'", "'Observed redness approx 2cm on left heel; non-blanching; reported to manager at 09:30.'", "'He seemed fine — better than yesterday.'", "'She ate well — looked happy.'"],
        correctIndex: 1,
        explanation: "Objective notes describe what was observed specifically and factually — size, location, what was said or done. Subjective interpretations ('bad mood', 'fine') tell us little and cannot be acted upon clinically.",
      },
      {
        question: "The BEST time to write a care note is:",
        options: ["At the end of the day for all visits combined", "During the visit to save time", "As soon as possible after the visit, while details are fresh", "At your next shift when you have more time"],
        correctIndex: 2,
        explanation: "Accuracy decreases with time — memory is not reliable for details like fluid intake, observations, and times. Write notes as soon as possible after each visit.",
      },
      {
        question: "A service user refuses their morning medication. The correct care note entry is:",
        options: ["Leave the medication section blank", "'Service user declined two Amlodipine 5mg tablets at 08:20. Said she felt sick. Reported to manager at 08:30 — [manager name].' MAR chart marked R with reason.", "'Tablets not given — see manager.'", "'Medication refused — will try again next visit.'"],
        correctIndex: 1,
        explanation: "Refusals must include the specific medication, time, reason given, your response, and who you reported to. The MAR chart also requires the R code with a reason. 'Refused' alone without context is insufficient.",
      },
    ],
  },

  "Incident reporting": {
    content: `## Incident Reporting

Every incident — from a minor fall to a medication error to a safeguarding concern — must be reported and documented. Incident reporting is not an admission of failure; it is a professional and legal obligation that protects service users and enables learning.

**Regulation 20** — Duty of Candour. **RIDDOR 2013.** **CQC KLOE:** S1.

## What Is a Reportable Incident?

An incident is any event that has caused or could have caused harm, loss, or damage. In home care, reportable incidents include:

- **Falls** — including near misses where the person almost fell
- **Medication errors** — wrong medication, wrong dose, wrong time, missed dose
- **Safeguarding concerns** — any suspected or actual abuse or neglect
- **Injuries** — to service user or care worker
- **Aggressive incidents** — including verbal threats
- **Pressure ulcers** — new development or deterioration
- **Unexpected deaths** — any death not expected imminently
- **Equipment failures** — hoist breakdown, alarm not working
- **Data breaches** — care records left in wrong location, shared inappropriately
- **Near misses** — events that could have caused harm but did not

Near misses are as important as actual incidents — they reveal system failures before harm occurs.

## The Duty of Candour

**Regulation 20** requires that when something goes wrong in care:
- The service user (and their family, if appropriate) must be told
- An apology must be given
- The person must receive an explanation of what happened
- Information must be provided about further enquiries

As a care worker, your duty of candour means:
- Being honest when an error occurs
- Not covering up incidents
- Reporting promptly
- Cooperating with any investigation

## Completing an Incident Report

Most employers have an incident report form. A good incident report includes:
- Date, time, and location of the incident
- Who was involved
- A factual description of what happened (using the same objective writing principles as care notes)
- Any witnesses
- Immediate actions taken
- Whether emergency services were called
- Follow-up actions recommended

**What NOT to write:** speculation about causes, blame of individuals, subjective opinions.

## RIDDOR Reporting

The **Reporting of Injuries, Diseases and Dangerous Occurrences Regulations 2013 (RIDDOR)** requires employers to report to the Health and Safety Executive (HSE) certain categories of workplace injury and accident. As a care worker, you may need to inform your manager if:
- You suffer a fracture or hospital admission from a workplace incident
- A service user dies or suffers a specified injury as a result of a work-related incident

Your employer handles the RIDDOR report — but you must report the incident so they can.`,

    workbook: `## Learner Workbook — Incident Reporting

---

### Activity 1 — Is this an incident?

Tick which of the following require an incident report:

| Event | Incident? |
|---|---|
| A service user has a fall — no injury apparent | |
| A care worker slips on a wet floor and catches themselves | |
| Medication is given at the wrong time by 2 hours | |
| A service user declines a biscuit | |
| A care worker notices a new Category 1 pressure ulcer | |

---

### Activity 2 — Writing an incident description

A service user fell from their bed onto the floor. They were not injured. You arrived during the incident and helped them. Write the factual description for the incident report:

---

### Activity 3 — Duty of candour

What does the duty of candour require you to do when something goes wrong in care? List three things:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "A care worker realises they administered the wrong medication to a service user 2 hours ago. What should they do?",
        options: ["Say nothing and hope there is no adverse effect", "Report immediately to manager, complete an incident report, and monitor the service user for adverse effects", "Administer the correct medication straight away and note in the MAR", "Wait and see if the service user develops any symptoms"],
        correctIndex: 1,
        explanation: "A medication error requires immediate reporting — the manager needs to assess risk to the service user and arrange GP review if needed. An incident report must be completed. Honesty is required under the duty of candour.",
      },
      {
        question: "Near misses (events that could have caused harm but did not) should be reported because:",
        options: ["They are legally required to be reported to the HSE", "They reveal system failures before harm occurs and allow learning and prevention", "Near misses are only relevant if injury occurred", "They are only reported if a second worker witnessed them"],
        correctIndex: 1,
        explanation: "Near misses are early warning signals. They identify the same hazards and failures as actual incidents but without the harm. Reporting and investigating them prevents future harm — this is a core safety principle.",
      },
      {
        question: "The Duty of Candour (Regulation 20) requires that when something goes wrong in care:",
        options: ["It must be reported to the CQC within 24 hours", "The service user must be told, given an apology, and provided with an explanation", "It is kept internal and handled through supervision", "Only the manager needs to know"],
        correctIndex: 1,
        explanation: "The Duty of Candour requires organisations and their staff to be open and honest with service users when things go wrong. This includes telling the person, apologising, and explaining what happened — regardless of whether harm resulted.",
      },
    ],
  },

  "Communication logs": {
    content: `## Communication Logs and Handover

In home care, multiple care workers may visit the same service user across a day or week. Effective handover and communication logs are what maintain continuity — they are the thread that keeps care consistent even as workers change.

**Regulation 17** — Good Governance. **CQC KLOE:** S1.

## What Is a Handover?

A handover is the transfer of information, responsibility, and accountability from one care worker (or shift) to the next. In home care it typically happens through:
- **Written care notes** in the home care diary or digital app
- **Verbal handover** at shift change or team meeting
- **Phone calls** when urgent concerns need immediate attention
- **Communication books** in the service user's home

## What Effective Handover Looks Like

### Content of a good handover

A handover should cover:
- The service user's current condition compared to their normal baseline
- Any changes since the previous visit
- Any concerns raised (clinical, safeguarding, social)
- Outstanding actions — what has been escalated, to whom, and what response was given
- Medication changes or notes from prescribers
- Any appointments or visits expected
- Key things to watch for at the next visit

### SBAR for handover

SBAR is useful for verbal handover too:
- **S** — Situation: *"Mrs R has been more confused than usual since yesterday"*
- **B** — Background: *"She has a history of UTIs and is on antibiotics currently"*
- **A** — Assessment: *"She seems improved today but not back to her baseline"*
- **R** — Recommendation: *"Continue to monitor fluid intake and urine colour; report any worsening to manager"*

## The Communication Book / Homecare Diary

Many service users have a communication book or homecare diary in the home. It is an informal but important record:
- **Every worker signs in and out** with time and name
- **Any communication from the GP, district nurse, family, or pharmacist** is noted
- **Anything unusual** is flagged for the next worker

Write legibly and professionally — the service user and their family may read this.

## When Communication Breaks Down

Handover failures are a significant cause of harm in care. Common failures:
- Failing to document a concern because "the next worker will notice"
- Verbal handover without written record
- Not reading the previous note before starting care
- Assuming the care plan reflects the current situation (care plans are not always up to date)

Always read the previous note before starting your care tasks. If something has changed, update the care plan through your manager.`,

    workbook: `## Learner Workbook — Communication Logs and Handover

---

### Activity 1 — SBAR handover practice

Use SBAR to write a verbal handover for this situation:

Mr P usually eats well and is alert. Today he seemed very tired, only ate half his breakfast, and reported chest pain earlier in the morning. You called the manager and were advised to monitor. He had no further pain during your visit.

**S:**
**B:**
**A:**
**R:**

---

### Activity 2 — Communication book entry

Write a communication book entry for the above visit with Mr P:

---

### Activity 3 — Handover failure scenario

You are about to start your morning visit. You notice the previous worker has not filled in any notes for yesterday's afternoon visit. What should you do?`,

    lessonQuestions: [
      {
        question: "Before starting care at a service user's home, you should always:",
        options: ["Begin care immediately to save time", "Read the previous care note to understand what happened at the last visit and identify any current concerns", "Ask the service user to tell you what happened yesterday", "Assume everything is as usual unless the service user tells you otherwise"],
        correctIndex: 1,
        explanation: "Reading the previous note is essential — it may contain concerns to monitor, changes in condition, medication updates, or outstanding actions that affect the care you provide. Starting without it risks missing important information.",
      },
      {
        question: "The SBAR framework is useful for handover because:",
        options: ["It saves time by being very brief", "It provides a structured format that ensures all key clinical information is communicated consistently", "It is a legal requirement", "It replaces written care notes"],
        correctIndex: 1,
        explanation: "SBAR (Situation, Background, Assessment, Recommendation) gives a clear, consistent structure to verbal or written handover. It ensures the most important clinical information is communicated in a logical order.",
      },
      {
        question: "You have an important concern about a service user that needs to be passed to the next care worker. Relying on verbal handover alone (no written note) is:",
        options: ["Acceptable for urgent matters", "Insufficient — concerns must be documented in writing as well as communicated verbally", "Best practice when the information is sensitive", "Required under GDPR"],
        correctIndex: 1,
        explanation: "Verbal handover is valuable but not a substitute for written documentation. If the next worker is not reached, or if the information is later disputed, there is no record. Always write it down.",
      },
    ],
  },

  "Confidentiality and GDPR": {
    content: `## Confidentiality and GDPR in Home Care

Every piece of information about a service user — their medical history, care needs, family relationships, and daily routine — is personal and private. Maintaining confidentiality and complying with data protection law are fundamental professional obligations.

**UK GDPR (General Data Protection Regulation).** **Data Protection Act 2018.** **Caldicott Principles.** **CQC KLOE:** S1.

## The Legal Framework

The UK GDPR (which retained the EU GDPR post-Brexit, supplemented by the Data Protection Act 2018) governs how personal data must be handled. Key principles:

| Principle | Meaning |
|---|---|
| **Lawfulness, fairness, transparency** | Data is processed lawfully and the person knows how their data is used |
| **Purpose limitation** | Data is collected for a specific purpose and not used for other purposes |
| **Data minimisation** | Only the minimum necessary data is collected and shared |
| **Accuracy** | Data must be accurate and up to date |
| **Storage limitation** | Data is kept only as long as necessary |
| **Integrity and confidentiality** | Data is protected from unauthorised access or loss |

Health and care data is **special category data** under GDPR — it has the highest level of protection.

## Your Confidentiality Obligations

As a care worker you have access to highly personal information. You must:
- Share information only on a **need to know** basis — not with everyone who asks
- Not discuss service users with people outside the care team
- Not discuss one service user's information with another service user
- Not post anything about service users on social media — even without using their name (if they could be identified)
- Keep physical care records secure — do not leave them visible in your car or at home
- Use secure digital systems as directed by your employer

## When Sharing Is Permitted

Confidentiality is not absolute. You can share information when:
- **The person has given consent**
- **There is a safeguarding concern** — sharing overrides confidentiality if needed to protect someone from serious harm
- **It is in the public interest** — rare cases involving serious crime or public health
- **You are legally required to share** — by a court order or statutory authority

## Data Breaches

A personal data breach is any accidental or unlawful destruction, loss, alteration, or disclosure of personal data. Examples:
- Leaving care records in a service user's garden
- Emailing care information to the wrong person
- Losing a work phone with service user data
- Verbal disclosure to an unauthorised person

If you suspect a data breach:
1. **Report immediately** to your manager — do not wait
2. **Contain if possible** — retrieve records if left in public
3. The organisation has **72 hours** to notify the ICO if the breach is likely to cause risk to the individual

Your manager will handle the ICO notification — but you must tell them immediately.`,

    workbook: `## Learner Workbook — Confidentiality and GDPR

---

### Activity 1 — Need to know

For each request, decide if you should share the information and why:

| Request | Share? (Y/N) | Why |
|---|---|---|
| The district nurse asks about a service user's continence care | | |
| A service user's neighbour asks how they are | | |
| A GP requests confirmation of a service user's medication list | | |
| A family member asks why their relative has a new bruise | | |

---

### Activity 2 — Social media scenario

A care worker posts on Facebook: "Had a tough day — one of my lovely ladies was really poorly today. Really worried about her." No name is used.

Why is this a potential data breach? What should the care worker have done instead?

---

### Activity 3 — Data breach scenario

You realise you have left a service user's printed care plan in a café. What do you do?`,

    lessonQuestions: [
      {
        question: "A service user's neighbour asks you how they are doing since they are worried about them. You should:",
        options: ["Tell them — they are concerned and mean well", "Politely decline to share any information — the neighbour is not authorised to receive personal care information", "Tell them the basics but not medical details", "Ask the service user if it is okay before answering"],
        correctIndex: 1,
        explanation: "Even well-meaning requests do not override confidentiality. The neighbour is not authorised to receive personal health information. If you are uncertain, always err on the side of not sharing.",
      },
      {
        question: "You discover you have left a service user's care records on the bus. What should you do?",
        options: ["Go back to the bus company and ask them to look for it", "Report the breach to your manager immediately so they can assess the risk and potentially report to the ICO", "Hope no one looks at them and report it at the next team meeting", "Contact the service user's family to apologise"],
        correctIndex: 1,
        explanation: "This is a data breach. Report immediately — your employer has 72 hours to notify the ICO if the breach carries risk. Your manager must know immediately. Delaying makes the breach worse.",
      },
      {
        question: "Confidentiality can be overridden without consent in which of the following situations?",
        options: ["When a family member is very worried and asks directly", "When there is a safeguarding concern — sharing is needed to protect someone from serious harm", "When the information would benefit the person's care team", "When the information is more than 5 years old"],
        correctIndex: 1,
        explanation: "The primary justification for overriding confidentiality without consent is safeguarding — protecting someone from serious harm. Public interest and legal requirements are the other exceptions. Family concern alone does not justify breaking confidentiality.",
      },
    ],
  },
};

export const RK_QUIZ: QQ[] = [
  { questionText: "Which of the following is an objective care note entry?", options: ["'She seemed fine — better than yesterday'", "'He was confused and aggressive'", "'Redness approx 2cm on left heel, non-blanching, reported to manager at 09:30'", "'Did all care. No problems.'"], correctAnswer: 2 },
  { questionText: "Care notes should be written:", options: ["At the end of the working day", "As soon as possible after the visit", "Before the visit to save time", "Once a week at the team meeting"], correctAnswer: 1 },
  { questionText: "Which of the following must be included in every incident report?", options: ["Your personal opinion about who is at fault", "Factual description of what happened, date, time, persons involved, and actions taken", "Only the outcome of the incident", "A diagnosis of any injury"], correctAnswer: 1 },
  { questionText: "The Duty of Candour (Regulation 20) requires:", options: ["All incidents to be reported to the HSE", "Honesty with service users when something goes wrong, including an apology and explanation", "Confidential handling of all incidents internally", "Incident reports to be completed within 48 hours"], correctAnswer: 1 },
  { questionText: "Health and care data is classified under UK GDPR as:", options: ["Standard personal data", "Sensitive personal data requiring basic protection", "Special category data with the highest level of protection", "Public data that can be shared freely"], correctAnswer: 2 },
  { questionText: "Before beginning your care tasks, you should always:", options: ["Ask the service user what happened yesterday", "Read the previous care note", "Assume everything is as usual", "Start with medication first"], correctAnswer: 1 },
  { questionText: "A data breach must be reported to your manager:", options: ["At the next team meeting", "Within a week", "Immediately — your employer has 72 hours to notify the ICO", "Only if personal data was accessed by an unauthorised person"], correctAnswer: 2 },
  { questionText: "SBAR stands for:", options: ["Safety, Behaviour, Assessment, Review", "Situation, Background, Assessment, Recommendation", "Summary, Background, Action, Report", "Situation, Behaviour, Analysis, Response"], correctAnswer: 1 },
  { questionText: "A family member asks how their relative is doing. Sharing care information with them is:", options: ["Always appropriate — family have the right to know", "Appropriate only if the service user has given consent or there is a safeguarding concern", "Never appropriate under GDPR", "Only appropriate if they are named on the care plan"], correctAnswer: 1 },
  { questionText: "Near misses in care should be reported because:", options: ["They are legally required under RIDDOR always", "They are only relevant if injury occurred", "They reveal system failures before harm occurs and allow preventive action", "They only matter if witnessed by a second worker"], correctAnswer: 2 },
];

// ══ SPECIALIST CONDITIONS ═════════════════════════════════════════════════

const SC_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Parkinson's": {
    content: `## Parkinson's Disease in Home Care

Parkinson's disease is a progressive neurological condition caused by the loss of dopamine-producing cells in the brain. It affects approximately 1 in 500 people in the UK, with most diagnosed over 60. Understanding Parkinson's is essential for providing safe, effective home care.

**Care Certificate Standard 9.** CQC KLOE: S2, C1.

## Core Symptoms (Parkinson's Triad)

| Symptom | Description |
|---|---|
| **Tremor** | Resting tremor (shaking when not moving); often in hands; may affect jaw and legs |
| **Rigidity** | Muscle stiffness; resistance throughout the range of movement; painful |
| **Bradykinesia** | Slowness of movement; takes much longer to initiate and complete tasks |

**Postural instability** (balance problems) is often added as a fourth core feature.

## Other Common Features

- **Freezing episodes** — sudden inability to move, often when starting to walk or passing through doorways
- **Shuffling gait** — short steps; difficulty turning
- **Dysarthria** — slurred, quiet, or monotone speech
- **Dysphagia** — swallowing difficulty; aspiration risk
- **Constipation** — very common; report if the person has not had a bowel movement for 3+ days
- **Urinary urgency** — increased urgency and sometimes incontinence
- **Dementia** — develops in approximately 80% of people with Parkinson's over time
- **Depression and anxiety** — very common; may be under-reported
- **REM sleep behaviour disorder** — vivid dreams, acting out sleep

## Medication — Critical Timing

Parkinson's medication (most commonly **Levodopa**) must be given at the **exact prescribed time** every day. Even a 30-minute delay can cause significant symptom worsening — freezing, falls, and severe rigidity.

**Never** delay Parkinson's medication or decide to give it later for convenience. Medication timing is a clinical priority. Report any refusal or inability to take medication immediately.

## Supporting Safe Care

- **Allow extra time** for all tasks — rushing causes increased anxiety and worsening symptoms
- **Freezing:** do not physically push — use verbal cues ("big step"), visual cues (a line on the floor), or rhythmic sound (counting, music)
- **Falls:** Parkinson's carries very high falls risk; clear pathways, appropriate footwear, handrails
- **Swallowing:** soft or minced food if dysphagia is noted; upright position for meals; report any choking
- **Communication:** allow time for the person to finish speaking; do not complete their sentences
- **Medication prompting:** prompt at exactly the prescribed time`,

    workbook: `## Learner Workbook — Parkinson's Disease

---

### Activity 1 — Core symptoms

Describe the Parkinson's triad (three core motor symptoms) in your own words:

1.
2.
3.

---

### Activity 2 — Freezing episode

Mr D has Parkinson's and freezes at the kitchen doorway during your visit. He cannot take another step. What should you do?

---

### Activity 3 — Medication timing

Mrs A's Levodopa is due at 8:00am. You are running late and arrive at 8:40am. What should you do?`,

    lessonQuestions: [
      {
        question: "A service user with Parkinson's freezes in the doorway and cannot move. The most appropriate response is:",
        options: ["Physically push them through the doorway", "Use verbal cues ('big step'), visual cues such as a line on the floor, or rhythmic sound to help initiate movement", "Call 999 — this may be a stroke", "Leave them and return later"],
        correctIndex: 1,
        explanation: "Freezing is a Parkinson's symptom, not a stroke. Physical pushing can cause falls and increased distress. Auditory and visual cues help re-initiate movement in most cases.",
      },
      {
        question: "Parkinson's medication (Levodopa) is due at 9:00am. You arrive late at 9:45am. You should:",
        options: ["Give it as soon as you arrive and document the late administration — report to your manager", "Skip it as it is too late and give double at the next dose", "Wait until the next scheduled dose", "Give it at a different time in future to help you keep to your schedule"],
        correctIndex: 0,
        explanation: "Parkinson's medication must be given as close to the prescribed time as possible. A 45-minute delay causes clinically significant symptom worsening. Give immediately, document accurately with the actual time, and report to your manager.",
      },
      {
        question: "Which of the following is particularly important to report urgently in a person with Parkinson's?",
        options: ["A slight tremor increase", "Three or more days without a bowel movement — constipation is common and can become serious", "Slight increase in speech quietness", "A preference to sleep longer in the mornings"],
        correctIndex: 1,
        explanation: "Constipation is very common in Parkinson's and can become severe (impaction). Three or more days without a bowel movement should be reported so laxatives or intervention can be arranged.",
      },
    ],
  },

  "Stroke": {
    content: `## Stroke Awareness and Post-Stroke Care

Stroke is a medical emergency and also one of the most common reasons for ongoing home care support. Understanding both how to recognise a new stroke and how to support someone living with the effects of stroke is essential in your role.

**CQC KLOE:** S2, W1. **Care Certificate Standard 13.**

## Recognising a New Stroke — FAST

**FAST** is the public-facing acronym for stroke recognition:

| Letter | Sign |
|---|---|
| **F** — Face | Drooping or weakness on one side; uneven smile |
| **A** — Arms | Weakness or numbness; one arm drifts downward when both raised |
| **S** — Speech | Slurred, confused, or unable to speak |
| **T** — Time | Call 999 immediately if ANY of these signs are present |

**BE-FAST** is an extended version used by healthcare professionals:

- **B** — Balance: sudden loss of balance
- **E** — Eyes: sudden vision change or double vision
- Then FAST as above

Time is critical — stroke is treated with thrombolysis (clot-busting drugs) which must be given within 4 hours of symptom onset. Minutes lost = brain cells lost. **Call 999 immediately.**

## Effects of Stroke

The effects depend on which part of the brain is affected:

| Area | Possible effects |
|---|---|
| **Right hemisphere** | Left-sided weakness; visual field loss to the left; neglect of the left side |
| **Left hemisphere** | Right-sided weakness; aphasia (language difficulties — expressing and/or understanding) |
| **Cerebellum** | Balance and coordination problems |
| **Brain stem** | Swallowing difficulty, breathing problems |

## Supporting Someone Living With Stroke

### Hemiplegia (one-sided weakness)
- Support the weaker side during transfers — the affected limb first in dressing
- Encourage use of the affected arm/leg where possible (rehabilitation approach)
- Support from the affected side during walking to prevent falls

### Aphasia (communication difficulty)
- Allow extra time — never rush or finish sentences
- Yes/no questions if speech is very limited
- Use pictures, written words, or gesture to supplement
- Never assume the person cannot understand because they cannot speak

### Dysphagia (swallowing difficulty)
- Very common post-stroke; high aspiration risk
- Follow the care plan regarding texture modification and thickened fluids
- Upright position for all meals
- Report any new coughing or choking

### Unilateral neglect
- The person may not perceive the weaker side of their body
- Present information from the stronger side
- Encourage awareness of the neglected side through rehabilitation activities

### Emotional effects
- Depression and emotionalism (crying or laughing uncontrollably) are common after stroke
- Approach with empathy; report any significant change in mood`,

    workbook: `## Learner Workbook — Stroke

---

### Activity 1 — FAST recognition

You are at a service user's home. They suddenly develop slurred speech and cannot raise their left arm. What do you do?

List your actions step by step:

1.
2.
3.

---

### Activity 2 — Effects of stroke

List two ways you would adapt your communication for a service user with aphasia (expressive language difficulty):

1.
2.

---

### Activity 3 — Dressing and transfers

A service user has right-sided weakness following a stroke. They need help getting dressed. Which side goes in the sleeve first and why?`,

    lessonQuestions: [
      {
        question: "A service user suddenly develops facial drooping on one side and cannot speak clearly. You should:",
        options: ["Wait and see if it resolves in 30 minutes", "Call 999 immediately — these are FAST signs of stroke", "Call your manager for guidance", "Give them water to drink and monitor"],
        correctIndex: 1,
        explanation: "Facial drooping and speech difficulty are classic FAST signs. Stroke is a time-critical emergency — thrombolysis must be given within 4.5 hours. Call 999 immediately.",
      },
      {
        question: "A service user post-stroke has aphasia — they understand you but cannot speak easily. You should:",
        options: ["Speak more loudly so they can process the words better", "Give them time, use yes/no questions, consider pictures or writing, and never finish their sentences for them unless asked", "Assume they also have difficulty understanding and use very simplified language only", "Stop attempting conversation as it causes frustration"],
        correctIndex: 1,
        explanation: "Aphasia affects expression and/or comprehension — but the person's intelligence and personhood are intact. Give time, use supportive communication strategies, and always treat them with dignity.",
      },
      {
        question: "Why is time so critical when a stroke is suspected?",
        options: ["Stroke symptoms resolve on their own within an hour if treated quickly", "Thrombolysis (clot-busting treatment) must be given within hours and delays mean more brain damage", "Hospital transfer is needed for documentation purposes", "Pain relief can only be given within the first hour"],
        correctIndex: 1,
        explanation: "Every minute without treatment during a stroke, 1.9 million brain cells are estimated to die. Thrombolysis is time-limited. 'Time is brain' — calling 999 immediately gives the best chance of recovery.",
      },
    ],
  },

  "Diabetes": {
    content: `## Diabetes Awareness in Home Care

Diabetes is one of the most common conditions encountered in home care. Over 4.3 million people in the UK have diabetes. Safe support requires understanding the difference between Type 1 and Type 2, recognising hypoglycaemia, and following the care plan precisely.

**Care Certificate Standard 9.** CQC KLOE: S2.

## Types of Diabetes

| Type | Description | Treatment |
|---|---|---|
| **Type 1** | Autoimmune; pancreas produces no insulin; usually diagnosed in younger people | Insulin by injection or pump — essential for life |
| **Type 2** | Insulin resistance; usually in adults; lifestyle factors play a role | Diet, oral medication, and sometimes insulin |
| **LADA** | Latent autoimmune in adults; often initially misdiagnosed as Type 2 | — |
| **Gestational** | During pregnancy | — |

## Hypoglycaemia (Low Blood Sugar — "Hypo")

**Definition:** Blood glucose below 4 mmol/L (or symptoms occurring at this level).

**Signs:**
- Shakiness, trembling
- Sweating and pallor
- Confusion or unusual behaviour
- Headache
- Hunger
- Weakness or dizziness
- In severe cases: loss of consciousness

**If the person is conscious and can swallow:**
1. Give 15–20g fast-acting carbohydrate: sugary drink (150ml fruit juice or non-diet fizzy drink), glucose tablets, or glucose gel
2. Wait 15 minutes; check if symptoms improve
3. If improved, give a longer-acting carbohydrate snack (biscuit, toast)
4. Monitor; document; inform manager

**If unconscious or cannot swallow:** Call 999 immediately — do not give anything by mouth.

## Hyperglycaemia (High Blood Sugar — "Hyper")

**Definition:** Blood glucose consistently above the person's target (usually above 10 mmol/L).

Signs are usually gradual:
- Increased thirst and urination
- Fatigue
- Blurred vision
- Slow wound healing

Hyperglycaemia is less immediately dangerous than hypoglycaemia but causes long-term complications (kidney damage, neuropathy, retinopathy). Report consistently elevated readings to your manager.

## Your Role

- **Know the care plan** — some service users self-monitor and inject; others require prompting or monitoring
- **Medication prompting** — insulin must be given at the prescribed time; delays cause blood glucose instability
- **Meal timing** — for people on insulin, meals must be timed correctly relative to injection
- **Foot care** — diabetes causes peripheral neuropathy (reduced sensation) and poor circulation; even small foot injuries can become serious; report any broken skin on the feet immediately
- **Blood glucose monitoring** — if care-planned, follow the protocol exactly; record the reading`,

    workbook: `## Learner Workbook — Diabetes Awareness

---

### Activity 1 — Hypo recognition

List five signs of hypoglycaemia:

1.
2.
3.
4.
5.

---

### Activity 2 — Hypo response

A service user appears shaky, confused, and sweaty. Their blood glucose is 2.8 mmol/L. They are conscious and can swallow. Write out your response step by step:

1.
2.
3.
4.

---

### Activity 3 — Foot care

Why is foot care particularly important in people with diabetes? What would you report immediately?`,

    lessonQuestions: [
      {
        question: "A service user with Type 1 diabetes appears confused and shaky during your visit. You should:",
        options: ["Give them their next insulin dose", "Give 15–20g of fast-acting carbohydrate if they can swallow, wait 15 minutes, and document and report", "Call 999 immediately without assessing them first", "Offer them a glass of water and monitor"],
        correctIndex: 1,
        explanation: "Confusion and shakiness in a person with Type 1 diabetes strongly suggests hypoglycaemia. Fast-acting carbohydrate is the first-line response if the person is conscious and can swallow. Insulin would worsen the hypo.",
      },
      {
        question: "A service user with diabetes has a small blister on their toe that you notice during personal care. You should:",
        options: ["Apply a plaster and monitor at the next visit", "Report immediately — even small foot wounds in diabetes can progress to serious complications including amputation", "Do nothing — blisters are normal in older adults", "Ask the service user to see their podiatrist at their next appointment"],
        correctIndex: 1,
        explanation: "Peripheral neuropathy in diabetes means the person may not feel the wound. Poor circulation means healing is impaired. Even minor foot injuries require prompt reporting — delay can lead to serious infection, gangrene, and amputation.",
      },
      {
        question: "Blood glucose below which value is defined as hypoglycaemia?",
        options: ["2 mmol/L", "3 mmol/L", "4 mmol/L", "5 mmol/L"],
        correctIndex: 2,
        explanation: "Hypoglycaemia is defined as blood glucose below 4 mmol/L (or symptoms at this level). Treatment should begin promptly at this level, especially if symptoms are present.",
      },
    ],
  },

  "COPD": {
    content: `## COPD — Chronic Obstructive Pulmonary Disease

COPD is a progressive lung condition causing airflow obstruction that is not fully reversible. It is primarily caused by smoking and is one of the leading causes of disability in older adults receiving home care.

**Care Certificate Standard 9.** CQC KLOE: S2, W1.

## What Is COPD?

COPD is an umbrella term for two main conditions:
- **Chronic bronchitis** — persistent inflammation and excess mucus in the airways
- **Emphysema** — destruction of the alveoli (air sacs); reduced gas exchange

Both result in breathlessness, chronic cough, and reduced exercise tolerance. COPD is not curable but is manageable.

## Symptoms

- **Chronic cough** — persistent, often with mucus (clear or coloured)
- **Breathlessness** — initially on exertion; in advanced COPD, at rest
- **Wheezing** — high-pitched breathing sound
- **Chest tightness**
- **Fatigue**
- **Frequent chest infections**
- **Barrel chest** (in severe emphysema) — over-inflated appearance

## Oxygen Target Saturation

**Important:** People with COPD may have a **different target SpO2** from the general population.

- Standard adult target: 94–99%
- **COPD target: often 88–92%**

This is because some people with severe COPD (hypercapnic respiratory failure) rely partly on low oxygen levels to drive their breathing. Giving too much oxygen can suppress this drive and cause respiratory depression.

**Always check the care plan for the individual's prescribed target.** If you use a pulse oximeter, apply the person's specific target — not the general adult range.

## Breathlessness Management

- **Position upright** — high-Fowler (sitting forward) or leaning slightly forward with arms on a table often relieves breathlessness
- **Fan or open window** — cool air on the face reduces the sensation of breathlessness (unknown exact mechanism but well evidenced)
- **Pursed lip breathing** — breathe in through nose, breathe out slowly through pursed lips (like blowing out a candle); this creates back pressure and keeps airways open
- **Calm, calm, calm** — anxiety worsens breathlessness; your calmness is therapeutic

## Exacerbations

A COPD exacerbation is a sudden worsening of symptoms — usually caused by a chest infection.

Signs of exacerbation:
- Increased breathlessness beyond their usual baseline
- Change in sputum (more, or change in colour/thickness)
- New wheeze or chest tightness
- Reduced exercise tolerance

An exacerbation requires **prompt medical review** — antibiotics and/or steroids are usually needed. Report to your manager immediately.

## Smoking

Many people with COPD still smoke. Do not shame or lecture them about smoking — this is their choice. Provide information if asked and report concerns about smoking safety (smoking in bed, near oxygen equipment) to your manager.`,

    workbook: `## Learner Workbook — COPD

---

### Activity 1 — Breathlessness management

Mr P has COPD and becomes breathless during his morning care. List four things you would do:

1.
2.
3.
4.

---

### Activity 2 — Oxygen targets

Why might a person with COPD have a lower target SpO2 than the standard adult range?

---

### Activity 3 — Exacerbation recognition

List three signs that a service user with COPD may be having an exacerbation:

1.
2.
3.

What should you do when you identify these signs?`,

    lessonQuestions: [
      {
        question: "A service user with COPD has a SpO2 of 90%. Their prescribed target is 88–92%. What does this indicate?",
        options: ["They are critically ill and need 999", "They are within their prescribed target range — no urgent action needed unless other symptoms suggest deterioration", "They need high-flow oxygen immediately", "They should be sat upright immediately as a precaution"],
        correctIndex: 1,
        explanation: "People with COPD often have lower target SpO2 ranges (88–92%). 90% is within this range. Always apply the individual's prescribed target — not the general adult range. Clinical context matters more than numbers alone.",
      },
      {
        question: "The most effective position for relieving breathlessness in COPD is:",
        options: ["Lying flat to relax the body", "Sitting upright or leaning forward with arms supported on a table", "Semi-reclined at 30 degrees", "On their left side"],
        correctIndex: 1,
        explanation: "The high-Fowler position (sitting upright) or leaning forward (tripod position) opens the chest and reduces the work of breathing. This is the most immediately effective non-pharmacological intervention for breathlessness.",
      },
      {
        question: "A service user with COPD has increased breathlessness and their sputum has changed from clear to green and thick. This suggests:",
        options: ["Normal variation in COPD — review at the next scheduled appointment", "A possible chest infection causing a COPD exacerbation — report to manager for prompt medical review", "Dehydration — give more fluids", "Anxiety — provide reassurance and monitor"],
        correctIndex: 1,
        explanation: "Coloured sputum (especially green or brown) indicates infection, which commonly triggers COPD exacerbations. Combined with increased breathlessness, this requires prompt medical review and usually antibiotic treatment.",
      },
    ],
  },

  "Heart failure": {
    content: `## Heart Failure Awareness in Home Care

Heart failure (HF) means the heart is not pumping efficiently enough to meet the body's needs. It is a common, complex condition in older adults that requires careful observation and monitoring in the home care setting.

**Care Certificate Standard 9.** CQC KLOE: S2.

## What Is Heart Failure?

Heart failure does not mean the heart has stopped — it means the heart's pumping function is impaired. There are two main types:

| Type | Description |
|---|---|
| **Heart failure with reduced ejection fraction (HFrEF)** | Heart muscle is weak; cannot pump enough blood out |
| **Heart failure with preserved ejection fraction (HFpEF)** | Heart is stiff; cannot fill properly |

The most common cause is coronary heart disease (previous heart attacks). Other causes: hypertension, valve disease, cardiomyopathy.

## Symptoms to Recognise

| Symptom | Cause |
|---|---|
| **Breathlessness** — at rest or on minimal exertion; worse lying flat (orthopnoea) | Fluid accumulating in the lungs (pulmonary oedema) |
| **Ankle and leg swelling (oedema)** | Fluid accumulating in the peripheral tissues |
| **Fatigue** | Reduced cardiac output |
| **Reduced exercise tolerance** | Less blood getting to muscles |
| **Weight gain** | Fluid retention |
| **Cough** | Fluid in the lungs |
| **Confusion** | Reduced brain perfusion (in severe HF) |

## Daily Monitoring — Your Role

For service users with heart failure, the care plan may include:
- **Daily weight** — weight gain of more than 2kg in 2 days or more than 3kg in 1 week indicates fluid retention and requires urgent reporting
- **Ankle and leg swelling observation** — note if better or worse than usual
- **Breathlessness assessment** — how far can they walk? Can they complete sentences?

Report any of the following urgently to your manager:
- Sudden significant weight gain
- Severe breathlessness at rest
- Breathlessness that prevents them from speaking in full sentences
- Confusion
- Severe worsening of ankle swelling

## Medication and Fluid Management

People with heart failure are usually on **diuretics** (water tablets) to reduce fluid. These must be given at the correct time (usually morning to avoid night-time urination). Some people are on **fluid restriction** — check the care plan.

A person on fluid restriction must not be encouraged to drink more even if they appear thirsty. Follow the care plan precisely.

## Recognising Deterioration

Heart failure is a fluctuating condition. People may be stable for months, then deteriorate rapidly. Know the person's baseline and report changes promptly.

If a service user develops sudden, severe breathlessness, they cannot speak in full sentences, or they develop pink frothy sputum — call 999 immediately. This may indicate acute pulmonary oedema, a life-threatening emergency.`,

    workbook: `## Learner Workbook — Heart Failure

---

### Activity 1 — Symptom recognition

List four symptoms of heart failure:

1.
2.
3.
4.

---

### Activity 2 — Daily weight monitoring

A service user with heart failure weighs themselves each morning. This morning they are 2.5kg heavier than two days ago. What should you do?

---

### Activity 3 — Emergency recognition

Describe the signs of acute pulmonary oedema that would require you to call 999 immediately:`,

    lessonQuestions: [
      {
        question: "A service user with heart failure has gained 2.5kg in 2 days when you weigh them. You should:",
        options: ["Note it and monitor — weight fluctuates naturally", "Report urgently to your manager — rapid weight gain indicates significant fluid retention requiring medical review", "Encourage them to drink less and reweigh tomorrow", "Reduce their diuretic dose"],
        correctIndex: 1,
        explanation: "Weight gain of 2kg in 2 days or 3kg in a week is a red flag for fluid retention in heart failure. This requires prompt medical review — diuretic adjustment or hospital admission may be needed.",
      },
      {
        question: "A service user with heart failure is on a fluid restriction of 1.5 litres per day. They tell you they feel very thirsty and ask for more water. You should:",
        options: ["Give more water — their comfort is the priority", "Follow the care plan and not exceed the restriction; explain the reason; report the persistent thirst to your manager", "Give them diet squash instead as it does not count", "Halve their diuretic to allow more fluid"],
        correctIndex: 1,
        explanation: "Fluid restriction is a prescribed intervention in heart failure — exceeding it can cause dangerous fluid overload. Follow the care plan. Report persistent thirst so the team can review whether the restriction is appropriate.",
      },
      {
        question: "A service user with heart failure suddenly becomes severely breathless at rest and produces pink frothy sputum. You should:",
        options: ["Call your manager and document it", "Help them into an upright position and call 999 immediately — this is acute pulmonary oedema, a life-threatening emergency", "Increase their usual breathlessness management techniques", "Give an extra dose of their diuretic"],
        correctIndex: 1,
        explanation: "Pink frothy sputum with sudden severe breathlessness indicates acute pulmonary oedema — the lungs are filling with fluid. This is a medical emergency. Sit them upright and call 999 immediately.",
      },
    ],
  },

  "Learning disabilities": {
    content: `## Supporting People with Learning Disabilities

A learning disability is a reduced intellectual ability and difficulty with everyday activities — such as managing money, household tasks, or communication. It begins before adulthood and has a lasting effect. In home care you may support people with mild, moderate, or severe learning disabilities.

**Equality Act 2010** — disability as a protected characteristic. **Care Certificate Standard 9.** **CQC KLOE:** C1, C2, R2.

## What Is a Learning Disability?

The formal definition (NHS England / SEND Code of Practice) has three criteria:
1. **Significantly reduced ability to understand new or complex information**
2. **Reduced ability to cope independently** (impaired social functioning)
3. **Which began before adulthood** (before 18)

A learning disability is not the same as a learning difficulty (e.g. dyslexia, ADHD) — these do not affect general intelligence.

People with learning disabilities have a higher prevalence of:
- Epilepsy
- Mental health conditions (especially anxiety and depression)
- Sensory impairments
- Swallowing difficulties
- Constipation
- Physical conditions (especially in people with Down syndrome — cardiac, thyroid, hearing)

## Person-Centred Approach

Every person with a learning disability is an individual with their own personality, preferences, relationships, and life goals. Do not assume low ability based on the label — abilities vary enormously.

- **Read the care plan and the person's communication profile** before the first visit
- **Use the person's preferred communication style** — some use Makaton (sign language), symbols, objects of reference, or AAC devices
- **Ask the person directly** — never bypass them in favour of a carer or family member
- **Reasonable adjustments** — adjust how you communicate, the time you take, and the information you provide

## Communication

Many people with learning disabilities communicate differently:

- **Use simple, short sentences** — one instruction at a time
- **Use accessible language** — avoid jargon; speak plainly
- **Use pictures, symbols, or objects** to support understanding
- **Give time to process** — do not rush; allow the person to respond
- **Check understanding** — ask them to show you or tell you back what you said
- **Use Makaton or symbols** if care-planned
- **Never talk about the person as if they are not in the room**

## Mental Capacity and Consent

People with learning disabilities may have reduced capacity for complex decisions but retain capacity for everyday choices. Apply the MCA (assume capacity, support decision-making) to every decision.

For people with severe or profound learning disabilities, best-interest processes are needed for many decisions — always with the person's known preferences and values at the centre.

## Health Inequalities

People with learning disabilities die on average 20 years younger than the general population (LeDeR — Learning from Lives and Deaths). They often experience:
- Diagnostic overshadowing — symptoms attributed to the learning disability rather than a physical illness
- Delayed diagnosis of serious conditions
- Reduced access to preventive healthcare

Be alert for any change from baseline — don't attribute new symptoms to their learning disability without investigation. Report all health concerns promptly.`,

    workbook: `## Learner Workbook — Learning Disabilities

---

### Activity 1 — Communication adaptations

A new service user has a moderate learning disability and limited verbal communication. List five things you would check or use to communicate effectively:

1.
2.
3.
4.
5.

---

### Activity 2 — Diagnostic overshadowing

Mrs J has Down syndrome and is more withdrawn than usual. Her carer says, "She's just having a difficult week — she can be like this." As a care worker using professional curiosity, what should you do?

---

### Activity 3 — Reasonable adjustments

List three reasonable adjustments you would make when explaining a change to a service user's care plan, to someone with a moderate learning disability:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "Diagnostic overshadowing means:",
        options: ["Providing extra assessments for people with learning disabilities", "Attributing new physical symptoms to a person's learning disability rather than investigating a possible physical cause", "Helping clinicians understand the person's communication style", "The learning disability causing physical conditions directly"],
        correctIndex: 1,
        explanation: "Diagnostic overshadowing is a major contributor to health inequality — symptoms like pain, confusion, or withdrawal are attributed to the learning disability and not investigated. Report all changes from baseline and advocate for clinical assessment.",
      },
      {
        question: "A person with a learning disability cannot tell you verbally whether they agree to a care task. Using the MCA, you should:",
        options: ["Proceed without consent — they lack capacity by definition", "Take all practicable steps to support them to communicate their agreement or refusal (using objects, pictures, or gesture) before concluding they lack capacity for this decision", "Ask the family to consent on their behalf", "Proceed if the task is in the care plan"],
        correctIndex: 1,
        explanation: "Having a learning disability does not automatically remove capacity for everyday decisions. The MCA requires all practicable steps to support decision-making. Use the person's communication profile and give time before concluding they cannot decide.",
      },
      {
        question: "When communicating with a service user who has a moderate learning disability, which approach is most appropriate?",
        options: ["Speak to their carer or family member about care decisions", "Use simple short sentences, one instruction at a time, allow time to process, and check understanding", "Use normal conversational language — people with learning disabilities find being 'talked down to' demeaning", "Provide written information as this is always the most accessible format"],
        correctIndex: 1,
        explanation: "Accessible communication means adapting your language, pace, and supporting materials to the individual. Short sentences, visual support, and time to process are key. Always speak directly to the person — not through a carer.",
      },
    ],
  },

  "Autism awareness": {
    content: `## Autism Awareness in Home Care

Autism spectrum condition (ASC) — also described as autism spectrum disorder (ASD) — is a lifelong developmental condition that affects how people communicate, interact, and experience the world. Every autistic person is different, and home care must be tailored precisely to the individual.

**Autism Act 2009.** **Equality Act 2010.** **Care Certificate Standard 9.** CQC KLOE: C1, C2, R2.

## What Is Autism?

Autism is characterised by:

1. **Differences in social communication and interaction**
   - Difficulty with back-and-forth conversation
   - Reduced or different use of non-verbal communication (eye contact, gesture, facial expression)
   - Difficulty understanding or following unwritten social rules

2. **Restricted, repetitive behaviours, interests, or activities**
   - Strong preference for routines and predictability
   - Intense, focused interests
   - Repetitive movements (stimming — hand-flapping, rocking) — these are self-regulatory and not harmful
   - Sensory sensitivities (hyper- or hypo-sensitivity)

Autism is a spectrum — abilities, communication, and support needs vary enormously. Some autistic people are non-verbal and have a learning disability; others have no intellectual disability and may work in highly skilled roles.

## Sensory Sensitivities

Many autistic people have significant sensory sensitivities that must be respected in care:

| Sensory area | Possible sensitivity | Implication for care |
|---|---|---|
| Touch | Certain fabrics or textures may be intolerable | Check clothing preferences; use preferred products; warn before touching |
| Sound | Background noise, sudden sounds may be overwhelming | Keep environment quiet; warn before noisy tasks (vacuum, alarm) |
| Light | Bright or flickering lights may cause distress | Use appropriate lighting; avoid fluorescent lights |
| Smell | Certain scents (cleaning products, perfume) may be distressing | Use minimal, unscented products |
| Food | Specific textures or tastes may trigger intense reactions | Follow care plan on food preferences very carefully |

## The Importance of Routine

Many autistic people depend on consistent routines for their wellbeing and ability to function. An unexpected change — different care worker, rearranged room, different sequence of care tasks — can cause significant distress.

- Follow the care plan routine exactly
- Warn in advance of any change (preferred advance notice varies by person — some need days; some need minutes)
- If a change is unavoidable, explain it clearly and allow extra time
- Do not rearrange the person's belongings without asking

## Communication

- Some autistic people prefer very direct, literal communication — avoid metaphor and implied meaning
- Some use AAC (augmentative and alternative communication) devices or PECS (picture exchange)
- Some need extra processing time before responding — wait
- Some find eye contact uncomfortable — do not interpret this as rudeness or disengagement

## Autism and Mental Health

Anxiety is extremely common in autistic people. Home care visits can be a significant source of stress — particularly with unfamiliar workers. Consistent staffing, predictability, and adhering to the care plan are the most effective supports.

## What Autistic People Tell Us

Autistic self-advocates consistently identify these as priorities in care:
- Being treated as an individual, not a diagnosis
- Having their sensory needs taken seriously
- Having their communication style respected
- Having their routines maintained
- Being involved in decisions about their care`,

    workbook: `## Learner Workbook — Autism Awareness

---

### Activity 1 — Sensory needs

A service user's care plan mentions they are hypersensitive to smell. List three things you would do differently during your visit:

1.
2.
3.

---

### Activity 2 — Routine change

You are covering a visit for a colleague. The service user you are visiting has autism and has never met you before. How would you approach introducing yourself and minimising distress?

---

### Activity 3 — Communication adaptation

An autistic service user communicates through short written notes rather than speaking. During your visit they hand you a note saying "I don't want a bath today." How do you respond?`,

    lessonQuestions: [
      {
        question: "An autistic service user rocks back and forth (stimming) during your visit. You should:",
        options: ["Gently stop the behaviour as it may indicate distress", "Ignore it and continue care", "Recognise it as a self-regulatory behaviour and not intervene — unless it is harming them", "Document it as a safeguarding concern"],
        correctIndex: 2,
        explanation: "Stimming (repetitive movements like rocking or hand-flapping) is a self-regulatory behaviour common in autism. It helps manage sensory input and anxiety. Unless the behaviour is causing harm, do not intervene.",
      },
      {
        question: "An autistic service user becomes extremely distressed when you enter and rearrange their kitchen to find things you need. This is because:",
        options: ["They are being difficult on purpose", "Routine and the predictable arrangement of their environment is essential to their wellbeing — unexpected changes cause genuine distress", "They have not been medicated correctly", "They have developed a new phobia that needs a specialist referral"],
        correctIndex: 1,
        explanation: "Many autistic people rely on the predictable arrangement of their environment to function and remain calm. Unexpectedly moving objects is a common but significant trigger. Ask before touching or moving anything in the person's space.",
      },
      {
        question: "When communicating with an autistic service user who uses very direct, literal language, you should:",
        options: ["Use gentle hints and implied meaning to avoid being blunt", "Communicate directly, clearly, and literally — avoid metaphor, sarcasm, and implied meaning", "Use metaphor and analogy to make conversation more engaging", "Mirror their communication style only when they look at you"],
        correctIndex: 1,
        explanation: "Many autistic people process language literally and may not pick up on implied meaning, sarcasm, or metaphor. Direct, clear, and literal communication is respectful and reduces misunderstanding.",
      },
    ],
  },
};

export const SC_QUIZ: QQ[] = [
  { questionText: "The three core motor symptoms of Parkinson's disease are:", options: ["Tremor, rigidity, and bradykinesia", "Tremor, dementia, and falls", "Rigidity, aphasia, and bradykinesia", "Bradykinesia, depression, and tremor"], correctAnswer: 0 },
  { questionText: "Parkinson's medication (Levodopa) must be given:", options: ["Approximately on time — within an hour is fine", "At the exact prescribed time — delays cause significant symptom worsening", "Whenever the service user remembers to ask for it", "Only once a day regardless of the prescription"], correctAnswer: 1 },
  { questionText: "The FAST acronym for stroke recognition stands for:", options: ["Face, Arms, Speech, Time", "Fatigue, Arms, Strength, Tingling", "Face, Alertness, Slurring, Temperature", "Falls, Arms, Stroke, Time"], correctAnswer: 0 },
  { questionText: "Hypoglycaemia (low blood sugar) is defined as blood glucose below:", options: ["2 mmol/L", "3 mmol/L", "4 mmol/L", "5 mmol/L"], correctAnswer: 2 },
  { questionText: "A service user with COPD has a prescribed SpO2 target of 88–92%. Their reading is 89%. This means:", options: ["Call 999 immediately", "They are within their target range — reassess if other symptoms worsen", "Give high-flow oxygen immediately", "Sit them upright urgently"], correctAnswer: 1 },
  { questionText: "A service user with heart failure gains 2.5kg in 2 days. You should:", options: ["Note and monitor", "Report urgently to manager — this indicates significant fluid retention", "Encourage them to reduce fluid intake independently", "Weigh them again tomorrow before acting"], correctAnswer: 1 },
  { questionText: "Diagnostic overshadowing in learning disabilities means:", options: ["Providing additional health checks", "Attributing new physical symptoms to the learning disability rather than investigating a possible physical cause", "A doctor overshadowing a care worker's diagnosis", "Extra medication for people with learning disabilities"], correctAnswer: 1 },
  { questionText: "Stimming (repetitive movements) in autism should be:", options: ["Stopped immediately as it indicates distress", "Documented as a safeguarding concern", "Recognised as a self-regulatory behaviour and not interrupted unless it causes harm", "Reported to the GP for medication review"], correctAnswer: 2 },
  { questionText: "When a person with a learning disability appears to have new symptoms, you should:", options: ["Attribute it to their learning disability — it is expected", "Report it for clinical assessment — diagnostic overshadowing causes real harm", "Ask their family if it is normal for them", "Monitor for a week before reporting"], correctAnswer: 1 },
  { questionText: "Pink frothy sputum with sudden severe breathlessness in a person with heart failure indicates:", options: ["A worsening COPD episode", "Acute pulmonary oedema — call 999 immediately", "A bad chest infection requiring antibiotics", "The person needs their diuretic dose adjusted"], correctAnswer: 1 },
];

// ════════════════════════════════════════════════════════════════════════════
// SHARED SEEDER
// ════════════════════════════════════════════════════════════════════════════

async function seedOneCourse(
  title: string,
  rich: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }>,
  quiz: QQ[],
  quizTitle: string,
) {
  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.title, title));
  if (!course) { logger.warn(`seed: course not found — "${title}"`); return; }

  const lessons = await db
    .select()
    .from(lessonsTable)
    .where(eq(lessonsTable.courseId, course.id))
    .orderBy(lessonsTable.orderIndex);

  if (!lessons.length) { logger.warn(`seed: no lessons for "${title}"`); return; }

  const [firstLesson] = lessons;
  // Workbook text can be shortened or cleared by an admin after seeding.
  if (Array.isArray(firstLesson.lessonQuestions) && firstLesson.lessonQuestions.length > 0) {
    logger.info(`seed: "${title}" already seeded — skipping`);
    return;
  }

  for (const lesson of lessons) {
    const r = rich[lesson.title];
    if (!r) { logger.warn(`seed: no rich content for lesson "${lesson.title}" in "${title}"`); continue; }
    await db.update(lessonsTable)
      .set({ content: r.content, workbook: r.workbook, lessonQuestions: r.lessonQuestions as unknown as Record<string, unknown>[] })
      .where(eq(lessonsTable.id, lesson.id));
  }

  const existing = await db.select({ id: quizzesTable.id }).from(quizzesTable)
    .where(eq(quizzesTable.courseId, course.id)).limit(1);

  if (!existing.length) {
    await db.insert(quizzesTable).values({
      courseId: course.id,
      passingScore: 70,
      questions: quiz as unknown as Record<string, unknown>[],
    });
  }

  logger.info(`seed: "${title}" complete`);
}

export async function seedSafeguardingSpecialistCourses() {
  await seedOneCourse(
    "Safeguarding & Professional Boundaries",
    SG_RICH,
    SG_QUIZ,
    "Safeguarding & Professional Boundaries — Final Assessment",
  );
  await seedOneCourse(
    "End-of-Life & Palliative Care",
    EOL_RICH,
    EOL_QUIZ,
    "End-of-Life & Palliative Care — Final Assessment",
  );
  await seedOneCourse(
    "Record Keeping & Documentation",
    RK_RICH,
    RK_QUIZ,
    "Record Keeping & Documentation — Final Assessment",
  );
  await seedOneCourse(
    "Specialist Conditions",
    SC_RICH,
    SC_QUIZ,
    "Specialist Conditions — Final Assessment",
  );
}

export const originalSafeguardingSpecialistWorkbooks = [
  ...Object.entries(SG_RICH).map(([lessonTitle, { workbook }]) => ({
    courseTitle: "Safeguarding & Professional Boundaries",
    lessonTitle,
    workbook,
  })),
  ...Object.entries(EOL_RICH).map(([lessonTitle, { workbook }]) => ({
    courseTitle: "End-of-Life & Palliative Care",
    lessonTitle,
    workbook,
  })),
  ...Object.entries(RK_RICH).map(([lessonTitle, { workbook }]) => ({
    courseTitle: "Record Keeping & Documentation",
    lessonTitle,
    workbook,
  })),
  ...Object.entries(SC_RICH).map(([lessonTitle, { workbook }]) => ({
    courseTitle: "Specialist Conditions",
    lessonTitle,
    workbook,
  })),
];

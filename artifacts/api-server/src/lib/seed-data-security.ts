import { db } from "@workspace/db";
import { coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };

const richContent: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "UK GDPR and Your Responsibilities": {
    content: `## UK GDPR and Your Responsibilities

The **UK General Data Protection Regulation (UK GDPR)** — together with the **Data Protection Act 2018** — is the legal framework that governs how personal information must be handled in the United Kingdom. As a care worker, you handle some of the most sensitive personal information that exists: people's health, home address, medication, family circumstances, and daily routines.

Understanding your legal responsibilities is not optional — it is a core part of your professional duty of care.

---

## What Is Personal Data?

Personal data is **any information that relates to an identified or identifiable living person**. In care work, this includes:

- Name, address, date of birth
- National Insurance number
- Medical history, diagnoses, medications
- Contact details for the service user and their family
- Financial circumstances
- Religious beliefs, sexuality, or ethnicity
- CCTV footage, photographs
- Care records and progress notes

> **Special category data** is a subset of personal data that carries heightened protection under UK GDPR. In health and social care, this includes data about health, disability, ethnic origin, religious beliefs, and sexual orientation. It can only be processed under specific additional legal conditions.

---

## The Six Data Protection Principles

UK GDPR is built around six principles. Every time you handle personal data, these principles apply:

| Principle | What It Means in Practice |
|---|---|
| **1. Lawfulness, fairness and transparency** | Only process data with a lawful basis; be open with people about how their data is used |
| **2. Purpose limitation** | Only use data for the reason it was collected — do not repurpose it |
| **3. Data minimisation** | Only collect and use the minimum data necessary for the task |
| **4. Accuracy** | Keep data accurate and up to date; correct errors promptly |
| **5. Storage limitation** | Do not keep data longer than necessary; follow retention schedules |
| **6. Integrity and confidentiality** | Protect data against unauthorised access, loss, or damage |

A seventh overarching principle — **accountability** — requires the organisation to be able to demonstrate compliance with all the above.

---

## Lawful Bases for Processing

Every use of personal data must have a **lawful basis**. In health and social care, the most relevant bases are:

| Lawful Basis | When It Applies in Care |
|---|---|
| **Legal obligation** | Processing required by law (e.g. CQC registration, Safeguarding duties) |
| **Vital interests** | Emergency situations where life is at risk and consent cannot be obtained |
| **Public task** | Exercising official authority or a public interest task |
| **Legitimate interests** | Where the organisation's interests are balanced against the individual's rights — rarely the primary basis in care |
| **Contract** | For employment-related processing of staff data |

For **special category data** (health data), additional conditions apply under Article 9 UK GDPR. In care, the most commonly used is **"health or social care purposes"** under Schedule 1 of the Data Protection Act 2018.

> **Note:** Consent is technically a lawful basis but is generally not appropriate as the primary basis in care settings — because the power imbalance between a care provider and a vulnerable service user means consent may not be truly freely given.

---

## Individual Rights Under UK GDPR

Service users have the following rights:

| Right | Description |
|---|---|
| **Right of access** | Request a copy of personal data held about them (Subject Access Request — SAR) |
| **Right to rectification** | Request correction of inaccurate data |
| **Right to erasure** | "Right to be forgotten" — in limited circumstances |
| **Right to restrict processing** | Request that data use is limited |
| **Right to data portability** | Receive data in a machine-readable format (applies to consent or contract-based processing) |
| **Right to object** | Object to processing for certain purposes |
| **Rights around automated decision making** | Not be subject to fully automated significant decisions |

If a service user, family member, or anyone else makes a data access request, **do not respond to it yourself**. Refer it to your manager immediately — organisations have a one month deadline to respond.

---

## Your Personal Responsibilities

As a care worker handling personal data, you must:

- Only access information you need to carry out your care duties
- Not share personal information with anyone who does not have a legitimate need for it
- Not discuss service users' personal details in public, in shared spaces, or on social media
- Keep any paper records secure and out of sight
- Report any concerns about data handling to your manager immediately
- Complete your annual data protection training
- Not use personal devices to store or photograph care records without explicit authorisation

---

## Consequences of Breaching Data Protection

Breaches can result in:
- **Regulatory action** — the ICO (Information Commissioner's Office) can issue fines of up to £17.5 million or 4% of global turnover, whichever is higher
- **Disciplinary action** — up to and including dismissal
- **Criminal prosecution** — in cases of deliberate unauthorised access or disclosure
- **Reputational damage** — to the organisation and to your own professional standing
- **Harm to the service user** — emotional distress, identity theft, safeguarding risk`,

    workbook: `## Learner Workbook — UK GDPR and Your Responsibilities

### Activity 1 — The Six Principles

**1.1** List the six data protection principles in your own words.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________
6. __________________________________________

---

### Activity 2 — Special Category Data

**2.1** Give FOUR examples of special category data you might handle in home care.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**2.2** Why does special category data require additional protection?

__________________________________________
__________________________________________

---

### Activity 3 — Individual Rights

**3.1** A service user calls you directly and asks to see all the information the organisation holds about them. What should you do?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 4 — Your Responsibilities

**3.2** You finish a visit and realise you have left a printed care plan on the service user's kitchen table where their adult son can see it. He is not named as an authorised contact. What principle has potentially been compromised and what should you do?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Which of the following is an example of 'special category data' under UK GDPR?",
        options: [
          "A service user's name and address",
          "A service user's diagnosis of type 2 diabetes",
          "A service user's next-of-kin phone number",
          "A service user's preferred meal times",
        ],
        correctIndex: 1,
        explanation: "Health data — including medical diagnoses — is special category data under UK GDPR Article 9. It carries heightened protections and requires an additional legal condition to be met alongside the standard lawful basis. Name and address are personal data but not special category.",
      },
      {
        question: "The data minimisation principle requires you to:",
        options: [
          "Delete all data as soon as a visit is completed",
          "Only collect and use the minimum personal data necessary for the specific purpose",
          "Ask service users' permission before recording any information",
          "Keep data for no longer than 12 months",
        ],
        correctIndex: 1,
        explanation: "Data minimisation (Principle 3) means only using data that is adequate, relevant, and limited to what is necessary. In care, this means not gathering personal information beyond what is needed to deliver the care specified in the plan.",
      },
      {
        question: "A service user asks you directly for a copy of all their care records. You should:",
        options: [
          "Email them a copy as soon as possible to be helpful",
          "Decline — service users have no right to see their own records",
          "Refer the request to your manager immediately — they must respond within one month",
          "Print a copy and hand it to them during the next visit",
        ],
        correctIndex: 2,
        explanation: "A request for personal data is a Subject Access Request (SAR). Under UK GDPR, organisations have one calendar month to respond. You should not attempt to respond yourself — refer it immediately to your manager so the organisation can handle it correctly.",
      },
    ],
  },

  "Confidentiality and the Caldicott Principles": {
    content: `## Confidentiality and the Caldicott Principles

Confidentiality is a legal duty, a professional obligation, and a fundamental element of the trust between care workers and the people they support. Understanding when you must keep information private — and when you are permitted or required to share it — is essential.

---

## The Common Law Duty of Confidence

Separate from UK GDPR, there is a **common law duty of confidence** that applies in health and social care. This means that information shared between a care worker and a service user is given in confidence, and disclosing it without consent or another lawful justification is a breach of that duty — and can result in legal liability.

The duty arises when:
1. The information is provided in circumstances that imply an expectation of confidence
2. Disclosure would be to the detriment of the person it relates to

In care, virtually everything a service user tells you — or that you observe — falls under this duty.

---

## The Caldicott Principles

The **Caldicott Principles** were first established in 1997 following a review by Dame Fiona Caldicott, and have been updated several times since. They provide a practical framework for decisions about sharing patient and service user information in health and social care.

There are currently **eight** Caldicott Principles:

| # | Principle | Meaning in Practice |
|---|---|---|
| **1** | Justify the purpose(s) | Every proposed use or transfer of personally identifiable information should be clearly defined and scrutinised. |
| **2** | Use personal data only when necessary | Personal data should not be included unless it is absolutely necessary for that purpose. |
| **3** | Use the minimum necessary | Where use is necessary, access should be only to the minimum necessary. |
| **4** | Access on a strict need-to-know basis | Only those who need access to personal data should have it. |
| **5** | Everyone should be aware of their responsibilities | All staff must understand their duty to respect confidentiality. |
| **6** | Understand and comply with the law | All those handling personal data must be aware of their legal duties. |
| **7** | The duty to share can be as important as the duty to protect | Failure to share information can be just as harmful as inappropriate disclosure — especially in safeguarding. |
| **8** | Inform patients and service users about how their information is used | People should be informed, and their expectations respected where reasonable. |

> **Principle 7 is often misunderstood.** Many care workers feel they must never share information without consent. However, there are situations — particularly safeguarding — where withholding information could cause serious harm. Confidentiality is not absolute.

---

## The Caldicott Guardian

Every NHS organisation and most large social care providers must have a **Caldicott Guardian** — a senior person (usually a clinician or manager) responsible for protecting the confidentiality of service user information and enabling appropriate information sharing. They are the decision-maker in complex cases.

---

## The 'Need to Know' Principle

In practice, information should only be shared with colleagues or third parties who have a genuine **need to know** it to perform their duties. Ask yourself:
- Does this person need this specific information to provide care to this individual?
- Would sharing this information serve a legitimate care purpose?
- Am I sharing more than is necessary?

**Example — correct:**
Telling a district nurse that a service user has developed a new wound requiring assessment.

**Example — incorrect:**
Discussing a service user's HIV status with a colleague who is not involved in their care.

---

## When Sharing Is Permitted — or Required

Confidentiality is not absolute. You may share personal information without consent in these circumstances:

### 1. Direct Care
Information shared within the care team for the direct benefit of the individual. The service user generally expects this. This includes handovers, care plan updates, and referrals to other professionals.

### 2. Safeguarding
Where you believe a person is at risk of abuse or neglect, the duty to protect can override confidentiality. You must report concerns — do not keep safeguarding concerns confidential. Always escalate.

### 3. Legal Requirement
Some disclosures are required by law — court orders, coroner's requests, certain notifiable diseases.

### 4. Public Interest
In rare cases, the public interest in disclosure outweighs the individual's interest in confidentiality — for example, if a service user discloses serious criminal intent.

---

## Social Media and Confidentiality

Social media deserves particular attention. Posting on social media about a service user — even without naming them — can breach confidentiality if:
- The person could be identified from the description, location, or other details
- Photographs were taken in or near their home
- Medical or personal details are shared

**You must never:**
- Post about service users on any social media platform
- Share photographs taken in a service user's home
- Discuss cases in social media groups, even private ones
- Identify yourself as working for a specific service user

Breaches via social media are taken extremely seriously and have resulted in disciplinary action and prosecution.

---

## Confidentiality After Death

The duty of confidentiality does not end when a person dies. Information about a deceased service user should still be treated with discretion and only shared where there is a legitimate purpose.`,

    workbook: `## Learner Workbook — Confidentiality and the Caldicott Principles

### Activity 1 — The Eight Principles

**1.1** Write the Caldicott Principle that explains each statement.

| Statement | Principle Number |
|---|---|
| "I only share information with colleagues who are actually involved in this person's care" | |
| "Not sharing information in a safeguarding situation could be just as harmful as sharing inappropriately" | |
| "When I write a handover note, I only include what the next carer needs to know" | |
| "The service user has been told how we use their information" | |

---

### Activity 2 — Permitted Sharing

**2.1** For each scenario, decide whether sharing the information is appropriate and briefly explain why.

**A.** You tell a community nurse who is about to visit that the service user has a known latex allergy.

Appropriate / Not appropriate (circle): _____________________
Reason: __________________________________________

**B.** A service user's neighbour asks you how they are getting on after their recent fall.

Appropriate / Not appropriate (circle): _____________________
Reason: __________________________________________

**C.** While on a visit, a service user discloses that they have been hitting their grandchild.

Appropriate / Not appropriate (circle): _____________________
Reason: __________________________________________

---

### Activity 3 — Social Media

**3.1** A colleague posts on Facebook: "Tough day — one of my lovely ladies has really gone downhill this week. Heartbreaking." No name is given. Is this a breach of confidentiality? Explain your reasoning.

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Caldicott Principle 7 states that 'the duty to share can be as important as the duty to protect'. In which context is this most relevant?",
        options: [
          "Sharing data with marketing organisations",
          "Safeguarding — where withholding information could allow harm to continue",
          "Sharing information to save administrative time",
          "Providing data to researchers",
        ],
        correctIndex: 1,
        explanation: "Principle 7 is most relevant in safeguarding. Confidentiality must not be used as a reason to withhold information when a person is at risk. If keeping information secret allows abuse or neglect to continue, the duty to share overrides the duty to protect.",
      },
      {
        question: "A service user's adult daughter calls and asks how her mother has been this week. You should:",
        options: [
          "Share a summary — she is immediate family",
          "Only share if the daughter is named as an authorised contact in the care plan",
          "Share everything — it saves the service user having to repeat it",
          "Always share with immediate family regardless of the care plan",
        ],
        correctIndex: 1,
        explanation: "Family relationship alone does not create a right to receive personal information about a service user. Information may only be shared with those the service user has authorised, or where there is another lawful basis (e.g. safeguarding). Check the care plan for named contacts and their authorised scope.",
      },
      {
        question: "Which of the following would be a breach of confidentiality on social media?",
        options: [
          "Sharing the organisation's published CQC inspection report",
          "Posting about a difficult day without naming any service user, but including enough detail to identify who you are talking about",
          "Liking a post about home care being important work",
          "Messaging a colleague about an unrelated matter on a personal device",
        ],
        correctIndex: 1,
        explanation: "Confidentiality can be breached even without naming someone — if the description, location, or details could identify the individual. Posting about a service user in any way that could lead to identification is a breach, even if no name appears.",
      },
    ],
  },

  "Handling Care Records Safely": {
    content: `## Handling Care Records Safely

Care records — whether paper or electronic — are legal documents. They contain some of the most sensitive personal information about the people you support. How you create, store, and dispose of them has significant legal and professional implications.

---

## What Care Records Are

Care records include:

- Daily observation and visit notes
- Care plans and risk assessments
- Medication Administration Records (MARs)
- Incident reports
- Communication logs with families, GPs, or social workers
- Handover sheets

All of these are personal data under UK GDPR and confidential under the common law duty of confidence.

---

## Paper Records — Specific Risks

Paper records are particularly vulnerable in home care because they are:
- Often left in service users' homes (accessible to visitors)
- Transported between locations by care workers
- Disposed of via household bins if carers are not careful

**Rules for paper records:**

| Situation | What You Must Do |
|---|---|
| Records stored in a service user's home | Keep in a designated, consistent location — ideally a folder or binder not visible to casual visitors |
| Records you are transporting | Never leave them visible in a car or bag; keep in a closed folder in a secured bag |
| Blank or draft copies | Do not leave blank MAR charts or care plan templates in places where they could be picked up |
| Completed records to be disposed of | Cross-cut shredding, or via secure confidential waste — NEVER in household bins |
| Records found in the wrong place | Report immediately to your manager; do not touch or move them without guidance |

---

## Electronic Records — Specific Risks

Most organisations now use electronic care management systems accessed via smartphone or tablet. These introduce different risks:

**Rules for electronic records:**

| Risk | What You Must Do |
|---|---|
| Device lost or stolen | Report immediately to your manager — remote wipe may be possible |
| Leaving the app open on your phone | Lock your screen before putting your device away |
| Using care apps on personal devices | Only if explicitly authorised — follow the organisation's mobile device policy |
| Screenshots of records | Prohibited unless specifically authorised |
| Sending information via personal WhatsApp | Do not share care information via personal messaging apps |
| Weak PIN/password on device | Use a strong, unique PIN or password on any device used for work |

---

## Access Control — Who Should See What

The principle of **minimum necessary access** applies to records as much as to conversations.

- Access only the records of the service users you are currently supporting
- Do not look up records out of curiosity, even for service users you know
- Do not let family members or neighbours read records left in the home
- If your access level changes (e.g. you are promoted or move role), your manager should update your system permissions

---

## Record Accuracy — Your Legal Duty

Care records are legal documents. Inaccurate records can:
- Cause direct harm (e.g. incorrect medication recording)
- Undermine a safeguarding investigation
- Create legal liability for you and the organisation
- Lead to CQC regulatory action

You must:
- Record observations accurately and promptly — do not rely on memory
- Never alter a record after the fact without following the correction procedure (a single line through an error, your initials and date)
- Never record something that did not happen
- Never leave significant observations unrecorded
- Sign and date all entries

---

## Retention Periods

Records cannot be kept indefinitely — but they also cannot be deleted too early. The general retention guidance for adult social care is:

| Record Type | Minimum Retention Period |
|---|---|
| Adult care records | 7 years after last contact (or 3 years after death) |
| Children's records | Until age 25 (or 26 if care started near 17th birthday) |
| Incident reports | 10 years |
| Employment records | 6 years after employment ends |

Your organisation's data retention schedule takes precedence. Do not delete or destroy records without authorisation — even if you think they are "old."

---

## Subject Access Requests (SARs)

If a service user, their family (with appropriate authority), or their legal representative requests a copy of records, this is a **Subject Access Request**. Do not respond to it yourself. Refer to your manager immediately — the organisation has 28 days to respond. Do not alter, delete, or rearrange records once a SAR has been received.`,

    workbook: `## Learner Workbook — Handling Care Records Safely

### Activity 1 — Paper Records

**1.1** You finish a visit and are about to leave. The daily observation sheet is on the kitchen table. A neighbour has just arrived to visit. What should you do?

__________________________________________
__________________________________________

**1.2** How should paper care records be disposed of when no longer needed?

__________________________________________

---

### Activity 2 — Electronic Records

**2.1** You receive a WhatsApp message from a colleague asking you to send a photo of the MAR chart for a shared service user because they have forgotten their phone. What should you do and why?

__________________________________________
__________________________________________
__________________________________________

**2.2** Your work phone is lost during a visit. List TWO actions you should take immediately.

1. __________________________________________
2. __________________________________________

---

### Activity 3 — Record Accuracy

**3.1** You recorded the wrong medication time on a MAR chart. How should you correct it?

__________________________________________
__________________________________________

**3.2** Why is it important to complete records promptly after a visit rather than at the end of the shift?

__________________________________________
__________________________________________

---

### Activity 4 — Access

**3.3** You are curious about how another team's service user is getting on — you know them from a previous role. Is it acceptable to look up their records? Explain.

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "How should paper care records be disposed of when they are no longer needed?",
        options: [
          "Placed in the service user's household recycling bin",
          "Torn in half and placed in the black bin bag",
          "Cross-cut shredded or placed in secure confidential waste — never in household bins",
          "Returned to the service user to dispose of as they wish",
        ],
        correctIndex: 2,
        explanation: "Paper care records contain sensitive personal data and must be destroyed securely — by cross-cut shredding or using a confidential waste service. Placing them in household or recycling bins constitutes a data breach.",
      },
      {
        question: "You make an error on a paper record. The correct way to correct it is to:",
        options: [
          "Use correction fluid (Tipp-Ex) to cover the error",
          "Completely rewrite the record from scratch",
          "Draw a single line through the error, write the correction, and add your initials and date",
          "Ask a colleague to sign over the error",
        ],
        correctIndex: 2,
        explanation: "Care records are legal documents. The correct correction method is a single line through the error (so the original is still legible), followed by the correction, your initials, and the date. Using correction fluid or rewriting records can be viewed as falsification.",
      },
      {
        question: "A family member of a service user asks to see the care records kept at the home. You should:",
        options: [
          "Allow them to read the records — they are kept at the service user's property",
          "Only allow it if the service user is present",
          "Not allow access without checking the care plan for authorisation and consulting your manager",
          "Allow access if the family member is listed as next of kin",
        ],
        correctIndex: 2,
        explanation: "Access to care records is governed by the care plan and the organisation's authorisation procedures. Next-of-kin status and physical presence at the property do not automatically grant access. Consult the care plan and your manager before allowing any third party to access records.",
      },
    ],
  },

  "Recognising and Reporting Data Breaches": {
    content: `## Recognising and Reporting Data Breaches

A personal data breach can cause real harm — distress, embarrassment, financial loss, identity theft, or physical danger. Every care worker has a duty to recognise when a breach has occurred and report it immediately.

---

## What Is a Personal Data Breach?

Under UK GDPR, a personal data breach is defined as:

> **"A breach of security leading to the accidental or unlawful destruction, loss, alteration, unauthorised disclosure of, or access to, personal data transmitted, stored or otherwise processed."**

In simple terms, a breach happens whenever personal information is:
- Seen by someone who should not see it
- Lost or destroyed unintentionally
- Changed without authorisation
- Sent to the wrong person
- Accessed by someone who has no right to it

---

## Types of Breach

Breaches fall into three categories:

| Type | Description | Example |
|---|---|---|
| **Confidentiality breach** | Unauthorised disclosure or access | Sending a care plan to the wrong email address |
| **Integrity breach** | Unauthorised alteration | Someone changing medication records without authorisation |
| **Availability breach** | Accidental loss or destruction | Losing a device containing care records; a ransomware attack |

---

## Examples of Data Breaches in Care Settings

| Scenario | Breach? |
|---|---|
| Leaving a printed care plan visible in a car | ✅ Yes — potential confidentiality breach |
| Emailing a care plan to the wrong address | ✅ Yes — confidentiality breach |
| A service user's family member reading their care records in the home | ✅ Yes — if not authorised |
| Posting about a service user on social media without naming them | ✅ Yes — if identifiable |
| Losing a work phone containing care data | ✅ Yes — availability and potentially confidentiality breach |
| Telling a colleague what medication a service user takes when they don't need to know | ✅ Yes — minimum necessary access breached |
| Handing notes to the correct person in a handover | ❌ No — authorised and necessary |
| Accessing a former service user's records out of curiosity | ✅ Yes — unauthorised access |

---

## Your Immediate Duty

**The most important rule: report immediately. Do not wait.**

The ICO (Information Commissioner's Office) requires organisations to report eligible breaches within **72 hours** of becoming aware of them. This clock starts as soon as anyone in the organisation knows about the breach — which means it starts when **you** become aware, even if you are not a manager.

### What to do if you discover a breach:

1. **Do not try to fix it yourself** — you may make it worse or destroy evidence
2. **Do not discuss it with colleagues unless necessary** — contains the breach
3. **Contact your manager immediately** — by phone if possible, not text or email (to maintain urgency)
4. **Write down exactly what happened** — what data was involved, when, how, who may have seen it, what you have done
5. **Cooperate fully** with any investigation

---

## The ICO Notification Process

Once reported to your manager, the organisation must assess the breach:

- **Not all breaches need to be reported to the ICO** — only those likely to result in a risk to individuals' rights and freedoms
- **High-risk breaches must also be reported to the affected individuals**
- The ICO can impose substantial fines and public enforcement actions

As a care worker, you are not responsible for the ICO notification — but your prompt reporting is what makes it possible.

---

## The DSP Toolkit and Breach Reporting

The NHS Data Security and Protection (DSP) Toolkit requires organisations to log **all** data security incidents — including near misses — not just those that meet the ICO reporting threshold.

This means every incident you report contributes to the organisation's DSP Toolkit compliance. Your reports help:
- Identify patterns and systemic weaknesses
- Demonstrate a proactive safety culture to CQC and commissioners
- Prevent future breaches

---

## Consequences of Not Reporting

Failure to report a breach — or deliberately concealing one — can result in:
- Disciplinary action up to dismissal
- Criminal prosecution (in cases of deliberate concealment)
- ICO investigation of the individual, not just the organisation
- Significant harm to the service user whose data was compromised

There is **no benefit** to concealing a breach and significant risk in doing so. Report immediately.`,

    workbook: `## Learner Workbook — Recognising and Reporting Data Breaches

### Activity 1 — Identifying Breaches

**1.1** For each scenario, decide whether a data breach has occurred.

| Scenario | Breach? (Yes/No) |
|---|---|
| You email a care plan to the district nurse's correct NHS email address | |
| You email a care plan to the wrong address — a member of the public's email | |
| You tell your partner about a service user's medical condition when describing your day | |
| You discover a paper care plan left on the bus | |
| You look up a service user's address to send them a birthday card | |
| You share a handover note with the next care worker arriving for their shift | |

---

### Activity 2 — What to Do

**2.1** You arrive at a visit and notice the service user's care plan — including their medication list and home address — has been left on the doorstep in a plastic wallet. It has been there since yesterday. What should you do?

Step 1: __________________________________________
Step 2: __________________________________________
Step 3: __________________________________________
Step 4: __________________________________________

---

### Activity 3 — Reporting Timelines

**3.1** Why does the 72-hour reporting clock matter to you as a care worker, even though you are not the one who reports to the ICO?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 4 — DSP Toolkit

**3.2** Why does the DSP Toolkit require ALL incidents to be logged, even small near-misses?

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "You accidentally send a care plan containing a service user's health information to the wrong email address. This is:",
        options: [
          "Not a breach — no real harm was intended",
          "A personal data breach — a confidentiality breach requiring immediate reporting to your manager",
          "Only a breach if the recipient opens the email",
          "A breach only if the recipient shares the information further",
        ],
        correctIndex: 1,
        explanation: "Sending personal data to an unintended recipient is a personal data breach — a confidentiality breach — regardless of intent or whether the recipient reads it. It must be reported to your manager immediately.",
      },
      {
        question: "Why must you report a data breach to your manager immediately — not at the end of the shift?",
        options: [
          "Because end-of-shift reports are not official",
          "Because the ICO requires organisations to report eligible breaches within 72 hours of becoming aware — your report starts the clock",
          "Because managers are responsible for all data decisions",
          "Because the ICO monitors all care worker communications",
        ],
        correctIndex: 1,
        explanation: "The 72-hour notification window to the ICO begins as soon as anyone in the organisation becomes aware of the breach. Every hour of delay reduces the organisation's ability to investigate and notify within the legal deadline.",
      },
      {
        question: "Which of the following is NOT a data breach?",
        options: [
          "Leaving a care plan visible in the back seat of your car",
          "Discussing a service user's condition with their named GP who is involved in their care",
          "Posting on social media about a difficult visit — no names given, but the service user is identifiable from the description",
          "Losing a work phone that contained care records",
        ],
        correctIndex: 1,
        explanation: "Sharing information with the service user's GP as part of direct care is lawful, necessary, and covered by the duty of confidence. It is not a breach. The other three are all breaches — unauthorised disclosure, identifiable social media post, and loss of a device containing personal data.",
      },
    ],
  },

  "Cyber Security in Your Daily Work": {
    content: `## Cyber Security in Your Daily Work

Cyber security is not just an IT department concern — it is every care worker's responsibility. The most common cause of successful cyber attacks is human behaviour, not technical failure. Phishing emails, weak passwords, and lost devices account for the vast majority of health and social care data breaches.

---

## Why Care Organisations Are Targeted

Health and social care organisations are high-value targets because:
- They hold large volumes of sensitive personal data
- They operate critical services where disruption is dangerous
- Staff are often busy, under-resourced, and not specialist IT users
- The care sector has historically under-invested in cyber security

The NHS has suffered significant ransomware attacks in recent years, including WannaCry (2017), which disrupted patient care across England. Social care providers are equally at risk.

---

## Passwords and Authentication

Your password is the key to your accounts. A weak password is an unlocked door.

### Strong Password Rules

- Minimum 12 characters
- Mix of uppercase, lowercase, numbers, and symbols
- Not based on easily guessable information (name, date of birth, "password", "123456")
- **Different for every account** — never reuse passwords

### Multi-Factor Authentication (MFA)

MFA requires a second form of verification in addition to a password — typically a code sent to your phone or an authentication app. **Always enable MFA when offered.** It makes accounts approximately 99% more resistant to unauthorised access.

### Password Managers

A password manager (e.g. 1Password, Bitwarden) stores complex, unique passwords for all your accounts securely. Many organisations provide these — use them.

**Never:**
- Write passwords on sticky notes or in a notebook
- Share passwords with colleagues — even managers
- Use the same password for work and personal accounts
- Let your browser save passwords on shared devices

---

## Phishing — Recognising Fake Emails

Phishing is the most common method attackers use to gain access to care organisations' systems. A phishing email pretends to be from a trusted source — a colleague, NHS, HMRC, Microsoft — to trick you into clicking a link or entering credentials.

### Red Flags to Look For

| Red Flag | Example |
|---|---|
| **Urgency or pressure** | "Your account will be locked in 24 hours" |
| **Generic greeting** | "Dear User" instead of your name |
| **Unexpected requests** | Asking for a password reset you did not request |
| **Mismatched email address** | Displays "NHS" but email is nhs-security@gmail.com |
| **Suspicious link** | Hover over links — does the URL match the claimed sender? |
| **Unexpected attachments** | An invoice from someone you don't know |
| **Requests for payment** | "Please pay this invoice urgently" |

### What to Do If You Suspect Phishing

1. **Do not click any links or open attachments**
2. **Do not enter any credentials**
3. **Report the email to your manager or IT team**
4. **Delete the email**
5. If you accidentally clicked: report immediately — it is better to report an accidental click than to wait and discover you have been compromised

---

## Device Security

**Work devices** (phones, tablets, laptops):
- Use the PIN/password set by your organisation — do not disable it
- Enable device encryption (usually set by IT)
- Do not install unauthorised apps
- Report loss or theft immediately — remote wipe is only possible if reported promptly
- Do not use work devices for personal social media, gaming, or shopping

**Personal devices used for work** (if authorised):
- Enable a device PIN/password
- Keep the operating system and apps updated
- Do not store care records, photos, or other data locally
- Use only the authorised care management app — not personal messaging apps

---

## Software Updates and Patching

When your device or app prompts you to update, **apply the update promptly**. Updates contain security patches for known vulnerabilities. Delaying updates leaves you exposed.

The WannaCry ransomware attack exploited a Windows vulnerability for which a patch had been available for two months — many organisations had not applied it.

---

## Social Media and Cyber Security

Social media risks overlap with confidentiality risks but also create direct cyber security exposure:

- **Oversharing personal information** (birthday, hometown, pet names) provides material for password guessing and social engineering
- **Accepting unknown friend/follow requests** can expose your organisation's network
- **Discussing work systems, software, or processes** gives attackers information about your organisation's infrastructure
- **Clicking links in social media messages** is a phishing risk

---

## Working Remotely and in Service Users' Homes

When working from a service user's home or a remote location:
- **Do not connect work devices to unknown Wi-Fi networks** — use mobile data or a VPN
- **Do not leave work devices unattended** in service users' homes
- **Lock your screen** when you leave a room
- **Do not use public computers** (libraries, internet cafes) to access work systems

---

## Reporting a Cyber Security Incident

If you suspect:
- Your account has been compromised
- Your device has been infected with malware
- You have accidentally clicked a phishing link
- A device has been lost or stolen

**Report immediately to your manager and IT support.** Fast response dramatically limits the damage of a cyber incident. Speed matters: in a ransomware attack, every minute of delay allows the malware to encrypt more files.`,

    workbook: `## Learner Workbook — Cyber Security in Your Daily Work

### Activity 1 — Passwords

**1.1** Tick which of the following passwords meets the criteria for a strong password.

☐ password123
☐ JohnSmith1985
☐ H7#mQ2@wLp9!
☐ UNIQUEHOMECARE
☐ Tr0ub4dor&3

**1.2** Why should you never use the same password for work and personal accounts?

__________________________________________
__________________________________________

---

### Activity 2 — Phishing

**2.1** You receive an email from "nhs-security-update@nhs-secure.info" saying your NHS email password will expire in 24 hours and you must click a link immediately to reset it. List THREE red flags.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**2.2** You accidentally click the link and enter your password before realising. What should you do?

__________________________________________
__________________________________________

---

### Activity 3 — Devices

**3.1** You have left your work phone in a service user's home and cannot get back to retrieve it until tomorrow. What should you do?

__________________________________________
__________________________________________

**3.2** Why is it important to apply software updates promptly?

__________________________________________
__________________________________________

---

### Activity 4 — Working Remotely

**3.3** You are doing paperwork in a coffee shop and the café Wi-Fi is available. Should you use it to access the care management system? Explain.

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "You receive an email claiming to be from NHS IT support, asking you to click a link and re-enter your password urgently. You should:",
        options: [
          "Click the link — it could be a genuine security update",
          "Forward it to colleagues to warn them",
          "Not click anything — report the email to your manager or IT team and delete it",
          "Reply asking them to confirm it is genuine",
        ],
        correctIndex: 2,
        explanation: "This is a phishing attempt. Red flags include urgency, an unexpected request for credentials, and an unverified sender. Do not click, reply, or forward — report to your manager or IT team immediately and delete the email.",
      },
      {
        question: "Your work phone is stolen during a visit. You should:",
        options: [
          "Report it at the end of the shift along with your other incident reports",
          "Report it immediately to your manager — remote wipe of data is only possible if reported promptly",
          "Cancel it with the phone network and report it tomorrow when the office is open",
          "Replace the SIM card first, then report the handset missing",
        ],
        correctIndex: 1,
        explanation: "A lost or stolen work device must be reported immediately. The organisation may be able to remotely lock or wipe the device — but only if they are alerted quickly. Delay risks a significant data breach.",
      },
      {
        question: "Multi-factor authentication (MFA) makes an account more secure by:",
        options: [
          "Making the password longer and harder to guess",
          "Requiring a second verification step in addition to the password — making unauthorised access extremely difficult even if the password is known",
          "Encrypting all data stored on the device",
          "Preventing any access until an IT administrator approves",
        ],
        correctIndex: 1,
        explanation: "MFA requires something you know (password) plus something you have (a phone or authentication app). Even if an attacker obtains your password, they cannot access your account without the second factor. It is one of the most effective single security controls available.",
      },
    ],
  },
};

export const dataSecurityWorkbookOriginals = Object.entries(richContent).map(([lessonTitle, { workbook }]) => ({
  courseTitle: "Data Security & Confidentiality",
  lessonTitle,
  workbook,
}));

export async function seedDataSecurityCourse(): Promise<void> {
  try {
    const [course] = await db
      .select({ id: coursesTable.id })
      .from(coursesTable)
      .where(eq(coursesTable.title, "Data Security & Confidentiality"));

    if (!course) {
      logger.info("seedDataSecurityCourse: course not found yet — skipping");
      return;
    }

    const existingQuiz = await db
      .select({ id: quizzesTable.id })
      .from(quizzesTable)
      .where(eq(quizzesTable.courseId, course.id));

    if (existingQuiz.length > 0) {
      logger.info("seedDataSecurityCourse: already seeded — skipping");
      return;
    }

    const lessons = await db
      .select({ id: lessonsTable.id, title: lessonsTable.title })
      .from(lessonsTable)
      .where(eq(lessonsTable.courseId, course.id));

    for (const lesson of lessons) {
      const rich = richContent[lesson.title];
      if (!rich) continue;
      await db
        .update(lessonsTable)
        .set({
          content: rich.content,
          workbook: rich.workbook,
          lessonQuestions: rich.lessonQuestions,
          contentType: "text",
        })
        .where(and(eq(lessonsTable.id, lesson.id), eq(lessonsTable.courseId, course.id)));
    }

    await db.insert(quizzesTable).values({
      courseId: course.id,
      passingScore: 70,
      questions: [
        {
          questionText: "Which of the following is an example of 'special category data' under UK GDPR?",
          options: [
            "A service user's name and home address",
            "A service user's diagnosis of type 2 diabetes",
            "A service user's preferred visit time",
            "A service user's next-of-kin telephone number",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "The data minimisation principle means you should:",
          options: [
            "Delete all personal data at the end of each working day",
            "Only collect and use the minimum personal data necessary for the specific purpose",
            "Always obtain explicit consent before recording any information",
            "Limit records to one page per service user",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "A service user requests a copy of all records held about them. You should:",
          options: [
            "Email them a copy straight away",
            "Print a copy and hand it to them at the next visit",
            "Refer the request to your manager immediately — the organisation has 28 days to respond",
            "Decline — care records are organisation property",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "Caldicott Principle 7 says the duty to share can be as important as the duty to protect. This is most relevant to:",
          options: [
            "Sharing data with marketing partners",
            "Sharing information in a safeguarding situation where withholding it could allow harm to continue",
            "Sharing data with commissioners for service planning",
            "Sharing information with the media",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "How should paper care records be disposed of when no longer needed?",
          options: [
            "In the service user's household recycling bin",
            "Torn up and placed in the black bin bag",
            "Cross-cut shredded or via secure confidential waste collection",
            "Returned to the service user to keep",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "You accidentally send a care plan to the wrong email address. You should:",
          options: [
            "Ask the recipient to delete it — no further action needed",
            "Report it to your manager immediately — it is a personal data breach",
            "Send a follow-up email asking if they received it before deciding whether to report",
            "Monitor the situation for 48 hours before reporting",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "The ICO requires eligible data breaches to be reported within:",
          options: [
            "24 hours of the breach occurring",
            "72 hours of the organisation becoming aware of it",
            "7 days of the breach being discovered",
            "28 days — the same as a Subject Access Request",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "Which of the following is a sign that an email may be a phishing attempt?",
          options: [
            "It comes from a colleague's known work email address",
            "It contains urgent pressure to click a link and reset your password",
            "It includes the organisation's name in the subject line",
            "It arrives on a Monday morning",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "Your work phone is stolen during a visit. You should:",
          options: [
            "Report it at the end of the shift",
            "Replace the SIM and report the handset as missing at the weekend",
            "Report it immediately to your manager so the device can be remotely wiped",
            "Cancel it with the phone network yourself and report to the office the next working day",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "You make an error on a paper MAR chart. The correct way to correct it is:",
          options: [
            "Use correction fluid to cover the error",
            "Rewrite the entire record from scratch",
            "Draw a single line through the error, write the correction, and add your initials and date",
            "Ask a colleague to initial it as a witness to the mistake",
          ],
          correctAnswer: 2,
        },
      ],
    });

    logger.info("seedDataSecurityCourse: complete");
  } catch (err) {
    logger.error({ err }, "seedDataSecurityCourse: failed");
  }
}

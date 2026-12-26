import { db } from "@workspace/db";
import { coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };

const richContent: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "The 10 NDG Data Security Standards": {
    content: `## The 10 NDG Data Security Standards

The **National Data Guardian (NDG)** published ten data security standards in 2017, following a review led by Dame Fiona Caldicott. These standards define the minimum level of data security expected from every organisation that handles health and care data in England — including domiciliary care providers.

The **NHS Data Security and Protection (DSP) Toolkit** is the online self-assessment tool through which organisations demonstrate compliance with these standards. An annual submission is required for organisations that:
- Have a Data Security and Protection Policy signed with NHS commissioners
- Access NHS systems or patient-identifiable data
- Are registered with CQC and hold NHS contracts

---

## The Three People Standards

These address how staff understand and discharge their responsibilities.

### Standard 1 — Personal Confidential Data
*"All staff ensure that personal confidential data is handled, stored and transmitted securely, whether in electronic or paper form. Personal confidential data is only accessible to staff who need it for their current role and is only shared for lawful and appropriate purposes."*

**Evidence required:**
- Data protection training completed by all staff (roles 1 and 2)
- Role-based access controls documented
- Acceptable use policies signed by staff

### Standard 2 — Staff Responsibilities
*"All staff understand their responsibilities under the National Data Guardian's Data Security Standards, including their obligation to handle information responsibly and their personal accountability for deliberate or negligent breaches."*

**Evidence required:**
- Staff are given clear information about data security responsibilities at induction
- Annual refresher training records
- Disciplinary policy referencing data security obligations

### Standard 3 — Training
*"All staff complete appropriate annual training and are aware of their obligations under the National Data Guardian's data security standards. Levels of training reflect roles and responsibilities."*

**Evidence required:**
- 95% of staff completed data security training in the current year
- Training records available for inspection
- New starters trained within their first month

---

## The Four Process Standards

These address how the organisation manages its data security processes.

### Standard 4 — Managing Data Access
*"Personal confidential data is only accessible to staff who need it for their current role and is only shared for lawful and appropriate purposes."*

**Evidence required:**
- Documented role-based access matrix
- Leavers' access removed within agreed timescales
- Regular access reviews conducted

### Standard 5 — Process Reviews
*"Processes are reviewed at least annually to identify and improve processes which have caused or could cause a breach of security."*

**Evidence required:**
- Annual information governance audit/review
- Data flow mapping reviewed
- Privacy notices reviewed and updated
- DPIA process in place for new high-risk processing

### Standard 6 — Responding to IG Incidents
*"Cyber attacks against services are identified and resisted, and their impacts are minimised. Security breaches and losses of personal data are detected and reported."*

**Evidence required:**
- Incident response procedure documented
- All incidents logged (including near misses)
- ICO reportable incidents reported within 72 hours
- Post-incident review process in place

### Standard 7 — Continuity Planning
*"A continuity plan is in place to respond to threats to data security, including significant system failure, cyber attack or data loss/theft."*

**Evidence required:**
- Business continuity and disaster recovery plan
- Plan tested at least annually
- Critical system downtime procedures documented

---

## The Three Technical Standards

These address the technical controls protecting data systems.

### Standard 8 — Unsupported Systems
*"No unsupported operating systems, software or internet browsers are used within the IT estate."*

**Evidence required:**
- IT asset register showing OS and software versions
- Evidence that unsupported systems have been replaced or have a remediation plan
- Supplier contracts confirming supported software

### Standard 9 — IT Protection
*"A strategy is in place for protecting IT systems from cyber threats which is based on a proven cybersecurity framework such as Cyber Essentials."*

**Evidence required:**
- Cyber Essentials certification (or documented evidence of equivalent controls)
- Firewall configuration documented
- Anti-malware deployed and monitored
- Patch management process in place

### Standard 10 — Accountable Suppliers
*"IT suppliers are held accountable via contracts for personal data for which they are responsible."*

**Evidence required:**
- Article 28 Data Processing Agreements with all data processors
- NHS data security clauses in relevant contracts
- Supplier due diligence records

---

## The DSP Toolkit Assessment Process

The DSP Toolkit is accessed at **dsptoolkit.nhs.uk**. The annual assessment cycle:

1. **Assessment opens** — typically 1 June each year
2. **Submission deadline** — typically 30 June
3. **Status levels:**
   - **Standards Met** — all assertions satisfied with evidence
   - **Approaching Standards** — partial compliance with an improvement plan
   - **Standards Not Met** — significant gaps; commissioners may take action

**Evidence must be uploaded** for most assertions — screenshots, policies, training records, audit reports. The toolkit is auditable and commissioners can review submissions.

---

## Roles and Responsibilities

| Role | DSP Toolkit Responsibility |
|---|---|
| **Senior Information Risk Owner (SIRO)** | Board-level accountability; signs off submission; owns information risk |
| **Caldicott Guardian** | Protects confidentiality; approves data sharing decisions |
| **Data Protection Officer (DPO)** | Advises on compliance; manages ICO reporting; may be outsourced |
| **IG Lead / Manager** | Completes the assessment; manages evidence; coordinates training |
| **All staff** | Complete training; follow policies; report incidents |`,

    workbook: `## Learner Workbook — The 10 NDG Data Security Standards

### Activity 1 — Standards Classification

**1.1** Classify each standard as People (P), Process (PR), or Technical (T).

| Standard | Category |
|---|---|
| Standard 1 — Personal Confidential Data | |
| Standard 4 — Managing Data Access | |
| Standard 7 — Continuity Planning | |
| Standard 8 — Unsupported Systems | |
| Standard 3 — Training | |
| Standard 9 — IT Protection | |

---

### Activity 2 — Training Requirements

**2.1** Standard 3 requires what percentage of staff to have completed annual data security training for a Standards Met submission?

__________________________________________

**2.2** Within what timeframe should new starters complete data security training?

__________________________________________

---

### Activity 3 — Roles

**3.1** Match each role to its primary DSP Toolkit responsibility.

| Role | Responsibility |
|---|---|
| SIRO | |
| Caldicott Guardian | |
| Data Protection Officer | |
| All staff | |

*(Responsibilities: Advises on compliance and manages ICO reporting / Board-level accountability and signs off submission / Protects confidentiality and approves data sharing / Completes training and reports incidents)*

---

### Activity 4 — Submission

**3.2** What is the difference between a "Standards Met" and "Approaching Standards" DSP Toolkit submission?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Standard 3 (Training) requires what percentage of staff to have completed annual data security training for a Standards Met submission?",
        options: ["75%", "85%", "90%", "95%"],
        correctIndex: 3,
        explanation: "DSP Toolkit Standard 3 requires 95% of staff to have completed appropriate annual data security training. Evidence of training records must be available for inspection. New starters should be trained within their first month.",
      },
      {
        question: "The DSP Toolkit submission deadline is typically:",
        options: [
          "31 March — end of the NHS financial year",
          "30 June — following an assessment period opening 1 June",
          "31 December — end of the calendar year",
          "1 April — start of the new financial year",
        ],
        correctIndex: 1,
        explanation: "The DSP Toolkit annual assessment cycle typically opens 1 June and has a submission deadline of 30 June. Organisations achieving 'Standards Met' demonstrate full compliance; those submitting 'Approaching Standards' must have an improvement plan.",
      },
      {
        question: "Which DSP Toolkit standard specifically requires Cyber Essentials certification or equivalent?",
        options: [
          "Standard 7 — Continuity Planning",
          "Standard 8 — Unsupported Systems",
          "Standard 9 — IT Protection",
          "Standard 10 — Accountable Suppliers",
        ],
        correctIndex: 2,
        explanation: "Standard 9 (IT Protection) requires a strategy for protecting IT systems from cyber threats based on a proven framework such as Cyber Essentials. Cyber Essentials certification is the most common way to evidence this standard.",
      },
    ],
  },

  "Data Flows, Legal Basis and Privacy Notices": {
    content: `## Data Flows, Legal Basis and Privacy Notices

Understanding exactly what personal data your organisation holds, where it comes from, where it goes, and on what legal grounds — is the foundation of UK GDPR compliance and DSP Toolkit Standards 1 and 5.

---

## Data Flow Mapping

A **data flow map** (also called a Record of Processing Activities, or ROPA) documents all the ways personal data moves through your organisation. UK GDPR Article 30 requires organisations with 250+ employees to maintain a ROPA; smaller organisations are strongly advised to maintain one as good practice — and the DSP Toolkit requires evidence of it.

### What a Data Flow Map Should Capture

For each processing activity:

| Element | Example |
|---|---|
| **Purpose** | Delivering domiciliary care services |
| **Categories of data** | Health data, contact details, financial information |
| **Data subjects** | Service users, family members, employees |
| **Where data is stored** | Care management system (supplier name), paper files, email |
| **Where data is sent** | NHS, GP surgeries, local authority, other care providers |
| **Lawful basis** | Health and social care purposes (DPA 2018 Schedule 1) |
| **Retention period** | 7 years after last contact |
| **Security measures** | Encrypted system, password protected, access controls |

### Common Data Flows in Domiciliary Care

- Service user → Organisation → GP / District Nurse (referrals, updates)
- Organisation → Local Authority (care assessments, funding)
- Organisation → NHS Digital / CQC (regulatory reporting)
- Organisation → IT suppliers / care management system (data processors)
- Employee data → Payroll provider, DBS, HMRC

---

## Lawful Bases Under UK GDPR

Every processing activity must have a documented **lawful basis**. For domiciliary care, the most relevant are:

| Lawful Basis | Article 6 | When It Applies |
|---|---|---|
| **Legal obligation** | Art. 6(1)(c) | Regulatory reporting (CQC), safeguarding duties, employment law |
| **Vital interests** | Art. 6(1)(d) | Emergency situations — the person is in danger |
| **Public task** | Art. 6(1)(e) | NHS-commissioned services |
| **Legitimate interests** | Art. 6(1)(f) | Internal operational purposes — must be balanced |

For **special category health data**, the additional condition is usually:
- **Art. 9(2)(h)** — health or social care purposes (Schedule 1, Part 1, para 2, Data Protection Act 2018)
- **Art. 9(2)(b)** — employment, social security and social protection
- **Art. 9(2)(c)** — vital interests where the person cannot consent

> **Key principle:** Document your lawful basis for each processing activity in your ROPA **before** you begin processing. You cannot retrospectively apply a more convenient basis if challenged.

---

## Privacy Notices

A **privacy notice** (sometimes called a Fair Processing Notice) tells service users, staff, and others how their personal data will be used. UK GDPR requires them to be:
- **Transparent** — written in plain, accessible language
- **Comprehensive** — covering all required information
- **Proactive** — given at or before data collection, not after

### Required Content of a Privacy Notice

1. Who is collecting the data (name and contact details of the data controller)
2. Contact details of the Data Protection Officer (if applicable)
3. Purpose and lawful basis for each type of processing
4. Who the data will be shared with, and why
5. Whether data is transferred outside the UK
6. Retention periods
7. Individual rights and how to exercise them
8. Right to complain to the ICO
9. Whether provision of data is statutory or contractual, and consequences of not providing it

### When to Issue a Privacy Notice

| Situation | Timing |
|---|---|
| Service user at first contact/assessment | At or before assessment |
| New employee | At or before contract signing |
| Updating the notice | Notify all affected individuals |
| Collecting new categories of data | Issue updated notice before collection begins |

---

## Data Protection Impact Assessments (DPIAs)

A **DPIA** is a structured risk assessment process required before introducing any new processing that is likely to result in a high risk to individuals' rights and freedoms. Under UK GDPR Article 35, DPIAs are **mandatory** in certain circumstances.

### When a DPIA Is Required

A DPIA must be conducted before:
- Introducing a new IT system that processes health data at scale
- Implementing CCTV or body-worn cameras
- Introducing a new care management platform
- Sharing personal data with a new partner organisation
- Processing data about vulnerable adults on a large scale
- Using new technologies (e.g. AI-assisted care planning, electronic monitoring)

### The DPIA Process

1. **Describe the processing** — what data, why, how, who
2. **Assess necessity and proportionality** — is there a less privacy-intrusive way to achieve the same purpose?
3. **Identify and assess risks** — to individuals' rights and freedoms
4. **Identify measures to mitigate risks** — technical and organisational controls
5. **Consult the DPO** — they must be involved
6. **Record and review** — document the DPIA; update it if processing changes

If risks cannot be adequately mitigated, **consult the ICO** before proceeding.

---

## DSP Toolkit Evidence for Standard 5

Standard 5 (Process Reviews) requires evidence that your data flows and processes are reviewed annually. Your evidence pack should include:

- A current, dated ROPA / data flow map
- A record of the annual review
- Evidence that privacy notices have been reviewed
- A register of DPIAs conducted
- Any changes made as a result of the review`,

    workbook: `## Learner Workbook — Data Flows, Legal Basis and Privacy Notices

### Activity 1 — Data Flow Mapping

**1.1** List THREE external organisations that your domiciliary care service is likely to share personal data with, and state the lawful basis for each.

| External Organisation | What Data Is Shared | Lawful Basis |
|---|---|---|
| | | |
| | | |
| | | |

---

### Activity 2 — Lawful Basis

**2.1** Your organisation wants to use footage from a body-worn camera to monitor care quality. What process must be completed before this is introduced?

__________________________________________
__________________________________________
__________________________________________

**2.2** What is the lawful basis for processing health data about service users in your care under UK GDPR Article 9?

__________________________________________
__________________________________________

---

### Activity 3 — Privacy Notices

**3.1** List FOUR pieces of information that must be included in a privacy notice.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

---

### Activity 4 — DPIAs

**3.2** You are implementing a new electronic care management system that will store health data for all service users. Is a DPIA required? Why?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Which UK GDPR Article 9 condition is most commonly relied upon for processing service users' health data in domiciliary care?",
        options: [
          "Art. 9(2)(a) — explicit consent",
          "Art. 9(2)(h) — health or social care purposes (DPA 2018 Schedule 1)",
          "Art. 9(2)(e) — data manifestly made public",
          "Art. 9(2)(j) — scientific research",
        ],
        correctIndex: 1,
        explanation: "Art. 9(2)(h) — health or social care purposes, as enabled by Schedule 1 Part 1 para 2 of the Data Protection Act 2018 — is the standard condition for processing health data in the delivery of care. Consent is generally not appropriate as the primary basis in care settings due to the inherent power imbalance.",
      },
      {
        question: "A DPIA is mandatory before introducing:",
        options: [
          "A new staff uniform policy",
          "A new IT system that will process health data about service users at scale",
          "A change to visiting hours",
          "A new risk assessment template that does not involve new data collection",
        ],
        correctIndex: 1,
        explanation: "UK GDPR Article 35 requires a DPIA before introducing processing likely to result in high risk to individuals — which includes new IT systems processing health data at scale. The DPIA must be completed before the processing begins.",
      },
      {
        question: "A privacy notice must be given to service users:",
        options: [
          "Within 30 days of starting care",
          "At or before the point of data collection — typically at the initial assessment",
          "Only if the service user requests it",
          "Once per year as part of the annual review",
        ],
        correctIndex: 1,
        explanation: "UK GDPR requires transparent information to be provided at or before the point of data collection — this means at or before the initial assessment when personal data is first collected. Retroactive notices are not compliant.",
      },
    ],
  },

  "Managing Staff Access and Data Minimisation": {
    content: `## Managing Staff Access and Data Minimisation

Controlling who can see what information — and removing access when it is no longer needed — is one of the most frequently failed areas in health and social care data audits. DSP Toolkit Standard 4 addresses this directly.

---

## The Principle of Minimum Necessary Access

No member of staff should have access to more personal data than they need to perform their current role. This is sometimes called the **least privilege principle** in IT security.

In domiciliary care, this means:
- A care worker should only be able to see the records of the service users they are actively supporting — not every service user in the system
- A team leader might access records across their team's caseload
- An administrator processing invoices does not need access to clinical care notes
- A director/manager may need a broader view for governance purposes — but this must be documented and justified

---

## Role-Based Access Control (RBAC)

RBAC means assigning system access rights based on **job role**, not individual preference. This ensures consistency and makes joiners/movers/leavers management straightforward.

### Implementing RBAC

1. **Define roles** — identify all job roles in the organisation
2. **Map data needs** — what data does each role genuinely need?
3. **Create access profiles** — configure access levels in your care management system and other IT systems
4. **Assign individuals to roles** — when staff join, assign the role profile, not ad hoc permissions
5. **Document the matrix** — your RBAC matrix is evidence for DSP Toolkit Standard 4
6. **Review regularly** — at least annually, and whenever a role changes

### Example RBAC Matrix

| System | Care Worker | Team Leader | Administrator | Manager/Director |
|---|---|---|---|---|
| Service user care records | Own caseload only | Team caseload | No access | All records |
| MAR charts | Own caseload | Team caseload | No access | All |
| Financial data | No access | No access | Full access | Full access |
| Staff HR records | Own record only | Own record only | Full access | Full access |

---

## Joiners, Movers and Leavers

The riskiest periods for data security breaches from staff are:
1. **Joiners** — accounts created before induction, with excess permissions
2. **Movers** — role changes without access being updated (old access retained)
3. **Leavers** — accounts not disabled promptly after departure

### Joiners Process

- Access is provisioned **before or on the first day** — but only for the role assigned
- Induction training is completed before access is granted to sensitive systems where possible
- A welcome email confirming access rights and the acceptable use policy is sent

### Movers Process

- When a staff member changes role, old access is removed and new access is provisioned simultaneously
- The manager documents the change
- The RBAC matrix is updated

### Leavers Process

The leavers process is the highest risk. Industry evidence shows that a significant proportion of data breaches involve former employees retaining access.

**On last day of employment (or when notice to leave is given, whichever is earlier):**
- All system access is disabled
- Work devices are recovered and wiped
- Work email is disabled or redirected
- Physical keys/access cards are returned

**Standard 4 requires evidence** that leavers' access is removed within an agreed, documented timescale. Best practice is same-day removal. 30 days is the outer limit.

---

## Audit Trails

An **audit trail** (or audit log) is an automated record of who accessed what data, when, and what they did with it. All reputable care management systems maintain audit trails.

Why audit trails matter:
- Detect inappropriate access (e.g. a care worker accessing records of service users they don't work with)
- Support investigation of data breaches
- Demonstrate accountability to CQC, ICO, and commissioners
- Are evidence for DSP Toolkit Standards 1 and 4

### What to Log

| Action | Should It Be Logged? |
|---|---|
| User login and logout | ✅ Yes |
| Record viewed | ✅ Yes |
| Record modified | ✅ Yes (with previous and new value) |
| Record deleted | ✅ Yes |
| Failed login attempts | ✅ Yes |
| Data exported or printed | ✅ Yes |

### Reviewing Audit Logs

Audit logs should be reviewed **regularly** — at least quarterly — for:
- Unusual access times (e.g. 3am)
- Bulk downloads or exports
- Access to records outside expected caseloads
- High volumes of failed logins (possible brute force attempt)

---

## Remote Access

Where staff access systems remotely (from home or from service users' homes):
- Use only organisation-approved devices and connections
- Multi-factor authentication is required for remote access
- A VPN (Virtual Private Network) should be used where possible
- Remote access sessions should be logged in the audit trail

---

## DSP Toolkit Evidence for Standard 4

Your Standard 4 evidence pack should include:
- Documented RBAC matrix
- Sample of access provisioning records (joiners)
- Leavers removal procedure with evidence of timescale compliance
- Evidence of periodic access reviews
- Audit log review records`,

    workbook: `## Learner Workbook — Managing Staff Access and Data Minimisation

### Activity 1 — RBAC

**1.1** Create a simple RBAC matrix for the following roles in a domiciliary care setting.

| System/Data | Care Worker | Office Administrator | Registered Manager |
|---|---|---|---|
| Service user care notes | | | |
| MAR charts | | | |
| Staff HR records | | | |
| Financial invoices | | | |
| Incident reports | | | |

---

### Activity 2 — Leavers

**2.1** A care worker resigned yesterday. List FOUR steps that should happen on their last day to protect data security.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**2.2** Why is the leavers process considered the highest-risk period for data breaches involving staff?

__________________________________________
__________________________________________

---

### Activity 3 — Audit Trails

**3.1** You review the audit log and notice a care worker has been accessing records of service users not on their caseload at 11pm on weekdays. What should you do?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 4 — DSP Toolkit Evidence

**3.2** Standard 4 requires evidence that leavers' access is removed within a documented timescale. What does best practice look like, and what is the outer limit?

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "The principle of 'minimum necessary access' (least privilege) means:",
        options: [
          "Staff should have access to as few systems as possible, regardless of their role",
          "No staff member should access more personal data than they need for their current role",
          "Access to care records should be minimised to reduce server load",
          "Only senior managers should have access to personal data",
        ],
        correctIndex: 1,
        explanation: "Minimum necessary access means each staff member's access is limited to what they genuinely need to perform their current duties — no more. This limits the damage from accidental exposure, deliberate misuse, and compromised accounts.",
      },
      {
        question: "When should a leaver's system access be removed?",
        options: [
          "Within 30 days of leaving — as a minimum",
          "As soon as possible — best practice is same-day; 30 days is the outer limit",
          "After a 3-month handover period",
          "Only after the organisation receives their final signed confirmation of departure",
        ],
        correctIndex: 1,
        explanation: "Best practice under DSP Toolkit Standard 4 is same-day removal of system access when an employee leaves. The outer limit is 30 days. Former employees retaining access is a leading cause of data breaches.",
      },
      {
        question: "Audit logs in a care management system should be reviewed at least:",
        options: [
          "Daily — by the manager on duty",
          "Quarterly — to detect inappropriate access, unusual activity, or bulk exports",
          "Annually — as part of the DSP Toolkit submission",
          "Only when a breach is suspected",
        ],
        correctIndex: 1,
        explanation: "Audit logs should be reviewed at least quarterly. Regular review detects inappropriate access patterns, unusual login times, bulk downloads, and failed login attempts — all of which could indicate a breach or attempted attack.",
      },
    ],
  },

  "Responding to Data Security Incidents": {
    content: `## Responding to Data Security Incidents

DSP Toolkit Standard 6 requires organisations to have a documented, tested process for responding to data security incidents. The quality of your response — and its speed — can significantly limit the damage of a breach.

---

## Types of Data Security Incident

Incidents occur on a spectrum from minor near-miss to major crisis:

| Type | Description | Examples |
|---|---|---|
| **Near miss** | A vulnerability or potential breach that was caught before any harm occurred | A misfiled document found and re-filed; a phishing email identified before being clicked |
| **Minor breach** | Limited impact, unlikely to cause harm to individuals | A single mis-sent email with non-sensitive information |
| **Significant breach** | Personal data of multiple individuals compromised, or sensitive data of any individual | Health records sent to wrong address; lost device containing unencrypted data |
| **Serious incident** | Large-scale breach, critical system failure, or ransomware | Ransomware encrypting care management system; mass disclosure of health data |

**The DSP Toolkit requires all incidents — including near misses — to be logged.** This is not punitive; it creates a dataset that helps identify systemic weaknesses and prevent future breaches.

---

## Immediate Response Steps

When a data security incident is identified:

### Step 1 — Contain
Limit ongoing exposure. Examples:
- Recall a misfired email by contacting the sender's IT team
- Disable a compromised user account
- Isolate an infected device from the network
- Recover a misfiled document before it is accessed

### Step 2 — Assess
- What data was involved? How sensitive is it?
- How many individuals are affected?
- What was the cause?
- Has the data been accessed by unauthorised parties?
- Is ongoing harm possible?

### Step 3 — Report Internally
- Notify the IG Lead / DPO as soon as possible
- Complete an incident report form
- Preserve evidence — do not delete emails, logs, or records

### Step 4 — Decide on External Reporting
- **ICO reporting** — required if the breach is likely to result in a risk to individuals' rights and freedoms. Deadline: **72 hours** from awareness
- **Individual notification** — required if the breach is likely to result in **high risk** to affected individuals. Must be done **without undue delay**
- **NHS/Commissioner notification** — required under your DSP obligations and/or contract for significant incidents

### Step 5 — Document and Review
- Complete a full incident report including timeline, cause, impact, and remediation
- Conduct a post-incident review — what went wrong, what can be improved?
- Update policies, training, or technical controls where gaps are identified
- Log the incident in the DSP Toolkit incident register

---

## The 72-Hour Rule

This is the most frequently misunderstood aspect of UK GDPR breach reporting.

- The 72-hour clock **starts when anyone in the organisation becomes aware** of the breach — not when it is confirmed, not when the full picture is known
- You do not need to have all the answers — report what you know and update the ICO as more information emerges
- Late reporting is itself a breach of UK GDPR and can attract separate regulatory action
- The ICO can and does investigate whether breach notification timelines were met

If you receive a report from a member of staff, the clock has started. Treat it as urgent.

---

## ICO Reportable vs Non-Reportable

Not every breach must be reported to the ICO — only those **likely to result in a risk to individuals' rights and freedoms**.

**Likely to require ICO reporting:**
- Loss of unencrypted device containing health data
- Ransomware attack affecting service delivery
- Accidental online publication of personal data
- Email containing health data sent to wrong recipient (depending on sensitivity and volume)

**Unlikely to require ICO reporting:**
- Encrypted device lost and remotely wiped with no indication of access
- Single low-sensitivity email sent incorrectly (e.g. appointment reminder to wrong address)
- Brief, limited access to a document quickly recovered

> **When in doubt, report.** The ICO consistently states that self-reporting and cooperation are weighed favourably in any subsequent investigation. Failure to report when required is treated more seriously than a reported breach with good response.

---

## Cyber Security Incidents

A cyber attack requires the same reporting process as a data breach, with additional steps:

1. **Isolate affected systems** immediately — disconnect from the network if possible
2. **Do not turn off devices** unless advised by IT — volatile memory may contain evidence
3. **Contact IT support or your MSSP (Managed Security Service Provider)** immediately
4. **Preserve logs** — system and application logs are essential for forensic investigation
5. **Contact NHS Digital's CareCERT service** if you are an NHS-connected organisation — they provide specialist incident response support
6. **Do not pay ransom** — paying does not guarantee recovery and funds criminal activity

---

## DSP Toolkit Incident Register

The DSP Toolkit requires a documented **incident register** that captures:
- Date of incident
- Date discovered
- Type of incident
- Description
- Data involved and number of individuals affected
- Cause
- Actions taken
- Was it reported to the ICO? (Y/N)
- Was it a Serious Incident? (Y/N)
- Lessons learned / remediation

This register is reviewed as part of the annual assessment and may be inspected by commissioners.`,

    workbook: `## Learner Workbook — Responding to Data Security Incidents

### Activity 1 — Classification

**1.1** Classify each incident as Near Miss, Minor Breach, Significant Breach, or Serious Incident.

| Incident | Classification |
|---|---|
| A care worker's personal phone with no work data is lost | |
| A work phone containing unencrypted care records is lost | |
| An encrypted work phone is lost but remotely wiped within the hour | |
| The care management system is encrypted by ransomware | |
| A staff member notices they are about to send a care plan to the wrong email address and stops before sending | |
| A care plan is emailed to the wrong GP surgery | |

---

### Activity 2 — The 72 Hours

**2.1** A care worker tells their manager at 10am Monday that they lost a work phone on Saturday afternoon. When did the ICO's 72-hour clock start?

__________________________________________

**2.2** What should the manager do immediately?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 3 — Containment

**3.1** A ransomware message appears on a care worker's laptop. List the FIRST TWO steps that should be taken.

1. __________________________________________
2. __________________________________________

---

### Activity 4 — DSP Toolkit

**3.2** Why does the DSP Toolkit require near misses to be logged, as well as actual breaches?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "The ICO's 72-hour breach notification clock starts:",
        options: [
          "When the cause of the breach is confirmed",
          "When the full scope of the breach is known",
          "As soon as anyone in the organisation becomes aware of the breach",
          "When the DPO formally declares it a reportable breach",
        ],
        correctIndex: 2,
        explanation: "The 72-hour clock starts as soon as anyone in the organisation becomes aware — not when the breach is confirmed or investigated. This means a care worker's report to their manager starts the clock. You can report to the ICO with partial information and update them as more is known.",
      },
      {
        question: "You are unsure whether a breach meets the ICO reporting threshold. You should:",
        options: [
          "Wait until you are certain before reporting — unnecessary reports waste ICO resources",
          "Report — the ICO treats self-reporting and cooperation favourably; failure to report when required is treated more seriously",
          "Consult a solicitor before deciding",
          "Only report if a service user complains",
        ],
        correctIndex: 1,
        explanation: "When in doubt, report to the ICO. The ICO consistently states that self-reporting is weighed favourably. Failure to report when required attracts separate regulatory action. It is always better to report and have a breach deemed non-reportable than to fail to report a significant breach.",
      },
      {
        question: "The DSP Toolkit incident register must capture near misses as well as actual breaches because:",
        options: [
          "The ICO requires all near misses to be notified",
          "Near misses are treated the same as breaches in law",
          "Logging near misses identifies systemic weaknesses and helps prevent future incidents",
          "Near misses always become actual breaches within 72 hours",
        ],
        correctIndex: 2,
        explanation: "Logging near misses creates a dataset for identifying patterns and systemic vulnerabilities — which can then be addressed before they result in an actual breach. It also demonstrates a proactive safety culture to commissioners and CQC.",
      },
    ],
  },

  "Cyber Essentials and Technical Controls": {
    content: `## Cyber Essentials and Technical Controls

DSP Toolkit Standards 8 and 9 focus on technical protections. Most domiciliary care managers are not IT specialists — but you need to understand what controls are required, what questions to ask your IT supplier, and what evidence is needed for your DSP Toolkit submission.

---

## Cyber Essentials

**Cyber Essentials** is a UK government-backed certification scheme that helps organisations demonstrate protection against the most common cyber attacks. It was developed by the National Cyber Security Centre (NCSC).

There are two levels:
- **Cyber Essentials** — self-assessment verified by a certification body
- **Cyber Essentials Plus** — includes independent technical verification testing

For DSP Toolkit Standard 9, **Cyber Essentials certification** is the most straightforward way to provide evidence. It costs approximately £300–500 for a small organisation and must be renewed annually.

---

## The Five Cyber Essentials Controls

### Control 1 — Firewalls

A **firewall** controls what network traffic is permitted in and out of your organisation's systems and devices.

**What this requires:**
- A firewall is configured on all internet-connected devices and on the network boundary
- Default firewall rules are changed from manufacturer settings
- Unused network services and ports are disabled
- Remote access tools (e.g. TeamViewer, RDP) are only enabled when needed

**Questions for your IT supplier:**
- "Is a firewall configured on all devices you manage?"
- "Are default passwords changed and unnecessary ports closed?"

---

### Control 2 — Secure Configuration

Devices and software should be configured as securely as possible — removing unnecessary features that provide additional attack surface.

**What this requires:**
- Default system accounts and passwords are changed before deployment
- Unnecessary software, services, and accounts are removed or disabled
- Auto-run features (e.g. USB autorun) are disabled
- Software is only installed from trusted sources

**Practical implication:** When your IT supplier sets up a new device, they should follow a documented hardening checklist — ask to see it.

---

### Control 3 — User Access Control

This maps directly to DSP Toolkit Standard 4 (Managing Data Access) and the principle of least privilege.

**What this requires:**
- Standard user accounts for day-to-day work — not administrator accounts
- Administrative privileges only for those who need them for their role
- System and service accounts are documented and monitored
- User accounts are reviewed regularly and removed when no longer needed
- Multi-factor authentication (MFA) is required for all accounts with access from outside the organisation's network (cloud services, remote access)

---

### Control 4 — Malware Protection

**Malware** is malicious software — including viruses, ransomware, spyware, and trojans. Malware protection controls prevent malware from installing or executing on your systems.

**What this requires:**
- Anti-malware software is installed and actively monitored on all devices
- Malware definitions are updated daily (automatically)
- Malware scans are conducted regularly
- Email filtering is in place to detect malicious attachments and links
- Only applications from verified sources (e.g. official app stores) can be installed

**What not to do:**
- Do not disable anti-malware software — even temporarily
- Do not click "allow" on browser prompts asking to install extensions from unknown sources

---

### Control 5 — Patch Management (Software Updates)

Software vulnerabilities are discovered regularly. Vendors issue **patches** — updates that fix these vulnerabilities. Unpatched systems are the primary entry point for ransomware attacks.

**What this requires:**
- Operating systems, applications, and firmware are updated within 14 days of a patch being released
- Unsupported software (i.e. software the vendor no longer patches) is removed or replaced — DSP Standard 8
- Auto-update is enabled where possible
- A patching log or record is maintained

**What unsupported means:**
Software reaches "end of support" when the vendor stops releasing security patches. Examples:
- Windows 7 (end of support January 2020)
- Windows 10 (mainstream support ends October 2025)
- Any version of Internet Explorer

Running unsupported software on internet-connected systems is a DSP Toolkit Standard 8 failure and a significant cyber risk.

---

## What DSP Standards 8 and 9 Require as Evidence

### Standard 8 — Unsupported Systems

- IT asset register showing all devices and their operating system versions
- Confirmation that all systems run currently supported software
- If any unsupported systems remain: a documented remediation plan with timeline
- Confirmation from IT supplier

### Standard 9 — IT Protection

**Option A (preferred):** Cyber Essentials certificate — valid within the current year
**Option B:** Evidence of all five controls implemented without formal certification:
- Firewall configuration documentation
- Secure configuration checklist
- RBAC matrix and MFA implementation records
- Anti-malware deployment evidence
- Patch management log

---

## Working With Your IT Supplier

Most domiciliary care providers use a managed IT service. This does not transfer DSP Toolkit responsibility — you remain accountable. Ask your IT supplier:

1. "Can you provide evidence that all devices are running supported operating systems?"
2. "Do you maintain patch logs showing updates applied within 14 days?"
3. "Is MFA enforced on all cloud and remote access systems?"
4. "Do you hold Cyber Essentials certification? Can we receive a copy?"
5. "Is there a current RBAC configuration for our care management system?"

Request these annually and keep them in your DSP Toolkit evidence folder.`,

    workbook: `## Learner Workbook — Cyber Essentials and Technical Controls

### Activity 1 — The Five Controls

**1.1** Match each Cyber Essentials control to its description.

| Control | Description |
|---|---|
| Firewalls | |
| Secure Configuration | |
| User Access Control | |
| Malware Protection | |
| Patch Management | |

*(Descriptions: Anti-virus software updated daily and scanning actively / Remove default accounts, disable unused features and ports / Applying software updates within 14 days of release / Control network traffic in and out of devices / Least privilege access; MFA for remote access)*

---

### Activity 2 — Unsupported Software

**2.1** Why is running unsupported software a significant cyber risk?

__________________________________________
__________________________________________

**2.2** Which DSP Toolkit standard does unsupported software specifically affect?

__________________________________________

---

### Activity 3 — IT Supplier

**3.1** Write TWO questions you should ask your IT supplier to gather evidence for DSP Toolkit Standards 8 and 9.

1. __________________________________________
2. __________________________________________

---

### Activity 4 — Cyber Essentials

**3.2** What is the difference between Cyber Essentials and Cyber Essentials Plus?

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Which Cyber Essentials control specifically addresses applying software updates within 14 days?",
        options: [
          "Firewalls",
          "Secure Configuration",
          "Malware Protection",
          "Patch Management",
        ],
        correctIndex: 3,
        explanation: "Patch Management (Control 5) requires that operating systems, applications, and firmware are updated within 14 days of a patch being released by the vendor. Unpatched systems are the primary route by which ransomware and other malware enter organisations.",
      },
      {
        question: "DSP Toolkit Standard 8 (Unsupported Systems) requires:",
        options: [
          "All systems to have Cyber Essentials certification",
          "No critical systems to be running software for which the vendor no longer issues security patches",
          "IT suppliers to hold ISO 27001 certification",
          "All staff to update their devices manually every month",
        ],
        correctIndex: 1,
        explanation: "Standard 8 requires that no critical systems run unsupported software — i.e. software where the vendor has ceased issuing security patches. Without patches, vulnerabilities cannot be fixed. If unsupported systems remain, a documented remediation plan is required.",
      },
      {
        question: "Cyber Essentials Plus differs from Cyber Essentials because it:",
        options: [
          "Covers more of the five technical controls",
          "Includes independent technical verification testing by an external assessor",
          "Is required for all NHS-connected organisations",
          "Costs 10 times more and covers international standards",
        ],
        correctIndex: 1,
        explanation: "Cyber Essentials Plus includes the same five controls as Cyber Essentials, but adds an independent technical verification — an external assessor tests the controls are actually implemented as declared, rather than relying on self-assessment alone.",
      },
    ],
  },

  "Supplier Management and Data Sharing Agreements": {
    content: `## Supplier Management and Data Sharing Agreements

Every organisation that processes personal data on your behalf — your IT supplier, your care management software provider, your payroll company — is a **data processor**. DSP Toolkit Standard 10 requires you to hold them accountable through contracts and due diligence.

---

## Controllers and Processors

Understanding the distinction is essential for managing supplier relationships under UK GDPR.

| Role | Definition | Example |
|---|---|---|
| **Data Controller** | Determines the purpose and means of processing | Your domiciliary care organisation |
| **Data Processor** | Processes data on the controller's behalf | Your care management software provider |
| **Joint Controller** | Two or more organisations jointly determine purpose and means | Your organisation and a local authority commissioning care |
| **Third Party** | Any person other than the controller, processor, or the data subject | An NHS trust you refer service users to — they have their own controller relationship |

---

## Article 28 Data Processing Agreements (DPAs)

UK GDPR **Article 28** requires that where a controller uses a processor, the arrangement must be governed by a **binding contract**. This is commonly called a Data Processing Agreement (DPA) or Data Processor Agreement.

### Mandatory Clauses in an Article 28 DPA

The contract must require the processor to:

1. Only process data on the controller's documented instructions
2. Ensure that staff authorised to process the data are committed to confidentiality
3. Implement appropriate technical and organisational security measures (Article 32)
4. Not engage a sub-processor without prior written consent from the controller
5. Assist the controller in fulfilling data subject rights requests
6. Delete or return data at the end of the contract
7. Provide all information necessary to demonstrate compliance
8. Allow and contribute to audits by the controller or its appointed auditor

### Practical Step

Request an Article 28 DPA from every supplier that processes personal data. Reputable cloud and software providers (including care management systems) will have standard DPAs available. Review them — do not simply sign without reading.

---

## Data Sharing Agreements (DSAs)

Where you **share** personal data with another organisation (rather than using a supplier to process your data), you need a **Data Sharing Agreement**. DSAs are used when both parties are independent data controllers.

Common examples in domiciliary care:
- Sharing care records with a district nursing team (NHS Trust)
- Sharing service user information with a local authority social work team
- Participating in an integrated care record programme
- Sharing data with a care home when a service user is admitted

### What a DSA Should Cover

1. Parties involved and their roles (controller/controller or controller/processor)
2. Purpose of the data sharing
3. What personal data is shared
4. The lawful basis for sharing
5. Security measures each party will apply
6. How long data will be retained by each party
7. Individual rights and how they will be handled
8. Breach notification obligations between the parties
9. How disputes will be resolved
10. How and when the agreement will be reviewed

---

## NHS Data Security and Protection Contracts

If your organisation receives NHS funding or accesses NHS systems, your NHS commissioner or integrated care board will require you to sign an **NHS Data Security and Protection contract clause**. This requires you to:

- Comply with the DSP Toolkit Standards
- Submit an annual DSP Toolkit assessment
- Report significant data security incidents
- Ensure all staff complete annual data security training
- Meet Cyber Essentials requirements

Failure to meet these contractual requirements can result in contract suspension or termination.

---

## Supplier Due Diligence

Before engaging a new supplier that will process personal data, conduct due diligence:

### Checklist

- [ ] Does the supplier have an Article 28 DPA available?
- [ ] Where is data stored? Is it within the UK/EEA, or internationally transferred?
- [ ] Does the supplier hold Cyber Essentials, ISO 27001, or equivalent certification?
- [ ] What is the supplier's breach notification process and timescale?
- [ ] Can the supplier demonstrate they sub-contract responsibly?
- [ ] Is the supplier on the NHS Assured Supplier list (for NHS-connected organisations)?
- [ ] What is the data deletion/return process at contract end?

### International Transfers

If a supplier stores or processes data outside the UK, additional safeguards are required under UK GDPR Chapter V — typically **Standard Contractual Clauses (SCCs)** or an **Adequacy Decision** covering the destination country. The US, for example, requires a UK Extension to the EU-US Data Privacy Framework.

---

## DSP Toolkit Evidence for Standard 10

Your Standard 10 evidence pack should include:
- A register of all data processors
- Copies of Article 28 DPAs for each processor
- Evidence of supplier due diligence (Cyber Essentials certificates, ISO 27001 certificates)
- Any Data Sharing Agreements with partner organisations
- NHS DSP contract clauses where applicable

---

## What to Do When a Supplier Is Breached

If your data processor suffers a breach affecting your service users' data:

1. The processor must notify you **without undue delay** (Article 33(2) — this obligation should be in your DPA)
2. You, as the controller, are responsible for assessing whether ICO notification is required
3. You may need to notify affected individuals
4. Document the incident in your DSP Toolkit incident register

You cannot outsource accountability. Even if the breach occurs at the processor, you remain the data controller responsible for the data.`,

    workbook: `## Learner Workbook — Supplier Management and Data Sharing Agreements

### Activity 1 — Controllers and Processors

**1.1** Classify each relationship as Controller/Processor, Controller/Controller, or neither.

| Relationship | Classification |
|---|---|
| Your organisation and your payroll software provider | |
| Your organisation and the local authority funding a service user's care | |
| Your organisation and the GP you refer a service user to | |
| Your organisation and your care management system provider | |

---

### Activity 2 — Article 28 DPAs

**2.1** List FOUR things a data processor is required to do under an Article 28 contract.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

---

### Activity 3 — Data Sharing Agreements

**3.1** You are asked to share service user care records with a new integrated care team run by the NHS Trust. What document should be in place before sharing begins?

__________________________________________

**3.2** List TWO things a Data Sharing Agreement should cover.

1. __________________________________________
2. __________________________________________

---

### Activity 4 — Supplier Breach

**3.3** Your care management software provider contacts you to say they have experienced a ransomware attack and some of your service users' data may have been affected. As the data controller, what are your responsibilities?

__________________________________________
__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Under UK GDPR Article 28, a binding contract with a data processor must require them to:",
        options: [
          "Hold Cyber Essentials certification",
          "Only process personal data on the controller's documented instructions",
          "Store all data within the UK",
          "Report any breach directly to the ICO within 72 hours",
        ],
        correctIndex: 1,
        explanation: "Article 28 requires the contract to mandate that the processor only acts on the controller's documented instructions — among other requirements including confidentiality, security measures, sub-processor controls, and audit rights. The processor reports breaches to the controller (not directly to the ICO); the controller then decides on ICO notification.",
      },
      {
        question: "Your care management software provider suffers a data breach affecting your service users' records. Who is responsible for deciding whether to notify the ICO?",
        options: [
          "The software provider — they are the ones who were breached",
          "Your organisation — as the data controller you remain accountable even when the breach occurs at your processor",
          "The ICO — they will contact the controller directly",
          "The affected service users — they can choose whether to report it",
        ],
        correctIndex: 1,
        explanation: "You, as the data controller, remain accountable for personal data you are responsible for — even when it is held and breached by a processor. The processor must notify you without undue delay; you then assess whether ICO notification is required and take appropriate action.",
      },
      {
        question: "A Data Sharing Agreement (DSA) is used when:",
        options: [
          "You use a supplier to process data on your behalf",
          "Two independent data controllers share personal data with each other",
          "A staff member requests access to additional records",
          "A service user requests a copy of their personal data",
        ],
        correctIndex: 1,
        explanation: "A DSA governs data sharing between two independent controllers — for example, between your domiciliary care organisation and an NHS trust, or a local authority. An Article 28 DPA is used for controller-processor relationships (where a supplier processes data on your behalf).",
      },
    ],
  },
};

export const dspManagersWorkbookOriginals = Object.entries(richContent).map(([lessonTitle, { workbook }]) => ({
  courseTitle: "DSP Toolkit Compliance for Managers",
  lessonTitle,
  workbook,
}));

export async function seedDspManagersCourse(): Promise<void> {
  try {
    const [course] = await db
      .select({ id: coursesTable.id })
      .from(coursesTable)
      .where(eq(coursesTable.title, "DSP Toolkit Compliance for Managers"));

    if (!course) {
      logger.info("seedDspManagersCourse: course not found yet — skipping");
      return;
    }

    const existingQuiz = await db
      .select({ id: quizzesTable.id })
      .from(quizzesTable)
      .where(eq(quizzesTable.courseId, course.id));

    if (existingQuiz.length > 0) {
      logger.info("seedDspManagersCourse: already seeded — skipping");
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
          questionText: "DSP Toolkit Standard 3 (Training) requires what percentage of staff to have completed annual data security training for a Standards Met submission?",
          options: ["75%", "85%", "90%", "95%"],
          correctAnswer: 3,
        },
        {
          questionText: "The DSP Toolkit annual assessment submission deadline is typically:",
          options: ["31 March", "30 June", "31 December", "1 April"],
          correctAnswer: 1,
        },
        {
          questionText: "Which DSP Toolkit standard specifically requires Cyber Essentials or equivalent?",
          options: [
            "Standard 7 — Continuity Planning",
            "Standard 8 — Unsupported Systems",
            "Standard 9 — IT Protection",
            "Standard 10 — Accountable Suppliers",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "Under UK GDPR, a DPIA is mandatory before:",
          options: [
            "Hiring a new member of staff",
            "Introducing a new IT system that will process health data at scale",
            "Conducting a supervision meeting",
            "Updating a staff member's contact details",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "Best practice for removing a leaver's system access is:",
          options: [
            "Within 30 days — as a minimum standard",
            "Same-day removal; 30 days is the outer acceptable limit",
            "Within 7 days of their final pay date",
            "After a 3-month handover period",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "The ICO's 72-hour breach notification window starts:",
          options: [
            "When the cause is fully confirmed",
            "When the DPO formally declares it reportable",
            "As soon as anyone in the organisation becomes aware",
            "When the affected individuals are notified",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "Which Cyber Essentials control requires applying software security patches within 14 days?",
          options: ["Firewalls", "Secure Configuration", "Malware Protection", "Patch Management"],
          correctAnswer: 3,
        },
        {
          questionText: "DSP Toolkit Standard 8 (Unsupported Systems) requires:",
          options: [
            "All systems to hold Cyber Essentials certification",
            "No critical systems to run software the vendor no longer patches",
            "All devices to be replaced every three years",
            "IT suppliers to hold ISO 27001",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "An Article 28 Data Processing Agreement must require the processor to:",
          options: [
            "Hold Cyber Essentials certification",
            "Store all data within the United Kingdom",
            "Only process personal data on the controller's documented instructions",
            "Report any breach directly to the ICO within 72 hours",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "If your care management software provider is breached, who is responsible for deciding whether to notify the ICO?",
          options: [
            "The software provider — they caused the breach",
            "Your organisation — you remain the data controller and are accountable",
            "The ICO — they contact the controller directly",
            "The affected service users — they can choose whether to report",
          ],
          correctAnswer: 1,
        },
      ],
    });

    logger.info("seedDspManagersCourse: complete");
  } catch (err) {
    logger.error({ err }, "seedDspManagersCourse: failed");
  }
}

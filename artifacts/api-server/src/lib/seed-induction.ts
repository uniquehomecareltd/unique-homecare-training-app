import { db } from "@workspace/db";
import { coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };

const richContent: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Welcome to Unique Homecare": {
    content: `## Welcome to Unique Homecare

Welcome to the team. We are really pleased to have you with us.

This induction programme is designed to give you everything you need to start your role with confidence — understanding who we are, what we stand for, and how we work together to provide outstanding care.

---

## Who We Are

Unique Homecare is a home care service dedicated to supporting adults in their own homes. We provide personal care, companionship, medication support, and specialist care to people across our area.

We are registered with the **Care Quality Commission (CQC)** — the independent regulator of health and social care in England. CQC inspects services against five key standards: Safe, Effective, Caring, Responsive, and Well-led. Everything we do is shaped by these standards.

---

## Our Mission

> *To enable the people we support to live well in their own homes — with dignity, independence, and compassion.*

We believe that home is where people belong. Our job is to make that possible, every day, for every person we support.

---

## Our Values

| Value | What It Means in Practice |
|---|---|
| **Compassion** | We treat every person with genuine warmth, kindness, and empathy |
| **Dignity** | We respect every person's identity, privacy, and self-worth at all times |
| **Reliability** | We show up, we follow through, and we do what we say we will do |
| **Excellence** | We take pride in the quality of our work and look for ways to improve |
| **Honesty** | We are open, transparent, and tell the truth even when it is difficult |

These are not just words on a wall. They are the standard we hold ourselves to — and they are what we will ask of you every day.

---

## The People We Support

The people in our care are at the heart of everything. They have chosen to receive care in their own homes, which means they have trusted us with something very precious: their home, their routines, and their dignity.

Many of the people we support:
- Are elderly and have age-related conditions such as dementia or reduced mobility
- Have physical or learning disabilities
- Are living with long-term health conditions
- Are receiving care at the end of their life

Each person is an individual with a unique history, preferences, and needs. Your job is never to do things *to* people — it is always to support people *with* them.

---

## Your Role in Our CQC Rating

As a care worker, you contribute directly to our CQC rating. Inspectors speak to care workers. They observe care being delivered. They read care records. The way you work every day is the rating we receive.

---

## A Message from the Management Team

We know that care work can be challenging, emotionally demanding, and at times overlooked by wider society. We want you to know that we see the difference you make. We are committed to supporting you — through training, supervision, and being approachable when things are difficult.

If you ever have a concern, an idea, or just need to talk something through — please come to us. An open door is not just a phrase here; it is how we operate.

Welcome to Unique Homecare. Let's do great work together.`,

    workbook: `## Learner Workbook — Welcome to Unique Homecare

### Activity 1 — Our Values

**1.1** Write Unique Homecare's five values from memory.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

**1.2** Choose ONE value and describe how you will demonstrate it in your day-to-day work.

Value chosen: __________________________________________

How I will demonstrate it:
__________________________________________
__________________________________________
__________________________________________

---

### Activity 2 — CQC

**2.1** What does CQC stand for, and what is its role?

__________________________________________
__________________________________________

**2.2** Write the five CQC KLOE domains.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

---

### Activity 3 — Reflection

**3.1** Why did you choose care work? Write two or three sentences.

__________________________________________
__________________________________________
__________________________________________

**3.2** What do you think will be the most rewarding part of your role at Unique Homecare?

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Which organisation regulates Unique Homecare?",
        options: ["The NHS", "The Care Quality Commission (CQC)", "Skills for Care", "The Health and Safety Executive (HSE)"],
        correctIndex: 1,
        explanation: "Unique Homecare is registered with and regulated by the Care Quality Commission (CQC), which inspects services against the five KLOE standards.",
      },
      {
        question: "Which of the following best describes Unique Homecare's mission?",
        options: [
          "To provide care as efficiently as possible",
          "To enable people to live well in their own homes with dignity, independence, and compassion",
          "To meet government-set targets for care delivery",
          "To provide 24-hour residential care in people's homes",
        ],
        correctIndex: 1,
        explanation: "Unique Homecare's mission is to enable the people we support to live well in their own homes — with dignity, independence, and compassion.",
      },
      {
        question: "Which of Unique Homecare's values is being demonstrated when a care worker shows up on time, every time, and does what they say they will do?",
        options: ["Compassion", "Excellence", "Reliability", "Honesty"],
        correctIndex: 2,
        explanation: "Reliability means showing up, following through, and doing what you say you will do — every visit, for every person.",
      },
    ],
  },

  "Your Employment with Us": {
    content: `## Your Employment with Us

This lesson covers the practical employment information you need to know as a new member of our team.

---

## Your Contract

Your contract of employment sets out the terms and conditions of your role, including:
- Your job title and main duties
- Your contracted hours (or that you are on a zero-hours contract)
- Your rate of pay
- Your notice period
- Your probationary period
- Your entitlement to annual leave

**You should read your contract carefully.** If anything is unclear, speak to your manager before you sign.

---

## Pay

- You will be paid **monthly**, on the last working day of each month, directly into your bank account
- Your payslip is available online through our payroll system — your manager will give you access details
- Check your payslip every month. If anything looks incorrect, report it to the office immediately
- Your rate of pay complies with the National Living Wage minimum — you will find your exact rate in your contract
- Travel time between visits is included in your pay calculations in accordance with our travel policy

---

## Working Hours and Rotas

- Your rota will be shared with you in advance by your manager
- We ask for as much notice as possible if you are unable to work a scheduled visit — service users depend on us
- Please contact the office directly if you know in advance you cannot work a shift; do not contact colleagues to swap without manager approval

---

## Sickness Absence

If you are too unwell to work, you must:
1. **Call the office** — do not text or email — **before your first visit of the day** or at least 1 hour before your shift starts
2. Speak to a manager directly if at all possible
3. If you are absent for more than **7 consecutive days** (including weekends), you must provide a **fit note** from your GP
4. For absences up to 7 days, you will need to complete a **self-certification form** on your return

Statutory Sick Pay (SSP) may apply subject to eligibility. Details are in your contract.

---

## Uniform and Appearance

- You will be provided with a Unique Homecare uniform — it must be worn on all visits
- Uniform must be clean, presentable, and professional
- Long hair must be tied back during care delivery
- Jewellery should be kept to a minimum — no dangling earrings or rings with stones (infection control)
- Your ID badge must be worn and visible at all times

---

## Timekeeping

- You are expected to arrive at each service user's home on time
- If you are running late, contact the office **and** the service user (if safe and appropriate to do so)
- Visit times must be logged accurately using our electronic call monitoring system — do not log in early or out late to adjust visit lengths without manager approval

---

## Probationary Period

Your first **12 weeks** are a probationary period. During this time:
- You will receive additional supervision and support
- Your manager will conduct a probationary review at 6 weeks and at 12 weeks
- If there are concerns about your performance or conduct, they will be raised with you early so you have the chance to improve
- Your probation may be extended if needed

---

## Annual Leave

- Your annual leave entitlement is set out in your contract (minimum 28 days pro rata including bank holidays)
- Leave requests must be submitted in advance through the rota system
- You cannot carry untaken annual leave into the next holiday year without manager approval
- Leave during peak periods (Christmas, school holidays) is subject to service needs`,

    workbook: `## Learner Workbook — Your Employment with Us

### Activity 1 — Sickness Absence

**1.1** You wake up unwell on a Monday morning. Your first visit is at 7:30am. What should you do, and by when?

__________________________________________
__________________________________________
__________________________________________

**1.2** You have been off sick for 9 days. What document will you need to bring back on your return?

__________________________________________

---

### Activity 2 — Pay

**2.1** When is your pay date?

__________________________________________

**2.2** If you notice an error on your payslip, what should you do?

__________________________________________
__________________________________________

---

### Activity 3 — Conduct and Appearance

**3.1** List THREE uniform/appearance requirements you must follow when visiting service users.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**3.2** Why is it important not to log visit times inaccurately in the electronic call monitoring system?

__________________________________________
__________________________________________

---

### Activity 4 — Your Contract

**4.1** Have you read and understood your contract of employment?

☐ Yes — I have read it in full
☐ I have read it but have a question for my manager about: __________________________________________
☐ Not yet — I will do so before the end of this week`,

    lessonQuestions: [
      {
        question: "If you are too unwell to work, what must you do before your first visit of the day?",
        options: [
          "Send a text message to your manager",
          "Email the office and then phone if you get no response",
          "Call the office and speak to a manager directly",
          "Ask a colleague to cover and let the office know later",
        ],
        correctIndex: 2,
        explanation: "You must call the office — not text or email — before your first visit of the day. Speaking to a manager directly ensures the visit is covered promptly so service users are not left without care.",
      },
      {
        question: "How long is the probationary period at Unique Homecare?",
        options: ["4 weeks", "8 weeks", "12 weeks", "6 months"],
        correctIndex: 2,
        explanation: "The probationary period at Unique Homecare is 12 weeks, with reviews at 6 and 12 weeks. It is a period of additional support and monitoring.",
      },
      {
        question: "After how many consecutive days of sickness absence do you need a fit note from your GP?",
        options: ["3 days", "5 days", "7 days", "10 days"],
        correctIndex: 2,
        explanation: "A fit note from your GP is required for any absence lasting more than 7 consecutive days (including weekends). For absences up to 7 days, a self-certification form is completed on return.",
      },
    ],
  },

  "Key Policies and Your Responsibilities": {
    content: `## Key Policies and Your Responsibilities

Policies exist to protect service users, staff, and the organisation. You are responsible for understanding and following them. This lesson covers the most important ones you need to know from day one.

---

## Confidentiality

Everything you learn about service users in the course of your work is **confidential**. This includes:
- Their health conditions and medical history
- Their personal circumstances and family situation
- Anything said during a visit
- Anything you see inside their home

**You must not discuss service users** with friends, family, or on social media — even in general terms, even without using their name, if they could be identified.

### When Confidentiality Can Be Broken

Confidentiality is not absolute. You may — and in some cases must — share information when:
- There is a risk of harm to the service user or someone else (safeguarding)
- There is a legal duty to share (e.g. a court order or police request)
- The service user has given consent for specific information to be shared

Always speak to your manager before sharing information with third parties unless it is an emergency.

---

## Social Media

The use of social media in relation to your work is governed by our Social Media Policy. Key rules:

- **Never** post photos of service users, their homes, or anything that could identify them
- **Never** post complaints, comments, or opinions about service users, colleagues, or the organisation
- **Never** connect with service users on personal social media accounts
- **Never** access social media during visits
- Comments made publicly online — even on personal accounts — can be grounds for disciplinary action if they breach these standards

---

## Mobile Phones

- Personal mobile phones should not be used during visits except in an emergency or lone worker safety situation
- If you use your phone for work purposes (e.g. electronic call monitoring), keep personal use separate
- Do not make or receive personal calls while providing care

---

## Professional Conduct

You are expected to:
- Behave professionally at all times, including in the community while in uniform
- Maintain appropriate professional boundaries — do not accept gifts or money from service users (report any offer to your manager), do not visit service users in a personal capacity, do not give your personal phone number
- Treat all colleagues with respect
- Report any concerns about a colleague's conduct to your manager

---

## Whistleblowing (Raising Concerns)

If you witness or suspect:
- Abuse or neglect of a service user
- Dangerous or unsafe practices
- A colleague behaving dishonestly or unethically
- Any breach of policy or law

You have a **legal right and a professional duty** to raise it. This is called whistleblowing.

You can raise concerns:
1. With your line manager
2. With a senior manager if your concern involves your manager
3. Directly with CQC at any time
4. Via Protect (formerly Public Concern at Work) — an independent whistleblowing charity

**You are protected by law from any detriment for making a genuine disclosure.** Whistleblowing is not disloyalty — it is professionalism.

---

## Gifts and Financial Transactions

- You must not accept gifts of significant value from service users or their families
- You must not accept money, make purchases on a service user's behalf, or manage their finances without explicit manager approval and a proper process
- If a service user offers you money or a gift, thank them and explain the policy — then report it to your manager`,

    workbook: `## Learner Workbook — Key Policies and Your Responsibilities

### Activity 1 — Confidentiality

**1.1** A friend asks you how your day was. You had a difficult visit with a service user who was very upset. What can you tell your friend, and what must you not say?

What you CAN say: __________________________________________

What you MUST NOT say: __________________________________________

**1.2** Give ONE situation where you would be justified in breaking confidentiality.

__________________________________________
__________________________________________

---

### Activity 2 — Social Media

**2.1** Which of the following is acceptable on social media? Tick all that apply.

☐ Posting a general comment: "Tough day at work — love my job though!"
☐ Posting a photo of a service user's living room to show how clean you left it
☐ Sharing a post about dementia awareness from a charity page
☐ Messaging a service user on Facebook to check they are okay
☐ Posting: "One of my clients said the funniest thing today" (without naming them)

---

### Activity 3 — Whistleblowing

**3.1** You see a colleague speak harshly to a service user and leave them without completing their personal care. What should you do?

__________________________________________
__________________________________________
__________________________________________

**3.2** True or false: You could be disciplined by Unique Homecare for raising a genuine whistleblowing concern.

☐ True — there is always a risk
☐ False — you are protected by law

---

### Activity 4 — Gifts

**3.3** Mrs Brennan offers you £20 as a thank-you gift at Christmas. How should you respond?

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "During a visit, a service user tells you something personal about their family situation. You should:",
        options: [
          "Share it with colleagues so they are aware of the background",
          "Post a vague comment on social media about how complex care work can be",
          "Keep it confidential — only share it with your manager if it raises a safeguarding concern",
          "Tell the service user's family at the next opportunity",
        ],
        correctIndex: 2,
        explanation: "Everything you learn about a service user is confidential. It can only be shared without consent when there is a risk of harm (safeguarding), a legal duty to share, or explicit consent has been given.",
      },
      {
        question: "Which of the following is NOT acceptable under Unique Homecare's social media policy?",
        options: [
          "Sharing a dementia awareness campaign post from a charity page",
          "Posting: 'One of my clients said something funny today' — without naming them",
          "Commenting on a news article about home care policy",
          "Connecting with a close family friend who happens to be a service user on Facebook",
        ],
        correctIndex: 3,
        explanation: "Connecting with service users on personal social media accounts is not permitted, even if you have a prior relationship. Professional boundaries must be maintained online as well as in person.",
      },
      {
        question: "If you raise a genuine whistleblowing concern about unsafe practice, you are:",
        options: [
          "Risking disciplinary action for going above your manager's head",
          "Protected by law from any detriment as a result of your disclosure",
          "Only protected if you report to CQC rather than internally",
          "Required to have evidence before you can make a protected disclosure",
        ],
        correctIndex: 1,
        explanation: "The Public Interest Disclosure Act 1998 protects workers who make genuine disclosures about wrongdoing from detriment. You do not need proof — a reasonable belief that wrongdoing is occurring is sufficient.",
      },
    ],
  },

  "Health, Safety and Risk": {
    content: `## Health, Safety and Risk

Health and safety is not just a legal requirement — it is how we protect everyone: the people we support, ourselves, and our colleagues.

---

## Your Legal Duties

Under the **Health and Safety at Work Act 1974**, you have a legal duty to:
- Take reasonable care of your own health and safety
- Take reasonable care not to put others at risk through your actions or omissions
- Cooperate with your employer's health and safety arrangements
- Not misuse or interfere with anything provided for safety (e.g. PPE, fire equipment)

Your employer also has duties — including providing a safe working environment, adequate training, PPE, and a system for reporting hazards.

---

## Risk Assessment

A risk assessment identifies potential hazards and puts controls in place to reduce the risk of harm. For home care, risk assessments cover:

- The service user's home environment (e.g. trip hazards, poor lighting, unsafe equipment)
- The service user's individual needs (e.g. falls risk, challenging behaviour)
- The tasks you perform (e.g. moving and handling, medication)

**You must read the risk assessment before visiting a new service user.** You must also report any new hazards you identify during a visit to your manager.

### The Risk Assessment Process

1. **Identify** the hazard — what could cause harm?
2. **Assess** the risk — how likely is it, and how severe?
3. **Control** the risk — what can be done to reduce it?
4. **Record** the assessment
5. **Review** — especially when circumstances change

---

## Moving and Handling

Manual handling injuries are one of the most common causes of work-related absence in care. You must:
- Complete manual handling training before undertaking any moving and handling tasks
- Always follow the moving and handling guidance in the care plan
- Never attempt to lift a service user alone — use appropriate equipment
- Report any equipment that is faulty or missing immediately
- If in doubt, do not proceed without guidance

---

## COSHH — Control of Substances Hazardous to Health

COSHH regulations apply to cleaning products and chemicals you use in service users' homes. You must:
- Read the label and any safety data sheet before using a new product
- Use the correct PPE when handling cleaning products (usually gloves)
- Never mix cleaning chemicals
- Store chemicals safely and away from service users' reach
- Report any reaction or concern immediately

---

## Personal Protective Equipment (PPE)

PPE protects you and the people you care for. You will be provided with:
- Disposable gloves — worn for all personal care and when handling body fluids or clinical waste
- Disposable aprons — worn during personal care and meal preparation
- Face masks — worn when required by the care plan or infection control guidance

PPE must be:
- Put on before contact begins (don)
- Removed carefully after contact (doff) — gloves first, then apron
- Disposed of safely in clinical waste bags where applicable
- Never reused between service users

---

## Fire Safety

In a service user's home:
- Familiarise yourself with the exits at the start of each visit
- Never prop fire doors open
- Do not use open flames in a service user's home unless specified in the care plan (e.g. candles)
- If there is a fire: alert the service user, call 999, assist the service user to safety, do not re-enter the building

---

## Reporting Accidents and Incidents

All accidents, near misses, and incidents must be reported:
1. Deal with any immediate risk to safety
2. Inform your manager as soon as possible
3. Complete an incident report — the same day if possible
4. Record any injuries accurately

**RIDDOR** (Reporting of Injuries, Diseases and Dangerous Occurrences Regulations) requires your employer to report serious injuries to the HSE. Your manager will handle this.`,

    workbook: `## Learner Workbook — Health, Safety and Risk

### Activity 1 — Your Legal Duties

**1.1** Under the Health & Safety at Work Act, list TWO duties you have as an employee.

1. __________________________________________
2. __________________________________________

---

### Activity 2 — Risk Assessment

**2.1** Number the five steps of the risk assessment process in the correct order.

___ Record the assessment
___ Identify the hazard
___ Control the risk
___ Review when circumstances change
___ Assess the risk

**2.2** You arrive at a new service user's home and notice a loose stair carpet that is not in the risk assessment. What should you do?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 3 — PPE

**3.1** In what order should you remove PPE after providing personal care?

__________________________________________

**3.2** Can you reuse a disposable apron between two different service users in the same household?

☐ Yes, if they are in the same household
☐ No — PPE must never be reused between service users

---

### Activity 4 — Fire

**3.3** You are with a service user when you smell smoke coming from the kitchen. Write the steps you would take.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________`,

    lessonQuestions: [
      {
        question: "Under the Health & Safety at Work Act 1974, which of the following is YOUR duty as a care worker?",
        options: [
          "To conduct formal risk assessments for all service users",
          "To take reasonable care of your own health and safety and not put others at risk",
          "To inspect all equipment in service users' homes before each visit",
          "To report all accidents directly to the HSE",
        ],
        correctIndex: 1,
        explanation: "Employees have a legal duty to take reasonable care of their own health and safety and to not put others at risk through their actions or omissions. Formal risk assessments and HSE reporting are employer responsibilities.",
      },
      {
        question: "During a visit you notice a new hazard — a loose handrail — that is not in the risk assessment. You should:",
        options: [
          "Fix it yourself to prevent the service user from being injured",
          "Note it in your head and check next visit to see if it has been fixed",
          "Report it to your manager immediately and document it in your visit notes",
          "Ask the service user's family to deal with it before your next visit",
        ],
        correctIndex: 2,
        explanation: "New hazards identified during visits must be reported to the manager and documented immediately. Do not attempt repairs yourself — report and let the manager arrange the appropriate response.",
      },
      {
        question: "When removing PPE after personal care, what is the correct order?",
        options: [
          "Apron first, then gloves",
          "Gloves first, then apron",
          "Gloves and apron simultaneously",
          "It does not matter, as long as both are removed",
        ],
        correctIndex: 1,
        explanation: "Gloves are removed first because they are the most contaminated item. Removing the apron second, using only the clean inner surface, reduces the risk of transferring contamination to your hands and clothing.",
      },
    ],
  },

  "Safeguarding Adults": {
    content: `## Safeguarding Adults

Safeguarding means protecting people's right to live safely, free from abuse and neglect. Every care worker has a key role in keeping the people they support safe.

---

## The Legal Framework

- **The Care Act 2014** places a duty on local authorities to safeguard adults at risk, and a duty on all organisations that support adults to cooperate with that process
- **The Human Rights Act 1998** protects people's right to live free from inhuman or degrading treatment
- **The Mental Capacity Act 2005** protects people who may lack capacity to make decisions about their own safety

---

## Who Needs Safeguarding?

An adult at risk is any person aged 18 or over who:
- Has care and support needs (whether or not the local authority meets those needs), **and**
- Is experiencing, or at risk of, abuse or neglect, **and**
- As a result of those needs, is unable to protect themselves

---

## The Ten Types of Abuse

| Type | Examples |
|---|---|
| **Physical** | Hitting, restraining, rough handling, over-medication |
| **Emotional / Psychological** | Threatening, humiliating, ignoring, controlling behaviour |
| **Sexual** | Any sexual contact without consent |
| **Financial / Material** | Theft, fraud, misuse of property, exploitation |
| **Neglect** | Failure to provide food, warmth, medication, or medical care |
| **Self-neglect** | A person failing to care for themselves |
| **Discriminatory** | Abuse related to a protected characteristic (race, religion, disability, etc.) |
| **Institutional** | Systemic poor care driven by culture or practice within an organisation |
| **Domestic abuse** | Abuse within intimate or family relationships |
| **Modern slavery** | Exploitation, forced labour, human trafficking |

---

## Recognising the Signs

Signs of abuse are not always obvious. Watch for:
- Unexplained injuries, especially in unusual locations
- Anxiety, withdrawal, or changed behaviour
- Poor hygiene or nutrition that you would not expect
- Reluctance to speak freely in the presence of certain people
- Financial transactions you are not expecting (e.g. large cash withdrawals)
- Bruising in different stages of healing (suggesting repeated incidents)

---

## Your Duty to Report

If you have a concern — however small — you must report it. You do not need proof. You do not need certainty. A reasonable suspicion is enough.

**Steps to follow:**
1. Ensure the immediate safety of the person (call 999 if in immediate danger)
2. Do not investigate — do not question the service user in a way that could distress them or contaminate evidence
3. Do not confront the alleged abuser
4. Contact your manager immediately
5. Document what you saw, heard, or were told — use the person's exact words where possible
6. Your manager will make a referral to the local authority safeguarding team

---

## Making Safeguarding Personal

Safeguarding is not done *to* people — it is done *with* them. The **Making Safeguarding Personal** approach means:
- Asking the person what outcome they want
- Keeping them informed throughout the process
- Respecting their choices, even if those choices involve risk

---

## When a Person Refuses Help

An adult with capacity has the right to refuse help, even if they are at risk. You must:
- Ensure they understand the risk
- Document their refusal
- Report it to your manager
- Respect their decision — but keep monitoring and reporting

---

## Prevent and Channel

As a care worker, you may encounter individuals who are vulnerable to radicalisation. The **Prevent** duty requires public bodies to have due regard to the need to prevent people from being drawn into terrorism. If you have concerns, report them to your manager.`,

    workbook: `## Learner Workbook — Safeguarding Adults

### Activity 1 — Types of Abuse

**1.1** Match the example to the type of abuse.

| Example | Type of Abuse |
|---|---|
| A carer shouts at a service user and threatens to leave them without care | |
| A family member takes money from a service user's bank without permission | |
| A service user is left in wet clothes for hours | |
| A care worker roughly handles a service user during personal care | |
| A service user refuses to wash or eat and is deteriorating | |

---

### Activity 2 — Recognising Concerns

**2.1** You visit Mrs Allen and notice she has a new bruise on her wrist. She seems anxious and glances at her son (who is also present) before answering your questions. List THREE things you should do.

1. __________________________________________
2. __________________________________________
3. __________________________________________

---

### Activity 3 — Reporting

**3.1** True or false: You need to be certain that abuse has occurred before you make a safeguarding report.

☐ True — only report if you are sure
☐ False — a reasonable suspicion is enough

**3.2** Why should you not question a service user in detail about what has happened to them?

__________________________________________
__________________________________________

---

### Activity 4 — Making Safeguarding Personal

**3.3** Mr Davis tells you he knows his neighbour is taking money from him but he does not want to report it. What should you do?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Which of the following is NOT one of the ten types of abuse recognised in adult safeguarding?",
        options: ["Self-neglect", "Institutional abuse", "Professional disagreement", "Modern slavery"],
        correctIndex: 2,
        explanation: "The ten recognised types of abuse are: physical, emotional/psychological, sexual, financial/material, neglect, self-neglect, discriminatory, institutional, domestic abuse, and modern slavery. Professional disagreement is not a category of abuse.",
      },
      {
        question: "You suspect a service user is being financially exploited by a family member. You should:",
        options: [
          "Confront the family member and ask for an explanation",
          "Wait until you have more evidence before reporting",
          "Report your concern to your manager without delay — you do not need proof, only reasonable suspicion",
          "Ask the service user's GP to investigate",
        ],
        correctIndex: 2,
        explanation: "You do not need proof or certainty to make a safeguarding referral — a reasonable suspicion is enough. Confronting the alleged abuser can put the service user at greater risk. Report to your manager immediately.",
      },
      {
        question: "What does 'Making Safeguarding Personal' mean in practice?",
        options: [
          "Safeguarding decisions are made by the local authority on the person's behalf",
          "Safeguarding is done with people — asking what outcomes they want and respecting their choices",
          "Care workers handle safeguarding concerns personally without involving managers",
          "Safeguarding only applies when the person requests help",
        ],
        correctIndex: 1,
        explanation: "Making Safeguarding Personal means safeguarding is done with people, not to them — asking what outcome they want, keeping them informed, and respecting their choices throughout the process.",
      },
    ],
  },

  "Information Governance and GDPR": {
    content: `## Information Governance and GDPR

Every time you write a care note, read a care plan, or hear something personal about a service user, you are handling personal data. This lesson explains your responsibilities under data protection law.

---

## What Is Information Governance?

Information governance is the framework that ensures personal and sensitive information is collected, stored, used, and shared lawfully, safely, and appropriately. It covers:
- Paper records (care plans, MAR charts, visit logs)
- Electronic records (our care management system)
- Verbal information (conversations with colleagues, families, and other professionals)

---

## The UK GDPR and the Data Protection Act 2018

The **UK General Data Protection Regulation (UK GDPR)** and the **Data Protection Act 2018** set out how personal data must be handled. The six principles that govern data use are:

| Principle | What It Means |
|---|---|
| **Lawful, fair, transparent** | Data is collected and used with a legal basis and people are told how it is used |
| **Purpose limitation** | Data is only used for the reason it was collected |
| **Data minimisation** | Only the data that is necessary is collected |
| **Accuracy** | Data must be kept accurate and up to date |
| **Storage limitation** | Data is kept only for as long as needed |
| **Integrity and confidentiality** | Data is kept secure against unauthorised access or loss |

---

## Personal Data vs. Special Category Data

**Personal data** is any information that can identify a living individual: name, address, date of birth, phone number.

**Special category data** is more sensitive and has higher protections. In care, this includes:
- Health and medical information
- Racial or ethnic origin
- Religious beliefs
- Sexual orientation
- Biometric data

Almost all the information you handle about service users is special category data and must be treated with the highest level of care.

---

## Your Responsibilities

As a care worker, you must:
- Only access records you need to do your job
- Never share service user information without authorisation
- Keep paper records secure — never leave them in visible locations
- Lock your device or log out of the care system when not in use
- Never take photos of service users, their records, or their home
- Use work systems only — do not store service user data on personal devices or in personal email accounts
- Report any concern about data security to your manager immediately

---

## Record Keeping

Good record keeping is a professional and legal requirement. Care records must be:
- **Accurate** — record what actually happened, not what you think should have happened
- **Objective** — use factual language, not personal opinion
- **Timely** — records should be completed as soon as possible after a visit
- **Legible** — if written by hand, must be readable
- **Signed and dated**
- **Never altered retrospectively** — if you make an error, draw a single line through it, initial, date, and rewrite

---

## What to Do if There Is a Data Breach

A data breach is any incident where personal data is accessed, shared, lost, or destroyed without authorisation. Examples include:
- Leaving a paper care plan in a service user's home when it should be collected
- Sending an email to the wrong recipient
- Losing a work device
- A colleague accessing records they should not

**If you suspect a data breach:**
1. Stop and secure — prevent further loss if possible
2. Report to your manager immediately
3. Do not try to investigate or resolve it yourself
4. The organisation is required to report certain breaches to the Information Commissioner's Office (ICO) within 72 hours`,

    workbook: `## Learner Workbook — Information Governance and GDPR

### Activity 1 — Data Protection Principles

**1.1** Match each principle to its meaning.

| Principle | Meaning |
|---|---|
| Accuracy | |
| Purpose limitation | |
| Storage limitation | |
| Data minimisation | |

*(Meanings to match: Only the data that is necessary is collected / Data is kept only for as long as needed / Data must be kept accurate and up to date / Data is only used for the reason it was collected)*

---

### Activity 2 — Special Category Data

**2.1** You are completing a visit note. Circle the information that counts as special category data.

Service user's name / their diagnosis of diabetes / their date of birth / their religious dietary requirements / their address / their medication

---

### Activity 3 — Record Keeping

**3.1** You realise you made an error in a care note. What should you do?

__________________________________________
__________________________________________

**3.2** Write an example of an objective, factual care note for a service user who refused their morning wash.

__________________________________________
__________________________________________
__________________________________________

---

### Activity 4 — Data Breach

**3.3** You leave a care plan on a bus. What should you do?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Which type of data has the highest level of legal protection under UK GDPR?",
        options: [
          "Personal data (name, address, date of birth)",
          "Special category data (health information, religious beliefs, sexual orientation)",
          "Publicly available data",
          "Anonymised data",
        ],
        correctIndex: 1,
        explanation: "Special category data — including health information, racial/ethnic origin, religious beliefs, and sexual orientation — has the highest protection under UK GDPR. Almost all information you handle about service users falls into this category.",
      },
      {
        question: "You make an error in a handwritten care record. The correct action is to:",
        options: [
          "Use correction fluid to cover the error and rewrite neatly",
          "Tear up the record and start again",
          "Draw a single line through the error, initial and date it, then rewrite the correct information",
          "Leave it as it is — changing records is not allowed",
        ],
        correctIndex: 2,
        explanation: "Records must never be obscured using correction fluid or by crossing out heavily. A single line through the error, initialled and dated, maintains the audit trail while correcting the record.",
      },
      {
        question: "You suspect you have left a care plan at a service user's home when it should have been collected. You should:",
        options: [
          "Wait and collect it at the next visit — it is in a private home",
          "Report it to your manager immediately as a potential data breach",
          "Contact the service user's family to secure it",
          "Complete a new care plan and say nothing about the original",
        ],
        correctIndex: 1,
        explanation: "Leaving a care plan in a service user's home when it should be collected is a potential data breach. You must report it to your manager immediately — the organisation may have 72 hours to report it to the ICO.",
      },
    ],
  },

  "Equality, Diversity and Inclusion": {
    content: `## Equality, Diversity and Inclusion

Everyone who uses our services and everyone who works for us deserves to be treated with fairness and respect. This lesson covers our legal obligations and what equality means in practice in home care.

---

## The Equality Act 2010

The **Equality Act 2010** is the primary legislation governing equality in England, Scotland, and Wales. It protects people from discrimination on the basis of nine **protected characteristics**:

1. Age
2. Disability
3. Gender reassignment
4. Marriage and civil partnership
5. Pregnancy and maternity
6. Race
7. Religion or belief
8. Sex
9. Sexual orientation

---

## Types of Discrimination

| Type | Definition | Example |
|---|---|---|
| **Direct discrimination** | Treating someone less favourably because of a protected characteristic | Refusing a service user equal care because of their religion |
| **Indirect discrimination** | A policy or practice that disadvantages people with a protected characteristic | Scheduling all visits at times that conflict with a religious observance |
| **Harassment** | Unwanted behaviour related to a protected characteristic that violates dignity | Making derogatory comments about a service user's nationality |
| **Victimisation** | Treating someone badly because they made a complaint about discrimination | Reducing a colleague's hours because they reported racist language |

---

## Reasonable Adjustments

If a service user or colleague has a disability, you have a duty to consider **reasonable adjustments** — changes to your approach that remove a disadvantage. For example:
- Using larger print or picture-based communication
- Allowing more time for tasks
- Adapting your communication style

---

## Unconscious Bias

Unconscious bias refers to the assumptions we make about people based on characteristics like age, appearance, ethnicity, or gender — without being aware we are doing it.

In care work, this can show up as:
- Assuming an older person cannot make decisions for themselves
- Assuming a person from a different culture has certain preferences without asking
- Treating a person differently based on their appearance

The antidote is always to **ask the person, not assume**. Every person is an individual.

---

## Human Rights in Care

The **Human Rights Act 1998** incorporates the European Convention on Human Rights into UK law. In care, the most relevant rights are:

- **Article 2** — Right to life
- **Article 3** — Freedom from inhuman or degrading treatment
- **Article 8** — Right to respect for private and family life
- **Article 9** — Freedom of thought, conscience, and religion
- **Article 14** — Freedom from discrimination in the enjoyment of these rights

These rights underpin everything we do in care.

---

## Cultural Competence

Cultural competence means being aware of — and respectful of — cultural differences in the way people live, communicate, eat, worship, and approach care. It means:
- Asking about cultural or religious preferences and recording them in the care plan
- Not assuming a person's preferences based on their background
- Seeking guidance from your manager if you are unsure how best to support someone
- Treating every cultural practice with respect, even if it is unfamiliar to you

---

## Inclusion in Practice

Equality is not about treating everyone the same — it is about giving everyone what they need. Inclusion means:
- Making sure every service user receives care that meets their individual needs
- Speaking up if you witness discrimination — by colleagues, by other service users, or by family members
- Reflecting on your own assumptions and biases`,

    workbook: `## Learner Workbook — Equality, Diversity and Inclusion

### Activity 1 — Protected Characteristics

**1.1** List the nine protected characteristics under the Equality Act 2010.

1. _______________  2. _______________  3. _______________
4. _______________  5. _______________  6. _______________
7. _______________  8. _______________  9. _______________

---

### Activity 2 — Types of Discrimination

**2.1** Read each scenario and write which type of discrimination it describes.

A) A care worker makes jokes about a service user's accent in handover.
Type: __________________________________________

B) A care rota is always scheduled for Saturday mornings, which conflicts with a Muslim colleague's prayer time.
Type: __________________________________________

C) A care worker assumes an elderly service user cannot operate a smartphone and takes over without asking.
Type: __________________________________________

---

### Activity 3 — Unconscious Bias

**3.1** A service user from a South Asian background is due to have their care plan reviewed. Before the visit, you assume their family will make decisions on their behalf. How might this assumption affect your approach, and what should you do instead?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 4 — Cultural Competence

**3.2** A new service user has a dietary requirement related to their religion that you are not familiar with. What should you do?

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "How many protected characteristics are defined by the Equality Act 2010?",
        options: ["7", "8", "9", "10"],
        correctIndex: 2,
        explanation: "The Equality Act 2010 defines nine protected characteristics: age, disability, gender reassignment, marriage and civil partnership, pregnancy and maternity, race, religion or belief, sex, and sexual orientation.",
      },
      {
        question: "A care worker avoids giving a service user their full attention because they find their communication style difficult. This is an example of:",
        options: ["Indirect discrimination", "Direct discrimination", "Victimisation", "Harassment"],
        correctIndex: 1,
        explanation: "Treating a person less favourably because of a protected characteristic — in this case, possibly disability or communication difference — is direct discrimination.",
      },
      {
        question: "What does 'equality' mean in the context of care?",
        options: [
          "Treating everyone exactly the same regardless of their needs",
          "Giving every service user the same amount of time in their visit",
          "Giving everyone what they need to achieve the same outcomes, not identical treatment",
          "Following the same routine with every service user",
        ],
        correctIndex: 2,
        explanation: "Equality is not about identical treatment — it is about ensuring everyone gets what they need. Inclusion in care means adapting your approach to meet individual needs rather than applying a one-size-fits-all approach.",
      },
    ],
  },

  "Person-Centred Care": {
    content: `## Person-Centred Care

Person-centred care is not an optional extra — it is the fundamental principle on which all good care is based. It means seeing and responding to the whole person, not just their care needs.

---

## What Is Person-Centred Care?

Person-centred care means:
- Treating every person as a unique individual with their own history, values, and preferences
- Involving people in decisions about their own care
- Respecting a person's right to make choices — including choices we might not agree with
- Building care around the person, not around a routine or schedule

The opposite of person-centred care is **task-centred care** — where workers focus on completing tasks efficiently without regard for the person's experience.

---

## The Five Principles of Person-Centred Care

1. **Respect and dignity** — every person is treated as a valued individual
2. **Coordination and integration** — care is connected and consistent
3. **Personalisation** — care is built around individual needs and preferences
4. **Empowerment** — people are supported to be as independent as possible
5. **Information and communication** — people receive the information they need in a way they can understand

---

## Care Plans

The care plan is the cornerstone of person-centred care. It is a living document that sets out:
- The person's assessed care needs
- How they want those needs to be met
- Their preferences, routines, and important information about their identity and background
- Any risks and how to manage them
- Agreed outcomes — what the care is intended to achieve

**You must read the care plan before every visit.** Needs change — and an updated plan could contain critical new guidance.

---

## Consent

Consent means a person's agreement to receive care or treatment. For consent to be valid it must be:
- **Freely given** — not under pressure
- **Informed** — the person understands what they are agreeing to
- **Specific** — given for the particular action being taken
- **Ongoing** — consent can be withdrawn at any time

### Implied Consent

In practice, consent in home care is often implied — a service user who holds out their arm for blood pressure monitoring is implying consent. However, you should still explain what you are doing and check for agreement.

### Refusing Care

Any person with capacity has the right to refuse care — even if the refusal risks their health. You must:
- Respect the refusal
- Explain the risk calmly and without pressure
- Record the refusal and report it to your manager
- Continue to monitor and offer at the next opportunity

---

## The Mental Capacity Act 2005 (MCA)

The MCA protects people who may not be able to make some or all decisions for themselves. Five key principles:

1. **Assume capacity** — every adult is assumed to have capacity unless assessed otherwise
2. **Support decision-making** — you must take all practicable steps to help a person make their own decision before concluding they cannot
3. **Respect unwise decisions** — a person with capacity can make decisions others consider unwise — this does not mean they lack capacity
4. **Best interests** — any decision made on behalf of someone who lacks capacity must be in their best interests
5. **Least restrictive** — any intervention must be the least restrictive option

You are not responsible for conducting formal mental capacity assessments — that is a clinical and management responsibility. You are responsible for working within the MCA's principles in every interaction.

---

## Independence and Dignity

Person-centred care always promotes independence. This means:
- Supporting people to do what they can for themselves — not doing things *for* them when they can do it *with* support
- Giving people time, not rushing tasks to save minutes
- Asking before acting: *"Would you like me to help you with that, or would you prefer to try yourself?"*
- Never infantilising people by speaking to them as if they were children`,

    workbook: `## Learner Workbook — Person-Centred Care

### Activity 1 — Principles of Person-Centred Care

**1.1** In your own words, what is the difference between person-centred care and task-centred care?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 2 — Care Plans

**2.1** List FOUR things a care plan should contain.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**2.2** How often should you read a service user's care plan, and why?

__________________________________________
__________________________________________

---

### Activity 3 — Consent

**3.1** Mrs Graham tells you she does not want her bath today. She seems clear and calm. What should you do?

__________________________________________
__________________________________________
__________________________________________

**3.2** What does it mean for consent to be "ongoing"?

__________________________________________
__________________________________________

---

### Activity 4 — Mental Capacity Act

**3.3** Write the FIVE key principles of the Mental Capacity Act in your own words.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________`,

    lessonQuestions: [
      {
        question: "Which of the following BEST describes person-centred care?",
        options: [
          "Completing all care tasks efficiently and on time",
          "Treating every person as a unique individual and involving them in decisions about their care",
          "Providing the same standard of care to every service user",
          "Following the care plan to the letter without deviation",
        ],
        correctIndex: 1,
        explanation: "Person-centred care means seeing and responding to the whole person — their preferences, identity, and right to make decisions — not just their clinical needs.",
      },
      {
        question: "For consent to be valid in care, it must be all of the following EXCEPT:",
        options: [
          "Freely given",
          "Informed",
          "Permanent and irrevocable",
          "Specific to the action being taken",
        ],
        correctIndex: 2,
        explanation: "Consent must be freely given, informed, and specific — but it is not permanent. Consent can be withdrawn at any time. Ongoing consent means checking agreement throughout a task, not just at the start.",
      },
      {
        question: "Under the Mental Capacity Act, making an unwise decision:",
        options: [
          "Proves that a person lacks mental capacity",
          "Should be reported to the manager as a concern",
          "Does not by itself mean a person lacks capacity — people with capacity can make unwise decisions",
          "Means the care worker should override the decision in the person's best interests",
        ],
        correctIndex: 2,
        explanation: "One of the key principles of the MCA is that a person cannot be assessed as lacking capacity simply because they make an unwise decision. Capacity is decision-specific and time-specific.",
      },
    ],
  },

  "Communication in Care": {
    content: `## Communication in Care

Good communication is at the heart of safe, effective, and caring practice. Poor communication is one of the leading causes of care failures — medication errors, missed needs, safeguarding incidents, and complaints all often have poor communication at their root.

---

## Why Communication Matters

As a care worker you communicate:
- With service users — throughout every visit
- With families and carers
- With colleagues — in handover and team meetings
- With managers — through reporting and supervision
- Through written records — care notes, MAR charts, incident reports

Every one of these communication points matters. A piece of information lost in handover, an illegible care note, or a poorly worded conversation can have real consequences.

---

## Communicating with Service Users

Principles of effective communication with the people we support:

- **Listen actively** — give your full attention, do not interrupt, do not make assumptions
- **Use simple, clear language** — avoid jargon and medical terminology
- **Check understanding** — ask open questions: *"What did you understand from what I just said?"* not *"Do you understand?"*
- **Respect pace** — give people time to respond, especially if they have cognitive or communication difficulties
- **Watch for non-verbal cues** — body language, facial expression, and behaviour tell you as much as words
- **Use appropriate touch** — reassuring touch can comfort people but always ask first

### Communication Aids

Where a service user has communication difficulties, their care plan should record the preferred communication approach. This may include:
- Makaton symbols or sign language
- Picture boards
- Communication apps on a device
- Large print or audio materials

---

## Professional Boundaries in Communication

Maintaining professional relationships means:
- Being warm and friendly without becoming personally involved
- Not sharing personal information about yourself or colleagues with service users
- Not making promises you cannot keep
- Not giving opinions on personal matters (e.g. family disputes, medical decisions)
- Not sharing information about other service users

---

## Written Records — Care Notes

Your care notes are a legal document. They must be:

| Standard | What It Means |
|---|---|
| **Accurate** | Record only what actually happened or was observed |
| **Objective** | Use factual language — not personal opinion or assumption |
| **Complete** | Record all relevant information including concerns |
| **Timely** | Completed as soon as possible after the visit |
| **Legible** | Readable by colleagues, managers, and — if needed — a court |
| **Signed and dated** | Every entry must identify the author and the time |

**Good example:** *"Mr Patel refused his medication at 09:15 saying he felt nauseous. Reported to manager at 09:22. Manager advised to monitor and document. Manager to follow up with GP."*

**Poor example:** *"He didn't want his meds again. He's always like this on a Monday."*

---

## Verbal Handover

When handing over to a colleague or reporting to your manager:
- Be concise, factual, and structured
- Use the **SBAR** framework where helpful:
  - **S**ituation — what is happening?
  - **B**ackground — what is the context?
  - **A**ssessment — what do you think is going on?
  - **R**ecommendation — what do you think needs to happen?
- Never share concerns in public spaces or in earshot of others

---

## Working with Families

Families often play an important role in supporting the people we care for. However:
- Families do not automatically have the right to access information about the service user
- Always check the care plan for guidance on information sharing with family members
- If a family member makes a request that conflicts with the service user's wishes, the service user's wishes take precedence
- Concerns about a family member should be reported to your manager`,

    workbook: `## Learner Workbook — Communication in Care

### Activity 1 — Written Records

**1.1** Rewrite this poor care note to make it accurate, objective, and professional.

*Original:* "She was in a bad mood today and wouldn't let me help her. She's been difficult all week."

*Improved version:*
__________________________________________
__________________________________________
__________________________________________

---

### Activity 2 — SBAR

**2.1** Use the SBAR framework to plan a report to your manager about the following situation.

*A service user you have visited for 6 months is drowsy, confused, and has not eaten today. He is usually alert and friendly.*

**S**ituation: __________________________________________

**B**ackground: __________________________________________

**A**ssessment: __________________________________________

**R**ecommendation: __________________________________________

---

### Activity 3 — Boundaries

**3.1** A service user asks you what you think of her daughter's decision to put the family home up for sale. What should you say?

__________________________________________
__________________________________________

---

### Activity 4 — Working with Families

**3.2** A service user's son calls you and asks for a detailed update on his father's condition. His father has not given consent for this information to be shared. What should you do?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Which of the following is a good example of an objective care record?",
        options: [
          "'She was in a bad mood and wouldn't cooperate with personal care.'",
          "'Mrs Jones refused assistance with washing at 08:45, stating she felt unwell. Reported to manager at 09:00.'",
          "'Visit went fine. Service user was okay.'",
          "'He seemed sad today — probably because his family haven't visited recently.'",
        ],
        correctIndex: 1,
        explanation: "A good care record is factual, specific, includes times, and records what was observed and what action was taken. It does not include personal opinion, assumptions, or vague language.",
      },
      {
        question: "What does SBAR stand for in the context of care handover?",
        options: [
          "Summary, Brief, Analysis, Report",
          "Situation, Background, Assessment, Recommendation",
          "Safe, Brief, Accurate, Recorded",
          "Specific, Background, Action, Result",
        ],
        correctIndex: 1,
        explanation: "SBAR stands for Situation, Background, Assessment, Recommendation. It is a structured communication tool used in healthcare to ensure key information is conveyed clearly and completely.",
      },
      {
        question: "A service user's family member asks you to share details about their relative's health condition. You should:",
        options: [
          "Share the information — family always have the right to know",
          "Check the care plan and only share information the service user has consented to sharing with that person",
          "Refuse all requests from family — information can only go to the GP",
          "Share general information but not specific medical details",
        ],
        correctIndex: 1,
        explanation: "Family members do not automatically have the right to a service user's personal information. You should check the care plan for guidance on information sharing and only share what the service user has consented to.",
      },
    ],
  },

  "Medication Awareness": {
    content: `## Medication Awareness

Medication support is one of the most important and sensitive areas of home care work. Errors can cause serious harm. This lesson gives you the awareness you need to support medication safely.

---

## Your Role in Medication Support

The level of medication support you provide depends on your training, the service user's care plan, and the task agreed by your manager. Common tasks include:

| Task | Description |
|---|---|
| **Prompting** | Reminding a person to take their medication — they self-administer |
| **Assisting** | Handing a service user their medication or helping them open packaging |
| **Administering** | Giving medication directly (e.g. drops, topical cream) — requires specific training and sign-off |

**You must never administer medication you have not been trained and signed off to give.** If in doubt, contact your manager before proceeding.

---

## The MAR Chart

The **Medication Administration Record (MAR)** chart is a legal document. It records what medication a service user is prescribed, when it should be given, and whether it was taken.

When completing a MAR chart:
- Sign (or initial) each box immediately after the medication is given — not before
- If a medication is not given, record the reason using the agreed code (e.g. R = refused, NA = not available)
- Never sign for medication that has not been given
- Never alter a MAR chart retrospectively

---

## The 6 Rights of Medication

Before assisting with or administering any medication, always check:

1. **Right person** — is this the correct service user?
2. **Right medication** — does the name match the MAR chart?
3. **Right dose** — does the dose match what is prescribed?
4. **Right time** — is it the correct time to give this medication?
5. **Right route** — is it being given in the correct way (oral, topical, etc.)?
6. **Right documentation** — is the MAR chart signed correctly?

---

## Common Medication Types in Home Care

| Type | Examples | Care Points |
|---|---|---|
| **Analgesics (pain relief)** | Paracetamol, ibuprofen, codeine | Check dose and timing — do not double-dose |
| **Antihypertensives (blood pressure)** | Amlodipine, ramipril | Monitor for dizziness, falls risk |
    | **Anticoagulants (blood thinners)** | Warfarin, apixaban | Bruising risk — report any fall immediately |
| **Diuretics (water tablets)** | Furosemide | Increased toilet frequency — plan visits accordingly |
| **Antidepressants** | Sertraline, citalopram | Not to be stopped suddenly — report missed doses |
| **Dementia medication** | Donepezil, memantine | Must be given at consistent times |

---

## Medication Errors — What to Do

A medication error is any deviation from the prescribed medication plan. This includes:
- Giving the wrong medication or dose
- Giving medication at the wrong time
- Missing a dose
- Giving medication to the wrong person
- Not following the prescribed route

**If a medication error occurs:**
1. Stay calm — do not panic
2. Check the service user — are they showing any symptoms?
3. Contact your manager immediately
4. Call 111 or 999 if the service user shows signs of illness or distress
5. Document the error accurately — do not alter or hide the MAR chart
6. Complete an incident report

**Never try to hide a medication error.** The cover-up causes far more harm than the original mistake. You will be supported through a proper reporting process.

---

## Storage and Safe Handling

- Medication should be stored in the service user's designated medication storage location (as noted in their care plan)
- Some medications require refrigeration — check the label
- Never leave loose tablets lying around
- Expired or unwanted medication must not be disposed of in general waste — report to your manager for proper disposal via the pharmacy
- Do not handle medication without gloves where skin absorption is a risk (e.g. patches, hormone creams)`,

    workbook: `## Learner Workbook — Medication Awareness

### Activity 1 — MAR Chart

**1.1** When should you sign the MAR chart?

__________________________________________

**1.2** What code would you enter on a MAR chart if a service user refuses their medication?

__________________________________________

---

### Activity 2 — The 6 Rights

**2.1** List the 6 Rights of Medication from memory.

1. Right ___________________
2. Right ___________________
3. Right ___________________
4. Right ___________________
5. Right ___________________
6. Right ___________________

---

### Activity 3 — Medication Types

**3.1** A service user takes warfarin. During your visit they fall. What should you do, and why is warfarin especially relevant?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 4 — Medication Errors

**3.2** You realise you have given a service user their evening medication in the morning by mistake. What should you do?

__________________________________________
__________________________________________
__________________________________________

**3.3** Why is it so important not to hide or cover up a medication error?

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "When should a MAR chart be signed after a medication is given?",
        options: [
          "Before giving the medication so you do not forget",
          "Immediately after the medication has been given",
          "At the end of the visit, along with your care notes",
          "At the start of your next visit if you forgot",
        ],
        correctIndex: 1,
        explanation: "The MAR chart must be signed immediately after the medication is given — never before. Signing before giving medication is a serious falsification of a legal record.",
      },
      {
        question: "Which of the 6 Rights of Medication checks that the tablet is being swallowed rather than applied to the skin?",
        options: ["Right person", "Right dose", "Right route", "Right documentation"],
        correctIndex: 2,
        explanation: "Right route checks that the medication is being given in the correct way — for example, oral (swallowed), topical (applied to skin), sublingual (under the tongue), or via a patch. Using the wrong route can be dangerous.",
      },
      {
        question: "You discover you gave a service user the wrong medication. The FIRST thing you should do is:",
        options: [
          "Correct the MAR chart to avoid confusion",
          "Wait to see if they show any symptoms before contacting the manager",
          "Stay calm, assess the service user, and contact your manager immediately",
          "Contact the service user's family first, then call the office",
        ],
        correctIndex: 2,
        explanation: "In a medication error: stay calm, check the service user, and contact your manager immediately. Call 111 or 999 if symptoms develop. Never alter the MAR chart or try to hide the error.",
      },
    ],
  },
};

export const inductionWorkbookOriginals = Object.entries(richContent).map(([lessonTitle, { workbook }]) => ({
  courseTitle: "Unique Homecare Induction",
  lessonTitle,
  workbook,
}));

export async function seedInductionCourse(): Promise<void> {
  try {
    const [course] = await db
      .select({ id: coursesTable.id })
      .from(coursesTable)
      .where(eq(coursesTable.title, "Unique Homecare Induction"));

    if (!course) {
      logger.info("seedInductionCourse: course not found yet — skipping");
      return;
    }

    const existingQuiz = await db
      .select({ id: quizzesTable.id })
      .from(quizzesTable)
      .where(eq(quizzesTable.courseId, course.id));

    if (existingQuiz.length > 0) {
      logger.info("seedInductionCourse: already seeded — skipping");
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
          questionText: "Which organisation is responsible for inspecting and regulating Unique Homecare?",
          options: [
            "The Health and Safety Executive (HSE)",
            "The Care Quality Commission (CQC)",
            "Skills for Care",
            "The National Health Service (NHS)",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "If you are too unwell to work, what must you do before your first visit of the day?",
          options: [
            "Send a text to your manager",
            "Email the office",
            "Call the office and speak to a manager directly",
            "Ask a colleague to cover and let the office know later",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "You suspect a service user is being financially exploited by a family member. You should:",
          options: [
            "Confront the family member directly",
            "Wait for more evidence before acting",
            "Report your concern to your manager immediately — you do not need proof, only reasonable suspicion",
            "Ask other care workers whether they have noticed anything",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "Which type of data has the highest level of legal protection under UK GDPR?",
          options: [
            "Personal data (name, address, date of birth)",
            "Special category data (health information, religious beliefs, sexual orientation)",
            "Publicly available information",
            "Anonymised and aggregated data",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "How many protected characteristics are defined by the Equality Act 2010?",
          options: ["6", "7", "8", "9"],
          correctAnswer: 3,
        },
        {
          questionText: "A service user with capacity refuses their morning medication. You should:",
          options: [
            "Give it anyway because it is prescribed",
            "Ask the family whether they want you to insist",
            "Respect the refusal, record it on the MAR chart and in care notes, and report to your manager",
            "Omit the dose and say nothing — it was only one tablet",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "When should you sign a MAR chart after giving medication?",
          options: [
            "Before giving the medication so you do not forget",
            "Immediately after the medication has been given",
            "At the end of the visit along with care notes",
            "At the beginning of your next visit",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "A care worker discovers she made a medication error. The FIRST thing she should do is:",
          options: [
            "Correct the MAR chart so it appears correct",
            "Wait to see if the service user has any side effects before telling anyone",
            "Stay calm, check the service user, and contact the manager immediately",
            "Tell the service user's family and ask them to decide what to do",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "When removing PPE after providing personal care, the correct order is:",
          options: [
            "Apron first, then gloves",
            "Gloves first, then apron",
            "Mask first, then gloves, then apron",
            "The order does not matter",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "Which SBAR element would include: 'He is usually alert and friendly but today appears drowsy and confused'?",
          options: ["Situation", "Background", "Assessment", "Recommendation"],
          correctAnswer: 1,
        },
      ],
    });

    logger.info("seedInductionCourse: complete");
  } catch (err) {
    logger.error({ err }, "seedInductionCourse: failed");
  }
}

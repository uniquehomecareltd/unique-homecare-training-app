import { db } from "@workspace/db";
import { coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };

const richContent: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Introduction to CQC KLOE": {
    content: `## Introduction to CQC KLOE

The Care Quality Commission (CQC) regulates all health and social care services in England. When inspectors visit Unique Homecare, they use five **Key Lines of Enquiry (KLOE)** to judge whether the service is good enough.

Every care worker's actions — in every visit — contribute to the evidence inspectors use to make their judgement.

---

## The Five KLOE Domains

| Domain | The Question CQC Asks |
|---|---|
| **S — Safe** | Are people protected from abuse and avoidable harm? |
| **E — Effective** | Do people get the care they need to achieve good outcomes? |
| **C — Caring** | Are staff kind, compassionate and respectful? |
| **R — Responsive** | Is the service organised around the needs of individuals? |
| **W — Well-led** | Is the service well-managed, open and continually improving? |

CQC rates each domain — and the service overall — as **Outstanding, Good, Requires Improvement**, or **Inadequate**.

---

## How KLOE Affects You

You might think KLOE is a management concern. It is not. Inspectors routinely speak to care workers during visits, observe care being delivered, and review care records. Your actions, your records, and what you say directly influence the rating.

### What Inspectors Look For in Care Workers

**Safe:** Do you follow medication procedures? Do you report safeguarding concerns without delay? Do you use PPE correctly?

**Effective:** Do you read and act on care plans? Do you know when to escalate a health concern?

**Caring:** Do you treat people with dignity? Do you knock before entering rooms? Do you involve people in decisions?

**Responsive:** Do you adapt the care you provide to the person's needs that day? Do you report unmet needs?

**Well-led:** Do you raise concerns? Do you understand the whistleblowing policy? Do you attend supervision?

---

## KLOE in Your Daily Work

Every lesson in this course takes a real-world scenario and walks through it using the KLOE lens. This will help you recognise what good — and poor — care looks like, understand why each action matters, and feel confident if an inspector ever speaks to you.

> **Remember:** A CQC inspection is not something that happens to a service. It is a snapshot of what care looks like every day. The way you work today is the inspection result.`,

    workbook: `## Learner Workbook — Introduction to CQC KLOE

### Activity 1 — The Five Domains

**1.1** Complete the table below from memory, without looking at your notes.

| Letter | Domain Name | The Question CQC Asks |
|---|---|---|
| S | | |
| E | | |
| C | | |
| R | | |
| W | | |

---

### Activity 2 — KLOE and Your Role

**2.1** Give ONE example from your own daily work that relates to the **Safe** domain.

__________________________________________
__________________________________________

**2.2** Give ONE example from your own daily work that relates to the **Caring** domain.

__________________________________________
__________________________________________

---

### Activity 3 — Ratings

**3.1** CQC can give four ratings. Write them below from best to worst.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**3.2** Why does a service's CQC rating matter to service users?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "What does KLOE stand for?",
        options: [
          "Key Legislation on Ethics",
          "Key Lines of Enquiry",
          "Knowledge, Learning and Outcomes Evidence",
          "Key Leadership and Oversight Expectations",
        ],
        correctIndex: 1,
        explanation: "KLOE stands for Key Lines of Enquiry — the five domains CQC uses to inspect and rate care services.",
      },
      {
        question: "Which CQC domain asks: 'Are people protected from abuse and avoidable harm?'",
        options: ["Effective", "Responsive", "Safe", "Well-led"],
        correctIndex: 2,
        explanation: "The Safe domain covers protection from abuse, avoidable harm, medication safety, infection control, and safeguarding.",
      },
      {
        question: "A CQC inspector visits your service. Who might they speak to directly?",
        options: [
          "Only the registered manager",
          "Only senior staff and team leaders",
          "Care workers, service users, and family members as well as managers",
          "Only service users and their families",
        ],
        correctIndex: 2,
        explanation: "CQC inspectors speak to care workers, service users, families, and managers. Your actions and what you say during an inspection directly contribute to the rating.",
      },
    ],
  },

  "Safe — Scenarios in practice": {
    content: `## Safe — Scenarios in Practice

**KLOE Safe** asks: *Are people protected from abuse, neglect, harassment, and avoidable harm?*

Sub-questions inspectors examine:
- S1: How does the service protect people from abuse and improper treatment?
- S2: How does the service manage medicines safely?
- S3: How are risks assessed and people's safety monitored?
- S4: How does the service prevent and control infection?
- S5: How does the service ensure sufficient staffing levels?

---

## Scenario 1 — A Missed Medication

**The situation:** Priya arrives at Mrs Halliwell's home for the 8am visit. She notices the blister pack on the table. Tuesday morning's tablets are still in the pack. She is unsure whether Mrs Halliwell took them later in the day or missed them entirely.

**What a poor response looks like:**
Priya gives the 8am tablets anyway, signs the MAR chart, and does not mention it to anyone.

**What a good response looks like:**
- Priya does not give the tablets — she cannot confirm whether they were taken
- She checks the MAR chart for any previous entries
- She contacts her manager and follows the organisation's missed medication procedure
- She documents the concern clearly and factually on the MAR chart: *"Tuesday AM tablet found in blister pack. Unclear if taken. Reported to manager at 08:14."*
- The manager arranges for the GP or pharmacy to advise

**KLOE Safe link (S2):** Accurate MAR chart recording and reporting missed or uncertain doses protects the service user from medication harm and demonstrates safe medicine management.

---

## Scenario 2 — A Safeguarding Concern

**The situation:** Daniel arrives at Mr Kaur's home for a morning visit. Mr Kaur is quiet and withdrawn. When Daniel helps him dress, he notices a large bruise on his upper arm that was not there two days ago. Mr Kaur's adult son was visiting last week and there was shouting during that visit that concerned Daniel at the time.

**What a poor response looks like:**
Daniel assumes the bruise is from a fall. He does not record it or report it because he does not want to cause trouble for the family.

**What a good response looks like:**
- Daniel notes and documents the bruise accurately: location, size, colour, shape
- He does not press Mr Kaur for an explanation that could put him in a difficult position
- He contacts his manager before leaving the property
- He makes a full safeguarding referral that day
- He does not discuss his concerns with the son or other family members

**KLOE Safe link (S1):** Recognising and reporting potential signs of abuse without delay — and not dismissing concerns — is a fundamental requirement of the Safe domain.

---

## Scenario 3 — Infection Control Failure

**The situation:** Fatima is running late. The previous service user had a vomiting illness. Fatima disposes of her apron and gloves but does not have time to wash her hands properly before getting in her car. She uses a squirt of alcohol gel on arrival at the next property.

**What a poor response looks like:**
Fatima continues the visit. She provides personal care without considering transmission risk.

**What a good response looks like:**
- Fatima recognises that norovirus is not eliminated by alcohol gel alone — soap and water is required
- She contacts her manager to explain the situation and the infection risk
- If possible, the next visit is covered by a colleague or delayed until she can access proper handwashing facilities
- She completes an incident report
- Her manager notifies the service user and considers whether a different arrangement is needed

**KLOE Safe link (S4):** Preventing cross-contamination between service users is a core infection control requirement. Alcohol gel does not kill norovirus — hand hygiene with soap and water is essential after contact with vomiting illness.`,

    workbook: `## Learner Workbook — Safe: Scenarios in Practice

### Scenario Analysis 1 — Medication

**1.1** In Scenario 1, why was it wrong for Priya to give the tablets without investigating further?

__________________________________________
__________________________________________

**1.2** Write the factual MAR chart entry you would make if you found tablets in a blister pack that should have been taken earlier.

__________________________________________
__________________________________________
__________________________________________

---

### Scenario Analysis 2 — Safeguarding

**2.1** Daniel noticed two separate concerns before he saw the bruise. What were they?

1. __________________________________________
2. __________________________________________

**2.2** Why should Daniel NOT press Mr Kaur for a detailed explanation of the bruise?

__________________________________________
__________________________________________

**2.3** Which CQC Safe sub-question does the safeguarding scenario relate to?

__________________________________________

---

### Scenario Analysis 3 — Infection Control

**3.1** Why is alcohol gel not sufficient after contact with a vomiting illness?

__________________________________________
__________________________________________

**3.2** What should Fatima have done differently?

__________________________________________
__________________________________________
__________________________________________

---

### Your Own Practice

**3.3** Describe ONE situation in your own role where you identified a safety concern and what you did about it.

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "In the missed medication scenario, what was the correct first action?",
        options: [
          "Give the tablets — the service user probably needs them",
          "Do not give the tablets; contact the manager and follow the missed medication procedure",
          "Ask the service user's family what they would like you to do",
          "Wait until the next scheduled dose and give double",
        ],
        correctIndex: 1,
        explanation: "When it is unclear whether a medication has been taken, you must not administer it without guidance. Contact your manager and follow the missed medication procedure — this protects the service user from accidental double-dosing.",
      },
      {
        question: "When Daniel discovers a bruise on Mr Kaur's arm and has previous concerns about the son's behaviour, he should:",
        options: [
          "Assume it is from a fall and document it as such",
          "Ask the son directly what happened during his visit",
          "Document the bruise, contact his manager, and make a safeguarding referral",
          "Wait and see if there are further concerns at the next visit",
        ],
        correctIndex: 2,
        explanation: "Any unexplained injury combined with a known pattern of concern requires a safeguarding referral without delay. Waiting or confronting the suspected perpetrator can put the service user at greater risk.",
      },
      {
        question: "Why is alcohol gel insufficient after caring for a service user with a vomiting illness?",
        options: [
          "Alcohol gel is too expensive to use after every visit",
          "Alcohol gel does not kill norovirus — soap and water handwashing is required",
          "Alcohol gel is only suitable for use in hospitals",
          "Alcohol gel must be used before soap and water, not instead of it",
        ],
        correctIndex: 1,
        explanation: "Norovirus (the most common cause of vomiting illness in care settings) is not killed by alcohol gel. Thorough handwashing with soap and water for at least 20 seconds is required after contact with a vomiting illness.",
      },
    ],
  },

  "Effective — Scenarios in practice": {
    content: `## Effective — Scenarios in Practice

**KLOE Effective** asks: *Do people get the care and treatment they need to achieve good outcomes?*

Sub-questions inspectors examine:
- E1: How does the service ensure people's needs are assessed and care planned to reflect these?
- E2: How does the service ensure people have enough food and drink to maintain health?
- E3: How does the service support people to live healthier lives?
- E4: How does the service ensure care is evidence-based and follows best practice?
- E5: How are staff supported to deliver effective care?

---

## Scenario 1 — Ignoring the Care Plan

**The situation:** Lynne has been visiting Mrs Patel for several months. She knows her routine well and rarely reads the care plan. This morning, Mrs Patel seems fine. Lynne completes the visit in her usual way — but Mrs Patel's care plan was updated last week to include a thickened fluid requirement following a recent choking episode.

**What a poor response looks like:**
Lynne makes Mrs Patel her usual cup of tea. Mrs Patel coughs and splutters. Lynne thinks nothing of it.

**What a good response looks like:**
- Before each visit, even with familiar service users, Lynne reads any updates to the care plan
- She sees the thickened fluid requirement and prepares the drink correctly
- If she is unsure about the thickening level or how to prepare it, she contacts her manager before the visit
- She documents that the fluid was prepared at the correct consistency

**KLOE Effective link (E1 & E4):** Care plans exist because people's needs change. Failing to read a care plan update is a failure of effective care — and in this case, a safety risk. Evidence-based care means following the agreed plan, even for familiar service users.

---

## Scenario 2 — Recognising Deterioration

**The situation:** Kevin visits Mr Obasi at lunchtime. Mr Obasi is usually alert and cheerful. Today he is drowsy, confused, and has not touched his breakfast. His skin feels warm to the touch. Kevin is not sure what to do — Mr Obasi does not have a temperature device and has no known health conditions.

**What a poor response looks like:**
Kevin assumes Mr Obasi is just tired, completes the visit, and does not mention it to anyone.

**What a good response looks like:**
- Kevin recognises that a change from baseline — drowsiness, confusion, loss of appetite, warm skin — are potential signs of infection or deterioration
- He contacts his manager immediately and describes the changes he has observed
- He does not leave Mr Obasi until the manager has advised on next steps
- He documents the observations accurately and with a timestamp: *"Mr Obasi drowsy and confused at 12:30 — significantly different from usual presentation. Warm to touch, no breakfast consumed. Manager contacted 12:35."*
- The manager arranges a GP call

**KLOE Effective link (E3 & E1):** Recognising soft signs of deterioration and escalating promptly is how care workers help people achieve good health outcomes. The care plan should include an escalation pathway — if it does not, that is also something to raise with the manager.

---

## Scenario 3 — Consent and Capacity

**The situation:** Rosa visits Mr Thompson, who has dementia. Today he refuses his morning wash. Rosa feels uncomfortable leaving him without personal care and thinks he does not really understand what he is refusing.

**What a poor response looks like:**
Rosa proceeds with the wash despite his refusal because she thinks she knows best.

**What a good response looks like:**
- Rosa respects Mr Thompson's refusal — even people with dementia retain the right to make decisions about their own care
- She attempts to offer the care again later in a different way: a different approach, a different order, or a short break
- She checks the care plan — it may include guidance on how to support personal care when he is reluctant
- She documents the refusal: *"Mr Thompson refused morning wash at 08:45. Offered again at 09:10. Declined again. Documented and reported to manager."*
- She contacts her manager so a pattern can be monitored and the care plan updated if needed

**KLOE Effective link (E1 & E4):** The Mental Capacity Act 2005 requires that people are assumed to have capacity unless assessed otherwise. Forcing care without consent is both unlawful and a safeguarding issue — it conflicts directly with Effective and Safe.`,

    workbook: `## Learner Workbook — Effective: Scenarios in Practice

### Scenario Analysis 1 — Care Plan

**1.1** What risk did Lynne create by not reading Mrs Patel's updated care plan?

__________________________________________
__________________________________________

**1.2** How often should you read a service user's care plan, and why?

__________________________________________
__________________________________________

---

### Scenario Analysis 2 — Deterioration

**2.1** List the FOUR signs Kevin observed that indicated Mr Obasi may be unwell.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**2.2** Write the observation note Kevin should have documented, including a time and what action he took.

__________________________________________
__________________________________________
__________________________________________

---

### Scenario Analysis 3 — Consent

**3.1** Why is it wrong to proceed with personal care when a service user refuses, even if they have dementia?

__________________________________________
__________________________________________

**3.2** What TWO things should Rosa do after Mr Thompson refuses his wash?

1. __________________________________________
2. __________________________________________

---

### Reflection

**3.3** Think about a time you noticed a service user was not their usual self. What did you do, and what would you do differently now?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Why is it important to read the care plan before every visit, even for familiar service users?",
        options: [
          "It is only necessary if the service user has complex needs",
          "Because needs change — a recent update may contain critical new instructions such as dietary requirements",
          "Because managers check that care plans are signed before each visit",
          "It is only required once a month during care plan reviews",
        ],
        correctIndex: 1,
        explanation: "Care plans are living documents that are updated when needs change. Failing to check for updates — as in Mrs Patel's case — can lead to serious harm. Reading the care plan before every visit is essential.",
      },
      {
        question: "Kevin notices Mr Obasi is drowsy, confused, warm, and has not eaten. The correct response is to:",
        options: [
          "Complete the visit and mention it to the next care worker in handover",
          "Contact the manager immediately, describe the changes, and document the observations with a timestamp",
          "Assume he is tired and check again at the next visit",
          "Call 999 immediately without contacting the manager first",
        ],
        correctIndex: 1,
        explanation: "Changes from a person's usual presentation are potential signs of deterioration and must be reported to the manager promptly. Accurate, timestamped documentation is also essential. This is the Effective domain — recognising and escalating health concerns.",
      },
      {
        question: "A person with dementia refuses their morning wash. You should:",
        options: [
          "Proceed anyway because their dementia means they cannot make decisions",
          "Respect the refusal, try again later in a different way, document it, and report to the manager",
          "Leave and not attempt personal care again until the next scheduled visit",
          "Ask a family member for permission to proceed",
        ],
        correctIndex: 1,
        explanation: "People with dementia retain the right to refuse care unless formally assessed as lacking capacity for that specific decision. Forcing care without consent is unlawful. The correct response is to respect the refusal, try alternative approaches, document, and report.",
      },
    ],
  },

  "Caring — Scenarios in practice": {
    content: `## Caring — Scenarios in Practice

**KLOE Caring** asks: *Do staff involve and treat people with compassion, kindness, dignity, and respect?*

Sub-questions inspectors examine:
- C1: How does the service ensure people are treated with kindness, dignity and respect?
- C2: How does the service support people to express their views and be involved in decisions?
- C3: How is people's privacy and dignity respected?
- C4: How does the service support people who may be in emotional distress?

---

## Scenario 1 — Dignity During Personal Care

**The situation:** Jade is helping Mr Holt with his morning wash. She leaves the bedroom door open while she works and chats on her phone via earpiece to a friend about her weekend plans. Mr Holt is unable to speak due to a stroke but makes eye contact with Jade frequently.

**What a poor response looks like:**
Jade continues — she thinks it is fine because Mr Holt cannot communicate his discomfort.

**What a good response looks like:**
- The bedroom door should always be closed during personal care — this is a basic dignity requirement
- Mobile phones should not be used for personal calls during care delivery
- Jade should be fully present and attentive — making eye contact, explaining what she is doing, watching for non-verbal cues
- Even a service user who cannot speak deserves to feel that the care worker's full attention is on them

**KLOE Caring link (C1 & C3):** Dignity is not just about what you do — it is about how you do it. Being present, maintaining privacy, and giving someone your full attention communicates that you value them as a person.

---

## Scenario 2 — Emotional Distress

**The situation:** Sharon visits Mrs Clarke, who is recently widowed. Mrs Clarke is tearful during the visit. She says she does not see the point in anything any more. Sharon is not sure whether this is grief or something more serious.

**What a poor response looks like:**
Sharon says "You'll feel better soon" and changes the subject because she finds the conversation difficult.

**What a good response looks like:**
- Sharon sits with Mrs Clarke and acknowledges her feelings: *"That sounds really hard. It makes sense that you're feeling this way — you've been through such a big loss."*
- She listens without trying to fix or minimise
- She gently explores what Mrs Clarke means by "not seeing the point" without being alarmed
- She reports the conversation to her manager after the visit, noting the exact words Mrs Clarke used
- She does not promise confidentiality if she is concerned about Mrs Clarke's safety
- The manager can consider whether a GP referral or additional emotional support is appropriate

**KLOE Caring link (C4):** Emotional wellbeing is part of care. Acknowledging distress, listening with compassion, and escalating concerns appropriately demonstrates caring at its best.

---

## Scenario 3 — Involving People in Decisions

**The situation:** Mrs Nguyen has always liked to wear bright colours and choose her own outfit each morning. Over time, her care workers have started choosing her clothes for her because it is quicker. Mrs Nguyen now seems passive and uninterested in her appearance.

**What a poor response looks like:**
The care workers continue to choose — it is easier and Mrs Nguyen does not complain.

**What a good response looks like:**
- Offer Mrs Nguyen a choice every morning, even if it takes longer: lay out two or three options and let her indicate her preference
- Use pictures, pointing, or touch if verbal communication is limited
- Record her preferences in her care plan so all workers follow the same approach
- Recognise that passivity and withdrawal can be a sign that someone's autonomy is being eroded
- Raise the pattern with the manager as a care plan review is needed

**KLOE Caring link (C2):** Involving people in decisions — including small daily ones — maintains identity, self-worth, and engagement. Loss of choice is a form of disempowerment and can signal a drift towards poor care.

---

## Scenario 4 — Compassionate Relationships

**The situation:** A new care worker, Tyler, tells a colleague that he finds Mr Brennan difficult because he is "always moaning." Tyler begins to dread the visits and does the minimum to get through them.

**What a good response looks like:**
- Tyler reflects on why Mr Brennan may be expressing dissatisfaction — is he in pain? Lonely? Frustrated by loss of independence?
- Tyler discusses his feelings with his manager in supervision — this is exactly what supervision is for
- He does not allow his personal frustration to affect the care he provides
- He asks colleagues how they connect with Mr Brennan and what works

**KLOE Caring link (C1):** Compassion means seeking to understand a person's experience, not just their presenting behaviour. Every service user deserves the same quality of care regardless of how easy or difficult the relationship feels.`,

    workbook: `## Learner Workbook — Caring: Scenarios in Practice

### Scenario Analysis 1 — Dignity

**1.1** Identify TWO things Jade did that breached Mr Holt's dignity.

1. __________________________________________
2. __________________________________________

**1.2** How should Jade communicate with Mr Holt during personal care, given that he cannot speak?

__________________________________________
__________________________________________
__________________________________________

---

### Scenario Analysis 2 — Emotional Distress

**2.1** Mrs Clarke says she "doesn't see the point in anything anymore." What should Sharon do in that moment?

__________________________________________
__________________________________________
__________________________________________

**2.2** Why should Sharon not promise to keep Mrs Clarke's conversation confidential?

__________________________________________
__________________________________________

---

### Scenario Analysis 3 — Involving People in Decisions

**3.1** Why is it important that Mrs Nguyen chooses her own clothes, even if it takes longer?

__________________________________________
__________________________________________

**3.2** What sign suggested that Mrs Nguyen's wellbeing was being affected by the loss of choice?

__________________________________________
__________________________________________

---

### Scenario Analysis 4 — Compassionate Relationships

**3.3** Tyler finds Mr Brennan difficult. Rather than avoiding the problem, what should he do?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "During personal care, a bedroom door should be:",
        options: [
          "Left open so colleagues can assist if needed",
          "Closed to maintain the service user's privacy and dignity",
          "Left to the service user's family to decide",
          "Only closed if the service user specifically requests it",
        ],
        correctIndex: 1,
        explanation: "Closing the door during personal care is a basic dignity requirement. Privacy during intimate care is non-negotiable regardless of whether the service user can verbally request it.",
      },
      {
        question: "Mrs Clarke says she doesn't see the point in anything anymore. The best immediate response is:",
        options: [
          "Tell her she'll feel better soon and move on",
          "Call 999 immediately",
          "Sit with her, acknowledge her feelings, listen carefully, and report the conversation to your manager after the visit",
          "Inform her family straightaway during the visit",
        ],
        correctIndex: 2,
        explanation: "Acknowledging feelings, listening compassionately, and then escalating to the manager — with the exact words used — is the correct response. Dismissing distress or immediately alarming others without first listening fails the Caring domain.",
      },
      {
        question: "Involving a service user in small daily decisions (like choosing their outfit) is important because:",
        options: [
          "It is only important for people with capacity",
          "It maintains identity, self-worth, and autonomy — loss of choice can signal a drift towards poor care",
          "It is only relevant when a service user specifically asks to be involved",
          "It is a nice extra but not part of a care worker's core role",
        ],
        correctIndex: 1,
        explanation: "Involving people in everyday decisions — however small — maintains their sense of self and agency. Removing choices without reason is a form of disempowerment and conflicts directly with the Caring domain.",
      },
    ],
  },

  "Responsive — Scenarios in practice": {
    content: `## Responsive — Scenarios in Practice

**KLOE Responsive** asks: *Is the service organised around the needs of individuals, and does it respond to people's changing needs?*

Sub-questions inspectors examine:
- R1: How does the service ensure people receive personalised care that meets their needs?
- R2: How are people's concerns and complaints listened to and used to improve care?
- R3: How does the service support people at the end of their life?
- R4: How does the service ensure timely access to care and support?

---

## Scenario 1 — Adapting to the Person's Day

**The situation:** Mrs Begum's care plan says she has a shower each morning at 8am. When Gemma arrives, Mrs Begum says she is tired and would rather have a wash later. Gemma insists on the shower because that is what the care plan says and she does not want to deviate from the plan.

**What a poor response looks like:**
Gemma insists. Mrs Begum complies reluctantly, feeling unheard.

**What a good response looks like:**
- Gemma listens to Mrs Begum and acknowledges her preference: *"That's completely fine — let's do a simple wash now and maybe the shower later if you feel more up to it."*
- She adapts the care to the person's needs that day
- She records in the visit notes that Mrs Begum was tired and the personal care was adapted accordingly
- She mentions it to the next care worker in handover
- If Mrs Begum's tiredness is unusual, she reports it to her manager

**KLOE Responsive link (R1):** Person-centred care means responding to the individual in front of you today — not rigidly following a schedule regardless of how the person feels. Care plans set out the framework; they do not override the person's expressed wishes.

---

## Scenario 2 — Unmet Needs

**The situation:** During a routine visit, James notices that Mrs O'Brien's fridge is nearly empty and she mentions she has not been eating properly because she cannot get to the shops. This is not mentioned anywhere in her care plan.

**What a poor response looks like:**
James does not see shopping as part of his role and does not mention it.

**What a good response looks like:**
- James records his observation in the visit notes: *"Fridge noted to be almost empty. Service user reports difficulty with food shopping. Reported to manager at 14:05."*
- He contacts his manager before leaving
- He may also check whether there are any immediate food items needed
- The manager can then arrange for a care plan review — the shopping need may require an additional support package

**KLOE Responsive link (R1 & R4):** Identifying and reporting unmet needs is a core part of responsive care. If you see something that is not being met, you have a responsibility to flag it — it is not someone else's problem.

---

## Scenario 3 — Handling a Complaint

**The situation:** Mrs Walker tells her care worker, Diane, that she is unhappy. She says the visits are always rushed, the care workers do not stay the full time, and nobody ever asks how she is. She says she feels like a task, not a person.

**What a poor response looks like:**
Diane becomes defensive, tells Mrs Walker the team is very busy, and changes the subject.

**What a good response looks like:**
- Diane listens fully without interrupting or defending
- She acknowledges Mrs Walker's experience: *"I'm sorry you've been feeling that way — that must be really frustrating. I want to make sure we get this right for you."*
- She explains that she will raise the concerns with her manager and that Mrs Walker has the right to make a formal complaint
- She gives Mrs Walker information about the complaints procedure
- She reports the conversation to her manager in full, the same day
- She does not share what Mrs Walker said with colleagues in a way that is dismissive

**KLOE Responsive link (R2):** Complaints are a source of learning. How a service receives and acts on concerns tells CQC a great deal about whether the service is genuinely responsive. Dismissing or defending against complaints is one of the clearest signs of a service that is not responsive.

---

## Scenario 4 — End of Life

**The situation:** Mr Farley has a terminal diagnosis. His care plan includes comfort-focused care. During a visit, he tells his care worker, Beth, that he wants to die at home and is worried the family will push for hospital admission. He asks Beth not to tell anyone.

**What a good response looks like:**
- Beth acknowledges how important this is to Mr Farley
- She explains, gently, that she cannot keep this confidential because his wishes need to be known and respected by the whole team
- She reassures him that his wish to die at home is something that can be planned and documented — Advanced Care Planning, DNACPR, and preferred place of death all exist to protect exactly this
- She reports the conversation to her manager that day
- The manager arranges a care plan review and potentially a referral to the palliative care team

**KLOE Responsive link (R3):** People approaching the end of life must have their preferences documented and respected. Care workers play a crucial role in picking up on these conversations and escalating them appropriately.`,

    workbook: `## Learner Workbook — Responsive: Scenarios in Practice

### Scenario Analysis 1 — Adapting Care

**1.1** Why was Gemma wrong to insist on the shower as scheduled?

__________________________________________
__________________________________________

**1.2** What does "person-centred care" mean in practice, in your own words?

__________________________________________
__________________________________________
__________________________________________

---

### Scenario Analysis 2 — Unmet Needs

**2.1** Write the observation note James should have made in the visit record.

__________________________________________
__________________________________________
__________________________________________

**2.2** Why is it important to report unmet needs even if they are not in your agreed list of tasks?

__________________________________________
__________________________________________

---

### Scenario Analysis 3 — Complaints

**3.1** List FOUR things Diane should do when Mrs Walker raises her concerns.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**3.2** Why are complaints valuable to a care service?

__________________________________________
__________________________________________

---

### Scenario Analysis 4 — End of Life

**3.3** Mr Farley asks Beth to keep his wishes confidential. Why can Beth not agree to this?

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Mrs Begum says she is too tired for her planned shower. The most person-centred response is:",
        options: [
          "Insist on the shower because the care plan must be followed",
          "Skip personal care entirely and document that it was refused",
          "Adapt the care to her needs today, document it, and mention it in handover",
          "Contact the manager before doing anything",
        ],
        correctIndex: 2,
        explanation: "Person-centred care means responding to the individual's needs on the day. Care plans set a framework but do not override a person's expressed wishes. Adapting, documenting, and communicating the change is the correct response.",
      },
      {
        question: "James notices a service user's fridge is empty and she reports difficulty with food shopping. He should:",
        options: [
          "Buy food for her from his own money",
          "Leave it — shopping is not part of his role",
          "Document the unmet need, report to his manager, and check whether immediate food is needed",
          "Call the service user's family directly",
        ],
        correctIndex: 2,
        explanation: "Identifying and reporting unmet needs is core to responsive care. James should record the observation, report to his manager, and potentially check immediate needs — the manager can then arrange a care plan review.",
      },
      {
        question: "When a service user raises a complaint, the correct approach is to:",
        options: [
          "Explain why the team is busy and why things are the way they are",
          "Listen fully, acknowledge their experience, explain the complaints procedure, and report to the manager the same day",
          "Reassure them that everyone gets the same level of care",
          "Tell them to put it in writing before you can act on it",
        ],
        correctIndex: 1,
        explanation: "Listening without defending, acknowledging the person's experience, providing information about the complaints procedure, and reporting promptly are all required. Complaints are opportunities for improvement, not attacks to defend against.",
      },
    ],
  },

  "Well-led — Scenarios in practice": {
    content: `## Well-led — Scenarios in Practice

**KLOE Well-led** asks: *Is leadership, management, and governance of the service open, transparent, and in the interests of the people who use the service?*

Sub-questions inspectors examine:
- W1: Is there a clear vision and values that staff understand and follow?
- W2: Does leadership demonstrate good governance and management?
- W3: Is there a culture of openness and learning from incidents?
- W4: How does the service use quality and safety information to improve?
- W5: How does the service engage with and involve people who use services?

---

## Scenario 1 — Raising Concerns (Whistleblowing)

**The situation:** Carla has noticed that a colleague, Dan, consistently leaves visits early. Service users have mentioned it but say they do not want to get Dan in trouble. Carla is not sure whether to say anything because Dan is her friend.

**What a poor response looks like:**
Carla says nothing. She values her friendship and tells herself it is not her place.

**What a good response looks like:**
- Carla understands that her primary duty is to the service users receiving unsafe care
- She speaks to her manager in confidence: *"I've noticed something that concerns me and I want to raise it. I'm not making a complaint — I just think it needs to be looked into."*
- She focuses on what she has observed (early departures, service user comments) rather than making personal accusations
- She is aware of the whistleblowing policy and her right to raise concerns without fear of detriment
- If she does not feel safe raising it with her manager, she knows she can contact CQC directly or use the Speak Up Guardian

**KLOE Well-led link (W3):** A well-led service has a culture where raising concerns is encouraged, not punished. Care workers who stay silent about unsafe practice are not protecting their colleagues — they are failing service users.

---

## Scenario 2 — Learning from Incidents

**The situation:** A service user, Mrs Grant, fell during a visit last month. An incident report was completed. Maria, her regular care worker, was not told what the review found or what changes had been made. She continues the next visits in exactly the same way.

**What a poor response looks like:**
Maria assumes it has been dealt with by management and does not ask.

**What a good response looks like:**
- Maria should expect — and can ask — to receive feedback from incident reviews that affect her visits
- A well-led service uses incident reviews to update risk assessments, care plans, and staff guidance
- If no changes have been communicated to Maria, she should raise this with her manager: *"I completed an incident report for Mrs Grant's fall — can you tell me what the review found and whether I need to do anything differently?"*
- Staff should receive a debrief and understand what the learning points were

**KLOE Well-led link (W3 & W4):** Incident reporting is only valuable if the organisation learns from it and shares that learning with staff. A well-led service closes the loop — staff who raise concerns should receive feedback.

---

## Scenario 3 — Culture and Values

**The situation:** During handover, a care worker makes a dismissive joke about a service user's personal habits. Other workers laugh. The team leader is present and says nothing.

**What a poor response looks like:**
The team leader joins in or ignores it because it is "just banter."

**What a good response looks like:**
- The team leader addresses it directly, calmly, and in the moment: *"I don't think that's a fair way to talk about someone in our care — let's keep handover professional."*
- Later, the team leader has a brief private word with the care worker about professional standards
- This is documented as a supervision conversation
- The team leader reflects on whether the team culture more broadly needs attention

**KLOE Well-led link (W1 & W3):** Culture is set by what leaders allow. A dismissive attitude towards service users expressed in handover often reflects how those service users are treated during visits. Well-led services address poor culture immediately and consistently.

---

## Scenario 4 — Supervision and Support

**The situation:** Ruth has been struggling since a service user she cared for died unexpectedly. She has not been offered supervision in three months. She feels isolated and is starting to dread going to work.

**What a good response looks like:**
- Ruth asks her manager directly for a supervision session — this is her right
- Her manager arranges a session promptly and creates a safe space to talk
- The manager asks how Ruth is managing emotionally as well as professionally
- If Ruth needs additional support, she is signposted to the Employee Assistance Programme (EAP)
- The manager reflects on whether supervision frequency has been adequate for the whole team

**KLOE Well-led link (W2 & W5):** Staff who feel supported perform better and provide safer, more compassionate care. Supervision is not a bureaucratic requirement — it is a tool for safe practice and staff wellbeing. A well-led service makes it happen.`,

    workbook: `## Learner Workbook — Well-led: Scenarios in Practice

### Scenario Analysis 1 — Raising Concerns

**1.1** Carla's loyalty to Dan makes her hesitate. What is her primary duty in this situation?

__________________________________________
__________________________________________

**1.2** If Carla does not feel safe raising her concern with her manager, what are TWO other options available to her?

1. __________________________________________
2. __________________________________________

---

### Scenario Analysis 2 — Learning from Incidents

**2.1** After completing an incident report, what should Maria expect from the organisation?

__________________________________________
__________________________________________

**2.2** If Maria is not given feedback from the incident review, what should she do?

__________________________________________
__________________________________________

---

### Scenario Analysis 3 — Culture

**3.1** Why is a dismissive joke about a service user in handover a serious concern, not just "banter"?

__________________________________________
__________________________________________

**3.2** What should the team leader have done in the moment?

__________________________________________
__________________________________________

---

### Scenario Analysis 4 — Supervision

**3.3** What should Ruth do if she has not been offered supervision in three months?

__________________________________________
__________________________________________

**3.4** Why is supervision important for safe care — not just staff wellbeing?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Carla sees a colleague leaving visits early. Her primary duty is to:",
        options: [
          "Protect her friendship and say nothing",
          "Raise the concern with her manager, focusing on what she has observed",
          "Warn the colleague privately and leave it at that",
          "Report it directly to CQC before speaking to management",
        ],
        correctIndex: 1,
        explanation: "Care workers have a duty to raise concerns about unsafe practice. Staying silent protects the colleague but fails the service users. The correct first step is to raise it with the manager confidentially, focusing on observed facts.",
      },
      {
        question: "After completing an incident report for a service user's fall, Maria should expect:",
        options: [
          "To hear nothing more — incident management is a management responsibility only",
          "To receive feedback from the review including any changes to care plans or her approach",
          "To complete a second incident report at the next visit",
          "To stop visiting the service user until the review is complete",
        ],
        correctIndex: 1,
        explanation: "A well-led service closes the learning loop. Staff who complete incident reports should receive feedback on the review findings and any resulting changes. If this does not happen, they should ask.",
      },
      {
        question: "A team leader hears a care worker make a dismissive joke about a service user during handover. The correct response is:",
        options: [
          "Ignore it — it is just workplace banter and does not affect care",
          "Address it privately with the care worker after the shift to avoid embarrassment",
          "Address it calmly in the moment and follow up privately — culture is set by what leaders allow",
          "Report it to senior management without speaking to the care worker first",
        ],
        correctIndex: 2,
        explanation: "Culture is shaped by what leaders tolerate. Addressing poor language or attitudes in the moment — calmly and professionally — signals that these standards matter. Ignoring it implies acceptance.",
      },
    ],
  },
};

export const kloeScenariosOriginalWorkbooks = Object.entries(richContent).map(([lessonTitle, lesson]) => ({
  courseTitle: "Care Scenarios: KLOE in Practice",
  lessonTitle,
  workbook: lesson.workbook,
}));

export async function seedKloeScenariosCourse(): Promise<void> {
  try {
    const [course] = await db
      .select({ id: coursesTable.id })
      .from(coursesTable)
      .where(eq(coursesTable.title, "Care Scenarios: KLOE in Practice"));

    if (!course) {
      logger.info("seedKloeScenariosCourse: course not found yet — skipping");
      return;
    }

    const existingQuiz = await db
      .select({ id: quizzesTable.id })
      .from(quizzesTable)
      .where(eq(quizzesTable.courseId, course.id));

    if (existingQuiz.length > 0) {
      logger.info("seedKloeScenariosCourse: already seeded — skipping");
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
          questionText: "Which CQC KLOE domain asks 'Are people protected from abuse and avoidable harm?'",
          options: ["Effective", "Caring", "Safe", "Responsive"],
          correctAnswer: 2,
        },
        {
          questionText: "You find a service user has an unexplained bruise and recall a previous concerning incident involving a family member. You should:",
          options: [
            "Assume it was a fall and document it as such",
            "Ask the family member directly what happened",
            "Document the bruise accurately, contact your manager, and make a safeguarding referral",
            "Wait to see if there are further incidents before escalating",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "A service user with dementia refuses their morning wash. The correct response is:",
          options: [
            "Proceed anyway because their dementia means they lack capacity",
            "Respect the refusal, try alternative approaches, document it, and report to the manager",
            "Leave and do not attempt personal care again that day",
            "Call the family for permission before proceeding",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "During handover, a colleague makes a dismissive joke about a service user. The team leader should:",
          options: [
            "Say nothing — it is banter and does not affect care quality",
            "Raise it privately with the colleague later in the week",
            "Address it calmly in the moment and follow up privately — culture is set by what leaders allow",
            "Report it to CQC immediately",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "A service user tells you she is unhappy with her care — visits are rushed and she feels like a task. You should:",
          options: [
            "Explain the team is very busy and that everyone receives the same care",
            "Listen fully, acknowledge her experience, explain the complaints procedure, and report to your manager the same day",
            "Ask her to put her complaint in writing before you can do anything",
            "Reassure her and move on — she probably just had a bad day",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "Which KLOE domain is demonstrated when a care worker notices a service user's fridge is empty, reports it to the manager, and documents the unmet need?",
          options: ["Safe", "Effective", "Caring", "Responsive"],
          correctAnswer: 3,
        },
      ],
    });

    logger.info("seedKloeScenariosCourse: complete");
  } catch (err) {
    logger.error({ err }, "seedKloeScenariosCourse: failed");
  }
}

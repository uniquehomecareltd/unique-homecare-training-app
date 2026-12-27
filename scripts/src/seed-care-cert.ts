import pg from "pg";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// ─── Helper ────────────────────────────────────────────────────────────────

async function upsertCourse(
  title: string,
  description: string,
  category: string,
  durationMinutes: number,
): Promise<number> {
  const res = await pool.query(
    `INSERT INTO courses (title, description, category, status, duration_minutes)
     VALUES ($1, $2, $3, 'published', $4)
     ON CONFLICT DO NOTHING RETURNING id`,
    [title, description, category, durationMinutes],
  );
  if (res.rows.length) return res.rows[0].id;
  const existing = await pool.query(`SELECT id FROM courses WHERE title = $1`, [title]);
  return existing.rows[0].id;
}

async function upsertLesson(
  courseId: number,
  orderIndex: number,
  title: string,
  content: string,
  workbook: string,
  lessonQuestions: object[],
  durationMinutes: number,
): Promise<void> {
  await pool.query(
    `INSERT INTO lessons (course_id, order_index, title, content, content_type, duration_minutes, workbook, lesson_questions)
     VALUES ($1, $2, $3, $4, 'text', $5, $6, $7)
     ON CONFLICT DO NOTHING`,
    [courseId, orderIndex, title, content, durationMinutes, workbook, JSON.stringify(lessonQuestions)],
  );
}

async function updateLesson(id: number, content: string, workbook: string, lessonQuestions: object[]): Promise<void> {
  await pool.query(
    `UPDATE lessons SET content = $1, workbook = $2, lesson_questions = $3 WHERE id = $4`,
    [content, workbook, JSON.stringify(lessonQuestions), id],
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// PART 1 — UPDATE EXISTING LESSONS WITH CQC KLOE DEPTH
// ═══════════════════════════════════════════════════════════════════════════

// ─── Lesson 1: Introduction to Dementia ──────────────────────────────────

const lesson1Content = `## What is Dementia? Legislative & Regulatory Context

Dementia is not a single disease but an umbrella term describing a set of symptoms that affect memory, thinking, behaviour and the ability to perform everyday activities. According to the Alzheimer's Society (2024), over 900,000 people in the UK are living with dementia, and this figure is expected to exceed 1 million by 2025.

**CQC Key Lines of Enquiry:** Care workers must demonstrate they understand the conditions affecting the people they support. Inspectors will ask: *"Do staff have the knowledge and skills to carry out their roles effectively?"* (KLOE E2).

**Relevant Legislation:**
- Care Act 2014 — places a duty on local authorities to promote well-being, including emotional and social well-being
- Mental Capacity Act 2005 (MCA) — presumes capacity unless assessed otherwise; all decisions must be in the person's best interests
- Health and Social Care Act 2008 (Regulated Activities) Regulations 2014 — Regulation 9 (Person-centred care), Regulation 10 (Dignity and respect)
- Equality Act 2010 — dementia is a disability; workers must make reasonable adjustments

## Types of Dementia

### Alzheimer's Disease
Alzheimer's is the most common type, accounting for approximately 60–70% of all dementia diagnoses. It is caused by an accumulation of amyloid plaques and tau tangles in the brain, leading to progressive neuronal death. Early symptoms include short-term memory loss, difficulty finding words, and poor judgement. As the condition progresses, the person may lose the ability to recognise family members, manage personal care, or communicate verbally.

**Staging (Global Deterioration Scale):**
- Mild: forgetfulness, difficulty with complex tasks, may still live independently with support
- Moderate: needs help with daily activities, may be confused about time and place, personality changes common
- Severe: full dependence on others for all personal care, loss of verbal communication, swallowing difficulties

### Vascular Dementia
The second most common type (approximately 17%). Caused by reduced blood flow to the brain, often following a stroke or series of mini-strokes (TIAs). Symptoms may appear suddenly and can fluctuate. Cognitive impairment often includes slowed thinking, difficulty concentrating, and problems with planning and organising.

**Risk factors:** hypertension, diabetes, high cholesterol, smoking, atrial fibrillation.

### Lewy Body Dementia
Characterised by abnormal protein deposits (Lewy bodies) in brain cells. Key features include: visual hallucinations (often vivid and recurring), fluctuating cognition, REM sleep behaviour disorder, and Parkinson's-like motor symptoms (rigidity, tremor, falls). People with Lewy body dementia may have extreme sensitivity to antipsychotic medication — this must be flagged to clinicians and documented in care records.

### Frontotemporal Dementia (FTD)
Affects the frontal and temporal lobes, typically presenting in people under 65. Behavioural changes are prominent: disinhibition, loss of empathy, repetitive behaviours, changes in food preferences. Memory may be relatively preserved in early stages.

### Mixed Dementia
Many people have a combination of Alzheimer's and vascular dementia. Symptoms may not fit neatly into a single diagnosis.

## The Progression of Dementia

Dementia is a progressive, life-limiting condition. The rate of progression varies enormously between individuals. Key points for care workers:

- **Do not make assumptions** about what a person can or cannot do based on their diagnosis
- Undertake regular reassessment — abilities change over time
- Document changes accurately and report to the registered nurse or care coordinator
- Involve the person in decisions about their own care at every stage

## How Dementia Affects the Brain

The brain is composed of different regions each responsible for distinct functions. Dementia causes damage across multiple regions, explaining why it affects so many different abilities simultaneously:

- **Hippocampus** — memory formation; damaged early in Alzheimer's
- **Frontal lobe** — planning, personality, behaviour; affected in FTD
- **Temporal lobe** — language and comprehension
- **Parietal lobe** — spatial awareness; damage causes disorientation
- **Occipital lobe** — visual processing; damage contributes to hallucinations

## Impact on the Individual and Family

Dementia affects not just the individual but their entire family and support network. Common emotional responses include grief, denial, guilt, frustration and anxiety — in both the person with dementia and their carers.

**Your role as a home care worker includes:**
- Providing emotional support to family members
- Signposting to carer support services (e.g. Carers UK, Alzheimer's Society support groups)
- Maintaining professional boundaries while showing genuine compassion
- Documenting family concerns and escalating appropriately

## Person-Centred Dementia Care

The Alzheimer's Society's Tom Kitwood (1997) introduced the concept of *Personhood in Dementia* — the principle that the person's identity, preferences and unique life history must be at the centre of all care. This is now embedded in all CQC standards.

**Practical applications:**
- Use the person's preferred name and always introduce yourself
- Learn their life history through care plans and conversation with family
- Create a *This Is Me* or equivalent personal profile
- Respect their previous occupation, interests and routines
- Never talk about the person as if they are not present ("care talk")

## Documentation and Reporting Obligations

Under the Health and Social Care Act 2008 Regulations, care providers must keep accurate, up-to-date records (Regulation 17 — Good governance). As a care worker you must:

- Record observations about the person's cognitive state at each visit
- Note and report any changes in behaviour, confusion levels, or physical condition
- Use objective language (what you observed, not interpretations)
- Never falsify records — this constitutes professional misconduct
- Report deterioration promptly to your line manager and the named nurse`;

const lesson1Workbook = `## Learner Workbook — Introduction to Dementia

**Standard:** Care Certificate Standard 9 | CQC KLOE: E2, C1, R1

### Activity 1 — Types of Dementia

**1.1** Describe in your own words the difference between Alzheimer's disease and vascular dementia.

__________________________________________
__________________________________________
__________________________________________

**1.2** Name ONE symptom you might observe in a person with Lewy Body dementia and explain how you would respond.

Symptom: __________________________________________

Response: __________________________________________
__________________________________________

### Activity 2 — Legislation in Practice

**2.1** Under the Mental Capacity Act 2005, what is the first assumption you must make about any person with dementia?

__________________________________________
__________________________________________

**2.2** Regulation 9 of the Health and Social Care Act 2008 requires person-centred care. Give ONE example of how you would apply this when supporting a person with dementia.

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Reflective Practice

Think about a person you support (or have supported) who has dementia.

**3.1** What is one thing you do well to support their personhood?

__________________________________________
__________________________________________

**3.2** What is one area you could improve?

__________________________________________
__________________________________________

### Activity 4 — Case Study

*Mrs R is 82 years old and has Alzheimer's disease. During your visit she becomes distressed and says she needs to collect her children from school. Her children are adults.*

How would you respond to Mrs R in a way that respects her dignity and keeps her calm?

__________________________________________
__________________________________________
__________________________________________
__________________________________________

What would you record in her care notes after this visit?

__________________________________________
__________________________________________
__________________________________________`;

const lesson1Questions = [
  {
    question: "Under the Mental Capacity Act 2005, which of the following is the correct starting assumption when assessing a person with dementia?",
    options: [
      "The person lacks capacity because they have a dementia diagnosis",
      "The person has capacity unless a formal assessment proves otherwise",
      "Only a doctor can determine whether someone has capacity",
      "Capacity is permanent once assessed"
    ],
    correctIndex: 1,
    explanation: "The MCA 2005 is founded on the principle that every adult must be presumed to have capacity to make their own decisions unless it is established through assessment that they do not. A diagnosis of dementia alone is not sufficient to conclude someone lacks capacity."
  },
  {
    question: "A person with Lewy Body dementia reports seeing small animals in the room. What is the most appropriate response?",
    options: [
      "Tell them firmly that there are no animals and they are confused",
      "Agree there are animals to avoid distressing them",
      "Stay calm, acknowledge their experience, and ensure their safety without reinforcing or contradicting the hallucination",
      "Immediately call the GP and request antipsychotic medication"
    ],
    correctIndex: 2,
    explanation: "Challenging or arguing about hallucinations distresses the person without helping. Antipsychotics are particularly dangerous in Lewy Body dementia. The appropriate response is a calm, validating approach that prioritises safety and dignity."
  },
  {
    question: "Which CQC regulation specifically requires providers to deliver person-centred care?",
    options: [
      "Regulation 12 — Safe care and treatment",
      "Regulation 9 — Person-centred care",
      "Regulation 17 — Good governance",
      "Regulation 20 — Duty of candour"
    ],
    correctIndex: 1,
    explanation: "Regulation 9 of the Health and Social Care Act 2008 (Regulated Activities) Regulations 2014 requires providers to provide person-centred care that meets the needs and preferences of each service user."
  },
  {
    question: "According to the Equality Act 2010, dementia is classified as:",
    options: [
      "A mental health condition requiring specialist treatment only",
      "A temporary cognitive impairment",
      "A disability, requiring reasonable adjustments to be made",
      "A social care need with no legal protections"
    ],
    correctIndex: 2,
    explanation: "Dementia meets the Equality Act 2010 definition of a disability (a physical or mental impairment that has a substantial and long-term adverse effect on the ability to carry out normal day-to-day activities). This means care providers have a legal duty to make reasonable adjustments."
  }
];

// ─── Lesson 2: Communication Strategies ──────────────────────────────────

const lesson2Content = `## Effective Communication in Dementia Care

Communication is at the heart of person-centred care. For people living with dementia, communication difficulties can be one of the most distressing aspects of the condition — both for the individual and for their families. Skilled, compassionate communication can significantly reduce distress, prevent behavioural responses, and maintain dignity.

**CQC KLOE:** C1 (Are people treated with kindness, respect and compassion?), C3 (How does the service support people to express their views?), E1 (Are people's needs assessed?).

**Relevant Standards:**
- Skills for Care — Common Induction Standards
- Care Certificate Standard 6 (Communication)
- NICE Guideline NG97 — Dementia: assessment, management and support (2018)

## How Dementia Affects Communication

Dementia progressively damages the brain regions responsible for language and communication. Understanding *how* this affects the person helps you respond appropriately.

### Word-Finding Difficulties (Anomia)
The person may struggle to find the right word, pausing mid-sentence or substituting an incorrect word. They may use descriptions ("the thing you drink from") instead of names.

**Response:** Give the person time. Do not finish their sentences unless invited to. Gently offer the word only if they are frustrated and ask for help.

### Reduced Comprehension
As dementia progresses, the person may not fully understand what is being said, particularly if sentences are long or contain multiple steps.

**Response:** Use short, simple sentences. Give one instruction at a time. Allow processing time of at least 10 seconds before repeating.

### Repetitive Questions and Statements
The person may ask the same question repeatedly because they cannot retain the answer in short-term memory. This can be frustrating but is a symptom, not a choice.

**Response:** Answer calmly each time. Consider whether there is an unmet need or emotion behind the question. Reassurance rather than factual correction is often more helpful.

### Non-Verbal Communication
As verbal communication declines, non-verbal cues become increasingly important. Studies show that over 55% of communication is conveyed through body language (Mehrabian, 1971).

Watch for:
- Facial expressions (frowning, grimacing, fear)
- Body posture (tensing, turning away, reaching out)
- Behavioural signals (restlessness, calling out, resistance to personal care)
- Eye contact and gaze

## Principles of Good Communication in Dementia Care

### 1. Approach and Environment
- Approach from the front, at eye level — never from behind
- Ensure good lighting; poor lighting increases confusion
- Reduce background noise (TV, radio) before speaking
- Ensure hearing aids and glasses are in place and working

### 2. Your Voice and Body Language
- Use a warm, calm, low tone of voice
- Speak slowly and clearly — but not in an exaggerated way
- Maintain a relaxed, open posture
- Smile genuinely — facial expressions are retained even in advanced dementia
- Use the person's name to gain attention

### 3. Meaningful Conversation
- Talk about what interests them using their life history profile
- Ask questions that invite a response but are not demanding (open vs. closed questions)
- Reminiscence therapy — discussing past memories is a validated communication tool (NICE NG97)
- Do not correct or argue about factually incorrect statements if it causes distress

### 4. Touch
Appropriate, consensual touch can be profoundly comforting — a hand on the arm, or holding hands. Always ask permission, observe the person's response, and document if touch is comforting or unwanted in the care plan.

## Communication and Safeguarding

Impaired communication increases vulnerability. A person who cannot express pain, fear or abuse is at greater risk of harm. Your responsibilities:

- **Observe** changes in behaviour, mood or presentation that may indicate distress or abuse
- **Report** concerns to your manager immediately
- **Document** what you observed, heard or noticed — using factual, objective language
- **Never dismiss** unexplained injuries, unusual behaviours or sudden mood changes

Under the Care Act 2014 (Sections 42–47), local authorities have a duty to investigate when there are reasonable grounds to suspect abuse or neglect of an adult at risk. As a care worker, you are a mandatory reporter of safeguarding concerns.

## Communicating with Families

Families are essential partners in care. Clear, honest communication builds trust and improves outcomes.

- Keep families informed of changes in their loved one's condition
- Share information about communication strategies that work
- Listen to family concerns and document them
- Be honest about limitations — if something has happened, report it (Duty of Candour, Regulation 20)
- Maintain appropriate confidentiality — share information on a need-to-know basis consistent with GDPR 2018

## Documentation of Communication

Every interaction is a source of information. Document:
- How the person was communicating during your visit
- Whether they were able to express preferences and make choices
- Any changes from their usual pattern
- Methods of communication that worked well`;

const lesson2Workbook = `## Learner Workbook — Communication Strategies in Dementia Care

**Standard:** Care Certificate Standard 6 | CQC KLOE: C1, C3, E1

### Activity 1 — Communication Approaches

**1.1** A person with dementia you are visiting is becoming frustrated trying to explain what they want. List THREE things you would do to help them communicate.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**1.2** Why is it important to reduce background noise before speaking with someone who has dementia?

__________________________________________
__________________________________________

### Activity 2 — Non-Verbal Communication

**2.1** List FOUR non-verbal signals that might indicate a person is in pain or distress, even if they cannot tell you verbally.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 3 — Safeguarding and Communication

**3.1** A person with advanced dementia who normally enjoys your visits seems withdrawn and flinches when you reach to help with personal care. What would you do?

__________________________________________
__________________________________________
__________________________________________

**3.2** Under the Care Act 2014, what is your responsibility when you observe a potential safeguarding concern?

__________________________________________
__________________________________________

### Activity 4 — Reflection

Think about a communication challenge you have experienced with someone you support.

What happened? __________________________________________
__________________________________________

What worked well? __________________________________________

What would you do differently next time? __________________________________________
__________________________________________`;

const lesson2Questions = [
  {
    question: "A person with dementia asks where their mother is. Their mother died 30 years ago. What is the most appropriate response?",
    options: [
      "Tell them clearly and firmly that their mother died 30 years ago",
      "Change the subject immediately without addressing the question",
      "Respond to the emotion — 'It sounds like you're missing someone special' — and redirect with kindness",
      "Tell them their mother is at the shops and will be back soon"
    ],
    correctIndex: 2,
    explanation: "In dementia care, validation therapy — acknowledging the feeling behind the question — is more effective and compassionate than factual correction. Telling the person their mother is dead can cause repeated fresh grief. Validation responds to the emotional need, not just the factual content."
  },
  {
    question: "Which of the following best describes 'anomia' in the context of dementia?",
    options: [
      "A complete inability to speak",
      "Difficulty finding the right word mid-sentence",
      "Refusing to communicate with care workers",
      "Hearing loss caused by dementia"
    ],
    correctIndex: 1,
    explanation: "Anomia is a word-finding difficulty where the person knows what they want to say but cannot retrieve the specific word. This is one of the earliest communication changes in Alzheimer's disease. Supporting strategies include giving time, not finishing sentences uninvited, and listening for descriptions."
  },
  {
    question: "Under Regulation 20 (Duty of Candour), if an error is made in the care of a person with dementia, the provider must:",
    options: [
      "Only report it internally without telling the family",
      "Be open and transparent with the person and/or their representatives and apologise",
      "Decide whether to disclose based on the severity of the error",
      "Wait until the inspection to disclose any incidents"
    ],
    correctIndex: 1,
    explanation: "Regulation 20 (Duty of Candour) requires registered providers to be open and transparent about any incidents that have caused or could cause harm. This includes an apology and explanation. Selective disclosure or non-disclosure is a breach of this regulation."
  },
  {
    question: "The Care Act 2014 places a duty on care workers regarding safeguarding. Which statement is most accurate?",
    options: [
      "Only managers and registered nurses must report safeguarding concerns",
      "You should investigate a safeguarding concern yourself before reporting",
      "Every care worker has a responsibility to report suspected abuse or neglect to their manager immediately",
      "Safeguarding only applies to physical abuse"
    ],
    correctIndex: 2,
    explanation: "All care workers have a duty to report any concerns about abuse or neglect. You should not investigate yourself — your role is to observe, document and report. The Care Act 2014 s.42 places statutory safeguarding duties on local authorities once a concern is reported by any source."
  }
];

// ─── Lesson 6: Understanding End of Life Care ─────────────────────────────

const lesson6Content = `## End of Life Care: Legislative Framework and Clinical Standards

End of life care is one of the most important and complex areas of home care practice. It requires clinical knowledge, emotional intelligence, clear communication skills and a thorough understanding of the legal and ethical frameworks that govern practice.

**CQC KLOEs:** S1 (Safe care), E1 (Person's needs assessed), C1 (Kindness and respect), R1 (Person-centred service).

**Key Legislation and Frameworks:**
- Care Act 2014 — well-being duty includes physical, mental and emotional well-being at end of life
- Mental Capacity Act 2005 — advance decisions and best interests
- Human Rights Act 1998 — Article 2 (right to life), Article 3 (freedom from degrading treatment), Article 8 (private and family life)
- NICE Guideline NG31 — Care of dying adults in the last days of life (2015, updated 2023)
- Ambitions for Palliative and End of Life Care (National Palliative and End of Life Care Partnership, 2021)

## Recognising the Last Weeks, Days and Hours of Life

Care workers need to be able to recognise physical signs that indicate a person is approaching the end of their life, so that appropriate care can be provided and families can be informed.

### Last Weeks of Life
- Progressive weakness and fatigue; sleeping much of the day
- Reduced appetite and thirst — this is normal and should not be forced
- Increased pain or discomfort requiring medication review
- Social withdrawal or conversely, wanting family near
- Reviewing unfinished business — expressing wishes, seeing specific people

### Last Days of Life
- Peripheral shutdown — hands, feet, knees becoming mottled and cool
- Changes in breathing — periods of apnoea (Cheyne-Stokes breathing)
- Reduced or no urine output; colour darkening
- Difficulty swallowing — medication route review essential
- Semi-consciousness or unresponsive to verbal stimuli
- Secretions (death rattle) — positional care and mouth care are key

### Last Hours
- Breathing becomes more laboured and irregular
- Person may be unresponsive but hearing may persist — continue to speak and reassure
- Skin may become pale, bluish or mottled
- Extremities become cold

**Important:** Report any signs of approaching death to your line manager and/or district nurse immediately. Confirm whether a Do Not Attempt Cardiopulmonary Resuscitation (DNACPR) order is in place and documented.

## Advance Care Planning

NICE NG31 recommends that all people approaching end of life have an Advance Care Plan. As a care worker, you must:

- Know what the person's advance care plan contains and follow it
- Be aware of any Advance Decision to Refuse Treatment (ADRT) — legally binding under MCA 2005 s.24-26
- Know whether a DNACPR order is in place, signed by a clinician
- Respect Lasting Power of Attorney (LPA) for health and welfare — the attorney's decisions must be followed if the person lacks capacity
- Document and report any change in the person's expressed wishes

## Principles of Palliative and Comfort Care

Palliative care aims to relieve suffering and maintain quality of life — not to hasten or delay death. The World Health Organisation (WHO) defines palliative care as "an approach that improves the quality of life of patients and their families facing life-threatening illness."

**Pain Management:**
- Pain is often under-recognised in people who cannot communicate
- Use validated pain assessment tools (e.g. Abbey Pain Scale for non-verbal individuals)
- Administer prescribed analgesia as per the MAR chart
- Document efficacy and report uncontrolled pain immediately
- Do not withhold prescribed medication due to fear of addiction at end of life

**Mouth Care:**
- Even when not eating or drinking, the mouth becomes dry and uncomfortable
- Perform regular mouth care using soft sponge swabs moistened with water
- Apply lip balm to prevent cracking
- Document mouth care in the care record

**Positioning and Skin Integrity:**
- Reposition regularly (2-hourly minimum unless comfort is compromised) to prevent pressure damage
- Use specialist mattresses as prescribed
- Document any skin changes immediately (Regulation 17)

**Symptom Management:**
Be aware of common end of life symptoms and the appropriate response:
- Nausea — report to nurse; prescribed antiemetics should be administered
- Agitation and restlessness (terminal restlessness) — calm environment, gentle touch, prescribed medication
- Breathlessness — positioning (upright or on side), fan therapy, prescribed medication
- Constipation — report; bowel function should be monitored even in dying patients

## Emotional and Spiritual Support

Dying is not purely a physical event. Holistic care means attending to emotional, psychological, social and spiritual needs.

**Spiritual care does not mean religious care only.** It includes:
- The person's sense of meaning and purpose
- Relationships that matter to them
- Unresolved regrets or fears
- Cultural practices around dying and death

**Your role:**
- Listen without judgement
- Do not attempt to fix or minimise distress — compassionate presence is enough
- Facilitate access to chaplains, faith leaders or counsellors as requested
- Ensure dignity is maintained in all personal care tasks
- Allow family to be present and involved as the person wishes

## After Death: Your Responsibilities

Immediately after a person dies, care workers must:
1. Contact your manager and the district nurse/GP to verify death
2. Do not move the body before a nurse or doctor has attended
3. Follow the organisation's procedures for post-death care (last offices may be carried out by care workers in some organisations)
4. Support the family with compassion — offer to call a family member or sit with them
5. Document the time of death (if witnessed), the condition of the person, and who was contacted
6. Report to your manager within the required timeframe`;

const lesson6Workbook = `## Learner Workbook — Understanding End of Life Care

**Standard:** Care Certificate Standard 12 | CQC KLOE: E1, C1, R1, S1

### Activity 1 — Legal Frameworks

**1.1** What is an Advance Decision to Refuse Treatment (ADRT) and is it legally binding?

__________________________________________
__________________________________________
__________________________________________

**1.2** What does DNACPR stand for and where should this document be kept for a person receiving home care?

__________________________________________
__________________________________________

### Activity 2 — Clinical Signs

**2.1** List THREE physical signs that may indicate a person is in the last 24–48 hours of life.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**2.2** A person is in the last days of life and is no longer able to swallow. Why is mouth care still important and how would you carry it out?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Comfort Care

**3.1** Pain is not always obvious in a person approaching end of life. Name ONE validated tool used to assess pain in someone who cannot communicate verbally.

__________________________________________

**3.2** Describe ONE practical thing you can do to relieve breathlessness in a dying person WITHOUT medication.

__________________________________________
__________________________________________

### Activity 4 — After Death

**4.1** Outline the steps you would take immediately after arriving at a visit and discovering that the person has died.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Reflection

How do you feel about supporting people at end of life? What support do you need to feel confident in this area of your work?

__________________________________________
__________________________________________
__________________________________________`;

const lesson6Questions = [
  {
    question: "An Advance Decision to Refuse Treatment (ADRT) is:",
    options: [
      "A care plan written by the care coordinator",
      "A legally binding document under the Mental Capacity Act 2005 in which a person with capacity states they refuse specific treatment in future",
      "Only valid if witnessed by a solicitor",
      "A preference statement that care workers can override in an emergency"
    ],
    correctIndex: 1,
    explanation: "Under the Mental Capacity Act 2005 sections 24–26, an ADRT is legally binding if it meets statutory requirements. It must be written, signed and witnessed (for life-sustaining treatment refusals). Care workers must follow a valid ADRT and report it to the clinical team if discovered."
  },
  {
    question: "A person in the last days of life has Cheyne-Stokes breathing. What does this mean?",
    options: [
      "They are in severe pain and need immediate medication",
      "They are choking and require emergency intervention",
      "They are experiencing alternating periods of deep breathing and pauses (apnoea), which is normal in dying",
      "They have developed pneumonia and must be admitted to hospital"
    ],
    correctIndex: 2,
    explanation: "Cheyne-Stokes breathing is a pattern of irregular breathing characterised by cycles of increasing depth followed by a period of no breathing (apnoea). It is a normal physiological sign in the dying process and does not require emergency intervention. It should be documented and the family reassured."
  },
  {
    question: "Under NICE Guideline NG31, reduced appetite and thirst in a dying person should be managed by:",
    options: [
      "Encouraging the person to eat and drink to maintain strength",
      "Starting IV fluids immediately",
      "Accepting that reduced intake is a normal part of dying and focusing on mouth care and comfort",
      "Calling an ambulance for assessment"
    ],
    correctIndex: 2,
    explanation: "NICE NG31 states that healthcare professionals should recognise reduced appetite and thirst as a normal part of dying and should not force nutrition or hydration. Instead, comfort measures including regular mouth care should be provided. Forcing fluids or food can cause additional distress."
  },
  {
    question: "After arriving at a person's home and finding that they have died, your first action should be:",
    options: [
      "Remove the body immediately for dignity",
      "Call the police",
      "Contact your manager and the district nurse/GP to report the death",
      "Begin resuscitation unless a DNACPR is in place"
    ],
    correctIndex: 2,
    explanation: "Following an unexpected death at home, your first action is to contact your manager and the appropriate clinical professional (district nurse/GP) to verify the death. Do not move the body before a clinical professional attends. If there is no DNACPR in place and the death was unexpected, call 999 — however, for anticipated deaths with a DNACPR, the procedure above applies."
  }
];

// ═══════════════════════════════════════════════════════════════════════════
// PART 2 — CARE CERTIFICATE 15 STANDARDS
// ═══════════════════════════════════════════════════════════════════════════

const careCertStandards: Array<{
  title: string;
  description: string;
  duration: number;
  lessons: Array<{
    title: string;
    content: string;
    workbook: string;
    questions: object[];
    duration: number;
  }>;
}> = [
  // ─── Standard 1: Understand Your Role ────────────────────────────────────
  {
    title: "Care Certificate Standard 1 — Understanding Your Role",
    description: "Your responsibilities as a care worker, scope of practice, agreed ways of working, and employment rights under UK law.",
    duration: 45,
    lessons: [
      {
        title: "Your Role and Responsibilities in Care",
        duration: 20,
        content: `## Understanding Your Role as a Care Worker

Your role as a care worker is regulated by both your employer and national standards. Understanding your responsibilities, the limits of your role, and how to work effectively within a team is fundamental to safe, high-quality care.

**CQC KLOE:** W1 (Is there a clear vision?), E2 (Effective staffing), S3 (Are lessons learned from safety events?).

**Relevant Legislation:**
- Health and Social Care Act 2008 (Regulated Activities) Regulations 2014
- Care Act 2014
- Employment Rights Act 1996
- Health and Safety at Work Act 1974

## Your Employment Contract and Job Description

Your employment contract sets out the terms and conditions of your work. Your job description outlines the specific tasks you are expected to perform. Both are legally binding. You must:

- Only carry out tasks you are trained and competent to undertake
- Work within the limits of your job description
- Raise concerns if you are asked to perform tasks you are not trained for
- Follow your employer's policies and procedures at all times

## Agreed Ways of Working

'Agreed ways of working' refers to the policies, procedures and care plans that guide how you provide support. These include:
- Your organisation's policies (moving and handling, safeguarding, infection control, medication)
- Individual care plans for each person you support
- Risk assessments
- Codes of conduct (Code of Conduct for Healthcare Support Workers, Skills for Care 2013)

**You must not deviate from agreed ways of working without discussion and agreement from your supervisor or manager.** If a care plan does not reflect a person's current needs, report this and request a review.

## Scope of Practice

Scope of practice defines what tasks you are qualified and authorised to do. Working outside your scope of practice puts people at risk and is a disciplinary and potentially criminal matter.

**Within scope (typical for a home care worker):**
- Personal care (washing, dressing, continence care)
- Meal preparation and prompting medication (if trained)
- Domestic tasks as specified in the care plan
- Emotional support and companionship
- Observation and reporting

**Outside scope (unless specifically trained and authorised):**
- Administering IV medications
- Wound dressing beyond competency level
- Making clinical diagnoses
- Changing care plans without authorisation

## Your Role Within the Team

Effective care requires teamwork. You work alongside:
- Your line manager / care coordinator
- Registered nurses and healthcare professionals
- GPs and specialists
- Social workers and occupational therapists
- Family members and informal carers

**Information sharing:** you are often the professional who spends most time with the person. Your observations are vital. Report any change in condition, behaviour or circumstances promptly and accurately.

## Whistleblowing

The Public Interest Disclosure Act 1998 protects workers who make disclosures in the public interest (whistleblowing). If you witness poor practice, abuse, financial irregularities or breaches of regulation, you have a right and a professional duty to report this.

**Reporting order:**
1. Report to your direct manager
2. If concerns remain, report to a senior manager or the registered manager
3. If unresolved, report to CQC (Care Quality Commission) or your local authority safeguarding team
4. As a last resort, report to the police or media (with legal protection under PIDA 1998)

Never be afraid to raise concerns. Failure to report is itself a breach of your duty of care.

## Professional Boundaries

Maintaining professional boundaries protects both you and the people you support:
- Do not accept gifts of significant value (follow your employer's policy)
- Do not form personal or romantic relationships with service users
- Do not share personal information about yourself beyond what is necessary
- Do not use social media to share information about the people you support — this is a GDPR breach and grounds for dismissal
- Do not visit outside of your working hours unless authorised`,
        workbook: `## Learner Workbook — Understanding Your Role

**Standard:** Care Certificate Standard 1

### Activity 1 — Your Responsibilities

**1.1** Name THREE tasks that are within the scope of practice of a home care worker.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**1.2** Give ONE example of a task that would be outside your scope of practice without additional training.

__________________________________________

### Activity 2 — Agreed Ways of Working

**2.1** What should you do if you are asked by a family member to carry out a task that is not in the care plan?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Whistleblowing

**3.1** You observe a colleague shouting at a service user during a visit. What should you do?

__________________________________________
__________________________________________
__________________________________________

**3.2** What legislation protects you if you make a whistleblowing disclosure in good faith?

__________________________________________

### Reflection

What part of your role do you find most challenging and why?

__________________________________________
__________________________________________`,
        questions: [
          { question: "Your job description includes helping with personal care and meal preparation. A service user's daughter asks you to give her mother an injection as the district nurse is delayed. What should you do?", options: ["Give the injection if you have seen it done before", "Refuse and explain this is outside your scope of practice; contact your manager and the district nurse", "Ask another care worker to do it", "Leave and return when the nurse has attended"], correctIndex: 1, explanation: "Administering injections requires specific clinical training and authorisation. This is outside the scope of practice of a home care worker. You must refuse clearly but politely and immediately contact your manager and the clinical team. Leaving would represent an abandonment of duty." },
          { question: "The Public Interest Disclosure Act 1998 protects workers who:", options: ["Make complaints about their pay", "Raise genuine concerns about wrongdoing, abuse or breaches of regulation in the public interest", "Leave their job without notice", "Share confidential service user information with the press"], correctIndex: 1, explanation: "The Public Interest Disclosure Act 1998 (PIDA) protects employees who make disclosures about matters of public interest, including abuse, safety breaches and regulatory violations. This protection is contingent on the disclosure being made in good faith." },
          { question: "Which of the following best describes 'agreed ways of working'?", options: ["Doing tasks the way you have always done them", "Following your employer's policies, procedures and the individual's care plan", "Following the family's preferences even if they differ from the care plan", "Completing tasks as quickly as possible to manage your caseload"], correctIndex: 1, explanation: "Agreed ways of working are the documented policies, procedures and care plans that guide how care is delivered. They exist to ensure safe, consistent, person-centred care and are legally underpinned by the Health and Social Care Act 2008 Regulations." },
          { question: "If you are concerned about the way a colleague is treating a service user but your manager dismisses your concern, what should you do?", options: ["Accept the manager's view and take no further action", "Raise your concern with a more senior manager, the registered manager, or directly with CQC", "Talk to the service user about your concern", "Post about it on social media to raise awareness"], correctIndex: 1, explanation: "If your concern is dismissed at the first level, you should escalate to senior management or the CQC. You have a duty of care and whistleblowing protection under PIDA 1998. Social media disclosure is a breach of confidentiality and could be grounds for dismissal." }
        ]
      },
      {
        title: "Legislation, Rights and Advocacy in Care",
        duration: 20,
        content: `## Legal Rights and Your Duty to Uphold Them

Every person who receives care has fundamental legal rights that must be respected and upheld. As a care worker, you are not just delivering a service — you are working within a complex legal framework that exists to protect vulnerable people.

**Key Legislation:**

### Care Act 2014
The Care Act represents the most significant reform of adult social care law in over 60 years. Key provisions relevant to care workers:
- **Well-being principle (Section 1):** The local authority must promote the well-being of individuals — covering physical, mental, emotional and social well-being
- **Safeguarding duties (Sections 42–47):** Every adult at risk has the right to be protected from abuse and neglect
- **Carers' rights:** Family carers have the right to a carers' assessment

### Human Rights Act 1998
The Act incorporates the European Convention on Human Rights into UK law. Most relevant articles:
- **Article 2:** Right to life — you must not take actions that risk a person's life; must take reasonable steps to protect life
- **Article 3:** Prohibition of torture or inhuman/degrading treatment — this includes neglect, rough handling, verbal abuse
- **Article 8:** Right to respect for private and family life — includes bodily privacy during personal care, confidentiality of information

### Equality Act 2010
Protects people with nine 'protected characteristics': age, disability, gender reassignment, marriage and civil partnership, pregnancy and maternity, race, religion/belief, sex, sexual orientation.

**Your obligations:**
- Do not discriminate directly or indirectly
- Make reasonable adjustments for people with disabilities
- Challenge discriminatory attitudes from colleagues, family members and others
- Provide equal quality of care regardless of protected characteristics

### Mental Capacity Act 2005
Five key principles every care worker must know:
1. A person must be assumed to have capacity unless proven otherwise
2. All practicable steps must be taken to help a person make a decision
3. An unwise decision does not mean the person lacks capacity
4. Any act or decision made on behalf of a person without capacity must be in their best interests
5. Decisions must be the least restrictive of the person's rights and freedoms

### Deprivation of Liberty Safeguards (DoLS) / Liberty Protection Safeguards (LPS)
If a care plan includes restrictions on a person's freedom (e.g. locked doors, constant supervision), the provider must apply for DoLS (or LPS when enacted) authorisation. Unauthorised deprivation of liberty is unlawful under Article 5 ECHR.

## Advocacy

Advocacy means supporting people to speak for themselves or speaking on their behalf when they cannot. Types of advocacy:
- **Self-advocacy:** supporting and encouraging the person to speak for themselves
- **Peer advocacy:** support from someone with similar lived experience
- **Independent advocacy:** provided by organisations such as Mind or Age UK
- **Paid advocacy (IMCA):** Independent Mental Capacity Advocates are appointed under the MCA 2005 when a person lacks capacity and has no family or friends

**Your role in advocacy:**
- Ensure the person knows their rights
- Support them to make and express their choices
- Refer to independent advocacy services when needed
- Document advocacy in the care record`,
        workbook: `## Learner Workbook — Legislation, Rights and Advocacy

### Activity 1 — Human Rights Act

**1.1** Which Article of the Human Rights Act 1998 protects a person's right to privacy during personal care?

__________________________________________

**1.2** Give ONE example of care practice that could constitute a breach of Article 3 (inhuman or degrading treatment).

__________________________________________
__________________________________________

### Activity 2 — Mental Capacity Act

**2.1** Write out the FIVE key principles of the Mental Capacity Act 2005 in your own words.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

### Activity 3 — Equality Act

**3.1** List the NINE protected characteristics under the Equality Act 2010.

__________________________________________
__________________________________________

### Reflection

Think of a time when you have supported someone's right to make a decision you personally disagreed with. How did you manage this?

__________________________________________
__________________________________________`,
        questions: [
          { question: "The Mental Capacity Act 2005 states that a person's capacity must be assumed unless:", options: ["They are over 80 years old", "They have a dementia diagnosis", "It is established through proper assessment that they lack capacity for a specific decision at a specific time", "Their family believes they cannot make good decisions"], correctIndex: 2, explanation: "Capacity is decision-specific and time-specific. A person may have capacity to decide what to eat but not to manage their finances. Capacity must be assessed for the specific decision at the relevant time, not assumed from a diagnosis or age." },
          { question: "Article 8 of the Human Rights Act 1998 protects:", options: ["The right to vote", "The right to life", "The right to respect for private and family life, including bodily privacy", "The right to free speech"], correctIndex: 2, explanation: "Article 8 (Right to respect for private and family life, home and correspondence) is highly relevant to care work. It underpins the right to privacy during personal care, confidentiality of personal information, and control over one's living environment." },
          { question: "Under the Equality Act 2010, how many protected characteristics are there?", options: ["6", "9", "12", "15"], correctIndex: 1, explanation: "The Equality Act 2010 identifies nine protected characteristics: age, disability, gender reassignment, marriage and civil partnership, pregnancy and maternity, race, religion or belief, sex, and sexual orientation. Discrimination based on any of these characteristics is unlawful." },
          { question: "An Independent Mental Capacity Advocate (IMCA) is appointed when:", options: ["A person requests a second opinion on their care plan", "A person lacking capacity has no family or friends available to represent them, and a serious decision must be made", "A person disagrees with their care plan", "A family member is unavailable for a care review"], correctIndex: 1, explanation: "Under the Mental Capacity Act 2005, an IMCA must be appointed by the local authority or NHS when an unbefriended person (one without family or friends to represent them) lacks capacity and a serious decision about medical treatment or accommodation is being made." }
        ]
      }
    ]
  },
  // ─── Standard 2: Personal Development ─────────────────────────────────
  {
    title: "Care Certificate Standard 2 — Your Personal Development",
    description: "Continuing professional development, reflective practice, personal development plans, and lifelong learning in health and social care.",
    duration: 40,
    lessons: [
      {
        title: "Continuing Professional Development in Care",
        duration: 20,
        content: `## Why Personal Development Matters in Care

The health and social care sector is constantly evolving — new legislation, clinical guidelines, best practice standards and technologies emerge regularly. Your duty to the people you support requires you to maintain and continuously improve your knowledge and skills.

**CQC KLOE:** E2 (Effective staffing — do staff have the right skills, knowledge and experience?), W4 (Is there a culture of continuous learning and improvement?).

**Relevant Standards:**
- Skills for Care — Code of Conduct for Healthcare Support Workers and Adult Social Care Workers in England
- Health and Social Care Act 2008 — providers must ensure staff are competent (Regulation 18)

## The Code of Conduct for Healthcare Support Workers

The Code of Conduct (Skills for Care, 2013) sets standards of conduct, behaviour and attitude. All care workers are expected to:

1. Be accountable for the quality of your work and take responsibility for maintaining and improving your knowledge and skills
2. Communicate in an open, and effective way
3. Promote and uphold the privacy, dignity, rights, health and well-being of people who use health and care services
4. Work in collaboration with your colleagues to ensure the delivery of high quality, safe and compassionate healthcare
5. Respect and contribute to a multi-disciplinary approach
6. Uphold and promote equality, diversity and inclusion
7. Report any concerns about the safety or well-being of people in your care immediately

## Mandatory and Statutory Training

Your employer is legally required to ensure you complete certain training. Mandatory training typically includes:
- Fire safety (annual)
- Health and safety / manual handling (annual)
- Infection prevention and control (annual)
- Safeguarding adults and children (annual — Level 1/2)
- Basic life support / first aid (annual)
- Food hygiene (every 3 years)
- Medication administration — if applicable (annual)

Failure to maintain mandatory training is a risk to service users and may result in disciplinary action or removal from the register.

## Personal Development Plans (PDPs)

A Personal Development Plan (PDP) is a structured record of your learning goals, training completed, and areas for development. Your employer should review your PDP at least annually (ideally quarterly).

**Your PDP should include:**
- Current competencies and qualifications
- Skills gaps identified through observation, supervision or incident review
- Learning objectives with timescales
- Types of learning planned (formal training, e-learning, shadowing, reading)
- Review dates

**You have a right to:**
- Regular supervision (at least monthly in most care settings)
- Annual appraisal / performance review
- Access to training and development opportunities

## Reflective Practice

Reflection is the process of deliberately thinking about an experience to learn from it. Effective reflection leads to improved practice.

### Gibbs' Reflective Cycle (1988)
A widely used framework for structured reflection:
1. **Description** — What happened?
2. **Feelings** — What were you thinking and feeling?
3. **Evaluation** — What was good and bad about the experience?
4. **Analysis** — What sense can you make of the situation?
5. **Conclusion** — What else could you have done?
6. **Action plan** — What will you do next time?

**Use reflective practice when:**
- Something went differently to how you expected
- You made an error or near-miss
- You received feedback (positive or challenging)
- You observed good practice you want to replicate

## Supervision and Support

Supervision is a formal, regular meeting with your line manager to discuss your caseload, any concerns, your professional development and well-being.

**Supervision is NOT just about managing performance.** It is a two-way professional conversation that protects you, your colleagues and the people you support.

You should:
- Come prepared with cases to discuss
- Raise any concerns about the people you support
- Reflect on your practice
- Discuss your training and development needs
- Be honest about difficulties or mistakes`,
        workbook: `## Learner Workbook — Continuing Professional Development

**Standard:** Care Certificate Standard 2

### Activity 1 — Mandatory Training

**1.1** List FOUR types of mandatory training you are required to complete as a care worker.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 2 — Reflective Practice

Using Gibbs' Reflective Cycle, reflect on a recent situation at work.

Description — What happened? __________________________________________
__________________________________________

Feelings — How did you feel? __________________________________________

Evaluation — What went well/badly? __________________________________________

Analysis — Why did it happen? __________________________________________

Conclusion — What could you have done differently? __________________________________________

Action Plan — What will you do next time? __________________________________________

### Activity 3 — Personal Development Plan

**3.1** Identify ONE area of your practice you would like to improve. How will you develop this skill?

Area for development: __________________________________________

How I will improve: __________________________________________

Timescale: __________________________________________`,
        questions: [
          { question: "Regulation 18 of the Health and Social Care Act 2008 Regulations 2014 requires providers to ensure:", options: ["Staff work no more than 40 hours per week", "Staff are deployed in sufficient numbers, with the right skills, qualifications and experience", "All staff hold a university degree in social care", "Staff share equal pay regardless of role"], correctIndex: 1, explanation: "Regulation 18 (Staffing) places a legal obligation on registered providers to deploy staff in sufficient numbers and with appropriate skills, qualifications, competence and experience to meet the needs of the people they support." },
          { question: "In Gibbs' Reflective Cycle (1988), which stage comes after 'Analysis'?", options: ["Description", "Evaluation", "Conclusion", "Feelings"], correctIndex: 2, explanation: "Gibbs' Reflective Cycle follows six stages: Description → Feelings → Evaluation → Analysis → Conclusion → Action Plan. The Conclusion stage asks what else could have been done; the Action Plan determines what you will do differently next time." },
          { question: "Supervision in health and social care serves which primary purpose?", options: ["Monitoring attendance and time-keeping", "A two-way professional conversation supporting quality care, worker well-being and development", "Annual performance appraisal only", "Providing disciplinary warnings"], correctIndex: 1, explanation: "Supervision is a cornerstone of safe care practice. It provides a protected space for reflective discussion, case review, identification of training needs, and emotional support. It protects both workers and service users." },
          { question: "The Code of Conduct for Healthcare Support Workers (Skills for Care, 2013) places which of the following duties on care workers?", options: ["Completing at least 40 hours of training per year", "Being accountable for the quality of your work and maintaining and improving your knowledge and skills", "Undertaking clinical tasks without supervision if trained", "Reporting only serious incidents to your manager"], correctIndex: 1, explanation: "The Code of Conduct sets professional and ethical standards for care workers. Accountability for the quality of your work — including keeping your knowledge and skills up to date — is a central principle." }
        ]
      }
    ]
  },
  // ─── Standard 3: Duty of Care ─────────────────────────────────────────
  {
    title: "Care Certificate Standard 3 — Duty of Care",
    description: "Understanding and applying duty of care, managing dilemmas, supporting people to make complaints and handling adverse events.",
    duration: 40,
    lessons: [
      {
        title: "Duty of Care and Managing Dilemmas",
        duration: 20,
        content: `## What is Duty of Care?

Duty of care is a legal and professional obligation to avoid acts or omissions that could reasonably cause harm to the people you support. In care work, this obligation extends not just to avoiding active harm, but to taking reasonable steps to prevent harm from occurring.

**Legal basis:** Duty of care in negligence law derives from the landmark case *Donoghue v Stevenson* [1932] AC 562, where the House of Lords established that you owe a duty of care to people who are directly affected by your actions. In health and social care, this is reinforced by:
- Health and Social Care Act 2008 Regulations — Regulations 9 (person-centred care), 12 (safe care), 13 (safeguarding)
- Care Act 2014 — well-being and safeguarding duties
- Common law negligence

## Key Obligations Under Duty of Care

As a home care worker, your duty of care includes:
- Providing care to the agreed standard in the care plan
- Reporting changes in condition promptly
- Maintaining accurate records
- Not abandoning a person in your care without arranging appropriate cover
- Acting to prevent foreseeable harm
- Maintaining your training and competency
- Following infection prevention procedures
- Reporting unsafe practices and near-misses

**Duty of care does NOT mean:**
- Doing everything a person asks regardless of risk
- Overriding a person's autonomous decision-making
- Preventing all risk regardless of the person's wishes

## Duty of Care vs. Duty to Promote Autonomy

One of the central tensions in care work is the balance between duty of care and an individual's right to make their own choices — including unwise or risky ones. This tension is at the heart of person-centred practice.

**Case scenario:** Mr P is 78, has COPD and is a long-term smoker. He has capacity. He wants to continue smoking. Your duty of care does not allow you to take his cigarettes or refuse to support his choice, but you should:
- Document his expressed preference and ensure it is in the care plan
- Ensure risks are discussed and documented (with his GP/care coordinator)
- Offer information about cessation support
- Ensure his home is safe (oxygen equipment and smoking — serious fire risk requiring risk assessment)

**The Mental Capacity Act 2005** and **Care Act 2014 (section 1)** are clear: you cannot override a capacitous person's decision simply because you or others think it is wrong.

## Managing Dilemmas

Care workers frequently face ethical dilemmas where duty of care conflicts with other principles. A structured approach helps:

1. **Identify the dilemma** — what conflicting duties or rights are present?
2. **Gather information** — what does the care plan say? Has risk been assessed?
3. **Consult** — speak to your manager; do not act alone in complex situations
4. **Document** — record your observations, concerns and the decisions made
5. **Review** — follow up to ensure the situation is managed

**Common dilemmas and guidance:**

| Dilemma | Guidance |
|---|---|
| Person refuses medication they need | Respect refusal if person has capacity; document and report to nurse |
| Person wants to do something the care plan restricts | Review the care plan; restrictions must be lawful and proportionate |
| Family asks you to withhold information from the person | GDPR and person-centred principles apply — information about a person belongs to them |
| You discover safeguarding concern but family asks you to say nothing | Safeguarding duties override family requests — always report |

## Duty of Candour

Regulation 20 (Duty of Candour) requires providers to be open and transparent with service users when things go wrong. As a care worker you must:
- Report incidents to your manager honestly and promptly
- Not attempt to cover up errors
- Participate in incident investigations honestly
- Support the person and family through an apology and explanation

**Failure to comply with Duty of Candour is a breach of the regulations and can result in prosecution.**

## Complaints

Under the Local Authority Social Services and NHS Complaints (England) Regulations 2009, care providers must have a complaints procedure. You must:
- Know your employer's complaints procedure
- Never discourage a person or family from making a complaint
- Treat complaints as valuable feedback
- Document complaints and escalate to your manager
- Never take complaints personally or retaliate in any way

A person's right to complain is protected and must be actively supported.`,
        workbook: `## Learner Workbook — Duty of Care

**Standard:** Care Certificate Standard 3

### Activity 1 — Duty of Care in Practice

**1.1** Name THREE specific duties that make up your duty of care as a home care worker.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 2 — Balancing Rights and Risk

**2.1** Mrs O has type 2 diabetes and wants to eat cake and biscuits during your visit, which contradicts her dietary care plan. She has capacity. What should you do?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Duty of Candour

**3.1** During a visit, you accidentally spill hot water on a service user. It is a minor scald but leaves a red mark. What are your duty of candour obligations?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Describe a situation where you felt your duty of care conflicted with someone's right to make their own choices. How did you resolve it?

__________________________________________
__________________________________________`,
        questions: [
          { question: "Duty of care in UK law derives most directly from which legal concept?", options: ["The Equality Act 2010", "Negligence — the obligation to avoid foreseeable harm to those directly affected by your actions", "Your employment contract", "The NHS Constitution"], correctIndex: 1, explanation: "Duty of care in common law derives from the law of negligence, established by Donoghue v Stevenson [1932]. In care work, this is reinforced by the Health and Social Care Act 2008 Regulations, requiring providers to take reasonable steps to avoid foreseeable harm." },
          { question: "Under the Duty of Candour (Regulation 20), a care worker who makes an error that harms a service user must:", options: ["Decide whether to report based on the severity of harm", "Inform their manager and ensure the person/family receives an open, honest explanation and apology", "Only report the error if the person complains", "Complete a self-assessment and file it internally without telling the service user"], correctIndex: 1, explanation: "Regulation 20 requires transparency when things go wrong. The registered person must notify the person (and family if appropriate), provide a truthful explanation, and offer an apology. This is a legal requirement, not optional." },
          { question: "A service user with capacity refuses to take their prescribed medication. As their care worker you should:", options: ["Crush the medication and hide it in their food", "Respect their decision, document the refusal and report to your manager and the prescribing clinician", "Tell them you will not visit again until they take their medication", "Call 999"], correctIndex: 1, explanation: "A person with capacity has an absolute right to refuse treatment, including medication. You must respect this, document it accurately, and report to the relevant clinician so the care plan can be reviewed. Covert administration of medication is illegal without a specific clinical and ethical decision-making process." },
          { question: "If a family member asks you not to report a safeguarding concern about their relative, you should:", options: ["Comply with the family's wishes to maintain the relationship", "Discuss it with the family first and only report if they agree", "Always report the safeguarding concern regardless of the family's wishes — safeguarding duties override family preferences", "Report it only if you witness it happen again"], correctIndex: 2, explanation: "Safeguarding obligations under the Care Act 2014 override requests from family members. Your duty of care to the person at risk takes priority. The family may be involved in the safeguarding process, but this does not delay or prevent reporting." }
        ]
      }
    ]
  },
  // ─── Standard 4: Equality and Diversity ──────────────────────────────
  {
    title: "Care Certificate Standard 4 — Equality and Diversity",
    description: "Equality legislation, protected characteristics, inclusive practice, challenging discrimination and promoting human rights in care.",
    duration: 40,
    lessons: [
      {
        title: "Equality, Diversity and Inclusive Care Practice",
        duration: 20,
        content: `## The Legal Framework for Equality in Care

Providing equal, fair and non-discriminatory care is not just a moral obligation — it is a legal requirement underpinned by some of the most important legislation in UK law.

**CQC KLOE:** C2 (Are people treated with kindness, respect — including equality and dignity?), R1 (Person-centred service responsive to individual needs).

**Key Legislation:**
- **Equality Act 2010** — prohibits discrimination based on 9 protected characteristics
- **Human Rights Act 1998** — Article 14 (prohibition of discrimination)
- **Care Act 2014** — well-being principle includes emotional and social well-being regardless of background
- **Public Sector Equality Duty (PSED)** — public bodies must have due regard to advancing equality

## The Nine Protected Characteristics (Equality Act 2010)

1. **Age** — you cannot discriminate against someone for being too young or too old
2. **Disability** — physical, sensory, mental health, learning disability, long-term conditions
3. **Gender reassignment** — protecting people who are transitioning or have transitioned
4. **Marriage and civil partnership** — limited protection in employment contexts
5. **Pregnancy and maternity** — in the context of care, this affects how you support expectant or new mothers
6. **Race** — includes ethnicity, colour, nationality
7. **Religion or belief** — includes non-belief; affects dietary requirements, prayer times, end of life practices
8. **Sex** — protecting men and women from gender-based discrimination
9. **Sexual orientation** — lesbian, gay, bisexual people have the same rights to dignified care

**Reasonable adjustments:** Under the Equality Act, you must make reasonable adjustments for people with disabilities to ensure they receive equal access to services.

## Types of Discrimination

### Direct Discrimination
Treating someone less favourably *because of* a protected characteristic. Example: refusing to support a person because of their race.

### Indirect Discrimination
Applying a policy or practice that disadvantages people with a protected characteristic without objective justification. Example: only providing written information when a person cannot read.

### Harassment
Unwanted conduct related to a protected characteristic that violates dignity or creates an offensive environment. Example: making jokes about a person's religion.

### Victimisation
Treating someone unfavourably because they have made or supported a discrimination complaint.

## Diversity in Practice

Diversity means recognising and valuing the differences between people. In care, this includes:

- **Cultural diversity:** different practices around food, prayer, modesty in personal care, gender roles, family structures
- **Linguistic diversity:** supporting people in their preferred language; accessing interpreters
- **Religious diversity:** respecting dietary requirements (halal, kosher, vegan), facilitating religious observance, supporting cultural practices around death and dying

**Practical applications:**
- Learn about each person's cultural background through their care plan and respectful conversation
- Never make assumptions about a person's practices based on their ethnicity or religion
- Ask: "How would you like this to be done?"
- Document individual preferences and ensure all team members follow them

## Promoting Inclusion

Inclusion means actively ensuring that people are not excluded from opportunities, activities or participation in decisions about their own care because of who they are.

As a care worker you should:
- Ensure communication is accessible (easy read, large print, different languages, visual supports)
- Support the person to participate in their community
- Advocate for services that meet the person's cultural needs
- Challenge exclusion — if activities or services are not accessible, raise this

## Challenging Discrimination

You have a duty to challenge discrimination when you see it — including from colleagues, family members or other service users.

**How to challenge:**
- Remain calm — do not escalate confrontationally
- Name the behaviour: "That comment is discriminatory and I need to address it"
- Report to your manager — document the incident
- Support the person affected
- Follow your organisation's equality and diversity policy

**If you witness a colleague behaving in a discriminatory way**, you must report it. Silence is complicity and may make you liable.`,
        workbook: `## Learner Workbook — Equality and Diversity

**Standard:** Care Certificate Standard 4

### Activity 1 — Protected Characteristics

**1.1** List all NINE protected characteristics under the Equality Act 2010.

1. __________ 2. __________ 3. __________
4. __________ 5. __________ 6. __________
7. __________ 8. __________ 9. __________

### Activity 2 — Types of Discrimination

**2.1** Read the scenario and identify what type of discrimination is taking place:

*A care agency tells a male care worker he cannot provide personal care to female service users because "women prefer female carers".*

Type of discrimination: __________________________________________
Reason: __________________________________________
__________________________________________

### Activity 3 — Diversity in Practice

**3.1** You are supporting Mrs Ahmed who is Muslim. She mentions that the time of her personal care clashes with her prayer time. What should you do?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Reflect on your own values and attitudes. Is there any group of people you find it challenging to support? What steps can you take to address this?

__________________________________________
__________________________________________`,
        questions: [
          { question: "Indirect discrimination under the Equality Act 2010 occurs when:", options: ["A manager makes a racist comment to a care worker", "A policy or practice is applied to everyone but puts people with a protected characteristic at a disadvantage without objective justification", "A person is refused care because of their age", "A care worker is dismissed for raising an equality concern"], correctIndex: 1, explanation: "Indirect discrimination involves seemingly neutral policies or practices that disadvantage people with a protected characteristic. Unlike direct discrimination, intent is irrelevant — only the effect matters, unless the practice is objectively justified." },
          { question: "Under the Equality Act 2010, care providers must make 'reasonable adjustments' for people with disabilities. This means:", options: ["Making all physical adjustments regardless of cost", "Taking proportionate steps to remove barriers that put disabled people at a disadvantage compared to non-disabled people", "Providing the same service to everyone without modification", "Only making adjustments if requested in writing"], correctIndex: 1, explanation: "The duty to make reasonable adjustments requires providers to take proportionate steps to remove, reduce or avoid the disadvantage experienced by disabled people. What is 'reasonable' depends on factors including cost, practicality and the size of the organisation." },
          { question: "A colleague tells an offensive joke about a service user's religion. You should:", options: ["Laugh along to avoid confrontation", "Challenge the behaviour calmly and report it to your manager", "Wait to see if the service user complains before acting", "Ignore it as long as the service user is not present"], correctIndex: 1, explanation: "You have a duty to challenge discriminatory behaviour and report it. Staying silent may make you complicit. Challenging should be done calmly, naming the behaviour as unacceptable, and followed by a report to management." },
          { question: "Article 14 of the Human Rights Act 1998 prohibits:", options: ["Torture and inhuman treatment", "Arbitrary detention", "Discrimination in relation to the other rights protected by the Convention", "Forced labour"], correctIndex: 2, explanation: "Article 14 (Prohibition of discrimination) provides that Convention rights must be secured without discrimination on grounds such as sex, race, colour, language, religion or other status. It works in conjunction with other articles — it cannot be relied on independently." }
        ]
      }
    ]
  },
  // ─── Standard 5: Person-Centred Care ─────────────────────────────────
  {
    title: "Care Certificate Standard 5 — Person-Centred Care",
    description: "Person-centred values, active participation, well-being, supporting choices and the importance of individual histories in care planning.",
    duration: 45,
    lessons: [
      {
        title: "Person-Centred Values and Active Participation",
        duration: 25,
        content: `## What is Person-Centred Care?

Person-centred care is a philosophy and an approach that places the individual — their needs, preferences, values, history and identity — at the absolute centre of all decisions and actions. It recognises that each person is unique and that effective care must be tailored to the whole person, not just their condition.

**CQC KLOE:** R1 (Is the service person-centred, taking into account people's preferences and needs?), C1 (Are people treated with compassion?), C3 (Do people have a say in how they are cared for?).

**Legislative Basis:**
- Regulation 9 HSCA 2008 Regs — Person-centred care is a legal requirement
- Care Act 2014 s.1 — Well-being principle
- Mental Capacity Act 2005 — supported decision-making

## The Core Person-Centred Values

The following values are embedded in all UK care legislation and standards:

| Value | What it means in practice |
|---|---|
| **Individuality** | Recognise each person as unique — not a condition or a task list |
| **Rights** | Uphold legal and human rights at all times |
| **Choice** | Support informed decision-making; offer real options |
| **Privacy** | Knock before entering; protect confidential information |
| **Independence** | Do with, not for — promote capability, not dependence |
| **Dignity** | Treat every person with the respect you would wish for yourself |
| **Respect** | Acknowledge their experiences, values, culture and wishes |
| **Partnership** | Work with the person, their family and the wider team |

## Active Participation

Active participation is a way of working that recognises a person's right to participate in the activities and relationships of everyday life as independently as possible. It puts the individual at the centre of their own care rather than treating them as a passive recipient of services.

**In practice:**
- Ask what the person wants to do and how they want things done, before each task
- Provide the minimum necessary support — do not do more than needed
- Support the person to make choices, including risk-informed choices
- Involve them in their care plan review
- Enable them to participate in community activities

**Example:** Instead of washing and dressing Mrs P for her, ask: "What would you like to wear today? Can you put your top on yourself if I fetch it?" Support only what she cannot do independently.

## Well-Being in Care

The Care Act 2014 places well-being at the heart of adult social care. Well-being encompasses:
- Personal dignity, including treatment of the individual with respect
- Physical and mental health and emotional well-being
- Protection from abuse and neglect
- Control over day-to-day life (including diet, daily routine and personal environment)
- Participation in work, education, training or recreation
- Social and economic well-being
- Domestic, family and personal relationships
- Suitability of living accommodation

**Your role is to promote ALL aspects of well-being, not just physical care tasks.**

## Life History and Personal Biography

A person's life history is one of the most powerful tools available in person-centred care. Understanding who someone is — not just what care they need — transforms the quality of interaction.

### How to use life history in care:
- Review the person's care plan life history section (or *This Is Me* document)
- Ask open questions about their past, family, career, interests
- Use this information to personalise conversation, activities and care routines
- Communicate life history information to the team so it informs all interactions

### Benefits:
- Reduces agitation and distress, particularly in dementia
- Builds genuine rapport and trust
- Enables conversation beyond care tasks
- Supports dignity and personhood

## Supporting Choices and Managing Risk

Every competent adult has the right to make their own choices, including choices that carry risk. Your role is to:
- Ensure the person has the information they need to make an informed choice
- Assess and document any risks associated with the choice
- Put risk mitigation measures in place where possible
- Respect the final decision — do not override or manipulate
- Document: the choice made, risk assessment completed, and measures taken

**Risk enablement** (supporting a person to take managed risks in order to live as they choose) is a key CQC expectation. Overly restrictive care is a safeguarding concern.`,
        workbook: `## Learner Workbook — Person-Centred Values and Active Participation

**Standard:** Care Certificate Standard 5

### Activity 1 — Person-Centred Values

**1.1** Choose THREE person-centred values from the list (individuality, rights, choice, privacy, independence, dignity, respect, partnership) and give a specific example of how you apply each one in your work.

Value 1: __________ Example: __________________________________________
Value 2: __________ Example: __________________________________________
Value 3: __________ Example: __________________________________________

### Activity 2 — Active Participation

**2.1** A service user has had a stroke and has weakness on one side. The care plan says staff should dress them. How could you apply active participation to this task?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Well-Being

**2.2** The Care Act 2014 identifies several aspects of well-being. List FOUR of them.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 4 — Life History

**4.1** Why is understanding a person's life history important in delivering person-centred care?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Describe one change you have made (or could make) to a care routine to make it more person-centred.

__________________________________________
__________________________________________`,
        questions: [
          { question: "Which regulation of the Health and Social Care Act 2008 makes person-centred care a legal requirement?", options: ["Regulation 12 — Safe care", "Regulation 9 — Person-centred care", "Regulation 17 — Good governance", "Regulation 20 — Duty of Candour"], correctIndex: 1, explanation: "Regulation 9 (Person-centred care) requires providers to provide care and treatment that is appropriate and meets the needs of service users, and is delivered in a way that reflects their preferences and decisions." },
          { question: "Active participation in care means:", options: ["The person actively participates in the activities chosen by the care worker", "The person is at the centre of their own care and participates in activities and decisions as independently as possible", "The care worker actively completes all tasks to a high standard", "Family members actively manage the person's care"], correctIndex: 1, explanation: "Active participation means recognising and supporting the person's right to participate in activities and relationships of everyday life as independently as possible. The person is not a passive recipient of care — they are an active participant in decisions about their own life." },
          { question: "Under the Care Act 2014, well-being includes which of the following?", options: ["Physical health only", "Physical and mental health only", "A broad range of factors including physical health, mental well-being, control over daily life, participation in society, and protection from abuse", "Medical treatment and personal care only"], correctIndex: 2, explanation: "The Care Act 2014 s.1(2) lists multiple aspects of well-being including personal dignity, physical/mental health, protection from abuse, control over day-to-day life, participation, relationships and suitability of accommodation." },
          { question: "A service user with capacity makes a decision to go out for a walk despite the wet weather, which you think is inadvisable. You should:", options: ["Lock the front door so they cannot leave", "Refuse to support the outing", "Ensure they have appropriate clothing, document the risk assessment and their decision, and support the outing", "Contact the family to get them to change the person's mind"], correctIndex: 2, explanation: "A person with capacity has the right to make decisions that others consider unwise. Your role is to ensure safety through risk enablement — appropriate clothing, monitoring, documentation — and to respect their decision. Overriding or manipulating the decision is a violation of their rights and may constitute a deprivation of liberty." }
        ]
      }
    ]
  },
  // ─── Standard 6: Communication ────────────────────────────────────────
  {
    title: "Care Certificate Standard 6 — Communication",
    description: "Effective communication in care, communication barriers, confidentiality, GDPR, record keeping and reporting.",
    duration: 45,
    lessons: [
      {
        title: "Effective Communication and Record Keeping in Care",
        duration: 25,
        content: `## Why Communication is Central to Safe Care

Communication is the foundation of everything in health and social care. Poor communication causes harm — delayed reporting of clinical deterioration, misunderstood care instructions, misidentified service users. The CQC consistently identifies communication as a factor in serious failures of care.

**CQC KLOE:** C3 (Can people communicate their views?), E1 (Are needs assessed effectively?), S5 (Are lessons learned from near-misses and incidents?).

**Relevant legislation:**
- General Data Protection Regulation (GDPR) 2018 / Data Protection Act 2018
- Care Quality Commission (Registration) Regulations 2009 — Regulation 17 (record keeping)
- Health and Social Care Act 2008 Regulations — Regulation 9 (care plans)

## Types of Communication

### Verbal Communication
- Spoken words, tone, pace, volume, clarity
- Most common form but most prone to misinterpretation
- Critical for: handovers, conversations with service users, reporting to managers

### Non-Verbal Communication
- Body language, facial expression, eye contact, posture, gesture, proximity
- Mehrabian's research (1971) suggests 55% of emotional communication is non-verbal
- Particularly important when supporting people with communication difficulties

### Written Communication
- Care records, incident reports, handover notes, communication books
- Must be: accurate, factual, legible, dated and signed
- NEVER falsified — this is professional misconduct and potentially criminal

### Digital Communication
- Electronic care systems, email, text alerts
- Subject to GDPR; must be used via approved channels only
- Personal mobile phones must not be used to photograph service users or share information

## Barriers to Communication

Common barriers and how to address them:

| Barrier | Response |
|---|---|
| Hearing impairment | Ensure hearing aid is in; face the person; speak clearly (not loudly); use written notes |
| Visual impairment | Identify yourself on entering; use touch appropriately; describe what you are doing |
| Language barrier | Access professional interpreter services; do not use family as interpreters for sensitive matters |
| Cognitive impairment | Short sentences; check understanding; use visual supports |
| Environmental | Reduce noise; improve lighting; choose a quiet space |
| Emotional distress | Acknowledge feelings first; allow time; be patient |
| Sensory processing | Avoid sensory overload; structured, predictable communication |

## Confidentiality and Information Governance

### GDPR 2018 / Data Protection Act 2018
Personal data is any information that can identify a living individual. Health data is *special category* data requiring the highest level of protection.

**Principles of GDPR (relevant to care workers):**
- Process data lawfully, fairly and transparently
- Collect data only for specified, legitimate purposes
- Use the minimum data necessary
- Keep data accurate and up to date
- Store data securely; limit access
- Never share data with unauthorised third parties

**Breaches you must avoid:**
- Discussing a service user in a public place where you could be overheard
- Leaving care records where they could be seen by unauthorised persons
- Using personal social media to share information about service users (even anonymised)
- Sharing information with family members without the service user's consent

**When can confidential information be shared without consent?**
- Safeguarding concerns — you have a duty to share
- Court order
- Public health emergency (e.g., notifiable disease)
- When the person lacks capacity and sharing is in their best interests

### Information Sharing
Always use the Caldicott Principles when sharing health information:
1. Justify the purpose
2. Do not share if not necessary
3. Use the minimum necessary
4. Access on a strict need-to-know basis
5. Everyone must understand their responsibilities
6. Comply with the law
7. The duty to share can be as important as the duty to protect

## Record Keeping Standards

Accurate record keeping is essential for safety, legal compliance and CQC compliance (Regulation 17).

**Your records must be:**
- Written immediately after (or during) your visit
- Factual — what you saw, heard, observed — not opinions
- Objective — "Mrs T appeared to be in pain — she was grimacing and guarding her abdomen" NOT "Mrs T was being difficult"
- Dated and timed
- Signed with your full name and role
- Legible
- Never falsified or altered — use a single strike-through for corrections, never use correction fluid

**Record every visit**, even if nothing unusual occurred — this demonstrates the care was delivered.`,
        workbook: `## Learner Workbook — Communication and Record Keeping

**Standard:** Care Certificate Standard 6

### Activity 1 — Communication Barriers

**1.1** List THREE barriers to effective communication and describe ONE practical strategy for addressing each.

Barrier 1: __________ Strategy: __________________________________________
Barrier 2: __________ Strategy: __________________________________________
Barrier 3: __________ Strategy: __________________________________________

### Activity 2 — Confidentiality

**2.1** You are on the bus after your shift and a friend asks how your day was. You start telling them about a service user's situation. What are the issues with this?

__________________________________________
__________________________________________

**2.2** Under what THREE circumstances can you share confidential information without a person's consent?

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 3 — Record Keeping

**3.1** Rewrite this care record entry to make it factual and objective: *"Mr J was being uncooperative and in a bad mood again during personal care."*

__________________________________________
__________________________________________
__________________________________________

### Reflection

Is there anything about how you currently document your visits that you could improve?

__________________________________________
__________________________________________`,
        questions: [
          { question: "Under the General Data Protection Regulation (GDPR) 2018, health data is classified as:", options: ["Standard personal data", "Special category data requiring the highest level of protection", "Publicly available information", "Employer data"], correctIndex: 1, explanation: "Health data is classified as 'special category' data under Article 9 of the GDPR. It requires explicit consent or another lawful basis for processing, and must be protected to the highest standard. Breaches are reportable to the Information Commissioner's Office (ICO) within 72 hours." },
          { question: "A family member calls you asking for an update on their relative's health. You should:", options: ["Give a full update if they seem genuinely concerned", "Decline to discuss and inform them you will pass on their contact details so their relative (or advocate) can call them if they wish", "Only provide an update if the person is not at home to hear", "Share information freely as next of kin have a right to know"], correctIndex: 1, explanation: "Health information belongs to the individual, not their family. Sharing without consent breaches GDPR. The exception is if the person has given explicit consent for their family to receive updates, or if the person lacks capacity and sharing is in their best interests. Next of kin status alone does not confer a legal right to medical information." },
          { question: "Which of the following care record entries is most appropriate and professionally acceptable?", options: ["'Visited Mr S. He was aggressive and refused everything as usual.'", "'11:00 — Arrived at Mr S's address. Mr S declined personal care today, stating he was tired. He appeared withdrawn compared to previous visits. Reported to manager at 11:15. Next visit tomorrow.'", "'Went to see Mr S but he wasn't interested in being helped again'", "'Mr S in a bad mood — needs to be reviewed by management'"], correctIndex: 1, explanation: "Records must be objective, factual, timed, and specific. Option B describes observed behaviour and actions taken without subjective judgement. Subjective phrases ('aggressive', 'bad mood', 'as usual') do not meet professional documentation standards." },
          { question: "The Caldicott Principles govern the sharing of which type of information?", options: ["Financial data about the care organisation", "Personal identifiable health and care information", "Employment records of care workers", "CQC inspection findings"], correctIndex: 1, explanation: "The Caldicott Principles (first established in 1997, updated in 2020) provide a framework for safe, appropriate sharing of personal health and care information. They are applied in all health and social care settings and inform GDPR compliance in this sector." }
        ]
      }
    ]
  },
  // ─── Standard 7: Privacy and Dignity ─────────────────────────────────
  {
    title: "Care Certificate Standard 7 — Privacy and Dignity",
    description: "Respecting privacy and dignity in all care interactions, confidentiality, supporting choices, and maintaining professional boundaries.",
    duration: 35,
    lessons: [
      {
        title: "Respecting Privacy and Dignity in Care",
        duration: 20,
        content: `## Privacy and Dignity as Fundamental Rights

Privacy and dignity are not aspirational extras in care — they are fundamental human rights, embedded in the Human Rights Act 1998 (Article 8) and legally required under the Health and Social Care Act 2008 (Regulation 10 — Dignity and respect).

**CQC KLOE:** C1 (Are people treated with kindness, respect and compassion?), C2 (Is the person treated with dignity?), C3 (Does the person feel involved in their care?).

**Regulation 10 requires** that people receiving care and treatment must be treated with dignity and respect at all times. CQC can take enforcement action if providers breach this regulation.

## What is Dignity in Care?

Dignity in care means the person:
- Feels valued and respected as an individual
- Has their privacy protected during personal care
- Is spoken to politely and courteously
- Is not rushed, ridiculed or infantilised
- Is involved in decisions about their care
- Has their confidentiality respected
- Has their cultural, religious and personal preferences honoured

**The Dignity in Care Campaign** (Social Care Institute for Excellence) identifies 10 dignity 'do's':
1. Support people with the same respect you would want for yourself or a member of your family
2. Treat each person as an individual by offering a personalised service
3. Enable people to maintain the maximum possible level of independence, choice and control
4. Listen and support people to express their needs and wants
5. Respect people's right to privacy
6. Ensure people feel able to complain without fear of retribution
7. Engage with family members and friends as care partners
8. Assist people to maintain confidence and a positive self esteem
9. Act to alleviate people's loneliness and isolation
10. Protect the dignity and privacy of people who use care services

## Privacy in Personal Care

Personal care tasks involve intimate contact with the body. These situations require heightened sensitivity:

**Always:**
- Knock before entering any room
- Ask permission before beginning any task
- Draw curtains/blinds and close doors
- Ensure no one can see through windows or open doors
- Cover the person with a towel or sheet — expose only the area you are cleaning
- Explain what you are about to do and give the person time to respond
- Check the temperature of water before contact with the person's skin
- Work at the person's pace, not yours

**Never:**
- Carry out personal care with other people watching
- Discuss personal care details within earshot of others
- Leave the person in a compromising position while you fetch something
- Rush because you are short of time (report staffing concerns to your manager)

## Dignity in Dementia and Communication Difficulties

People with cognitive impairments are at particular risk of having their dignity compromised — they may not be able to speak up or remember to complain. Extra vigilance is required:

- Use 'positive person work' (Tom Kitwood) — approach the person as a full human being with feelings, history and worth
- Do not refer to the person in the third person while they are present ("he tends to..." — speak directly to the person)
- Do not use infantilising language ("good boy/girl", "sweetie")
- Involve the person in every decision even if their verbal response is limited

## Professional Boundaries and Dignity

Professional boundaries protect both you and the person you support. Blurring boundaries can compromise dignity:

- Do not share excessive personal information about yourself
- Do not form a relationship that excludes the person's family or professional network
- Do not accept gifts that exceed your employer's policy
- Do not use the person's personal possessions (telephone, car, etc.)
- Do not engage in physical contact beyond what is agreed in the care plan and what the person consents to

## Dignity in End of Life Care

Maintaining dignity at the end of life requires particular attention:

- Continue personal care routines as the person would wish
- Maintain modesty in all aspects of care
- Speak to the person even if they appear unconscious — hearing persists
- Involve the family in care with the person's consent
- Handle the body with full respect and care after death (last offices)`,
        workbook: `## Learner Workbook — Privacy and Dignity

**Standard:** Care Certificate Standard 7

### Activity 1 — Regulation 10

**1.1** Regulation 10 of the Health and Social Care Act 2008 Regulations requires providers to ensure people are treated with dignity and respect. Give TWO examples of what you do in your practice to uphold this regulation.

1. __________________________________________
2. __________________________________________

### Activity 2 — Privacy in Personal Care

**2.1** You arrive to support Mr B with a shower. His front door is open and his neighbour is in the hallway chatting. What steps do you take before beginning personal care?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Dignity and Dementia

**3.1** Mrs K has dementia and does not consistently respond to verbal communication. Why is it still important to explain what you are doing during personal care tasks?

__________________________________________
__________________________________________

### Reflection

Think of a situation where you observed someone's dignity being compromised (however minor). What happened and what could have been done differently?

__________________________________________
__________________________________________`,
        questions: [
          { question: "Regulation 10 of the Health and Social Care Act 2008 Regulations requires providers to:", options: ["Keep accurate financial records", "Ensure people are treated with dignity and respect at all times when receiving care", "Carry out DBS checks on all staff", "Submit annual reports to CQC"], correctIndex: 1, explanation: "Regulation 10 (Dignity and respect) is a fundamental regulation under which providers can be prosecuted. It covers privacy, respect, autonomy and the absence of humiliating or degrading treatment." },
          { question: "During personal care, what is the correct approach to maintaining privacy?", options: ["Work efficiently to minimise the time the person is exposed", "Close the door, draw curtains, cover the person fully except the area being attended to, and explain each step", "Complete the task as trained and move on to the next task", "It is not necessary to close curtains as no one can see in from outside"], correctIndex: 1, explanation: "Privacy in personal care requires active environmental management (closing doors, curtains), continuous explanation and consent, and maintaining the person's modesty throughout the interaction. Efficiency must never override dignity." },
          { question: "Infantilising language in care includes:", options: ["Addressing the person by their preferred name", "Using terms like 'good girl', 'sweetie', or 'love' in a patronising way", "Speaking clearly and slowly", "Offering limited choices to reduce confusion"], correctIndex: 1, explanation: "Infantilising language treats adults as children. It undermines dignity and is a breach of Regulation 10. Care workers must use age-appropriate, respectful language and address people by their preferred name and title." },
          { question: "Article 8 of the Human Rights Act 1998, which is particularly relevant to privacy in care, protects:", options: ["The right to vote", "The right to respect for private and family life, home and correspondence", "Freedom of expression", "The right to education"], correctIndex: 1, explanation: "Article 8 (Right to respect for private and family life) underpins the legal right to privacy in care settings. This includes physical privacy during personal care, confidentiality of personal information, and the right to control one's own body and living environment." }
        ]
      }
    ]
  },
  // ─── Standard 8: Fluids and Nutrition ───────────────────────────────
  {
    title: "Care Certificate Standard 8 — Fluids and Nutrition",
    description: "Meeting nutritional and hydration needs, MUST screening, malnutrition, dysphagia, modified diets and supporting eating and drinking.",
    duration: 45,
    lessons: [
      {
        title: "Nutrition, Hydration and Malnutrition in Home Care",
        duration: 25,
        content: `## Why Nutrition and Hydration Matter in Care

Malnutrition and dehydration are significant, preventable harms affecting a disproportionate number of older people and people with long-term conditions. The British Association for Parenteral and Enteral Nutrition (BAPEN) estimates 3 million people in the UK are malnourished or at risk of malnutrition. Many are in home care settings.

**CQC KLOE:** S1 (Safe care — nutritional needs identified and met), E1 (Needs assessment), R2 (Is care responsive to changing needs?).

**Legislation:**
- Health and Social Care Act 2008 Regulations — Regulation 14 (Meeting nutritional and hydration needs)
- Care Act 2014 — well-being includes physical health and nutrition
- NICE Guideline CG32 (Nutrition support for adults, 2006, updated)

**Regulation 14 requires** providers to ensure that people who use services have their nutritional needs met, including where they are at nutritional risk.

## Consequences of Poor Nutrition and Hydration

### Malnutrition
- Impaired immune function → increased infection risk
- Poor wound healing and pressure damage
- Muscle wasting → increased falls risk
- Depression and cognitive impairment
- Fatigue and reduced quality of life
- Increased hospital admissions and mortality

### Dehydration
- Confusion and delirium (particularly in older adults)
- Urinary tract infections (UTIs)
- Constipation
- Falls
- Pressure ulcers
- Kidney damage
- Cardiovascular complications

## Recognising Malnutrition — The MUST Tool

The Malnutrition Universal Screening Tool (MUST) is widely used in community settings to identify people at risk. While formal MUST screening may be the role of a nurse or dietitian, care workers should understand and contribute to nutritional monitoring.

**Signs of malnutrition to report:**
- Unintentional weight loss
- Loose clothing or jewellery
- Hollowed cheeks; visible ribs or spine
- Lack of interest in food
- Difficulty swallowing
- Leaving most meals uneaten
- Low energy and weakness
- Dry, thin skin; poor wound healing

## Dietary Requirements and Cultural Considerations

Understanding individual dietary requirements is essential:

| Requirement | Examples |
|---|---|
| Religious/cultural | Halal (no pork, no alcohol in preparation), Kosher, Hindu vegetarian, Jain (no root vegetables) |
| Medical | Low sodium (hypertension), diabetic (carbohydrate management), renal diet (restrict potassium/phosphate), low fat |
| Consistency modified | Pureed, minced and moist, soft and bite-sized (IDDSI framework) |
| Fortified | High-calorie foods for malnourished individuals |
| Allergen | The 14 major allergens — must be documented and taken seriously (Natasha's Law 2021) |

**Always check the care plan** for dietary requirements and preferences. Never assume.

## Supporting Eating and Drinking

Home care workers play a vital role in supporting eating and drinking:

### Environment
- Ensure the person is comfortably seated, upright at 90°
- Remove distractions; make mealtimes enjoyable
- Present food attractively with appropriate utensils
- Ensure dentures are in place and fitting correctly

### Practical Support
- Offer appropriate assistance — do not rush
- If the person feeds themselves, stay nearby without hovering
- Use adaptive equipment (plate guards, non-slip mats, wide-handled cutlery) as prescribed by occupational therapy
- Monitor how much is eaten and document (most organisations use a food and fluid chart)

### Dysphagia (Swallowing Difficulties)
Dysphagia affects approximately 40% of people with dementia and is common after stroke. It significantly increases the risk of aspiration pneumonia (food/liquid entering the airway).

**Signs of dysphagia:**
- Coughing or choking during eating/drinking
- Wet or gurgly voice after eating
- Long meal times; small amounts eaten
- Food pouching in cheeks
- Drooling

**If you observe signs of dysphagia:** Report immediately to your manager and the district nurse. Do NOT continue to offer the same food/drink consistency until a Speech and Language Therapy (SALT) assessment has been undertaken.

**IDDSI (International Dysphagia Diet Standardisation Initiative):** The IDDSI framework standardises food and drink consistency levels (1–7). Care plans for people with dysphagia must specify the required level and this must be followed precisely.

## Fluid Intake Monitoring

Older adults have a reduced sensation of thirst and are at greater risk of dehydration. Daily fluid intake of 1.5–2 litres is recommended for most adults.

**Your role:**
- Offer fluids proactively at each visit — do not wait to be asked
- Offer a range of appealing drinks (not just water)
- Consider temperature preferences
- Record fluid intake on the fluid monitoring chart
- Report any significant reduction in intake or signs of dehydration`,
        workbook: `## Learner Workbook — Nutrition and Hydration

**Standard:** Care Certificate Standard 8

### Activity 1 — Signs of Malnutrition

**1.1** List FIVE signs that might indicate a person is malnourished or at risk of malnutrition.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

### Activity 2 — Dysphagia

**2.1** You are helping Mr T eat his lunch and you notice he coughs every time he swallows and his voice sounds wet and gurgly. What should you do?

__________________________________________
__________________________________________
__________________________________________

**2.2** What does IDDSI stand for and why is it important in care?

__________________________________________
__________________________________________

### Activity 3 — Dietary Requirements

**3.1** Mrs F is Muslim. What does 'halal' mean in relation to her dietary requirements?

__________________________________________
__________________________________________

### Reflection

Think about the people you support. Is anyone at risk of poor nutrition or dehydration? What are you currently doing to support them?

__________________________________________
__________________________________________`,
        questions: [
          { question: "Regulation 14 of the Health and Social Care Act 2008 Regulations requires care providers to:", options: ["Ensure all meals are cooked fresh on site", "Ensure that people's nutritional and hydration needs are identified and met", "Provide at least three meals per day to all service users", "Employ a dietitian in every care service"], correctIndex: 1, explanation: "Regulation 14 (Meeting nutritional and hydration needs) requires providers to ensure that people who use services have their nutritional needs met, that those at nutritional risk are identified, and that appropriate support is provided." },
          { question: "Dysphagia significantly increases the risk of:", options: ["Type 2 diabetes", "Aspiration pneumonia, caused by food or liquid entering the airway", "Hypertension", "Constipation"], correctIndex: 1, explanation: "Dysphagia (swallowing difficulties) increases the risk of aspiration — where food or liquid enters the trachea and lungs — leading to aspiration pneumonia, which can be life-threatening. Prompt identification and SALT assessment are critical." },
          { question: "MUST stands for:", options: ["Medical Urgency Support Tool", "Malnutrition Universal Screening Tool", "Meal, Undernutrition and Supplementation Tracker", "Minimum Uniform Standards in Nutrition Tool"], correctIndex: 1, explanation: "MUST (Malnutrition Universal Screening Tool), developed by BAPEN, is a validated five-step screening tool used to identify adults who are malnourished or at risk of malnutrition. It is used widely in community and primary care settings." },
          { question: "If you observe signs of possible dysphagia during a meal, you should:", options: ["Continue the meal but cut food into smaller pieces", "Report immediately to your manager and the district nurse; do not continue with the same food/drink consistency until assessed", "Try different foods to see if swallowing improves", "Encourage the person to drink more water to wash food down"], correctIndex: 1, explanation: "Dysphagia is a clinical concern requiring assessment by a Speech and Language Therapist. Until assessed, continuing with the same consistency risks aspiration. Immediate reporting allows the clinical team to arrange assessment and put appropriate precautions in place." }
        ]
      }
    ]
  },
  // ─── Standard 10: Safeguarding Adults ────────────────────────────────
  {
    title: "Care Certificate Standard 10 — Safeguarding Adults",
    description: "Types of abuse and neglect, recognising signs, reporting procedures, the Care Act 2014 safeguarding framework and your responsibilities.",
    duration: 50,
    lessons: [
      {
        title: "Types of Abuse, Recognition and Reporting",
        duration: 25,
        content: `## Safeguarding: Your Legal Duty

Safeguarding adults means protecting people with care and support needs from abuse and neglect. It is one of the most important responsibilities of any care worker. Getting this wrong has catastrophic consequences for vulnerable people.

**CQC KLOE:** S3 (Are people protected from abuse, neglect, harassment and breach of their human and legal rights?), S5 (Are lessons learned from safety events?).

**Legislation:**
- Care Act 2014 (Sections 42–47) — the primary statutory framework for adult safeguarding
- Health and Social Care Act 2008 Regulations — Regulation 13 (Safeguarding service users from abuse)
- Mental Capacity Act 2005 — best interests and protection from exploitation
- Modern Slavery Act 2015
- Domestic Violence, Crime and Victims Act 2004

## Six Types of Abuse (Care Act 2014)

The Care Act 2014 identifies the following categories of abuse:

### 1. Physical Abuse
Deliberate use of physical force causing injury, pain or disability.
**Indicators:** unexplained bruising (particularly in unusual sites), burns, fractures inconsistent with explanation, flinching, fearfulness.

### 2. Emotional/Psychological Abuse
Actions that cause emotional harm, including threats, humiliation, coercion, isolation.
**Indicators:** low self-esteem, withdrawal, anxiety, depression, person seems fearful of a specific individual, changes in behaviour.

### 3. Sexual Abuse
Non-consensual sexual acts or behaviour, including exploitation.
**Indicators:** unexplained genital injuries, sexually transmitted infections, distressed behaviour during personal care, unexpected sexual knowledge or behaviour.

### 4. Financial/Material Abuse
Theft, fraud, exploitation, undue pressure regarding finances, misuse of property.
**Indicators:** sudden changes in financial situation, unpaid bills, missing possessions, changes to will, person seems anxious when finances discussed, someone else managing money without LPA.

### 5. Neglect and Acts of Omission
Failure to provide necessary care, including failing to provide medication, food, heating, medical care.
**Indicators:** malnutrition, dehydration, poor hygiene, untreated medical conditions, pressure ulcers, inadequate clothing, unsafe environment.

### 6. Discriminatory Abuse
Abuse motivated by a protected characteristic, including racist, religious, homophobic or ageist comments and behaviour.
**Indicators:** person's views and preferences disregarded, stereotyping, harassment.

**Additional categories include:** domestic violence and abuse (including honour-based violence), modern slavery, self-neglect, and organisational/institutional abuse.

### Organisational/Institutional Abuse
This occurs when systems, processes and culture within a care organisation cause harm — often to many people simultaneously. Examples include rigid routines that override individual preferences, widespread disrespect for dignity, or systemic neglect.

**Lessons from inquiries:** The Francis Report (2013) into Mid Staffordshire NHS Foundation Trust highlighted how organisational culture can enable widespread harm when staff do not speak up and leadership fails.

## Making Safeguarding Personal (MSP)

The Care Act 2014 introduced Making Safeguarding Personal — the principle that safeguarding should be person-led and outcome-focused. This means:
- The person's views, wishes and desired outcomes are central
- The person (unless there is a risk to life) decides what happens next
- Safeguarding is not done *to* someone but *with* them

## Your Responsibilities

As a care worker you must:

1. **Recognise** signs of abuse or neglect
2. **Report** concerns immediately to your manager — do not delay and do not investigate yourself
3. **Record** what you observed, when, and what action you took — using factual, objective language
4. **Preserve evidence** — do not clean up, move items, or discuss with others who might be involved
5. **Support the person** — reassure them they are not to blame and their concern is being taken seriously
6. **Maintain confidentiality** — share information only with those who need to know

**Never:**
- Promise confidentiality before hearing a concern
- Investigate the concern yourself
- Confront the alleged abuser
- Delay reporting because you are unsure

## The Safeguarding Enquiry

Under Care Act 2014 s.42, the local authority must make enquiries (or cause enquiries to be made) where it has reasonable grounds to suspect an adult with care and support needs is experiencing or at risk of abuse or neglect.

**As a care worker, your report to your manager initiates this process.** Your manager should refer to the local authority Adult Safeguarding Team.

## Modern Slavery

The Modern Slavery Act 2015 requires care workers to be aware of signs of exploitation, forced labour and human trafficking. Indicators include:
- Person appears to be controlled by another person
- Limited freedom of movement
- Appears to be working excessively without pay
- Is not in possession of their own identity documents`,
        workbook: `## Learner Workbook — Safeguarding Adults

**Standard:** Care Certificate Standard 10

### Activity 1 — Types of Abuse

**1.1** Describe ONE indicator you might observe for EACH of the following types of abuse:

Physical abuse: __________________________________________
Financial abuse: __________________________________________
Neglect: __________________________________________
Emotional abuse: __________________________________________

### Activity 2 — Reporting a Concern

**2.1** You notice that Mr K, who is 85 and lives alone, has unexplained bruising on his upper arm. When you ask him about it he becomes anxious and says "I don't want to say anything, it'll only cause trouble." What should you do?

__________________________________________
__________________________________________
__________________________________________

**2.2** Can you promise Mr K that you will keep what he tells you confidential before he discloses the concern?

__________________________________________

Why or why not? __________________________________________
__________________________________________

### Activity 3 — Making Safeguarding Personal

**3.1** What does 'Making Safeguarding Personal' mean in practice?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Have you ever noticed something that made you feel uncomfortable during a care visit but were unsure whether it was a safeguarding concern? What would you do differently now?

__________________________________________
__________________________________________`,
        questions: [
          { question: "The Care Act 2014 sections 42–47 place the statutory duty for adult safeguarding enquiries on:", options: ["Care providers", "The police", "The local authority", "CQC"], correctIndex: 2, explanation: "Under the Care Act 2014 s.42, local authorities have the statutory duty to make (or cause to be made) safeguarding enquiries where an adult with care and support needs may be experiencing abuse or neglect. Care workers report to their manager; the manager refers to the local authority." },
          { question: "You discover that a service user has been giving large sums of money to a person who visits them regularly, and this person has encouraged the service user to exclude their family. This is most likely an example of:", options: ["Physical abuse", "Emotional abuse only", "Financial abuse and possibly coercive control", "Normal friendship"], correctIndex: 2, explanation: "Financial exploitation, especially combined with isolation of the person from their support network, is a classic pattern of financial abuse and potentially coercive control. Both are forms of abuse that must be reported regardless of whether the person consents to the arrangement." },
          { question: "Before a person begins to disclose a safeguarding concern to you, they ask you to 'promise to keep it secret.' You should:", options: ["Promise confidentiality to encourage them to share", "Explain that you cannot promise confidentiality but that any information shared will be handled sensitively and only shared with those who need to know to keep them safe", "Decline to hear the disclosure", "Agree, and then decide later whether to report"], correctIndex: 1, explanation: "You must never promise confidentiality in a safeguarding context. The person's safety takes priority over confidentiality. Explain clearly that you have a duty to report concerns but that information will be handled respectfully and shared only where necessary." },
          { question: "What does 'Making Safeguarding Personal' (MSP) primarily mean in practice?", options: ["Completing safeguarding paperwork on behalf of the person", "Ensuring the safeguarding process is person-led, with the individual's wishes and desired outcomes at the centre", "Keeping all safeguarding decisions within the care team", "Referring all cases to the police without involving the person"], correctIndex: 1, explanation: "Making Safeguarding Personal (introduced under the Care Act 2014) requires that safeguarding be personalised, with the person at risk involved in decisions about what happens. Their safety AND their wishes are both taken seriously. MSP moves away from 'doing safeguarding to someone' towards a collaborative process." }
        ]
      }
    ]
  },
  // ─── Standard 12: Basic Life Support ────────────────────────────────
  {
    title: "Care Certificate Standard 12 — Basic Life Support",
    description: "CPR, the chain of survival, AED use, choking, anaphylaxis and responding to emergencies in home care settings.",
    duration: 40,
    lessons: [
      {
        title: "CPR, Choking and Emergency Response",
        duration: 25,
        content: `## Basic Life Support: Your Legal and Professional Duty

As a care worker, you are likely to be the person present during a medical emergency. Your ability to respond quickly and correctly can mean the difference between life and death. The Health and Social Care Act 2008 Regulations (Regulation 12) require providers to assess and mitigate risks to health, including the risk of emergencies.

**Key Standards:**
- Resuscitation Council UK — Guidelines for Basic Life Support (2021)
- NICE Guideline CG137 — Acutely ill adults
- Care Certificate Standard 12

## The Chain of Survival

The Resuscitation Council UK describes the 'Chain of Survival' — four linked actions that must happen in sequence to maximise survival from cardiac arrest:

1. **Early recognition and call for help** — recognise cardiac arrest, call 999 immediately
2. **Early CPR** — start cardiopulmonary resuscitation without delay
3. **Early defibrillation** — use an AED as soon as available
4. **Post-resuscitation care** — maintain until emergency services take over

**Each link in the chain is essential.** A delay of just one minute in starting CPR reduces survival by 10%.

## Recognising Cardiac Arrest

A person is in cardiac arrest if they are:
- Unresponsive (does not respond to voice or sternal rub)
- Not breathing normally (absent or agonal — occasional gasping — breathing)

**Do not** waste time looking for a pulse — this is unreliable for non-clinicians.

## The Adult CPR Sequence (Resuscitation Council UK, 2021)

1. **Ensure safety** — scene assessment; do not put yourself at risk
2. **Check response** — shake shoulders firmly, shout "Are you all right?"
3. **Shout for help** — do not leave the person alone yet
4. **Open the airway** — head-tilt/chin-lift; look in the mouth for obvious obstruction
5. **Check for normal breathing** — look, listen, feel for no more than 10 seconds
6. **Call 999** — or send someone. Tell the operator: cardiac arrest, location, your name
7. **Start chest compressions:**
   - Position: heel of hand on the centre of the chest (lower half of sternum)
   - Depth: 5–6 cm
   - Rate: 100–120 per minute
   - Allow full chest recoil between compressions
8. **Rescue breaths (if trained):** 30 compressions : 2 rescue breaths. If not trained or unwilling, provide compression-only CPR — this is effective.
9. **Continue** until: the person recovers and breathes normally, emergency services take over, or you are physically unable to continue.

## Using an AED (Automated External Defibrillator)

AEDs are safe, simple to use and provide voice instructions. Their location should be known and documented in the care plan for high-risk individuals.

1. Switch on the AED
2. Attach pads as shown in the diagram (one below right collarbone, one below left armpit)
3. Follow voice instructions — the AED will analyse the heart rhythm
4. If shock advised: ensure no one is touching the person, press the shock button
5. Immediately resume CPR after delivering shock
6. Continue to follow AED instructions

**Remove any medication patches and transdermal patches before placing AED pads.**

## Choking in Adults

Choking is a life-threatening emergency. In home care it is most commonly associated with dysphagia.

**Recognising choking:**
- Sudden inability to speak, cough or breathe
- Clutching the throat (universal sign)
- Red or bluish face
- Panicked appearance

**Response (Resuscitation Council UK):**

**If they can cough:** Encourage forceful coughing. Stay with them.

**If coughing is ineffective:**
1. Give up to 5 BACK BLOWS: lean forward, use heel of hand firmly between shoulder blades
2. If back blows fail: give up to 5 ABDOMINAL THRUSTS (Heimlich manoeuvre): stand behind, link hands above navel below the breastbone, pull sharply inward and upward
3. Alternate between 5 back blows and 5 abdominal thrusts
4. If the person loses consciousness: call 999 and begin CPR

**Never do abdominal thrusts on pregnant women or infants.** Use back blows and chest thrusts instead.

## Anaphylaxis

Anaphylaxis is a severe, life-threatening allergic reaction. Triggers include food allergens, insect stings, and medications.

**Signs:**
- Swelling of face, lips, tongue and throat
- Difficulty breathing, wheezing
- Skin rash (urticaria)
- Collapse/loss of consciousness
- Rapid, weak pulse

**Response:**
1. Call 999 immediately — state anaphylaxis
2. Use an adrenaline auto-injector (e.g. EpiPen) if prescribed and you are trained
3. Lay the person flat with legs elevated (if breathing is not compromised)
4. If they lose consciousness and stop breathing — start CPR
5. A second adrenaline injection may be given 5–15 minutes later if no improvement

**Check care plans for known allergies and location of prescribed adrenaline auto-injectors before your visit.**

## Reporting After an Emergency

After any emergency, regardless of outcome:
- Complete a full incident report immediately
- Document what you observed, when, and every action you took
- Report to your line manager
- Support your own well-being — debrief with your manager; seek support if needed`,
        workbook: `## Learner Workbook — Basic Life Support

**Standard:** Care Certificate Standard 12

### Activity 1 — CPR Sequence

**1.1** Write out the correct sequence of steps for adult CPR in the correct order.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________
6. __________________________________________

**1.2** What is the correct compression rate and depth for adult CPR?

Rate: __________ Depth: __________

### Activity 2 — Choking

**2.1** You are supporting Mrs B at lunch and she suddenly goes silent, clutches her throat and cannot speak. What do you do?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Anaphylaxis

**3.1** List FOUR signs of anaphylaxis.

1. __________ 2. __________
3. __________ 4. __________

### Reflection

Have you ever had to respond to a medical emergency? How did you feel? What would you do differently now?

__________________________________________
__________________________________________`,
        questions: [
          { question: "According to the Resuscitation Council UK (2021), the correct rate for chest compressions in adult CPR is:", options: ["60–80 per minute", "80–100 per minute", "100–120 per minute", "120–140 per minute"], correctIndex: 2, explanation: "The Resuscitation Council UK 2021 guidelines specify a compression rate of 100–120 per minute for adult CPR, with a depth of 5–6 cm. The ratio of compressions to rescue breaths is 30:2, or compressions only if rescue breaths are not possible." },
          { question: "If an adult is choking and coughing is ineffective, the correct sequence of interventions is:", options: ["Call 999 immediately before attempting any physical intervention", "Abdominal thrusts first, then back blows", "Up to 5 back blows, then up to 5 abdominal thrusts, alternating until effective or person loses consciousness", "Begin CPR immediately"], correctIndex: 2, explanation: "The Resuscitation Council UK recommends alternating 5 back blows with 5 abdominal thrusts for choking in adults. If the person becomes unconscious, call 999 and start CPR. Abdominal thrusts should not be used on pregnant women or infants." },
          { question: "The first link in the Resuscitation Council UK's 'Chain of Survival' is:", options: ["Early defibrillation", "Early CPR", "Early recognition of cardiac arrest and calling for help", "Post-resuscitation care"], correctIndex: 2, explanation: "The Chain of Survival describes four critical actions: (1) Early recognition and call for help, (2) Early CPR, (3) Early defibrillation, (4) Post-resuscitation care. Recognition and calling 999 is the critical first link — CPR and defibrillation cannot help if no one knows it is needed." },
          { question: "You arrive at a service user's home and find them unresponsive. What is your FIRST action?", options: ["Begin chest compressions", "Call their family to inform them", "Ensure the scene is safe, then check for a response by shaking the shoulders and shouting", "Apply the AED pads"], correctIndex: 2, explanation: "Before any intervention, you must ensure the scene is safe (do not put yourself at risk). Then check for a response (shake and shout). Only after confirming unresponsiveness and absent normal breathing should you call 999 and begin CPR. Personal safety is always the first consideration." }
        ]
      }
    ]
  },
  // ─── Standard 13: Health and Safety ─────────────────────────────────
  {
    title: "Care Certificate Standard 13 — Health and Safety",
    description: "Health and Safety at Work Act, risk assessment, COSHH, RIDDOR, fire safety, lone working and your responsibilities in the home care environment.",
    duration: 50,
    lessons: [
      {
        title: "Health and Safety Legislation and Risk Assessment",
        duration: 25,
        content: `## Health and Safety: The Legal Framework

Health and safety law applies to all workplaces — including the homes you visit. Understanding your rights, responsibilities and the legal framework is essential for your safety and the safety of the people you support.

**CQC KLOE:** S4 (Is the environment safe?), W2 (Does the leadership promote a safety culture?).

**Key Legislation:**
- **Health and Safety at Work Act 1974 (HSAWA)** — the primary legislation; sets duties for employers and employees
- **Management of Health and Safety at Work Regulations 1999** — requires employers to assess and manage risks
- **Manual Handling Operations Regulations 1992** — requires assessment and reduction of manual handling risks
- **Control of Substances Hazardous to Health (COSHH) 2002** — management of hazardous substances
- **Reporting of Injuries, Diseases and Dangerous Occurrences Regulations 2013 (RIDDOR)** — mandatory reporting of specified incidents
- **Personal Protective Equipment at Work Regulations 1992** — provision and use of PPE

## Employer Duties (HSAWA 1974 s.2)

Your employer must:
- Provide a safe working environment (as far as is reasonably practicable)
- Provide safe systems of work
- Provide adequate information, instruction, training and supervision
- Provide and maintain safe equipment
- Conduct risk assessments (Management Regs 1999)
- Implement findings from risk assessments

## Employee Duties (HSAWA 1974 s.7)

You must:
- Take reasonable care of your own health and safety AND that of others affected by your actions
- Cooperate with your employer on health and safety matters
- Not interfere with or misuse safety equipment
- Report hazards, accidents, incidents and near-misses
- Use PPE as provided

**Failure to comply with employee duties is a criminal offence under HSAWA s.7.**

## Risk Assessment

A risk assessment is a systematic examination of a task or environment to identify hazards and implement controls to reduce risk. The 5-step process (HSE):

1. **Identify hazards** — what could cause harm?
2. **Identify who is at risk** — you, the service user, family members
3. **Evaluate risks and existing controls** — how likely is harm, how severe?
4. **Record findings and implement controls** — document and act
5. **Review** — when circumstances change

In home care, risk assessments should cover:
- Moving and handling
- Environment (trip hazards, stairs, temperature)
- Infection risk
- Animals in the home
- Challenging behaviour
- Lone working

## Manual Handling

The Manual Handling Operations Regulations 1992 require employers to:
- Avoid manual handling operations that present a risk of injury, where reasonably practicable
- Assess the risk where manual handling cannot be avoided
- Reduce the risk to the lowest reasonably practicable level

**You must NEVER manually lift a person from the floor or attempt to lift them in a way that has not been risk-assessed and trained.** Use equipment (hoists, slide sheets, stand aids) as specified in the individual's moving and handling plan.

**The TILE framework for manual handling assessment:**
- **T**ask — what is being done?
- **I**ndividual — who is doing it? Any limitations?
- **L**oad — what is the weight/nature of what is being moved?
- **E**nvironment — is the space adequate?

## COSHH 2002

Substances you may encounter in home care that are covered by COSHH:
- Cleaning products and disinfectants
- Bodily fluids (blood-borne virus risk)
- Prescribed medications
- Chemical agents in the environment (e.g. bleach)

**Your employer must:**
- Identify hazardous substances
- Assess the risk
- Prevent or control exposure (e.g., provide gloves, aprons)
- Ensure you are trained in safe handling and storage

## RIDDOR 2013 — Mandatory Reporting

RIDDOR requires employers to report the following to the Health and Safety Executive (HSE):
- Deaths (in a work-related incident)
- Specified injuries (e.g. fractures excluding fingers/toes, amputations, loss of sight, serious burns)
- Over-7-day incapacitation injuries
- Dangerous occurrences (near-misses with potential for serious harm)
- Occupational diseases

**Your role:** report all accidents, incidents and near-misses to your manager immediately. Your employer is responsible for submitting RIDDOR notifications.

## Lone Working

Home care workers are lone workers. Lone working increases vulnerability. Your employer must manage this risk through:
- Lone working policies
- Check-in procedures (reporting arrival and departure from visits)
- Personal safety monitoring systems (e.g. GPS, emergency alarm apps)
- Contact arrangements for non-response
- Risk assessment of visits with identified risk factors

**Your responsibilities as a lone worker:**
- Follow check-in procedures at every visit
- Do not take risks — if you feel unsafe, leave and contact your manager
- Do not enter a property if you have concerns about your safety
- Carry an emergency contact number at all times

## Fire Safety

All visits should include awareness of fire safety in the service user's home:
- Know the escape route from each property you visit
- Check for working smoke alarms (report concerns to your manager)
- Ensure fire exits are not blocked
- Know what to do if a fire breaks out: **RACE** — Remove (people from immediate danger), Alert (raise the alarm/call 999), Contain (close doors to slow spread), Evacuate or Extinguish only if safe`,
        workbook: `## Learner Workbook — Health and Safety

**Standard:** Care Certificate Standard 13

### Activity 1 — Legislation

**1.1** Name the Act that places primary health and safety duties on both employers and employees.

__________________________________________

**1.2** List THREE duties you have as an employee under section 7 of the Health and Safety at Work Act 1974.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 2 — Risk Assessment

**2.1** List the FIVE steps in the HSE risk assessment process.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

### Activity 3 — Manual Handling

**3.1** What does TILE stand for in the context of manual handling assessment?

T — __________ I — __________ L — __________ E — __________

**3.2** A service user has fallen and is on the floor. They are conscious and uninjured. What should you do?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Are there any hazards in the homes you visit that you have not yet reported? What steps will you take?

__________________________________________
__________________________________________`,
        questions: [
          { question: "Section 7 of the Health and Safety at Work Act 1974 places which duties on employees?", options: ["Only to wear PPE when instructed", "To take reasonable care of their own health and safety and that of others, and to cooperate with their employer", "Only to attend mandatory training", "To carry out risk assessments for each visit"], correctIndex: 1, explanation: "HSAWA s.7 places duties on employees to: take reasonable care of their own health and safety AND that of others affected by their acts or omissions, and to cooperate with the employer on health and safety matters. Breach of this duty is a criminal offence." },
          { question: "RIDDOR 2013 requires employers to report which events to the HSE?", options: ["Every minor slip, trip or fall", "Deaths, specified injuries, over-7-day incapacitation injuries, dangerous occurrences and occupational diseases", "Near-misses only", "Only events that involve service users"], correctIndex: 1, explanation: "RIDDOR (Reporting of Injuries, Diseases and Dangerous Occurrences Regulations 2013) requires employers to report deaths, specified injuries (fractures, amputations, etc.), incapacitation of over 7 days, dangerous occurrences and occupational diseases to the Health and Safety Executive." },
          { question: "The TILE framework is used for assessing:", options: ["Infection control procedures", "Manual handling operations", "Lone working risk", "Fire evacuation procedures"], correctIndex: 1, explanation: "The TILE framework (Task, Individual, Load, Environment) is used by employers and workers to assess the risks associated with manual handling operations, as required by the Manual Handling Operations Regulations 1992." },
          { question: "If you arrive at a service user's home and feel unsafe due to the behaviour of someone in the property, you should:", options: ["Continue your visit and report at the end", "Enter and call your manager from inside the property", "Not enter the property — leave and contact your manager immediately from a safe place", "Wait outside until the person calms down"], correctIndex: 2, explanation: "Your personal safety is paramount. Lone working policies must include clear guidance to not enter a property where you feel unsafe. Leave immediately, contact your manager from a safe location, and document the incident. This is both a health and safety and a safeguarding concern." }
        ]
      }
    ]
  },
  // ─── Standard 14: Handling Information ──────────────────────────────
  {
    title: "Care Certificate Standard 14 — Handling Information",
    description: "Data protection, GDPR, confidentiality, information governance, accurate record keeping and secure information management.",
    duration: 35,
    lessons: [
      {
        title: "Data Protection, GDPR and Secure Information Handling",
        duration: 20,
        content: `## Information Governance in Health and Social Care

The health and social care sector holds some of the most sensitive personal information about individuals. Handling this information incorrectly causes real harm — to individuals' privacy, dignity and safety, and to the trust that underpins care relationships.

**CQC KLOE:** W3 (Is information used effectively to drive improvement?), S2 (Are risks assessed and managed?).

**Legislation:**
- UK General Data Protection Regulation (UK GDPR) — applies post-Brexit; based on EU GDPR
- Data Protection Act 2018 — supplements UK GDPR; the primary domestic data protection legislation
- Freedom of Information Act 2000
- Common law duty of confidentiality
- Health and Social Care (Safety and Quality) Act 2015

## What is Personal Data?

Under UK GDPR, personal data is any information relating to an identifiable living individual. This includes:
- Name, address, date of birth
- NHS number, care record numbers
- Photographs
- IP addresses and device identifiers

**Special category data** (Article 9 UK GDPR) is personal data revealing:
- Health conditions, disabilities, medical history
- Racial or ethnic origin
- Political opinions, religious beliefs
- Trade union membership
- Genetic or biometric data
- Sexual orientation

Special category data requires explicit consent or another specific lawful basis and must be protected to the highest standard.

## Six Data Protection Principles (UK GDPR Article 5)

1. **Lawfulness, fairness and transparency** — data must be processed legally, fairly and openly
2. **Purpose limitation** — data collected for one purpose cannot be repurposed for another
3. **Data minimisation** — collect only what is necessary
4. **Accuracy** — data must be kept accurate and up to date
5. **Storage limitation** — do not retain data longer than necessary
6. **Integrity and confidentiality** — data must be protected against unauthorised access, loss or destruction

## Your Responsibilities Under GDPR

As a care worker you must:

- Access care records only to the extent necessary for your work
- Never share personal information about a service user with unauthorised persons (including family without consent)
- Never take photographs of service users or their homes using personal devices
- Never discuss service users in public spaces
- Report data breaches immediately — your employer must report certain breaches to the Information Commissioner's Office (ICO) within 72 hours
- Use only approved systems and channels for recording and communicating information
- Lock or log out of electronic care systems after use

## Confidentiality and Information Sharing

Confidentiality means that information shared in a care relationship is protected. However, confidentiality is not absolute.

**When confidentiality can be overridden:**
- Safeguarding concern (duty to share overrides confidentiality)
- Court order or legal requirement
- Public health necessity (e.g. notifiable disease)
- The person consents to sharing
- The person lacks capacity and sharing is in their best interests

**The Caldicott Principles** (now 8 principles, updated 2020) guide appropriate information sharing:
1. Justify the purpose for using confidential information
2. Don't use personal confidential data unless absolutely necessary
3. Use the minimum necessary personal confidential data
4. Access on a strict need-to-know basis only
5. Everyone with access must understand their responsibilities
6. Comply with and understand relevant legislation
7. The duty to share information can be as important as the duty to protect
8. Inform and involve individuals about how their information is used

## Accurate Record Keeping (Regulation 17)

Regulation 17 of the Health and Social Care Act 2008 Regulations requires providers to maintain accurate, complete and contemporaneous records.

**Standards for care records:**
- Written at the time or immediately after the visit
- Factual and objective (not subjective opinion)
- Free from jargon or abbreviations that others may not understand
- Legible and signed with full name and role
- Never falsified — this is a criminal offence under the Fraud Act 2006
- Corrections made with single line through the error, initialled and dated

**Retention of records:** social care records must be retained for a minimum of 8 years after the last contact (longer for deceased persons and children). Your organisation's records management policy will specify retention periods.

## Subject Access Requests (SARs)

Under UK GDPR, every individual has the right to access their own personal data. A Subject Access Request (SAR) must be responded to within one calendar month. As a care worker, if a person or their representative requests access to records, direct this to your manager immediately.`,
        workbook: `## Learner Workbook — Handling Information

**Standard:** Care Certificate Standard 14

### Activity 1 — UK GDPR Principles

**1.1** List the SIX data protection principles under UK GDPR Article 5.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________
6. __________________________________________

### Activity 2 — Confidentiality Scenarios

**2.1** Mrs T's adult son calls you on your mobile and asks for a full update on his mother's health. Mrs T has not given consent for this. What do you say?

__________________________________________
__________________________________________

**2.2** When can you lawfully share information without a person's consent? Name THREE circumstances.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 3 — Record Keeping

**3.1** You make an error in a paper care record. How should you correct it?

__________________________________________

**3.2** Why is it important never to falsify a care record?

__________________________________________
__________________________________________`,
        questions: [
          { question: "Under the UK GDPR, special category data (including health data) requires which additional safeguard?", options: ["Standard consent form only", "Explicit consent or another specified lawful basis under Article 9, and enhanced security measures", "Written consent from a family member", "Approval from CQC before processing"], correctIndex: 1, explanation: "Article 9 of the UK GDPR designates health data as special category data, requiring explicit consent or another specified condition (such as a legitimate interest in health and social care under Schedule 1 DPA 2018). It must be afforded the highest level of protection." },
          { question: "A care worker accidentally emails a service user's confidential health information to the wrong recipient. This is:", options: ["Not a concern if the recipient deletes the email", "A personal data breach that must be reported to the manager and potentially to the ICO within 72 hours", "Only reportable if the service user complains", "A minor administrative error with no consequences"], correctIndex: 1, explanation: "Sending personal data to an incorrect recipient is a personal data breach under UK GDPR. The employer must assess the risk to the individual and, where the breach is likely to result in a risk to their rights and freedoms, report to the ICO within 72 hours." },
          { question: "Regulation 17 of the Health and Social Care Act 2008 Regulations requires care providers to:", options: ["Install CCTV in all care settings", "Maintain accurate, complete and contemporaneous records about service users", "Report all safeguarding concerns to CQC", "Conduct annual audits of medication"], correctIndex: 1, explanation: "Regulation 17 (Good governance) includes a specific requirement to maintain accurate, complete and contemporaneous records in relation to service users. Failure to maintain adequate records is grounds for CQC regulatory action." },
          { question: "What is the maximum time a care provider has to respond to a Subject Access Request (SAR) under UK GDPR?", options: ["7 days", "14 days", "One calendar month", "Three months"], correctIndex: 2, explanation: "Under UK GDPR Article 12, a SAR must be responded to within one calendar month of receipt. This can be extended by up to two further months for complex or numerous requests, but the requester must be informed within the first month." }
        ]
      }
    ]
  },
  // ─── Standard 15: Infection Prevention & Control ──────────────────
  {
    title: "Care Certificate Standard 15 — Infection Prevention and Control",
    description: "Chain of infection, standard precautions, hand hygiene, PPE, isolation, waste management and preventing healthcare-associated infections in home care.",
    duration: 50,
    lessons: [
      {
        title: "Infection Prevention and Standard Precautions",
        duration: 25,
        content: `## Why Infection Prevention Matters

Healthcare-associated infections (HCAIs) cause significant harm and are largely preventable. In home care settings, care workers are vectors who can carry pathogens between visits if infection prevention principles are not followed rigorously. The COVID-19 pandemic demonstrated catastrophically what happens when infection control in community settings fails.

**CQC KLOE:** S1 (Safe care — infection prevention and control), S2 (Risks identified and managed).

**Legislation:**
- Health and Social Care Act 2008 — Code of Practice on the Prevention and Control of Infections (DHSC, 2022)
- COSHH Regulations 2002 — biological hazards
- Regulation 12 HSCA 2008 Regs — safe care and treatment
- Health and Safety at Work Act 1974

**NICE Guideline CG139** (Healthcare-associated infections, 2012) and **NICE NG125** (COVID-19 rapid guideline) provide evidence-based recommendations.

## The Chain of Infection

Understanding how infection spreads allows you to break the chain at multiple points.

The chain has SIX links:

1. **Infectious agent** — the pathogen (bacteria, virus, fungus, parasite)
2. **Reservoir** — where the pathogen lives (a person, surface, equipment, food)
3. **Portal of exit** — how the pathogen leaves the reservoir (respiratory droplets, faeces, blood, skin)
4. **Mode of transmission** — how it travels (contact, droplet, airborne, vehicle)
5. **Portal of entry** — how it enters the new host (mouth, nose, broken skin, eyes)
6. **Susceptible host** — a person vulnerable to infection (older adults, immunocompromised, post-surgical)

**Breaking the chain:** Every infection prevention measure targets at least one link. Hand hygiene alone breaks the chain at links 3, 4 and 5.

## Standard Precautions

Standard precautions are a baseline set of infection prevention measures applied to EVERY service user, at every visit, regardless of their known infection status. This is because you cannot know what pathogens a person carries.

**Standard precautions include:**
1. Hand hygiene
2. Personal protective equipment (PPE)
3. Safe handling and disposal of sharps
4. Safe management of linen
5. Safe waste management
6. Decontamination of equipment
7. Management of blood and body fluid spillages
8. Respiratory hygiene / cough etiquette

## Hand Hygiene — The Single Most Effective IPC Measure

The World Health Organisation (WHO) identifies hand hygiene as the most important single measure to prevent the spread of infection. The WHO 'Five Moments' for hand hygiene in healthcare:

1. Before touching a patient/service user
2. Before a clean/aseptic procedure
3. After body fluid exposure risk
4. After touching a patient/service user
5. After touching the patient's surroundings

**WHO 7-step hand-washing technique (minimum 15–30 seconds with soap and water, or 20–30 seconds with alcohol hand gel):**
1. Wet hands, apply soap
2. Palm to palm
3. Right palm over left dorsum and vice versa
4. Palm to palm with fingers interlaced
5. Backs of fingers to opposing palms
6. Rotational rubbing of thumbs
7. Rotational rubbing of clasped fingers of right hand in palm and vice versa

**Soap and water must be used when:**
- Hands are visibly dirty or soiled
- After using the toilet
- Before and after eating
- When Clostridioides difficile (C. diff) is suspected or confirmed — alcohol gel is NOT effective against C. diff spores

**Nails:** must be kept short and clean; no nail varnish, gel nails or false nails (these harbour pathogens and prevent effective hand washing — NICE CG139).

## Personal Protective Equipment (PPE)

PPE is required to protect you and the service user. It must be:
- The correct type for the task
- Correctly sized
- Worn correctly
- Single-use (disposable) where specified
- Disposed of safely after use in the correct waste stream

### Gloves
- Wear for: contact with blood, body fluids, mucous membranes, broken skin, contaminated equipment
- Change between tasks and between service users
- Do NOT wear gloves when not needed — this gives a false sense of security and can spread pathogens

### Aprons
- Wear for: personal care tasks, handling soiled linen, cleaning
- Single-use disposable aprons must be used

### Fluid-resistant surgical masks (FRSMs) and respirators
- Required when: caring for someone with a respiratory infection, procedures generating respiratory droplets, some aerosol-generating procedures
- Follow current NHS guidance for the specific infectious agent

### Eye protection
- Required when: risk of blood or body fluid splashing to eyes

### Donning and Doffing PPE
The ORDER of putting on (donning): Apron → Gloves (mask and eye protection if needed)
The ORDER of removing (doffing): Gloves (peel off from wrist, inside out) → Apron (roll off, do not shake) → Eye protection → Mask
Hand hygiene after each step of doffing.

## Managing Specific Infections

### Clostridioides difficile (C. diff)
- Causes severe diarrhoea; highly transmissible via spore-forming bacteria
- Spread by faecal-oral route via contaminated surfaces
- Control: soap and water (not gel), thorough environment cleaning with chlorine-based disinfectant, dedicated equipment, gloves and apron for all personal care

### MRSA (Meticillin-Resistant Staphylococcus aureus)
- Carried asymptomatically on skin; causes wound and bloodstream infections
- Control: standard precautions; wound care as per care plan; hand hygiene

### Influenza
- Respiratory virus; spread by droplets and contact
- Care workers must receive annual flu vaccination (strongly recommended by NHS)
- Mask, apron, gloves for close contact with infected person

### Norovirus (vomiting bug)
- Highly contagious; incubation 12–48 hours; spreads by faecal-oral route and vomiting
- Control: thorough cleaning with bleach solution; exclude symptomatic care workers for 48 hours after last symptoms

## Waste Management

Correct waste segregation protects care workers, families and the environment:
- **Yellow bags/sharps bins** — infectious clinical waste (soiled dressings, used PPE, sharps)
- **Tiger stripe bags** — offensive/hygiene waste (incontinence pads, non-infectious PPE)
- **Black bags** — domestic waste
- Sharps must be placed in a rigid sharps container immediately after use — never re-sheathed`,
        workbook: `## Learner Workbook — Infection Prevention and Control

**Standard:** Care Certificate Standard 15

### Activity 1 — Chain of Infection

**1.1** List the SIX links in the chain of infection.

1. __________ 2. __________
3. __________ 4. __________
5. __________ 6. __________

**1.2** Give ONE practical example of how you break the chain of infection during a home care visit.

__________________________________________
__________________________________________

### Activity 2 — Hand Hygiene

**2.1** When should soap and water be used instead of alcohol hand gel?

__________________________________________
__________________________________________

**2.2** Name TWO of the WHO 'Five Moments' for hand hygiene.

1. __________________________________________
2. __________________________________________

### Activity 3 — PPE

**3.1** Write the correct ORDER for donning (putting on) PPE.

1. __________ 2. __________ (3. __________ if needed)

**3.2** Write the correct ORDER for doffing (removing) PPE.

1. __________ 2. __________ 3. __________ 4. __________

### Activity 4 — Waste Management

**4.1** Which colour bag should be used for used incontinence pads that are not infected?

__________________________________________

### Reflection

Is there an infection control practice in your work that you could improve? What is it and what will you change?

__________________________________________
__________________________________________`,
        questions: [
          { question: "Alcohol hand gel is NOT effective against which infection and therefore soap and water must be used?", options: ["MRSA", "Influenza", "Clostridioides difficile (C. diff)", "COVID-19"], correctIndex: 2, explanation: "C. diff produces spores that are resistant to alcohol hand gel. Soap and water (mechanical action) is required to remove spores effectively. This is a critical point in managing C. diff outbreaks in community settings." },
          { question: "Standard precautions in infection control apply:", options: ["Only to service users with a known infection", "Only when handling blood and body fluids", "To every service user at every visit, regardless of known infection status", "Only when wearing full PPE"], correctIndex: 2, explanation: "Standard precautions are a baseline set of measures applied universally because you cannot know what pathogens a person may carry. Applying them only to known infection cases leaves significant gaps in protection." },
          { question: "The WHO 'Five Moments for Hand Hygiene' include which of the following?", options: ["Before and after every phone call", "Before touching a service user, before a clean procedure, after body fluid exposure risk, after touching a service user, and after touching the service user's surroundings", "Only before and after personal care tasks", "Only when hands are visibly dirty"], correctIndex: 1, explanation: "The WHO Five Moments identify the critical points where hand hygiene prevents the spread of infection in care settings. They cover not just direct patient contact but also contact with the environment, which can harbour pathogens." },
          { question: "Used incontinence pads that are not clinically infected should be disposed of in which type of bag?", options: ["Black domestic waste bag", "Yellow clinical waste bag", "Tiger stripe (offensive/hygiene waste) bag", "Clear bag for recycling"], correctIndex: 2, explanation: "Tiger stripe (orange/yellow striped) bags are used for offensive/hygiene waste — incontinence pads, non-infected PPE, and similar materials that are not infectious clinical waste but are inappropriate for domestic bins. Yellow bags are reserved for infectious clinical waste." }
        ]
      }
    ]
  }
];

// ═══════════════════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════════════════

async function main() {
  console.log("Starting Care Certificate seed and lesson content update...\n");

  // ── 1. Update existing lessons with CQC-depth content ──────────────────
  console.log("Updating existing lessons with CQC KLOE-standard content...");
  await updateLesson(1, lesson1Content, lesson1Workbook, lesson1Questions);
  console.log("  ✓ Lesson 1: Introduction to Dementia");
  await updateLesson(2, lesson2Content, lesson2Workbook, lesson2Questions);
  console.log("  ✓ Lesson 2: Communication Strategies");
  await updateLesson(6, lesson6Content, lesson6Workbook, lesson6Questions);
  console.log("  ✓ Lesson 6: Understanding End of Life Care");

  // ── 2. Insert Care Certificate standards ───────────────────────────────
  console.log("\nInserting Care Certificate standard courses...");
  for (const std of careCertStandards) {
    const courseId = await upsertCourse(
      std.title,
      std.description,
      "Care Certificate",
      std.duration,
    );
    console.log(`  Course: ${std.title} (id ${courseId})`);
    for (let i = 0; i < std.lessons.length; i++) {
      const lesson = std.lessons[i];
      await upsertLesson(
        courseId,
        i + 1,
        lesson.title,
        lesson.content,
        lesson.workbook,
        lesson.questions,
        lesson.duration,
      );
      console.log(`    ✓ Lesson ${i + 1}: ${lesson.title}`);
    }
  }

  await pool.end();
  console.log("\n✅ Done! Care Certificate courses added and existing lessons updated.");
}

main().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});

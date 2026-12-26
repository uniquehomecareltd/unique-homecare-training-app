import pg from "pg";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function updateLesson(id: number, content: string, workbook: string, questions: object[]) {
  await pool.query(
    `UPDATE lessons SET content = $1, workbook = $2, lesson_questions = $3 WHERE id = $4`,
    [content, workbook, JSON.stringify(questions), id],
  );
}

async function upsertCourse(title: string, description: string, category: string, duration: number): Promise<number> {
  const res = await pool.query(
    `INSERT INTO courses (title, description, category, status, duration_minutes)
     VALUES ($1, $2, $3, 'published', $4)
     ON CONFLICT DO NOTHING RETURNING id`,
    [title, description, category, duration],
  );
  if (res.rows.length) return res.rows[0].id;
  const existing = await pool.query(`SELECT id FROM courses WHERE title = $1`, [title]);
  return existing.rows[0].id;
}

async function upsertLesson(courseId: number, order: number, title: string, content: string, workbook: string, questions: object[], duration: number) {
  await pool.query(
    `INSERT INTO lessons (course_id, order_index, title, content, content_type, duration_minutes, workbook, lesson_questions)
     VALUES ($1,$2,$3,$4,'text',$5,$6,$7)
     ON CONFLICT DO NOTHING`,
    [courseId, order, title, content, duration, workbook, JSON.stringify(questions)],
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// DEMENTIA LESSONS 3–5
// ═══════════════════════════════════════════════════════════════════════════

const l3content = `## Responsive Behaviours in Dementia: Understanding and Supporting the Person

The term 'challenging behaviour' is now widely recognised as unhelpful and stigmatising. The preferred language is **responsive behaviour** — a behaviour is a *response* to an unmet need, environmental trigger, pain, fear, or communication difficulty. This reframe is fundamental to safe, compassionate dementia care.

**CQC KLOE:** C1 (Treated with kindness), S3 (Protected from harm), R2 (Needs responded to promptly).

**Legislation and Guidance:**
- Care Act 2014 s.1 — well-being principle includes emotional and psychological well-being
- Mental Capacity Act 2005 — restrictions must be lawful and proportionate
- NICE Guideline NG97 — Dementia: assessment, management and support (2018)
- Deprivation of Liberty Safeguards (DoLS) — any restriction of liberty must be authorised

## Common Responsive Behaviours and Their Causes

### Agitation and Restlessness
Possible causes: pain, constipation, urinary tract infection (UTI), medication side effects, sensory overload, boredom, unmet social need, fear, confusion.

**Assessment:** Use the Abbey Pain Scale or PAINAD (Pain Assessment in Advanced Dementia) tool to rule out pain before attributing behaviour to dementia alone. UTIs are a common and frequently missed cause of acute agitation in older adults.

**Response:**
- Conduct a physical assessment — check for pain, infection, constipation, urinary retention
- Review medication with the GP or district nurse
- Reduce environmental stimulation (noise, lighting)
- Offer a meaningful activity, familiar music, or gentle exercise
- Validate feelings rather than correcting or redirecting abruptly

### Wandering and Exit-Seeking
Exit-seeking behaviours (the person repeatedly tries to leave) may reflect: a need for exercise or fresh air, confusion about where they are, or a desire to return to a previous home or routine (especially in Alzheimer's disease where the person may believe they are in an earlier time period).

**Response:**
- Do not physically restrain — this is likely unlawful without DoLS authorisation
- Redirect using the person's past interests or routines (offer a familiar object, engage in reminiscence)
- Ensure the environment is safe (remove trip hazards; alert family/care coordinator if significant risk)
- Document frequency and triggers in the care record

### Repetition
Repeatedly asking the same question or performing the same action is caused by short-term memory impairment. The person is not doing this deliberately.

**Response:** Answer calmly each time. Consider whether there is an emotional need (seeking reassurance, connection, safety) beneath the surface question.

### Resistance to Personal Care
Personal care tasks (bathing, dressing) are among the most frequent triggers for distress in dementia. Reasons include: not recognising the care worker, feeling exposed and vulnerable, pain, the task being rushed, past trauma, or sensory sensitivity.

**Response:**
- Approach calmly from the front; introduce yourself each time
- Explain every step before doing it
- Offer choices — timing, clothing, type of bathing
- Never force — if the person is significantly distressed, stop, wait and try later
- Document patterns and share with the team

### Vocalisations (Calling Out)
Repetitive calling, shouting or vocalising is distressing for families and staff but is often a response to pain, fear, loneliness, sensory deprivation, or overstimulation.

**Response:** Assess for unmet need. Do not use noise as a reason for administering sedating medication — this requires clinical assessment and authorisation.

## The ABC Approach to Behaviour Analysis

The ABC chart is a validated tool for identifying the causes of responsive behaviours:

- **A — Antecedent:** What happened just before the behaviour? (environment, interaction, time of day)
- **B — Behaviour:** Describe the behaviour objectively (what, how long, how often)
- **C — Consequence:** What happened after? What was the response? Did it help or escalate?

ABC charts enable patterns to be identified and care plans to be personalised. **Record ABC observations in the care record and share with the team.**

## STOPP Approach

A practical clinical framework for managing responsive behaviours:
- **S**top — pause before reacting
- **T**hink — what might this behaviour be communicating?
- **O**bserve — what triggered it? What does the person's body language tell you?
- **P**lan — what is the most helpful response?
- **P**roceed — act calmly and document the outcome

## Psychotropic Medication: A Safeguarding Issue

Antipsychotic medication is frequently overprescribed for responsive behaviours in dementia. NHS England estimates that 180,000 people with dementia in the UK are prescribed antipsychotics unnecessarily. These drugs:
- Are dangerous in Lewy Body dementia (risk of life-threatening adverse reactions)
- Increase the risk of stroke and accelerate cognitive decline
- Are associated with increased mortality in older adults

CQC monitors antipsychotic prescribing as a quality indicator. **If you observe that a person has been started on a new antipsychotic, or appears heavily sedated, report your concerns to your manager.**

## Environmental Considerations

The physical environment significantly affects responsive behaviours:
- **Lighting:** poor lighting increases confusion; natural light supports circadian rhythms
- **Noise:** background noise (TV at high volume) is disorienting — use purposeful, familiar music instead
- **Signage:** clear signage for toilets and familiar rooms reduces disorientation
- **Safety:** remove sharp objects, medications, and other hazards accessible to someone with impaired judgement
- **Temperature:** people with dementia may not be able to report being cold or hot — monitor the environment`;

const l3workbook = `## Learner Workbook — Managing Responsive Behaviours

**Standard:** Care Certificate Standard 9 | CQC KLOE: C1, S3, R2

### Activity 1 — Reframing Behaviour

**1.1** Why is the term 'responsive behaviour' more helpful than 'challenging behaviour' when working with people who have dementia?

__________________________________________
__________________________________________
__________________________________________

### Activity 2 — ABC Chart Practice

**2.1** Complete the following ABC chart for this scenario: *Mr G becomes very distressed and shouts during personal care each morning. He settles when care is stopped and offered later.*

A — Antecedent (what happened before): __________________________________________
B — Behaviour (describe objectively): __________________________________________
C — Consequence (what happened after): __________________________________________

**2.2** Based on your ABC analysis, what might be causing Mr G's distress?

__________________________________________
__________________________________________

### Activity 3 — Pain Assessment

**3.1** Name ONE validated tool used to assess pain in a person with dementia who cannot communicate verbally.

__________________________________________

**3.2** Why is a UTI often overlooked as a cause of agitation in someone with dementia?

__________________________________________
__________________________________________

### Reflection

Describe a responsive behaviour you have encountered. Using the STOPP approach, how could you manage it differently?

__________________________________________
__________________________________________`;

const l3questions = [
  { question: "The preferred term for behaviours previously called 'challenging' in dementia care is:", options: ["Difficult behaviour", "Disruptive episodes", "Responsive behaviour — a response to an unmet need or trigger", "Psychiatric symptom"], correctIndex: 2, explanation: "Responsive behaviour acknowledges that the behaviour is a form of communication. The person is responding to something — pain, fear, unmet need, environmental trigger. This framing avoids stigmatisation and directs care workers towards identifying and addressing the underlying cause." },
  { question: "A person with dementia becomes agitated every afternoon. The first clinical cause to investigate is:", options: ["Behavioural disturbance requiring antipsychotic medication", "Boredom requiring more activities", "A physical cause such as pain, urinary tract infection, constipation, or medication side effect", "The person being deliberately difficult"], correctIndex: 2, explanation: "Physical causes — particularly UTIs, pain, constipation, and medication side effects — are common causes of acute behavioural change in dementia and must be excluded before attributing behaviour to psychological or environmental causes. This requires clinical assessment." },
  { question: "ABC charting in dementia care records:", options: ["A person's Ability, Behaviour and Capacity", "The Antecedent (trigger), Behaviour (what happened), and Consequence (response and outcome)", "Age, Background and Condition", "Assessment, Behaviour management and Care plan"], correctIndex: 1, explanation: "ABC (Antecedent, Behaviour, Consequence) charting is a validated method for systematically recording and analysing responsive behaviours. It helps identify patterns and triggers, enabling personalised and effective care plan modifications." },
  { question: "Antipsychotic medication prescribed for responsive behaviours in dementia is a CQC concern because:", options: ["It is too expensive for care providers", "It is frequently overprescribed and associated with serious harm including stroke, accelerated cognitive decline, and increased mortality", "It requires a hospital admission to prescribe", "It is banned in the UK"], correctIndex: 1, explanation: "NHS England and NICE acknowledge that antipsychotics have been overprescribed for dementia. They carry significant risks including stroke, sedation, falls, aspiration pneumonia, and are particularly dangerous in Lewy Body dementia. CQC monitors antipsychotic prescribing as a quality and safety indicator." }
];

const l4content = `## Supporting Daily Living with Dementia: An Enablement Approach

Supporting activities of daily living (ADLs) for someone with dementia requires a careful balance of enabling independence, managing risk, and maintaining dignity. The CQC's expectation — and the Care Act 2014's requirement — is that support promotes the person's well-being and capabilities, not just meets their physical needs.

**CQC KLOE:** R1 (Person-centred), C3 (People involved in their care), E4 (How are people supported to live healthier lives?).

**Legislation:**
- Care Act 2014 — s.1 well-being principle; enablement and reablement
- Mental Capacity Act 2005 — supported decision-making in daily choices
- Human Rights Act 1998 — Article 8 (private and family life)
- Equality Act 2010 — reasonable adjustments for disability

## Activities of Daily Living (ADLs)

ADLs are grouped into:

**Basic/Personal ADLs (PADLs):**
- Personal hygiene (washing, bathing, oral care)
- Dressing and grooming
- Continence care and toileting
- Eating and drinking
- Mobility and transfers

**Instrumental ADLs (IADLs):**
- Meal preparation
- Medication management
- Managing finances
- Shopping
- Using the telephone
- Domestic tasks

As dementia progresses, support needs in both categories will increase. However, ability fluctuates — good days and poor days are normal. Always assess on the day, at the moment, not based on past performance.

## The Enablement Approach (Reablement)

The Care Act 2014 promotes a reablement approach — supporting people to do as much as possible for themselves, maintaining and rebuilding skills. This is not about efficiency for the care worker; it is about the person's well-being, identity and dignity.

**Practical enablement in daily living:**
- Lay out clothing in order — let the person dress themselves with minimal prompting
- Hand over objects and let the person complete the task (e.g. give the flannel — let them wash their face)
- Break tasks into small steps and offer one instruction at a time
- Use verbal prompting before physical guidance
- Never rush — the time taken for a person to do something independently is time well spent
- Celebrate ability: "You did brilliantly putting your shoes on"

## Continence Care

Continence problems are common in dementia and can be a source of profound embarrassment and distress. They may be caused by: not recognising the need to go, forgetting where the toilet is, being unable to manage clothing in time, or a medical condition (UTI, overactive bladder, constipation causing overflow incontinence).

**Person-centred continence care:**
- Establish the person's usual toilet routine and prompt regularly (e.g. every 2–3 hours)
- Ensure the path to the toilet is clear and labelled
- Choose clothing that is easy to remove (elastic waistbands)
- Respond immediately to requests — do not make the person wait
- Treat all continence care with complete dignity — never show frustration
- Document continence patterns and report changes promptly (sudden incontinence may indicate a UTI)

## Oral Health

Oral health is frequently neglected in care settings and is a significant quality indicator for CQC. Poor oral health causes pain (which drives responsive behaviours), infection, and difficulty eating.

**NICE Guidelines on oral health (NG48):** Oral health must be assessed on admission/commencement of care and included in the care plan. Brushing teeth/dentures twice daily is a minimum standard.

**Your role:**
- Brush teeth or dentures twice daily using fluoride toothpaste
- Inspect the mouth for sores, ulcers, broken teeth, or signs of oral thrush
- Ensure dentures fit correctly and are cleaned and stored properly at night
- Report any oral health concerns to your manager and the GP/district nurse

## Supporting Meaningful Activity

NICE NG97 recommends that people with dementia are offered activities and opportunities for social interaction to maintain well-being and reduce responsive behaviours. Meaningful activity is activity that has purpose and value for the individual.

**Types of meaningful activity:**
- Life history-based activities (music from the person's era, looking at photographs, craft based on past skills)
- Sensory activities (aromatherapy, tactile objects)
- Physical activity (gentle walking, chair exercises)
- Social interaction (visits from family, community groups)
- Domestic tasks (folding laundry, gardening — as appropriate)

**Your role:** know the person's interests from their care plan and life history profile. Incorporate brief, purposeful activities into your visit rather than waiting for a specific 'activity session'.

## Technology in Dementia Support

Assistive technology can significantly support independence and safety:
- Medication dispensers with alarms
- GPS tracking devices (with consent under MCA)
- Fall detection sensors
- Video calls for family connection
- Smart home devices (voice-activated lighting, reminders)

**Consent and capacity:** the use of monitoring or tracking technology must be assessed against the MCA 2005. If the person lacks capacity, any monitoring must be in their best interests and the least restrictive option. Document this decision.

## Working with Families

Family members are a vital part of the care team for people with dementia. They know the person, their history, and their preferences better than anyone. At the same time, family dynamics can be complex.

**Your role with families:**
- Communicate clearly and regularly about the person's day
- Listen to family concerns and pass them to your manager
- Agree consistent approaches (e.g. if the person resists bathing — agree a shared strategy)
- Respect family boundaries — they are not your supervisors but they are partners
- Support family carers to access respite and carer support services

## Documentation

For each visit, record:
- Level of assistance provided with each ADL
- The person's mood and engagement
- Food and fluid intake
- Continence (if applicable)
- Any falls, incidents or concerning observations
- Changes from the person's usual presentation`;

const l4workbook = `## Learner Workbook — Supporting Daily Living with Dementia

**Standard:** Care Certificate Standard 9 | CQC KLOE: R1, C3, E4

### Activity 1 — Enablement

**1.1** Mrs A used to dress herself but has started waiting for staff to dress her. Describe an enablement approach you would use to encourage her to maintain as much independence as possible.

__________________________________________
__________________________________________
__________________________________________

### Activity 2 — Continence Care

**2.1** Mr T frequently has urinary accidents on the way to the toilet. List TWO practical changes you could make to reduce this.

1. __________________________________________
2. __________________________________________

### Activity 3 — Meaningful Activity

**3.1** From a person's life history profile, you know they were a keen gardener and loved 1960s music. Suggest ONE meaningful activity you could incorporate into a care visit.

__________________________________________
__________________________________________

### Activity 4 — Oral Health

**4.1** When inspecting a person's mouth during oral care, list TWO things you would look for and report.

1. __________________________________________
2. __________________________________________

### Reflection

Think about the level of independence you currently promote when supporting someone with personal care. Is there more you could do to enable the person rather than doing tasks for them?

__________________________________________
__________________________________________`;

const l4questions = [
  { question: "The Care Act 2014's 'reablement' approach to care means:", options: ["Providing full assistance with all ADLs to prevent any strain on the person", "Supporting people to maintain and rebuild their own skills and independence, doing as much as possible for themselves", "Restricting activities to prevent falls and accidents", "Using the most efficient method to complete care tasks quickly"], correctIndex: 1, explanation: "Reablement, promoted under the Care Act 2014, focuses on enabling the person to do as much as possible for themselves rather than doing tasks for them. Evidence shows this improves well-being, maintains skills longer, and reduces dependence." },
  { question: "NICE guideline NG48 requires that oral health is:", options: ["Assessed by a dentist every 6 months", "Assessed on commencement of care and included in the care plan, with teeth/dentures brushed twice daily", "Only attended to when the person requests it", "Managed exclusively by community nursing"], correctIndex: 1, explanation: "NICE NG48 (Oral health for adults in care homes — applicable to home care too) requires oral health assessment at commencement of care, inclusion in the care plan, and twice-daily brushing as a minimum. Poor oral health is linked to pain, infection, malnutrition and behavioural changes." },
  { question: "Under the Mental Capacity Act 2005, using GPS tracking technology with a person with dementia who cannot consent requires:", options: ["No special consideration — it is standard safety practice", "A best interests assessment demonstrating it is the least restrictive option, documented in the care plan", "Approval from the CQC", "The family's written consent only"], correctIndex: 1, explanation: "Monitoring technology that tracks someone's location constitutes a restriction of liberty. Under the MCA 2005, this must be justified through a best interests assessment, be proportionate to the risk, and be the least restrictive option. It requires documented decision-making, not just family agreement." },
  { question: "Sudden onset of urinary incontinence in a person who was previously continent is most likely to indicate:", options: ["Normal progression of dementia and no action needed", "The person needs to be catheterised", "A possible urinary tract infection or other medical cause requiring prompt reporting and assessment", "The person is not being taken to the toilet often enough"], correctIndex: 2, explanation: "A sudden change in continence status should always prompt a clinical assessment — UTI, constipation causing overflow incontinence, medication effects, or prostate issues in men are all treatable causes. This must be documented and reported promptly." }
];

const l5content = `## Dementia Care: Assessment, Integration and Application

This lesson consolidates your learning across the Dementia and Alzheimer Care course and helps you apply CQC KLOE principles to practice. For a registered care service supporting people with dementia, CQC inspectors will assess whether care is safe, effective, caring, responsive and well-led.

**CQC Five Key Questions Applied to Dementia Care:**

### Is the service Safe?
- Are people protected from abuse, restraint and inappropriate medication?
- Are falls risks assessed and managed?
- Is dementia-related wandering risk managed safely and proportionately?
- Are safe medication practices in place?
- Is infection control maintained?

**Your role:** report all incidents, near-misses and safeguarding concerns immediately. Know the location of the DNACPR and advance care plan for each person you support.

### Is the service Effective?
- Do staff have the knowledge and skills to support people with dementia?
- Are evidence-based approaches used (person-centred care, life history, cognitive stimulation)?
- Are nutritional and hydration needs met?
- Is the person's health monitored and changes acted upon?

**Your role:** maintain your mandatory training. Complete reflective practice and supervision. Use life history information actively in every interaction.

### Is the service Caring?
- Are people treated with dignity and respect?
- Are their views and preferences sought and respected?
- Are families kept informed and included?

**Your role:** use person-first language. Knock before entering. Never discuss the person in front of them as though they are not there.

### Is the service Responsive?
- Are care plans up to date and reflect the person's current needs?
- Are responsive behaviours understood and responded to appropriately?
- Are complaints and concerns taken seriously?

**Your role:** report any change in a person's condition, abilities or behaviour promptly. Note what works and what doesn't and share this with the team.

### Is the service Well-led?
- Is there a culture of openness, learning from incidents, and continuous improvement?
- Are staff supported, supervised and developed?

**Your role:** engage with supervision. Raise concerns through appropriate channels. Contribute to incident reviews.

## Key Legislation Summary for Dementia Care

| Legislation | Key Relevance |
|---|---|
| Care Act 2014 | Well-being principle; safeguarding duties |
| Mental Capacity Act 2005 | Presumption of capacity; best interests; advance decisions |
| Equality Act 2010 | Dementia as a disability; reasonable adjustments |
| Human Rights Act 1998 | Article 8 (privacy); Article 5 (liberty) |
| HSCA 2008 Regulations | Regulation 9 (person-centred); Regulation 10 (dignity); Regulation 12 (safe care) |
| NICE NG97 | Evidence-based guidance on dementia care |

## Person-Centred Planning Tools

- **This Is Me** (Alzheimer's Society) — personal profile document
- **Life History Profile** — captures the person's past to inform current care
- **Communication Passport** — how the person communicates, what works
- **Advance Care Plan** — future wishes while the person has capacity
- **Behaviour Support Plan** — responsive behaviour management strategies

## Reflective Practice for Dementia Care Workers

Working with people with dementia can be emotionally demanding. You may witness distress, grief, physical deterioration and death. This requires emotional resilience and support.

**Self-care:**
- Use clinical supervision to debrief after difficult interactions
- Maintain clear professional boundaries
- Recognise signs of compassion fatigue (emotional exhaustion, detachment, reduced empathy)
- Seek support from your manager, EAP (Employee Assistance Programme), or occupational health if needed

**Secondary traumatic stress** affects care workers who are exposed to the suffering of others. It is not a weakness — it is a recognised occupational hazard. Raising it is professional, not a failure.`;

const l5workbook = `## Learner Workbook — Dementia Care: Assessment and Integration

**Standard:** Care Certificate Standard 9 | CQC Five Key Questions

### Activity 1 — CQC Self-Assessment

For each CQC key question, identify ONE thing you currently do well and ONE area for improvement in your dementia care practice.

**Safe:** I do well: __________ I could improve: __________
**Effective:** I do well: __________ I could improve: __________
**Caring:** I do well: __________ I could improve: __________
**Responsive:** I do well: __________ I could improve: __________
**Well-led:** I do well: __________ I could improve: __________

### Activity 2 — Legislation in Practice

**2.1** You are visiting a person with moderate Alzheimer's who has a DNACPR in place. You arrive and find them collapsed on the floor, unresponsive. What do you do?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Person-Centred Planning

**3.1** Name TWO person-centred planning tools used in dementia care and describe what each one captures.

Tool 1: __________ Purpose: __________________________________________
Tool 2: __________ Purpose: __________________________________________

### Reflection

Write a personal action plan for one aspect of your dementia care practice you would like to improve over the next 3 months.

Area to improve: __________________________________________
Steps I will take: __________________________________________
Who can support me: __________________________________________`;

const l5questions = [
  { question: "Under the CQC's 'Effective' key question, inspectors will specifically look at whether:", options: ["The building meets fire safety standards", "Staff have the knowledge, skills and training to support people's needs effectively, using evidence-based approaches", "The service is financially viable", "Care plans are stored securely"], correctIndex: 1, explanation: "The CQC's 'Effective' key question (KLOE E2) specifically examines whether staff have the right skills, training, knowledge and experience to deliver safe and effective care. For dementia care this includes person-centred approaches, communication skills and understanding of the condition." },
  { question: "A person with dementia has a valid Advance Decision to Refuse Treatment (ADRT) in place refusing CPR. You arrive at your visit to find them collapsed and unresponsive. You should:", options: ["Immediately commence CPR", "Call 999, inform them of the ADRT, do not start CPR, and contact your manager", "Wait until a family member arrives to decide", "Follow the ADRT and do nothing until the GP attends"], correctIndex: 1, explanation: "A valid ADRT is legally binding under MCA 2005 s.24-26. Call 999 immediately (inform them of the ADRT so they can respond appropriately), contact your manager, and do not start CPR. Ensure the ADRT document is visible for the emergency services." },
  { question: "Compassion fatigue in care workers is best described as:", options: ["A lack of professional commitment", "Emotional exhaustion and reduced empathy resulting from sustained exposure to the suffering of others — a recognised occupational hazard", "Poor performance requiring disciplinary action", "A sign that the person is not suited to care work"], correctIndex: 1, explanation: "Compassion fatigue is a well-documented occupational health condition affecting people in caring professions. It is not a personal failing. Recognition, clinical supervision, peer support and access to occupational health are the appropriate responses." },
  { question: "The 'This Is Me' document, developed by the Alzheimer's Society, is primarily used to:", options: ["Record medication administration", "Capture the person's life history, preferences, communication needs and personality to inform person-centred care", "Document safeguarding concerns", "Track ADL independence levels"], correctIndex: 1, explanation: "'This Is Me' is a personal profile document that captures who the person is beyond their diagnosis — their history, important relationships, preferences, communication styles and what matters to them. It is used across care settings to ensure consistent, personalised dementia care." }
];

// ─── End of Life Lessons 7–10 ─────────────────────────────────────────────

const l7content = `## Comfort and Palliative Care in the Home Setting

Palliative care is active, holistic care provided to individuals with a serious progressive illness. In home care, most palliative care takes place in the person's own home — which research consistently shows is where most people prefer to die. Providing high-quality comfort care requires clinical knowledge, emotional intelligence and meticulous attention to detail.

**CQC KLOE:** S1 (Safe care), E1 (Needs assessment), C1 (Compassionate care), R1 (Responsive).

**Key Frameworks:**
- NICE Guideline NG31 — Care of dying adults in the last days of life (2015)
- NICE Guideline NG142 — End of life care for infants, children and young people
- Ambitions for Palliative and End of Life Care (2021) — national framework
- Leadership Alliance for the Care of Dying People — One Chance to Get it Right (2014)

## Symptom Assessment and Management

In the last days of life, the focus shifts entirely from treatment to symptom management and comfort. Five priority symptoms require proactive management:

### 1. Pain
Pain at end of life may be: physical (e.g. cancer metastases, arthritis, pressure ulcers), psychological (anxiety manifesting as physical symptoms), or total pain (physical, emotional, social and spiritual).

**Assessment:** Use numeric rating scales for communicative patients. Use the Abbey Pain Scale or PAINAD for non-verbal patients. Observe for:
- Facial grimacing or furrowing
- Protective body posturing
- Restlessness or guarding
- Vocalisation (moaning, groaning)
- Changes in vital signs (if monitored)

**Management:**
- Administer prescribed analgesia as per the Medication Administration Record (MAR) — including breakthrough medication
- Reposition carefully every 2 hours (or more frequently if comfort allows)
- Ensure the mouth is kept moist
- Report uncontrolled pain immediately to the district nurse or palliative care team

**WHO Analgesic Ladder:** Pain management follows a step-wise approach — non-opioid analgesia → mild opioids → strong opioids. At end of life, strong opioids (morphine, diamorphine) are often necessary. Administration may transition from oral to a syringe driver (subcutaneous continuous infusion).

### 2. Breathlessness (Dyspnoea)
Breathlessness is one of the most distressing symptoms at end of life. It generates significant anxiety, which worsens the perception of breathlessness.

**Non-pharmacological measures:**
- Upright positioning (high Fowler's — head of bed elevated 45–90°) or semi-reclined on side
- Cool airflow across the face (fan therapy) — evidence-based (Galbraith et al., 2010)
- Relaxation and calming presence
- Open windows where possible

**Pharmacological:** prescribed opioids reduce the sensation of breathlessness; anxiolytics may be prescribed for associated anxiety. Administer as prescribed and document effect.

### 3. Nausea and Vomiting
Common causes: medication (particularly opioids), bowel obstruction, anxiety, metabolic causes (e.g. hypercalcaemia in cancer).

**Management:** Position the person upright; offer small, appealing amounts of fluid; administer prescribed antiemetics; document and report if not controlled.

### 4. Terminal Restlessness (Agitation)
Restlessness or agitation in the last hours/days of life may reflect: pain, urinary retention, constipation, neurological changes, medication effects, or existential distress.

**Response:** Calm, quiet environment; gentle touch; minimise disturbances; ensure mouth care; administer prescribed sedation if prescribed; report promptly to the clinical team.

**Never administer medication not prescribed** — document and await clinical guidance.

### 5. Respiratory Secretions ('Death Rattle')
Noisy, gurgling breathing is caused by secretions pooling in the throat due to reduced consciousness and loss of swallowing reflex. It is distressing for families but unlikely to cause the person discomfort.

**Management:** Gentle repositioning (lateral or semi-prone) to use gravity to aid drainage. Prescribed anticholinergic medication may reduce secretion production. Reassure the family.

## Syringe Drivers

A syringe driver (or syringe pump) delivers a continuous subcutaneous infusion of medication over 24 hours — commonly used when the person can no longer swallow medication. Only trained clinical staff set up and adjust syringe drivers; care workers must:
- Check the pump is running and the site is not red, swollen or leaking at each visit
- Report any concerns to the district nurse immediately
- Document observations

## Pressure Area Care in Palliative Patients

As circulation reduces at end of life, the skin becomes extremely fragile. Kennedy Terminal Ulcer (KTU) — rapid onset pressure damage in the final hours/days of life — is not necessarily preventable. NICE NG31 recommends that comfort takes priority over pressure relief at this stage.

**Your role:**
- Continue repositioning where this does not cause distress
- Apply barrier creams as prescribed
- Document and report skin changes
- Communicate to the family that some skin changes at this stage may be unavoidable`;

const l7workbook = `## Learner Workbook — Comfort and Palliative Care

**Standard:** Care Certificate Standard 12 (End of Life) | CQC KLOE: S1, E1, C1

### Activity 1 — Symptom Assessment

**1.1** Name ONE validated pain assessment tool suitable for a non-verbal palliative care patient.

__________________________________________

**1.2** List FOUR signs that might indicate a non-verbal patient is in pain.

1. __________ 2. __________
3. __________ 4. __________

### Activity 2 — Managing Breathlessness

**2.1** Describe TWO non-pharmacological measures you can use to relieve breathlessness in a palliative patient.

1. __________________________________________
2. __________________________________________

### Activity 3 — Syringe Drivers

**3.1** What is the role of a care worker when a patient has a syringe driver in situ?

__________________________________________
__________________________________________

### Activity 4 — Skin Care

**4.1** What is a Kennedy Terminal Ulcer and how does this affect your approach to skin care at end of life?

__________________________________________
__________________________________________
__________________________________________

### Reflection

How do you feel about supporting people with palliative care needs? What additional training or support would help you?

__________________________________________
__________________________________________`;

const l7questions = [
  { question: "Fan therapy (directing cool airflow across the face) is an evidence-based intervention for managing which end of life symptom?", options: ["Pain", "Nausea", "Breathlessness (dyspnoea)", "Confusion"], correctIndex: 2, explanation: "Fan therapy — directing a stream of cool air across the face — has RCT evidence supporting its effectiveness in reducing the sensation of breathlessness at end of life (Galbraith et al., 2010, Palliative Medicine). It is a simple, safe, non-pharmacological intervention any care worker can provide." },
  { question: "Terminal respiratory secretions ('death rattle') at end of life are primarily managed by:", options: ["Suctioning the airway frequently to clear secretions", "Gentle repositioning to lateral or semi-prone position, and reassurance of the family", "Inserting a nasogastric tube", "Administering high-flow oxygen"], correctIndex: 1, explanation: "Positioning (lateral/semi-prone) uses gravity to aid drainage of secretions. Suctioning is generally not indicated and can be uncomfortable and traumatic. The priority is comfort, not clearing secretions. Family reassurance is essential as the sound is more distressing to observers than to the dying person." },
  { question: "You notice the syringe driver at a palliative patient's home appears not to be running and the infusion site looks red. You should:", options: ["Reset the syringe driver using the instructions", "Remove the cannula and resite", "Document your observation and immediately contact the district nurse", "Continue the visit and report at the end of your shift"], correctIndex: 2, explanation: "Syringe drivers must only be adjusted by trained clinical staff. Any concern about the pump or the infusion site requires immediate reporting to the district nurse or palliative care nurse — a non-functioning driver means medications for pain and symptom control are not being delivered, which is a clinical emergency." },
  { question: "The WHO Analgesic Ladder for pain management at end of life follows which principle?", options: ["Start with the strongest opioid immediately for maximum effect", "A step-wise approach from non-opioid through mild to strong opioids, titrated to effect", "Avoid opioids due to the risk of addiction at end of life", "Use only non-pharmacological measures in the home setting"], correctIndex: 1, explanation: "The WHO Analgesic Ladder is an internationally recognised framework for pain management. It begins with non-opioid analgesia and steps up through mild to strong opioids based on the severity of pain. At end of life, strong opioids such as morphine are often necessary and appropriate, and addiction is not a clinical concern." }
];

const l8content = `## Emotional, Psychological and Spiritual Support at End of Life

Death and dying are not merely biological events. They are profound human experiences affecting the whole person — their emotions, their relationships, their sense of meaning, and their spiritual life. High-quality end of life care attends to ALL these dimensions.

**CQC KLOE:** C1 (Compassionate care), C2 (Dignity), C3 (People's views heard), R1 (Holistic needs met).

**Frameworks:**
- Ambitions for Palliative and End of Life Care (2021): Ambition 3 — "Each person is seen as an individual"
- NICE NG31 — psychological support and advance care planning
- Social Care Institute for Excellence — Spirituality in Social Care

## Psychological and Emotional Support

### Common Emotional Responses to Dying

**The person who is dying may experience:**
- Grief for the life and future being lost
- Fear — of the process of dying, of pain, of being a burden, of what comes after
- Anger — at the situation, at family members, at care workers, at God
- Guilt — unresolved conflicts, things unsaid or undone
- Sadness and depression
- Acceptance — many, though not all, people reach a place of peace

**Elisabeth Kübler-Ross's 'Five Stages of Grief' (1969):** Denial, Anger, Bargaining, Depression, Acceptance. Note: these are not a linear progression — people move between stages and not everyone experiences all stages. This model is a framework for understanding, not a prescription.

### How to Provide Emotional Support

**Active listening** is your most powerful tool:
- Give your full attention — put your phone away, maintain appropriate eye contact
- Allow silence — do not rush to fill it
- Reflect back what you hear: "It sounds like you're worried about your family"
- Avoid platitudes: "I know how you feel", "Everything happens for a reason", "At least you've had a good innings"
- Ask open questions: "How are you feeling today?" "Is there anything worrying you?"
- Acknowledge: "That sounds really hard" — this is enough

**What you should not do:**
- Attempt to provide therapy — your role is supportive, not therapeutic
- Promise things you cannot guarantee ("you won't be in pain", "you'll be fine")
- Express your own distress to the person — this places emotional burden on them
- Avoid difficult conversations because you feel uncomfortable

### Maintaining Normality

People approaching the end of life are still living. Continue to:
- Chat about everyday topics — family, current events, memories
- Maintain familiar routines as far as possible
- Involve them in decisions — even small daily choices maintain agency and dignity

## Spiritual Care

Spiritual care is often misunderstood as religious care. In fact, spirituality encompasses:
- **Meaning and purpose:** What has my life meant? What matters now?
- **Hope:** What do I hope for — for myself, my family, the future?
- **Connection:** With loved ones, community, something greater than oneself
- **Identity:** How do I make sense of who I am now?

**Religious dimensions may include:**
- Prayer, scripture, religious rites
- Last rites (Catholic), final confession, Sacrament of the Anointing of the Sick
- Muslim Shahadah (declaration of faith) at death; facing Mecca
- Jewish Vidui (confession before death)
- Hindu rituals; the presence of a pandit
- Buddhist practices around consciousness at death

**Your role:**
- Know the person's spiritual and religious preferences from their care plan
- Facilitate access to faith leaders or chaplains as requested
- Respect and do not dismiss any spiritual belief, even if you do not share it
- Do not impose your own religious views

## Supporting People with Existential Distress

Some people approach death with profound existential distress — a sense that their life has been meaningless, fears about what happens after death, or unresolved conflicts. This requires:
- Compassionate, non-judgmental presence
- Referral to specialist palliative care psychological support or chaplaincy
- Documentation and communication to the care team

## Bereavement and Anticipatory Grief

**Anticipatory grief** occurs before a death — both the dying person and their family may grieve the losses that are coming. Signs include: withdrawal, sadness, irritability, anxiety about the future.

**Your role with family members experiencing anticipatory grief:**
- Acknowledge their grief without minimising it
- Offer a listening ear without attempting to fix
- Signpost to bereavement support services (Cruse Bereavement Support, Marie Curie, local hospice)
- Report concerns about family well-being to your manager

## Your Own Well-Being

Supporting people at end of life is one of the most meaningful — and most demanding — aspects of care work. Looking after yourself is not optional; it is a professional responsibility.

- Use supervision to reflect on difficult cases and deaths
- Debrief with your manager after a death you witnessed
- Access Employee Assistance Programmes (EAP) or occupational health
- Recognise compassion fatigue and seek support early`;

const l8workbook = `## Learner Workbook — Emotional and Spiritual Support at End of Life

**Standard:** Care Certificate Standard 9, 7 | CQC KLOE: C1, C2, C3

### Activity 1 — Emotional Support Skills

**1.1** List THREE things you should NOT say to someone who is dying or distressed, and explain why each is unhelpful.

1. __________ Why: __________________________________________
2. __________ Why: __________________________________________
3. __________ Why: __________________________________________

### Activity 2 — Spiritual Care

**2.1** How is 'spiritual care' different from 'religious care'?

__________________________________________
__________________________________________
__________________________________________

**2.2** A person who is dying asks you to pray with them. You have a different faith. What do you do?

__________________________________________
__________________________________________

### Activity 3 — Supporting Families

**3.1** What is 'anticipatory grief' and what signs might you observe in a family member?

__________________________________________
__________________________________________

**3.2** Name ONE bereavement support organisation you could signpost a family to.

__________________________________________

### Reflection

Describe a situation (real or imagined) in which you found it difficult to support someone emotionally. What support would you need to do this better?

__________________________________________
__________________________________________`;

const l8questions = [
  { question: "Spiritual care in end of life care primarily refers to:", options: ["Arranging religious services for the person", "Attending to the person's sense of meaning, purpose, hope, identity and connection — not only their religious beliefs", "Delivering Last Rites if appropriate", "Referring all dying people to a chaplain"], correctIndex: 1, explanation: "Spiritual care is broader than religious care. It encompasses meaning-making, hope, connection and identity. The Ambitions for Palliative and End of Life Care (2021) emphasise that every person's spiritual and emotional needs must be addressed regardless of whether they hold religious beliefs." },
  { question: "Elisabeth Kübler-Ross's model of the 'Five Stages of Grief' is most accurately understood as:", options: ["A fixed, sequential pathway everyone experiences when dying", "A framework for understanding common emotional responses to dying — people move between stages and not all are experienced by everyone", "A clinical assessment tool for depression screening", "A system for predicting when someone will die"], correctIndex: 1, explanation: "Kübler-Ross's five stages (Denial, Anger, Bargaining, Depression, Acceptance) are a framework for understanding grief, not a linear prescription. People experience grief in highly individual ways; the model helps care workers recognise and validate emotional responses without expecting everyone to follow the same path." },
  { question: "A dying person says to you: 'What do you think happens after you die?' What is the most appropriate response?", options: ["Tell them confidently about your own religious beliefs to reassure them", "Change the subject quickly to avoid distressing them further", "Listen openly, reflect their question back with care ('What are your thoughts on that?'), and sit with whatever they share without judgement", "Tell them not to worry about that now"], correctIndex: 2, explanation: "Existential questions about death and dying deserve compassionate engagement. Imposing your own beliefs is inappropriate. Changing the subject invalidates the person's experience. The role of a care worker is to be a compassionate, non-judgemental presence — to hold the space for the person to explore their own feelings and beliefs." },
  { question: "Anticipatory grief refers to:", options: ["Grief that occurs only after a death", "Grief experienced before a death — by the dying person and/or their family — for the losses that are coming", "A pathological grief response requiring psychiatric referral", "Grief that is postponed until after the funeral"], correctIndex: 1, explanation: "Anticipatory grief is the grief experienced in anticipation of loss — including the dying person grieving their own future, and family members grieving the coming loss of their loved one. It is a normal psychological response and must be acknowledged and supported in end of life care." }
];

const l9content = `## Communicating with Families and Professionals at End of Life

Effective communication in end of life care is essential — not just for clinical safety, but for the dignity and well-being of the dying person and their family. Poor communication is one of the most common sources of complaint in end of life care.

**CQC KLOE:** C3 (Can people communicate their views?), R1 (Responsiveness to needs), W3 (Information used effectively).

**Standards:**
- Duty of Candour (Regulation 20 HSCA 2008 Regs) — openness and transparency
- GDPR 2018 / Data Protection Act 2018 — confidentiality in information sharing
- NICE NG31 — communication in end of life care

## Communication with the Dying Person

The dying person is always the primary communicator — not their family. Even if they have limited verbal communication, their expressed preferences must be central.

**Principles:**
- Always direct communication to the person, not their family (even if the family is present)
- Use the person's preferred name and title
- Be honest but compassionate — do not give false hope or avoid difficult truths if directly asked
- Respect their right to know or not know about their prognosis (their choice)
- Maintain full communication as long as the person is able — do not assume they can no longer understand because they appear unconscious

**Awareness contexts (Glaser and Strauss, 1965):** Four awareness patterns occur in end of life settings:
1. **Closed awareness** — the person does not know they are dying
2. **Suspected awareness** — the person suspects but does not ask
3. **Mutual pretence** — both know but neither acknowledges it
4. **Open awareness** — both know and can speak openly

Open awareness allows for advance care planning, saying goodbyes, and spiritual preparation. However, you must follow the person's lead — never force open awareness.

## Communication with Families

Families are often in crisis. They may be exhausted, frightened, in conflict with each other, or struggling with anticipatory grief. Communication must be:

- **Clear** — simple language, no jargon
- **Consistent** — all team members give the same information
- **Compassionate** — acknowledge emotion; do not rush
- **Confidential** — share information with family only with the person's consent (or in their best interests if they lack capacity)

**Common family communication challenges:**
- Family members want more active treatment when the person has decided on comfort care — respect the person's decision; involve the senior clinician
- Family members are in conflict with each other — remain neutral; do not take sides; refer to the registered manager
- Family asks you to withhold information from the person — this is generally not appropriate; refer to the clinical team

## SBAR Communication Tool

SBAR is a structured communication framework widely used in health and social care to improve handover and escalation:

- **S — Situation:** What is happening right now?
- **B — Background:** Relevant history and context
- **A — Assessment:** What do you think is going on?
- **R — Recommendation:** What do you need from the person you are calling?

**Example:** "Mrs K — Situation: Mrs K's breathing has changed significantly in the last hour; she now has Cheyne-Stokes breathing and is unresponsive to her name. Background: She has end-stage lung cancer, DNACPR is in place, and her advance care plan says she wants to die at home. Assessment: I believe she may be entering the final hours of life. Recommendation: I'd like the district nurse to attend as soon as possible."

## Multi-Disciplinary Team (MDT) Communication

End of life care involves multiple professionals. As the home care worker, you are often the one with the most frequent, intimate contact. Your observations are vital.

**Key contacts:**
- District nurse — clinical assessment, syringe driver management, medication
- GP — medical decisions, certifying death
- Palliative care specialist nurse (e.g. Macmillan nurse) — complex symptom management and emotional support
- Social worker — community support and family needs assessment
- Chaplain / spiritual care — spiritual and religious needs

**Escalation:** Know who to contact and when. Do not delay escalating concern because you are unsure whether it is 'bad enough'. When in doubt, contact your manager.

## After Death Communication

Following a death, communication with the family must be sensitive and supportive:
- Express genuine condolences — a simple, sincere expression is far better than formal language
- Offer to sit with the family while waiting for the GP/nurse
- Do not discuss what you believe will happen next in detail — direct families to the funeral director and GP
- Document the time and circumstances of the death
- Follow your organisation's post-death procedures

## Bereavement Follow-Up

Many home care organisations have a policy of follow-up contact with the family after a death. This may include:
- A condolences card or call from the manager
- Signposting to bereavement support services
- A formal 'end of service' call to thank the family for allowing your organisation to support their relative`;

const l9workbook = `## Learner Workbook — Communicating with Families at End of Life

### Activity 1 — SBAR in Practice

**1.1** Use the SBAR framework to draft a handover message to the district nurse for this scenario: *Mrs B, who is in the last days of life with heart failure, has become increasingly agitated and distressed over the past two hours. Her DNACPR is in place.*

S: __________________________________________
B: __________________________________________
A: __________________________________________
R: __________________________________________

### Activity 2 — Family Communication

**2.1** A family member says to you: "Don't tell mum how ill she is — it will only upset her." How do you respond?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Awareness

**2.2** What is 'open awareness' in end of life communication and why is it beneficial?

__________________________________________
__________________________________________

### Reflection

Think about a time when communication with a family was challenging. What made it difficult and what would you do differently?

__________________________________________
__________________________________________`;

const l9questions = [
  { question: "In end of life care, 'open awareness' refers to:", options: ["Leaving room doors open for ventilation", "Both the care worker and the person knowing the prognosis without speaking about it", "The person and their care team being able to speak openly about the fact that the person is dying", "The family being informed of the prognosis before the person"], correctIndex: 2, explanation: "Open awareness (Glaser and Strauss, 1965) describes a communication context in which both the dying person and those caring for them can acknowledge and discuss the dying process openly. It enables advance care planning, spiritual preparation, and meaningful farewells." },
  { question: "The SBAR communication tool stands for:", options: ["Safety, Background, Assessment, Referral", "Situation, Background, Assessment, Recommendation", "Symptoms, Behaviour, Action, Review", "Status, Barriers, Approach, Resources"], correctIndex: 1, explanation: "SBAR (Situation, Background, Assessment, Recommendation) is a structured communication tool that improves the clarity and completeness of clinical handover and escalation communications. It reduces misunderstanding and ensures the recipient has the information needed to respond appropriately." },
  { question: "Under GDPR 2018, sharing a dying person's clinical information with their family members is permissible when:", options: ["The family member is the next of kin", "The person has given explicit consent, or the person lacks capacity and sharing is in their best interests", "The family member is an adult", "The person is unconscious and cannot object"], correctIndex: 1, explanation: "Next of kin status does not confer a legal right to receive clinical information. Sharing health information requires the person's consent (or a best interests decision if they lack capacity). The person's right to confidentiality persists throughout the dying process." },
  { question: "If a family member asks you to withhold information about the person's prognosis from the dying person, you should:", options: ["Comply with the family's wishes to avoid conflict", "Agree temporarily and then tell the person anyway", "Not agree to this arrangement; explain kindly that the person has the right to their own information; and refer the situation to the clinical team and your manager", "Tell the family what the person has said in private about their feelings"], correctIndex: 2, explanation: "The dying person's autonomy and right to information about their own condition is protected by law (Human Rights Act 1998, GDPR, common law right to confidentiality). While the family's concerns should be acknowledged, you cannot be party to withholding information from the person. Refer to the clinical team." }
];

const l10content = `## Documentation and Reporting in End of Life Care

Documentation in end of life care carries particular importance and legal weight. It provides a contemporaneous record of care given, decisions made and the person's wishes — and it is scrutinised by CQC inspectors, coroners and legal proceedings. It also protects you as a care worker.

**CQC KLOE:** W3 (Information used effectively), S2 (Risk management), E1 (Needs assessment documented).

**Regulation 17 (Good Governance):** Providers must maintain accurate, complete and contemporaneous records. Failure to maintain adequate records is grounds for CQC enforcement action.

## Key Documents in End of Life Care

### 1. Advance Care Plan (ACP)
A document made with the person while they have capacity, capturing their wishes for care at end of life. Content may include:
- Where they want to die (home, hospice, hospital)
- Who they want present
- Spiritual and cultural preferences
- Wishes about specific treatments

**Legal status:** An ACP is not legally binding (unlike an ADRT) but is a strong expression of the person's wishes. It must be taken seriously in best interests decisions.

### 2. Advance Decision to Refuse Treatment (ADRT)
Legally binding under MCA 2005 s.24-26. Allows a person with capacity to refuse specific treatments in advance. For refusal of life-sustaining treatment, must be: written, signed and witnessed.

**Your role:** Know the location of the ADRT for each person you support. If found or presented with an ADRT you were not aware of, inform your manager and the clinical team immediately.

### 3. DNACPR (Do Not Attempt Cardiopulmonary Resuscitation)
A medical order that CPR should not be attempted if the person's heart stops. Must be:
- Signed by a doctor
- Kept where it can be quickly found in a home setting (often in a specific file or on the fridge/door)
- Followed by the ambulance service and care workers

**If CPR is not to be attempted:** call 999 if the death is unexpected; call your manager and the district nurse/GP if the death was anticipated.

### 4. Emergency Healthcare Plan / Treatment Escalation Plan
A document specifying agreed levels of treatment escalation (e.g. hospital admission for chest infection? IV antibiotics? Syringe driver?). Helps prevent inappropriate or unwanted hospital admissions.

### 5. Lasting Power of Attorney (LPA) for Health and Welfare
An LPA gives a named person ('attorney') legal authority to make health and welfare decisions if the person loses capacity. If an LPA is in place, the attorney's decisions must be followed, provided they are acting in the person's best interests.

## What to Record After Each Palliative Care Visit

Your care record must include:
- Date, time and duration of visit
- Physical observations: consciousness level, breathing pattern, colour, skin condition, pain indicators
- Mouth and skin care provided
- Food and fluid intake (if any)
- Medication given (with MAR reference)
- Symptom changes from previous visit
- Family or carer observations and concerns
- Contact made with other professionals
- Any changes in condition and action taken

**Language:** Use precise, clinical terminology where possible. "Cheyne-Stokes breathing noted" is more informative than "breathing seems different". "Mottling extending to knees bilaterally" is better than "looks unwell".

## CQC Notification Requirements

CQC must be notified of certain events within statutory timeframes. For end of life care:
- **Unexpected deaths** — notify CQC within 2 working days
- **Abuse and safeguarding concerns** — notify CQC within 24 hours of becoming aware
- **Any death where restraint may have been involved** — notify immediately

**This is your manager's responsibility** — but you must ensure your documentation supports the notification.

## Death Verification and Certification

Care workers do not verify death — this is the role of a doctor or, in some cases, a nurse with appropriate training. After a death:
1. Call your manager immediately
2. Contact the district nurse or GP as per your organisation's procedure
3. Do not remove any medical equipment (syringe driver, catheter) until a nurse has attended
4. Document the time you discovered the person had died, their condition, and all contacts made
5. Stay with the family if requested, until a clinician attends`;

const l10workbook = `## Learner Workbook — Documentation and Reporting in End of Life Care

### Activity 1 — Key Documents

**1.1** Match each document with its legal status:

ADRT: ________________________ (legally binding / advisory / medical order)
ACP: ________________________ (legally binding / advisory / medical order)
DNACPR: ________________________ (legally binding / advisory / medical order)

### Activity 2 — Recording a Visit

**2.1** Write a professional, objective care record entry for the following situation: *You visited Mr P at 2pm. He was unresponsive to voice but appeared settled. His breathing was slow and irregular with long pauses. His hands and feet were mottled and cold. You provided mouth care and repositioned him. His wife was present and was distressed.*

__________________________________________
__________________________________________
__________________________________________
__________________________________________

### Activity 3 — After a Death

**3.1** List the steps you would take after discovering a patient in the palliative care setting has died.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Reflection

Have you ever had to write documentation about a difficult or clinical situation? What challenges did you face and how did you overcome them?

__________________________________________
__________________________________________`;

const l10questions = [
  { question: "An Advance Care Plan (ACP) differs from an Advance Decision to Refuse Treatment (ADRT) in that:", options: ["An ACP is created by the care team without the person's involvement", "An ACP is a statement of wishes that is not legally binding, while an ADRT is legally binding under the MCA 2005 for specific treatment refusals", "ADRTs are only valid in hospital settings", "ACPs must be witnessed by a solicitor"], correctIndex: 1, explanation: "An ACP records a person's wishes and preferences for future care but is advisory rather than legally binding. An ADRT is legally binding under MCA 2005 s.24-26 for the specific treatment refusals it describes. Both must be known and respected — the ACP guides best interests decisions; the ADRT must be followed for the treatments it specifically addresses." },
  { question: "Under Regulation 17 of the HSCA 2008 Regulations, care records must be:", options: ["Completed within 48 hours of the visit", "Accurate, complete and contemporaneous", "Checked and countersigned by a registered nurse", "Retained for 1 year after the last visit"], correctIndex: 1, explanation: "Regulation 17 (Good governance) requires records to be accurate, complete and contemporaneous — meaning written at the time or immediately after the care was given, not retrospectively reconstructed. Records are a legal document and may be requested by CQC, coroners or courts." },
  { question: "A Lasting Power of Attorney for Health and Welfare (LPA) gives the named attorney authority to:", options: ["Sign consent for surgery without any other checks", "Make health and welfare decisions on behalf of a person who has lost capacity to make those decisions themselves", "Override the DNACPR signed by the GP", "Access the person's financial accounts"], correctIndex: 1, explanation: "A registered LPA for Health and Welfare allows the attorney to make health and welfare decisions when the person lacks capacity for those decisions. The attorney must act in the person's best interests (MCA 2005). A separate LPA for Property and Financial Affairs covers financial matters." },
  { question: "CQC must be notified of an unexpected death within how long?", options: ["24 hours", "2 working days", "5 working days", "Within 1 month"], correctIndex: 1, explanation: "The Care Quality Commission (Registration) Regulations 2009 require registered providers to notify CQC of deaths of service users that are unexpected within 2 working days. The notification is the manager's responsibility but depends on care workers documenting and reporting the death promptly and accurately." }
];

// ─── PEG Feeding Lessons 11–14 ────────────────────────────────────────────

const l11content = `## PEG Feeding and Enteral Nutrition: Overview and Legal Framework

Percutaneous Endoscopic Gastrostomy (PEG) feeding is a form of artificial nutrition delivered directly to the stomach via a tube inserted through the abdominal wall. In home care, PEG feeding is provided to individuals with conditions that prevent normal oral feeding — including stroke, motor neurone disease (MND), head and neck cancer, and advanced dementia.

**CQC KLOE:** S1 (Safe care), E1 (Clinical needs assessed), S2 (Risk management).

**Key Legislation and Guidelines:**
- Regulation 12 HSCA 2008 Regs — safe care and treatment
- Regulation 14 — nutritional and hydration needs
- NICE Guideline CG32 — Nutrition support for adults
- NICE Guideline NG104 — Stroke rehabilitation
- Mental Capacity Act 2005 — consent for tube placement and ongoing feeding
- BAPEN Standards — enteral feeding in community settings

## Indications for PEG Feeding

PEG feeding is considered when:
- The person cannot swallow safely (dysphagia post-stroke, MND, head and neck cancer)
- Insufficient nutrition can be achieved orally
- There is a clinical need for reliable medication delivery
- The risk of aspiration pneumonia from oral feeding is unacceptably high

**It is NOT always appropriate.** In advanced dementia, for example, evidence does not show that PEG feeding extends life or improves quality of life (NICE NG97). The decision to place a PEG tube must be made through a thorough process involving the person (with capacity assessment), family, speech and language therapy, dietitian, and the clinical team.

## Anatomy Relevant to PEG Feeding

Understanding the basic anatomy helps you recognise complications:

- **Oesophagus** — carries food/liquid from mouth to stomach
- **Stomach** — the tube tip enters the stomach directly; gastric contents (including gastric acid) can reflux up the tube
- **Pylorus** — the valve between stomach and small intestine
- **Abdominal wall** — the PEG tube passes through the skin and abdominal muscle into the stomach; the exit site requires careful care
- **Stoma site** — the opening in the skin; healing around the tube must be monitored for infection

## Types of Enteral Feeding Tubes

| Type | Description | Care Worker Role |
|---|---|---|
| PEG (Percutaneous Endoscopic Gastrostomy) | Placed endoscopically; internal bumper holds tube in stomach | Full care responsibilities if trained |
| RIG (Radiologically Inserted Gastrostomy) | Placed radiologically; similar care needs to PEG | Full care responsibilities if trained |
| NG (Nasogastric) tube | Passed through nose to stomach; temporary | Typically managed by nursing staff; care workers may flush |
| Jejunal/J-tube | Passes through stomach into small intestine | As per training |
| Low-profile/button device | Flush with skin; connected to extension set for feeds | As per training |

## Consent and Capacity

PEG feeding is a medical intervention requiring consent:
- If the person has capacity — they must give informed consent; they can also refuse
- If the person lacks capacity — a best interests decision must be made by the clinical team, including family and any LPA for Health and Welfare
- An **ADRT refusing artificial nutrition** is legally binding and must be followed

**Care workers must:** know whether valid consent or a best interests decision is documented before administering any PEG feed. If you are uncertain, do not administer and contact your manager.

## Training Requirements

**Only trained and assessed care workers should manage PEG feeding.** Training must include:
- Competency assessment by a registered nurse or dietitian
- Regular reassessment (typically annual)
- Specific training for each type of feed and equipment used

Your organisation's training records must reflect your competency before you undertake PEG care independently.`;

const l11workbook = `## Learner Workbook — PEG Tube Overview

### Activity 1 — Indications

**1.1** List THREE conditions that may lead to a person requiring PEG feeding.

1. __________ 2. __________ 3. __________

### Activity 2 — Consent

**2.1** A person who was recently placed on PEG feeding following a stroke has now regained some speech and tells you they want the tube removed. What are your responsibilities?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Anatomy

**3.1** Describe in simple terms where a PEG tube sits in the body.

__________________________________________
__________________________________________

### Reflection

What training or competency assessment would you need to undertake before managing a PEG feed independently?

__________________________________________
__________________________________________`;

const l11questions = [
  { question: "Before administering a PEG feed, a care worker must confirm:", options: ["The person is hungry and requesting the feed", "Valid consent or a documented best interests decision is in place, and they have been trained and assessed as competent", "The dietitian has been called that day", "The tube was inserted less than 12 months ago"], correctIndex: 1, explanation: "PEG feeding requires informed consent (or a best interests decision if the person lacks capacity). Care workers must also have completed specific competency training before managing PEG feeding independently. Administering without these in place is unsafe and may be unlawful." },
  { question: "An Advance Decision to Refuse Treatment (ADRT) specifically refusing artificial nutrition:", options: ["Can be overridden in an emergency", "Is not valid for nutrition and hydration decisions", "Is legally binding under the MCA 2005 and must be followed", "Only applies in hospital settings"], correctIndex: 2, explanation: "Under MCA 2005 s.24-26, a valid ADRT refusing artificial nutrition is legally binding. It applies in the home care setting. If you become aware of such a document, you must stop the feed, inform your manager and the clinical team immediately." },
  { question: "A low-profile button device (button gastrostomy) differs from a standard PEG in that:", options: ["It is inserted nasally", "It sits flush with the skin and uses an extension set for feeds rather than having an external tube", "It delivers feed directly to the small intestine", "It is only used in hospitals"], correctIndex: 1, explanation: "A low-profile gastrostomy (button) sits flush with the abdominal wall and is considered more discreet and comfortable for the person. An extension set is attached for feeds and medication administration. Care workers must be specifically trained in the button device as the procedure differs from standard PEG care." },
  { question: "PEG feeding in people with advanced dementia is:", options: ["Always appropriate to prevent weight loss", "Evidence-based as it significantly extends life in dementia", "Not supported by evidence as improving quality or length of life, and requires careful ethical consideration (NICE NG97)", "A straightforward decision for the family to make"], correctIndex: 2, explanation: "NICE NG97 (Dementia) notes there is no good evidence that PEG feeding extends life or improves quality of life in people with advanced dementia. The decision is complex and must involve ethical consideration, the person's previously expressed wishes, the MCA best interests framework, and the input of the clinical team and family." }
];

const l12content = `## Safe PEG Feeding Procedure

Administering a PEG feed safely requires following a precise, evidence-based procedure. Errors in PEG management can cause aspiration pneumonia, infection, tube displacement, and death. This lesson details the complete safe feeding procedure.

**CQC KLOE:** S1 (Safe care — clinical procedures), S2 (Risk managed).

## Pre-Feed Checks (SPESE Assessment)

Before every feed, complete the SPESE pre-feed checklist:

- **S — Syringe:** Correct size (60ml enteral syringe) and clean
- **P — Position:** Person is upright at minimum 30° (ideally 45–90°) to prevent aspiration. Do not feed a person who is lying flat.
- **E — Equipment:** Feed, giving set or syringe, flush syringes, prescribed medication if applicable — all assembled and within date
- **S — Site:** Check the stoma site for redness, discharge, granulation tissue, leakage. Note and report any changes.
- **E — Entered correctly:** Confirm tube position. See 'Tube Position Check' below.

## Tube Position Check

Before EVERY feed, the tube position must be confirmed. For a PEG tube with an internal bumper:
1. Ensure the external bumper is at the correct position (usually 1–2 cm above skin surface — check care plan for the person's specific measurement)
2. Check there is no resistance when turning the tube gently (if applicable to the tube type)
3. Do not insert a large syringe full of air and listen for a gurgling sound — this method (the 'whoosh test') is no longer recommended as it is unreliable

**If you have any doubt about tube position — do not feed. Contact the district nurse immediately.**

## Flushing the Tube

Flushing prevents tube blockage and ensures medication does not interact with feed:
- Use the prescribed amount of cool, freshly run tap water (or sterile water if immunocompromised) in a 60ml enteral syringe
- Flush BEFORE the feed, between medications and feed, and AFTER the feed
- Push-pause technique: push 10ml, pause, push 10ml — this creates turbulence and cleans the tube more effectively than a single slow push

## Administering the Feed

### Gravity/Bolus Method
1. Flush tube with prescribed water
2. Attach giving set or use 60ml syringe with plunger removed
3. Allow feed to run by gravity or pour by syringe at the prescribed rate
4. Never force feed by pushing the plunger rapidly — this causes discomfort and aspiration risk
5. Flush after feed

### Pump Method (continuous or intermittent)
1. Flush tube
2. Attach giving set to pump; prime giving set (fill with feed before attaching to tube)
3. Set pump to prescribed rate and volume
4. Ensure alarms are functioning
5. Check pump regularly and document
6. Flush at end of feed and when stopping

### Feed Types
- Follow the dietitian's prescription exactly — do not change feed type, rate or volume
- Check: correct feed product, correct concentration, within use-by date
- Feed should be at room temperature — do not warm in a microwave (uneven heating)
- Discard unused opened feed after manufacturer's recommended time (usually 24 hours when refrigerated)

## Medication via PEG

Only administer medication via PEG if:
- Specifically prescribed for enteral administration
- Medication is in liquid form or can be crushed (confirmed by pharmacist — NOT all tablets can be crushed — e.g. slow-release, enteric-coated)
- You have been trained

**Administer each medication separately with flush between.**

## Post-Feed Care

- Flush tube thoroughly
- Ensure the person remains upright for at least 30 minutes after the feed to prevent reflux and aspiration
- Document: feed volume administered, flush volume, time, tube site condition, any symptoms during or after the feed
- Store opened feed as per manufacturer's instructions`;

const l12workbook = `## Learner Workbook — Safe PEG Feeding Procedure

### Activity 1 — SPESE Check

**1.1** What does SPESE stand for in the pre-feed checklist?

S — __________ P — __________ E — __________ S — __________ E — __________

**1.2** Why must a person be positioned upright before a PEG feed?

__________________________________________
__________________________________________

### Activity 2 — Tube Position

**2.1** Why is the 'whoosh test' no longer recommended for confirming PEG tube position?

__________________________________________
__________________________________________

### Activity 3 — Medication via PEG

**3.1** Can you crush any tablet and give it via a PEG tube? Explain your answer.

__________________________________________
__________________________________________

### Activity 4 — Post-Feed Care

**4.1** How long should a person remain upright after a PEG feed and why?

__________________________________________

### Reflection

What would you do if you noticed unexpected resistance when flushing the tube at the start of a visit?

__________________________________________
__________________________________________`;

const l12questions = [
  { question: "Before every PEG feed, the care worker must check tube position. If there is any doubt about position, the correct action is:", options: ["Attempt to feed slowly and monitor for discomfort", "Withdraw the tube and reinsert", "Do not feed; contact the district nurse immediately", "Proceed if the tube looks visually correct at the stoma site"], correctIndex: 2, explanation: "Feeding through a displaced or incorrectly positioned PEG tube risks delivering feed into the peritoneal cavity or other incorrect locations, causing peritonitis or aspiration. When in doubt, stop and seek clinical guidance — the risk of not feeding for a short time is far less than the risk of feeding through a displaced tube." },
  { question: "The push-pause technique when flushing a PEG tube is used because:", options: ["It prevents too much water entering the stomach at once", "The turbulence created is more effective at cleaning the inside of the tube than a single slow push", "It is required by the dietitian's prescription", "It reduces the risk of bursting the tube"], correctIndex: 1, explanation: "The push-pause technique (push 10ml, pause briefly, repeat) creates turbulence within the tube, mechanically removing feed residue from the tube walls more effectively than continuous slow flushing. This reduces tube blockage." },
  { question: "Feed should be administered at which temperature via PEG?", options: ["Warm (from a microwave for patient comfort)", "Room temperature — microwave warming is not recommended due to uneven heat distribution", "Refrigerator temperature", "Body temperature (37°C) measured with a thermometer"], correctIndex: 1, explanation: "Feed should be at room temperature. Microwave warming creates hot spots in the feed that can cause oesophageal and gastric burns. Remove feed from the refrigerator approximately 30 minutes before the feed if needed, and check there are no cold patches before administering." },
  { question: "After completing a PEG feed, the person should remain upright for at least:", options: ["5 minutes", "10 minutes", "30 minutes", "2 hours"], correctIndex: 2, explanation: "Maintaining an upright position for at least 30 minutes after a PEG feed allows gastric emptying to begin and reduces the risk of gastro-oesophageal reflux and aspiration of feed into the airway. This is an important safety measure in all enteral feeding." }
];

const l13content = `## PEG Tube Care, Maintenance and Stoma Management

Daily tube care prevents the most common complications of PEG feeding — including infection, skin breakdown, tube blockage, and tube migration. Meticulous stoma care is a skilled clinical task and a key responsibility of trained home care workers.

**CQC KLOE:** S1 (Safe care), S2 (Risks managed), E1 (Clinical needs met).

## Daily Stoma Site Assessment

Assess the stoma site at every visit. Document and report any deviation from normal.

**Normal stoma appearance:**
- Clean, dry skin surrounding the tube
- Minimal clear or pale serous discharge only (this is normal tissue fluid at a healed stoma)
- External bumper 1–2 cm above skin surface (check care plan for individual measurement)
- No pain on gentle palpation

**Concerning signs — report immediately:**
- Redness, warmth, swelling (signs of infection/cellulitis)
- Purulent (pus-like) or increased discharge
- Bleeding from the stoma site
- Granulation tissue (raised, red, moist tissue) — common complication; requires clinical treatment (silver nitrate or steroid)
- Skin maceration (breakdown around the tube from moisture)
- Tube appears to be migrating inward (buried bumper syndrome — tube pressure causes tissue ingrowth)
- Tube appears to be pulling away from the skin

## Stoma Site Cleaning

Clean the stoma site at each visit (or as specified in care plan):

1. Wash hands and apply gloves and apron
2. Remove any dressing covering the site
3. Clean around the tube using gauze soaked in cooled boiled water or 0.9% normal saline solution — moving from the tube outward in a circular motion
4. Dry thoroughly with clean gauze — moisture causes maceration
5. Gently rotate the tube (if a rotation-type PEG — check care plan) to prevent skin adhesion
6. Apply a new split-gauze dressing if prescribed (many healed stomas do not require a dressing)
7. Document condition and any changes

**Do NOT use cotton wool** — fibres can contaminate the wound.

## Preventing Tube Blockage

Tube blockage is a common complication and is preventable with correct flushing practice.

**Prevention:**
- Flush with prescribed volume of water before and after EVERY feed
- Flush before and after every medication
- Use the push-pause technique
- Never give thick, crushed or undissolved medication without pharmacist authorisation

**If the tube blocks:**
- Attempt to unblock using warm water and the push-pause technique (do NOT use force)
- If this fails, contact the district nurse — do not use carbonated drinks, wire or other objects
- Document the blockage and action taken

## Tube Rotation and Position Maintenance

PEG tubes require rotation to prevent the internal bumper from adhering to the gastric mucosa. Check the care plan for whether rotation is required for the tube type and the person's individual care.

External bumper position:
- Should be maintained at the prescribed distance from the skin
- Check at every visit
- If the bumper has moved (tighter or looser than prescribed), report immediately

## Long-Term Tube Management

PEG tubes typically need to be replaced after 12–24 months, though this varies. Signs that replacement may be needed:
- Excessive leakage around tube
- Visible degradation of tube material
- Repeated blockages

Tube changes are performed by trained clinical staff — NOT by care workers.

## Hydration via PEG

Patients receiving PEG feeding still require adequate hydration. Water is prescribed in addition to the feed:
- Total fluid requirements are calculated by the dietitian
- Additional water flushes may be prescribed separate from the feeding flushes
- Document all fluids administered (feed, flush, additional water) on the fluid monitoring chart`;

const l13workbook = `## Learner Workbook — PEG Tube Care and Maintenance

### Activity 1 — Stoma Assessment

**1.1** You are cleaning a PEG stoma site and notice the skin around the tube is red, warm and there is a small amount of yellow discharge. What do you do?

__________________________________________
__________________________________________
__________________________________________

**1.2** What is 'granulation tissue' and how is it treated?

__________________________________________
__________________________________________

### Activity 2 — Cleaning Procedure

**2.1** Write out the correct steps for PEG stoma site cleaning.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

### Activity 3 — Tube Blockage

**3.1** The PEG tube feels resistant when you attempt to flush. What should you do?

__________________________________________
__________________________________________

### Reflection

What does 'buried bumper syndrome' mean and why is monitoring the external bumper position important?

__________________________________________
__________________________________________`;

const l13questions = [
  { question: "Granulation tissue at a PEG stoma site is described as:", options: ["Normal healing skin", "Raised, moist, reddish tissue that forms at the stoma — a common complication requiring clinical treatment", "A sign the tube needs replacement immediately", "Normal discharge that does not need reporting"], correctIndex: 1, explanation: "Granulation tissue is an overgrowth of healing tissue at the stoma site. It is common after PEG insertion and can cause bleeding, discharge, and discomfort. It requires clinical treatment (typically silver nitrate application or topical steroids) and must be reported for nursing assessment." },
  { question: "When cleaning a PEG stoma site, cotton wool should be avoided because:", options: ["It is too expensive for regular use", "Cotton fibres can contaminate the wound site", "It is not soft enough for skin care", "It can block the tube"], correctIndex: 1, explanation: "Cotton wool sheds fibres which can contaminate the wound, potentially introducing infection or remaining as a foreign body in the stoma. Gauze swabs are the appropriate material for wound/stoma cleaning." },
  { question: "If the PEG tube blocks during a flush and warm water with push-pause technique fails, you should:", options: ["Try carbonated drinks to dissolve the blockage", "Use a thin wire or pen to dislodge the blockage", "Contact the district nurse; do not use force or non-water liquids", "Leave the tube blocked and feed at the next scheduled visit"], correctIndex: 2, explanation: "Carbonated drinks, wires, and excessive force can damage the tube or cause harm to the person. If the tube remains blocked after warm water and push-pause technique, clinical staff must be contacted. The district nurse will assess whether the tube needs to be replaced." },
  { question: "Buried bumper syndrome in PEG management refers to:", options: ["The person refusing to have the tube fed through", "A complication where the internal bumper migrates into the gastric or abdominal wall due to excessive pressure from the external bumper", "Normal wear and tear of the bumper material", "A tube blockage causing feed to back up"], correctIndex: 1, explanation: "Buried bumper syndrome is a serious complication where the internal bumper becomes embedded in the gastric wall due to excessive pressure from a tight external bumper. It presents as increasing resistance to tube rotation and skin changes. Prevention involves regular monitoring of external bumper position." }
];

const l14content = `## PEG Feeding: Troubleshooting, Complications and Emergency Procedures

Even with excellent technique, complications occur with PEG feeding. Knowing how to recognise and respond to complications is as important as knowing how to perform the procedure correctly.

**CQC KLOE:** S1 (Safe care), S2 (Risks managed — emergency responses).

## Aspiration: The Most Serious Complication

Aspiration occurs when feed, fluid or gastric contents enter the airway. It causes aspiration pneumonia, which carries significant mortality, particularly in frail older adults and people with neurological conditions.

**Risk factors:** lying position during or after feeding, impaired consciousness, delayed gastric emptying, impaired gag reflex, gastro-oesophageal reflux.

**Signs of aspiration during or after feeding:**
- Coughing, choking or spluttering during feed
- Wet or gurgly voice/breathing after feeding
- Cyanosis (blueness of lips, face)
- Acute respiratory distress
- Elevated temperature or new cough in the days following (aspiration pneumonia)

**Immediate response if aspiration occurs:**
1. Stop the feed immediately
2. Sit the person fully upright
3. Call 999 if respiratory distress is severe or cyanosis occurs
4. Contact your manager and the district nurse
5. Document in detail: time of feed, position, volume administered, symptoms and action taken

**Prevention:**
- Ensure upright position at ALL times during feeding and for 30 minutes after
- Report any reduction in consciousness level before commencing a feed
- Never feed a person who appears drowsy or unresponsive

## Tube Displacement

Accidental displacement of a PEG tube can occur due to: pulling, vomiting, or migration.

**Partial displacement:** tube appears to have moved (external bumper closer to or further from skin than prescribed).
**Complete displacement:** tube has been pulled out entirely; the stoma may begin to close within hours.

**Response to displacement:**
- Do NOT attempt to reinsert the tube
- Cover the stoma site with a clean, dry dressing
- Call your manager and the district nurse/clinical team IMMEDIATELY — tube replacement is urgent
- Document the circumstances and action taken

## Leakage Around the Tube

Some leakage is normal around a new or recently changed PEG. Significant leakage indicates a problem:
- Gastric contents leaking out (acidic — causes skin damage quickly)
- Feed leaking back out
- Tube is oversized or undermigrated

**Response:** Report to the district nurse. Do not attempt to tighten the tube yourself. Apply barrier cream to protect the skin while waiting for clinical review.

## Nausea and Vomiting During Feeds

Causes: feed rate too fast, delayed gastric emptying, medication interaction, infection, feed intolerance.

**Response:**
- Stop the feed; allow the person time to settle
- Contact the district nurse or palliative care team
- Do not restart the feed without clinical guidance
- Document the symptoms, timing and volume administered

## Abdominal Pain and Distension

Signs of a serious complication — peritonitis (infection of the abdominal cavity), tube migration, or bowel obstruction.

**Response:** Stop the feed. Do not administer anything. Call 999 if symptoms are severe. Contact your manager and the district nurse.

## When to Call 999

Call 999 (do not wait for the district nurse) if:
- The person has severe respiratory distress, cyanosis, or difficulty breathing
- Severe abdominal pain and/or rigidity
- Signs of anaphylaxis (to feed product)
- Loss of consciousness
- Suspected sepsis: high temperature with confusion, rapid breathing, low blood pressure

## Documentation of Complications

Complete documentation of any complication is essential:
- Time and circumstances of the complication
- Objective description of signs and symptoms
- All actions taken and their outcomes
- All contacts made (time, who, what was advised)
- Any medication given in response (e.g. antiemetic)`;

const l14workbook = `## Learner Workbook — Troubleshooting and Emergencies in PEG Feeding

### Activity 1 — Aspiration

**1.1** List FOUR signs of aspiration occurring during or after a PEG feed.

1. __________ 2. __________
3. __________ 4. __________

**1.2** What is your immediate response if you suspect aspiration?

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 2 — Tube Displacement

**2.1** You arrive at a visit and find the PEG tube is lying on the bed — it has completely come out. The stoma is visible. What should you do?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — When to Call 999

**3.1** List THREE situations in PEG care that warrant calling 999 immediately.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Reflection

What is the most challenging aspect of managing a PEG complication and what would help you feel more confident?

__________________________________________
__________________________________________`;

const l14questions = [
  { question: "If a PEG tube has been completely pulled out, you should:", options: ["Attempt to reinsert it as the stoma will close quickly", "Leave it and visit again tomorrow as the stoma will not close for days", "Not attempt reinsertion; cover the stoma with a clean dressing and contact the district nurse immediately as this is urgent", "Administer the feed through the exposed stoma site"], correctIndex: 2, explanation: "Attempting to reinsert a PEG tube is a clinical procedure requiring trained staff and proper equipment. A PEG stoma can begin to close within hours, making reinsertion impossible without a new procedure. Immediate clinical escalation is required." },
  { question: "Aspiration pneumonia as a complication of PEG feeding is primarily prevented by:", options: ["Giving feeds very slowly over many hours", "Ensuring the person is in an upright position (at least 30°, ideally 45–90°) during feeding and for at least 30 minutes after", "Using a thickened feed", "Only feeding during daylight hours"], correctIndex: 1, explanation: "Positioning is the single most important preventive measure for aspiration in PEG feeding. An upright position allows gravity to assist gastric emptying and reduces the risk of reflux. Never feed a person who is lying flat or is drowsy/unresponsive." },
  { question: "Signs of sepsis in a PEG patient that warrant calling 999 include:", options: ["Slight discomfort at the stoma site", "High temperature WITH confusion, rapid breathing, or very low blood pressure", "Mild nausea during the feed", "Small amount of leakage around the tube"], correctIndex: 1, explanation: "Sepsis is a life-threatening emergency requiring immediate medical attention. The combination of high temperature (or very low temperature) with signs of organ dysfunction — confusion, rapid breathing, low blood pressure — is a 'sepsis red flag'. Delay in treatment worsens outcomes significantly." },
  { question: "Leakage of gastric contents around a PEG tube is particularly concerning because:", options: ["It means the feed is not being absorbed", "Gastric acid is highly corrosive and will rapidly damage the surrounding skin if not managed", "It indicates the person is not hungry", "It means the tube needs to be shortened"], correctIndex: 1, explanation: "Gastric acid (pH 1.5–3.5) is highly corrosive. Leakage around the tube causes rapid skin maceration and breakdown, which can become infected and is very painful. Barrier cream should be applied and the district nurse contacted promptly for tube review." }
];

// ─── Nutrition Lessons 15–18 ──────────────────────────────────────────────

const l15content = `## Principles of Good Nutrition in Home Care

Nutrition is one of the most fundamental aspects of health. In home care, ensuring adequate nutrition for vulnerable people — many of whom have chronic illness, reduced appetite, dysphagia, or cognitive impairment — requires knowledge, observation skills, and the ability to adapt support.

**CQC KLOE:** S1 (Safe care), E1 (Needs assessed), R2 (Responsive to changing needs).

**Legislation:**
- Regulation 14 HSCA 2008 — nutritional and hydration needs
- Care Act 2014 — physical and mental well-being
- Food Safety Act 1990 / Food Safety and Hygiene Regulations 2013

## Macronutrients

The three macronutrients provide energy and structural materials:

### Carbohydrates
- Primary energy source; broken down to glucose
- Simple (sugars — quick release) vs complex (starch and fibre — slow release)
- Dietary fibre (non-digestible carbohydrate) is essential for bowel health
- Adults need approximately 45–65% of calories from carbohydrates

### Proteins
- Essential for tissue building, repair and immune function
- Sources: meat, fish, eggs, dairy, legumes, nuts
- Particularly important for wound healing and muscle maintenance in older adults
- Frail older adults and those with wounds or pressure ulcers have significantly increased protein requirements

### Fats
- Provide energy, fat-soluble vitamins (A, D, E, K), essential fatty acids
- Unsaturated fats (olive oil, oily fish, nuts) promote cardiovascular health
- Saturated fats (red meat, butter, full-fat dairy) should be limited
- In very unwell or end of life patients, a palatable diet takes priority over a 'healthy' one

## Micronutrients: Vitamins and Minerals

Key micronutrients particularly relevant to home care:

| Nutrient | Role | Deficiency consequences |
|---|---|---|
| Vitamin D | Bone health, immune function, muscle function | Bone pain, fractures, falls, immune impairment |
| Vitamin B12 | Nerve function, red blood cell production | Anaemia, peripheral neuropathy, cognitive decline |
| Iron | Oxygen transport (haemoglobin) | Anaemia, fatigue, impaired healing |
| Calcium | Bone and muscle function | Osteoporosis, muscle cramps |
| Zinc | Wound healing, immune function | Poor wound healing, increased infection risk |
| Folate | Cell production, DNA synthesis | Anaemia, neural tube defects |

## Nutrition in Frailty

Frailty is a syndrome of reduced reserve and resistance to stressors. It is characterised by: unintentional weight loss, weakness, slow gait speed, exhaustion, and low physical activity. Malnutrition and frailty are closely linked.

**Clinical Frailty Scale (Rockwood):** Used to grade frailty from 1 (very fit) to 9 (terminally ill). People rated 4–6 are 'mildly to moderately frail' and have significantly higher risks of adverse outcomes including hospital admission and death.

**Nutritional priorities in frailty:**
- Maintain weight — even modest weight loss worsens frailty
- Prioritise protein — 1.0–1.5g/kg/day (compared to 0.8g/kg/day for healthy adults)
- Address micronutrient deficiencies (especially vitamin D)
- Make food enjoyable — texture, temperature, presentation, social context

## Food Fortification

For people with poor appetite, fortifying food adds calories and protein without increasing portion size:

**Practical fortification:**
- Add butter, cream, cheese to mashed potato
- Add whole milk powder to soups, cereals, milky drinks
- Add cream to yoghurt or desserts
- Use full-fat dairy products
- Add nut butters to porridge

Fortification is preferable to prescribing oral nutritional supplements (ONS) as the first step, though ONS may be prescribed by the dietitian if fortification is insufficient.

## The Role of Social Eating

Research consistently shows that people eat more when eating socially. Loneliness and social isolation are significant contributors to poor nutrition in home care clients. Where possible:
- Eat together with the person (if appropriate and agreed)
- Encourage family or friend mealtimes
- Consider referral to community lunch clubs or day services

## Food Safety in the Home

Care workers who prepare food must comply with the Food Safety Act 1990 and Food Safety and Hygiene Regulations 2013:
- Wash hands thoroughly before food preparation
- Check expiry dates and food storage temperatures
- Do not serve food that has been stored incorrectly
- Be aware of the 14 major food allergens (Natasha's Law 2021)
- Use separate boards for raw and cooked food
- Cook food to the correct temperature`;

const l15workbook = `## Learner Workbook — Principles of Good Nutrition

**Standard:** Care Certificate Standard 8 | CQC KLOE: E1, R2

### Activity 1 — Macronutrients

**1.1** Name the three macronutrients and give ONE food source for each.

1. __________ Source: __________
2. __________ Source: __________
3. __________ Source: __________

### Activity 2 — Food Fortification

**2.1** Mr L has dementia and has been losing weight. He will only eat small portions. List THREE practical ways you could fortify his meals to increase his caloric intake.

1. __________________________________________
2. __________________________________________
3. __________________________________________

### Activity 3 — Micronutrients

**3.1** Which vitamin deficiency is particularly common in older adults and is associated with falls? What does this vitamin do?

Vitamin: __________ Function: __________________________________________

### Reflection

Think about the meals you help prepare or assist with. Are there any changes you could make to improve their nutritional value?

__________________________________________
__________________________________________`;

const l15questions = [
  { question: "For frail older adults, recommended daily protein intake is approximately:", options: ["0.4g per kg of body weight", "0.8g per kg of body weight (same as healthy adults)", "1.0–1.5g per kg of body weight, higher than for healthy adults", "3.0g per kg of body weight"], correctIndex: 2, explanation: "Frail older adults have higher protein requirements than healthy adults due to muscle wasting (sarcopenia), impaired absorption, and increased demands from illness or wounds. The current evidence supports 1.0–1.5g/kg/day for frail older adults, particularly those with pressure ulcers or recovering from illness." },
  { question: "Vitamin D deficiency in older adults in home care is associated with:", options: ["Dental decay only", "Impaired bone strength, increased fracture risk, muscle weakness and falls", "Increased skin sensitivity to sunlight", "Improved cognitive function"], correctIndex: 1, explanation: "Vitamin D is essential for calcium absorption and bone mineralisation, muscle function, and immune health. Deficiency is very common in older adults receiving home care (limited sun exposure). It is associated with osteoporosis, fractures, muscle weakness and falls." },
  { question: "Food fortification for a malnourished person in home care is most appropriately achieved by:", options: ["Serving larger portion sizes until the person meets their caloric needs", "Adding high-calorie ingredients (butter, cream, cheese, whole milk powder) to existing meals without increasing portion size", "Prescribing oral nutritional supplements before trying dietary approaches", "Only serving foods from the approved NHS diet plan"], correctIndex: 1, explanation: "Food fortification is the first-line approach to increasing caloric and protein density in people with poor appetite. Adding calorie-dense ingredients to existing foods the person will eat is more palatable and sustainable than increasing portions or immediately prescribing supplements." },
  { question: "The Natasha's Law 2021 (Food Information Amendment Regulations 2021) requires care workers to be aware of:", options: ["Natasha's personal preferences", "The 14 major food allergens, which must be declared on pre-packed food for direct sale", "The maximum temperature for food storage", "The minimum calorie content of meals for vulnerable people"], correctIndex: 1, explanation: "Natasha's Law requires that all food pre-packed for direct sale must clearly label all 14 major allergens. As a care worker, you must be aware of each person's documented allergens and check food labels. Allergen reactions can be life-threatening." }
];

const l16content = `## Hydration in Home Care: Clinical Importance and Practice

Dehydration is one of the most common and preventable causes of hospital admission in older adults. For home care workers, monitoring and supporting hydration is a vital clinical responsibility.

**CQC KLOE:** S1 (Safe care), E1 (Needs assessment), R2 (Responsive to changing needs).

**Legislation:**
- Regulation 14 HSCA 2008 — nutritional and hydration needs
- NICE Guideline CG174 — Intravenous fluid therapy in adults
- NHS England — Hydration guidance for care settings

## Why Older Adults Are at Increased Risk of Dehydration

Several physiological factors increase the risk in older adults:
- **Reduced thirst sensation** — the thirst mechanism becomes less reliable with age; people do not feel thirsty until significantly dehydrated
- **Reduced kidney concentrating ability** — kidneys become less efficient at conserving water
- **Reduced total body water** — older adults have proportionally less body water than younger adults
- **Medications** — diuretics, laxatives, ACE inhibitors all affect fluid balance
- **Cognitive impairment** — dementia and delirium impair the person's ability to recognise thirst, request drinks, or manage drinking independently
- **Fear of incontinence** — some people deliberately restrict fluid intake to avoid accidents; this must be addressed sensitively

## Daily Fluid Requirements

The general recommendation for adults is 1.5–2 litres of fluid per day (approximately 6–8 glasses). This includes water, tea, coffee, juice, soup and food content.

**Higher requirements in:**
- Hot weather or a warm home
- Fever, vomiting or diarrhoea
- Pressure ulcers or wounds
- Elevated blood glucose (diabetes)

**The fluid balance chart:** For people at risk, a 24-hour fluid balance chart records all fluid input (drinks, medications, feeds) and output (urine, vomiting, diarrhoea). While care workers in home care may not monitor output, proactive recording of fluid intake is within scope.

## Signs of Dehydration

### Mild to Moderate Dehydration
- Dry mouth and lips
- Reduced urine output; dark amber or brown urine (normal is pale straw yellow)
- Headache
- Dizziness on standing (postural hypotension — a falls risk)
- Fatigue and weakness
- Confusion or decline in cognitive function (particularly in older adults — dehydration commonly presents as confusion)
- Constipation

### Severe Dehydration
- Very dark or no urine
- Sunken eyes
- Loss of skin turgor (skin tent test — pinch skin on back of hand; if it returns slowly, dehydration may be present — though unreliable in older adults)
- Rapid heart rate
- Low blood pressure
- Reduced consciousness

**Report any signs of dehydration to your manager and the district nurse. Moderate-severe dehydration requires clinical assessment and may require hospital admission.**

## Supporting Adequate Fluid Intake

### Proactive Offering
- Offer drinks at every visit — do not wait to be asked
- Offer a variety: tea, coffee, juice, squash, soup, milk, water
- Offer warm drinks in cooler weather; cold drinks in hot weather
- Offer small amounts frequently rather than large amounts infrequently

### Addressing Barriers
- **Fear of incontinence:** reassure; discuss with the clinical team; consider a toileting schedule; ensure the toilet is accessible
- **Difficulty drinking:** use appropriate adapted cups or straws; ensure the person is upright; check for dysphagia
- **Dementia:** offer drinks as a social activity; use familiar cups/mugs; try different drinks; offer at times of day when the person is most alert
- **Medication taste:** use juice or squash to improve palatability of medications

### Food-Based Hydration
Fruits, vegetables and soups contribute to fluid intake:
- Cucumber, lettuce and watermelon are >95% water
- Soups and broths provide significant hydration
- Yoghurt and smoothies contribute to fluid balance

## Monitoring and Recording

For people at nutritional or hydration risk:
- Record fluid intake at each visit using the care plan fluid chart
- Note the type and approximate quantity of drink
- Flag if the person has refused to drink or consumed significantly less than usual
- Document any symptoms and report to your manager`;

const l16workbook = `## Learner Workbook — Hydration in Home Care

### Activity 1 — Dehydration Signs

**1.1** List FOUR clinical signs that might indicate a person is dehydrated.

1. __________ 2. __________
3. __________ 4. __________

### Activity 2 — Barriers to Hydration

**2.1** Mrs V deliberately avoids drinking because she is worried about being incontinent. How would you approach this sensitively?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Monitoring

**3.1** What colour should normal healthy urine be? What does very dark urine indicate?

Normal: __________ Dark urine: __________________________________________

### Reflection

Are there any people you support who you are concerned about regarding fluid intake? What additional steps could you take?

__________________________________________
__________________________________________`;

const l16questions = [
  { question: "In older adults, the most common reason dehydration occurs before they ask for water is:", options: ["They prefer not to drink", "The thirst mechanism becomes less reliable with age, meaning they do not feel thirsty until significantly dehydrated", "They are on fluid restriction", "Cognitive impairment always prevents drinking"], correctIndex: 1, explanation: "The thirst mechanism becomes less accurate and less sensitive with age. Older adults may be significantly dehydrated before experiencing thirst. This is why proactive, regular offering of fluids is essential in home care — you cannot wait for the person to ask." },
  { question: "Sudden confusion or a worsening in cognitive function in an older adult receiving home care should prompt:", options: ["An immediate call to the family to manage behaviour", "Assessment and treatment for a possible physical cause including dehydration and UTI before assuming cognitive decline", "An urgent referral to a psychiatrist", "No action if the person has a diagnosis of dementia"], correctIndex: 1, explanation: "Acute confusion in older adults is frequently caused by physical factors — UTI, dehydration, constipation, medication changes. These causes are treatable. Attributing sudden confusion to 'their dementia' without clinical assessment is a common and potentially dangerous error." },
  { question: "The minimum daily fluid intake recommended for most adults is:", options: ["500ml (2 cups)", "750ml (3 cups)", "1.5–2 litres (6–8 glasses)", "3 litres (12 glasses)"], correctIndex: 2, explanation: "The general recommendation is 1.5–2 litres of fluid daily from all sources (drinks and food moisture). Requirements are higher in hot weather, fever, or when taking medications that affect fluid balance. This recommendation applies to healthy adults; clinical conditions may modify this." },
  { question: "The urine colour that indicates adequate hydration is:", options: ["Dark amber", "Brown", "Pale straw yellow to light yellow", "Colourless at all times"], correctIndex: 2, explanation: "Normal hydrated urine is pale straw yellow. Dark amber or brown urine indicates concentrated urine and is a sign of dehydration. Colourless urine may indicate over-hydration. Urine colour charts are a simple, validated tool for assessing hydration status." }
];

const l17content = `## Special Diets, Therapeutic Diets, and Allergen Awareness

Dietary requirements in home care extend beyond personal preferences. Medical conditions, cultural practices, religious observances, and therapeutic needs all shape what a person should and should not eat. Understanding these requirements — and following them precisely — is a clinical and legal responsibility.

**CQC KLOE:** R1 (Person-centred, responsive to individual needs), S1 (Safe care — allergen management).

**Legislation:**
- Food Information (Amendment) Regulations 2021 (Natasha's Law)
- Regulation 9 HSCA 2008 — person-centred care (including food preferences)
- Regulation 14 — nutritional needs

## Therapeutic Diets

### Diabetic Diet
People with Type 1 or Type 2 diabetes require carbohydrate management to maintain stable blood glucose.
- Aim for consistent carbohydrate portions at each meal
- Prioritise low-GI (glycaemic index) foods — wholegrains, legumes, vegetables
- Avoid large quantities of refined sugars — sweets, sugary drinks, white bread
- Regular mealtimes are important, particularly for people taking insulin or sulfonylureas
- Document meal intake and report if a person with diabetes has not eaten (risk of hypoglycaemia, particularly if insulin has been administered)

### Renal Diet
People with chronic kidney disease (CKD) may require restriction of:
- **Potassium** — found in bananas, tomatoes, potatoes, oranges; accumulates with impaired kidneys causing cardiac arrhythmias
- **Phosphate** — found in dairy, nuts, fizzy drinks
- **Sodium (salt)** — reduces fluid retention
- **Fluid restriction** — depending on the stage of CKD and dialysis status

**Do not serve potassium-rich foods to a person on a renal diet without confirming it is permitted in their care plan.**

### Low-Sodium Diet
Prescribed for hypertension, heart failure, kidney disease. Avoid adding salt, processed foods, pickled foods, cured meats, tinned foods with brine.

### Low-Fat Diet
Prescribed for hypercholesterolaemia, cardiovascular disease, certain digestive conditions (pancreatitis). Avoid fried foods, pastry, cream, fatty meats.

### Fortified/High-Calorie Diet
For malnutrition and underweight. See Lesson 15.

## Cultural and Religious Dietary Requirements

| Dietary Practice | Requirements |
|---|---|
| **Halal** (Muslim) | No pork or pork products; no alcohol in preparation; meat must be slaughtered according to Islamic rite |
| **Kosher** (Jewish) | No pork or shellfish; meat and dairy must not be mixed; kosher slaughter required |
| **Hindu** | Often vegetarian; many avoid beef; some avoid eggs |
| **Jain** | Strict vegetarianism; no root vegetables (onion, garlic, carrots — seen as harming living organisms) |
| **Buddhist** | Often vegetarian; may vary by tradition |
| **Seventh-Day Adventist** | Often vegetarian; no caffeine; some avoid meat entirely |

**Never assume a person's dietary requirements based on their ethnicity or religion — always ask and document.**

## Vegetarian and Vegan Diets

Vegetarian diets (no meat/fish) and vegan diets (no animal products including dairy and eggs) require careful nutritional planning to avoid deficiency:
- **Vitamin B12** — found only in animal products; vegans require supplementation
- **Iron** — plant-based iron (non-haem) is less well-absorbed; consume with vitamin C to improve absorption
- **Omega-3** — limited plant sources (walnuts, flaxseed, chia); algae-based supplements available
- **Calcium** — fortified plant milks, tofu, leafy greens

## The 14 Major Food Allergens (Natasha's Law 2021)

All care workers who prepare or serve food must be aware of the 14 major allergens:
1. Celery
2. Cereals containing gluten (wheat, rye, barley, oats)
3. Crustaceans (prawns, crabs, lobsters)
4. Eggs
5. Fish
6. Lupin
7. Milk
8. Molluscs (mussels, oysters, squid)
9. Mustard
10. Peanuts
11. Sesame
12. Soybeans
13. Sulphur dioxide and sulphites
14. Tree nuts (almonds, cashews, walnuts, etc.)

**Allergen reactions can be life-threatening.** Always check the care plan for documented allergies before preparing or serving food. In the event of an anaphylactic reaction, call 999 immediately.`;

const l17workbook = `## Learner Workbook — Special Diets and Allergens

### Activity 1 — Therapeutic Diets

**1.1** Mrs P has stage 4 chronic kidney disease. Her care plan states she should avoid high-potassium foods. Which of the following foods should she AVOID? Circle them:

Pasta / Banana / White bread / Orange juice / Chicken / Tomato / Egg

### Activity 2 — Religious Dietary Requirements

**2.1** Mr A is Muslim and observes halal dietary requirements. List TWO things you would need to check before preparing his meal.

1. __________________________________________
2. __________________________________________

### Activity 3 — Allergens

**3.1** List the 14 major food allergens.

1. __________ 2. __________ 3. __________
4. __________ 5. __________ 6. __________
7. __________ 8. __________ 9. __________
10. __________ 11. __________ 12. __________
13. __________ 14. __________

### Reflection

Is there anyone on your caseload with a specific dietary requirement you feel unsure about? What steps will you take to clarify this?

__________________________________________
__________________________________________`;

const l17questions = [
  { question: "A person with chronic kidney disease (CKD) requires restriction of potassium in their diet because:", options: ["Potassium is not found in natural foods", "Impaired kidneys cannot excrete excess potassium, leading to dangerous accumulation that can cause cardiac arrhythmias", "Potassium causes hypertension in CKD", "Restriction of potassium improves kidney function"], correctIndex: 1, explanation: "Healthy kidneys regulate potassium excretion efficiently. In CKD, this ability is impaired. Elevated serum potassium (hyperkalaemia) affects cardiac muscle conduction and can cause dangerous arrhythmias, including ventricular fibrillation. Potassium restriction is a critical dietary requirement in CKD." },
  { question: "Natasha's Law (Food Information Amendment Regulations 2021) requires:", options: ["All restaurants to ban the 14 major allergens", "Labelling of all 14 major allergens on food pre-packed for direct sale, and awareness of these allergens in care settings", "Care providers to conduct allergen testing for all service users annually", "Only hospitals to maintain allergen records"], correctIndex: 1, explanation: "Natasha's Law requires that all food pre-packed for direct sale must be labelled with all ingredients and all 14 major allergens must be highlighted. In care settings, it reinforces the obligation to document allergens, check food labels, and never serve an allergen to someone with a documented allergy." },
  { question: "A person following a vegan diet is at particular risk of deficiency in:", options: ["Vitamin C and vitamin E", "Vitamin B12, which is found only in animal products", "Vitamin A", "Vitamin K"], correctIndex: 1, explanation: "Vitamin B12 is found exclusively in animal-derived foods (meat, fish, dairy, eggs). Vegans are at high risk of B12 deficiency, which causes irreversible neurological damage and megaloblastic anaemia if untreated. All vegans require B12 supplementation or regular consumption of fortified foods." },
  { question: "A service user with diabetes has not eaten their lunch but their morning insulin has already been administered. You should:", options: ["Not be concerned as missing a meal is common", "Encourage them to eat later and not report it", "Be concerned about hypoglycaemia; encourage small amounts of carbohydrate if safe, document, and report immediately to your manager and the district nurse", "Give an additional insulin dose to balance the uneaten meal"], correctIndex: 2, explanation: "Insulin acts to lower blood glucose. If a person has received insulin but has not eaten, they are at risk of hypoglycaemia — low blood glucose — which can be life-threatening. Care workers must recognise this risk, document meal intake, and report missed meals in insulin-dependent patients immediately." }
];

const l18content = `## Dysphagia: Assessment, Management and Texture Modification

Dysphagia (difficulty swallowing) is one of the most common and potentially dangerous conditions encountered in home care. It affects approximately 40% of people with dementia, 50% of stroke survivors, and a significant proportion of people with Parkinson's disease, MND and head and neck cancer.

**CQC KLOE:** S1 (Safe care), E1 (Clinical needs assessed), R2 (Responsive to needs).

**Legislation:**
- Regulation 12 HSCA 2008 — safe care including prevention of aspiration
- Regulation 14 — nutritional needs
- NICE Guideline NG128 — Stroke (includes dysphagia management)

## Understanding Swallowing

Normal swallowing involves four phases:
1. **Oral preparatory phase** — food is chewed, mixed with saliva and formed into a bolus
2. **Oral phase** — tongue pushes the bolus to the back of the throat
3. **Pharyngeal phase** — the swallow reflex is triggered; airway is protected by the epiglottis
4. **Oesophageal phase** — food travels through the oesophagus to the stomach

Dysphagia can affect any phase. Failure of airway protection in phase 3 leads to aspiration.

## Causes of Dysphagia

- **Neurological:** stroke, Parkinson's disease, MND, MS, dementia, traumatic brain injury
- **Structural:** head and neck cancer, oesophageal stricture, laryngeal problems
- **Cognitive:** dementia (person forgets to chew, swallow timing impaired)

## Recognising Dysphagia

Signs during eating and drinking — report any of these immediately:
- Coughing, choking or throat-clearing during or after swallowing
- Wet, gurgly or hoarse voice after eating/drinking
- Residue in the mouth after swallowing (pouching)
- Drooling or difficulty controlling food in the mouth
- Reluctance to eat or drink
- Mealtimes taking excessively long (>30 minutes)
- Recurrent chest infections (aspiration pneumonia)
- Unexplained weight loss
- Signs of distress during eating

**Aspiration is not always visible.** Silent aspiration — food/fluid entering the airway without triggering a cough — occurs in 40% of post-stroke dysphagia patients. Regular observation and reporting are essential.

## Speech and Language Therapy (SALT) Assessment

Dysphagia must be formally assessed by a Speech and Language Therapist (SALT). SALT recommendations are documented in the care plan and must be followed precisely.

**Your role:** if you observe signs of dysphagia or a change in swallowing function, report immediately to your manager. Do not change food/drink consistency without SALT guidance.

## The IDDSI Framework

The International Dysphagia Diet Standardisation Initiative (IDDSI) framework standardises food and drink consistency levels globally, replacing the previous framework in 2019. Home care organisations must follow IDDSI terminology.

**Drink levels (0–4):**
- Level 0: Thin (water, juice — normal)
- Level 1: Slightly thick
- Level 2: Mildly thick
- Level 3: Moderately thick
- Level 4: Extremely thick (flows slowly like honey)

**Food levels (3–7):**
- Level 3: Liquidised
- Level 4: Puréed
- Level 5: Minced and moist
- Level 6: Soft and bite-sized
- Level 7: Regular (normal texture)

**You must prepare and serve food and drink at EXACTLY the level specified in the care plan.** Serving the wrong consistency can cause aspiration.

## Preparing Texture-Modified Food

- Use a high-powered blender for smooth, lump-free purées
- Strain purées if necessary to remove lumps
- Use thickening agents for drinks as specified (measure accurately — incorrect thickness can also cause harm)
- Ensure the consistency is consistent throughout (no unmixed lumps in a purée)
- Present food attractively — texture-modified diets can cause loss of dignity and appetite if poorly presented
- Flavour and temperature are important — do not mix all foods together

## Medication in Dysphagia

Many people with dysphagia have difficulty swallowing tablets. Options:
- Liquid medication (prescribable for many drugs)
- Dispersible tablets
- Crushing — only if pharmacist confirms this is safe for the specific medication (many cannot be crushed — see Lesson 12 note)
- Patches or injections as alternatives

**Never crush medication without pharmacist confirmation.**`;

const l18workbook = `## Learner Workbook — Dysphagia Awareness

### Activity 1 — Signs of Dysphagia

**1.1** List FIVE signs of dysphagia you might observe during a mealtime.

1. __________ 2. __________
3. __________ 4. __________
5. __________

### Activity 2 — IDDSI Framework

**2.1** A person's SALT assessment recommends IDDSI Level 5 food and Level 3 drinks. What does this mean in practical terms?

Food Level 5 (Minced and moist): __________________________________________
Drink Level 3 (Moderately thick): __________________________________________

### Activity 3 — Silent Aspiration

**3.1** What is silent aspiration and why is it particularly dangerous?

__________________________________________
__________________________________________
__________________________________________

### Reflection

If a person on a puréed diet tells you they are embarrassed by how their food looks and wishes they could eat normal food, how would you respond?

__________________________________________
__________________________________________`;

const l18questions = [
  { question: "Silent aspiration is defined as:", options: ["Aspiration that only occurs in sleeping patients", "Food or liquid entering the airway without triggering a cough or obvious signs of choking", "Aspiration of thin liquids only", "Aspiration that is detected by a care worker before clinical staff are informed"], correctIndex: 1, explanation: "Silent aspiration is aspiration without the normal protective cough reflex. It is particularly dangerous because neither the person nor the observer is aware it is happening. It occurs in approximately 40% of people with post-stroke dysphagia and leads to recurrent aspiration pneumonia. Regular observation for subtle signs and changes in chest health is essential." },
  { question: "The IDDSI framework standardises food and drink textures for people with dysphagia. Which IDDSI level describes a normal, unmodified food texture?", options: ["Level 4 (Puréed)", "Level 5 (Minced and moist)", "Level 6 (Soft and bite-sized)", "Level 7 (Regular)"], correctIndex: 3, explanation: "IDDSI Level 7 (Regular) describes a normal, everyday food texture with no modification. The framework ranges from Level 0 (thin liquids) through Level 7 (regular). The IDDSI framework replaced the previous UK national descriptors in 2019 and provides globally standardised terminology." },
  { question: "If you observe a person coughing every time they swallow a drink during your visit, you should:", options: ["Continue the meal but offer smaller sips", "Add ice to the drink to improve swallowing", "Stop offering the drink; sit the person upright; report immediately to your manager and do not offer any oral fluids until SALT assessment is arranged", "Encourage them to drink through a straw instead"], correctIndex: 2, explanation: "Coughing on swallowing is a sign of possible dysphagia and aspiration risk. You must stop offering the food/drink, ensure the person is upright, report immediately to your manager, and not offer any oral fluids until a SALT assessment has been completed and IDDSI recommendations provided." },
  { question: "Before crushing a tablet to administer via a PEG tube or for a person with dysphagia, you must:", options: ["Crush it quickly before the person notices", "Confirm with the pharmacist that this specific tablet can be safely crushed, as many cannot (slow-release, enteric-coated, etc.)", "Ask a family member for permission", "Check whether the person has swallowed tablets before"], correctIndex: 1, explanation: "Many tablets cannot be crushed safely. Slow-release tablets — if crushed — release the entire dose at once (overdose risk). Enteric-coated tablets — designed to dissolve in the intestine rather than the stomach — lose their protective coating. Pharmacist guidance is mandatory before crushing any medication." }
];

// ─── Moving & Handling Lessons 19–22 ──────────────────────────────────────

const l19content = `## Moving and Handling: Legislation, Principles and Risk Assessment

Safe moving and handling is one of the most important clinical and health and safety responsibilities in home care. Back injuries from incorrect manual handling are the single most common cause of occupational injury among care workers. For the people you support, incorrect moving and handling causes pain, injury, loss of dignity and, in the worst cases, death.

**CQC KLOE:** S1 (Safe care), S4 (Environment safe), W2 (Safety culture).

**Key Legislation:**
- Health and Safety at Work Act 1974 (HSAWA) — general duty of care
- Manual Handling Operations Regulations 1992 (as amended 2002) — specific moving and handling duties
- Management of Health and Safety at Work Regulations 1999 — risk assessment
- Lifting Operations and Lifting Equipment Regulations 1998 (LOLER) — inspection of hoists and lifting equipment
- Provision and Use of Work Equipment Regulations 1998 (PUWER) — safe equipment
- Human Rights Act 1998 — Article 8 (dignity in personal care)
- Equality Act 2010 — moving and handling support must not be unduly restrictive

## Manual Handling Operations Regulations 1992

The Regulations impose a hierarchy of controls on employers:

1. **Avoid** manual handling operations that involve a risk of injury, so far as is reasonably practicable
2. **Assess** the risk from manual handling operations that cannot be avoided
3. **Reduce** the risk of injury from those operations, so far as reasonably practicable

**Key Regulation 4 duties:**
- Employees must follow safe systems of work put in place
- Use equipment provided correctly
- Cooperate with the employer on health and safety
- Inform the employer of any hazardous manual handling activity not covered by the assessment

## The TILE Framework

Every manual handling task should be assessed using TILE:

### T — Task
What is being done?
- Consider: lifting, lowering, pushing, pulling, carrying, twisting
- Is the load awkward or unstable?
- Does the task require awkward postures?

### I — Individual
Who is doing it?
- Health conditions, pregnancy, recent injury, fitness level
- Training and competency
- Familiarity with the person and the environment

### L — Load
What is being handled?
- Weight, bulk, size, shape, stability
- For people: their weight, ability to assist (level of cooperation), unpredictability

### E — Environment
What is the environment like?
- Space available — adequate to perform the task safely
- Floor surface — level, non-slip
- Lighting
- Temperature
- Presence of stairs, narrow corridors, clutter

## Anatomy of Safe Manual Handling

Understanding basic spinal anatomy helps you understand why technique matters:

The spine has 33 vertebrae divided into: cervical (neck), thoracic (mid-back), lumbar (lower back), sacral, and coccyx. The lumbar region carries the greatest load and is most vulnerable to injury.

**Intervertebral discs** — cushions between vertebrae that absorb shock. Under excessive load (particularly twisting and bending combined), these can prolapse (slip), causing severe pain, nerve compression, and long-term disability.

**Safe posture principles:**
- Keep the back straight (neutral spine) — not rigid, but avoiding rounding
- Bend at the knees and hips, not the waist
- Keep the load close to the body
- Turn with your feet — never twist the spine
- Avoid simultaneous lifting and twisting
- Take a stable, wide-based stance

## Individual Moving and Handling Plans

Every person receiving home care must have an individual moving and handling plan in their care plan. This should be completed with input from the occupational therapist (OT) and/or physiotherapist and must include:
- Method of each transfer (e.g. "sit to stand using Sara Stedy")
- Equipment required and its location
- Number of staff required (one person, two-person, or hoist)
- Person's level of assistance and cooperation
- Any precautions (recent surgery, pain, fragile bone, pressure areas)
- Risk rating

**Never deviate from the moving and handling plan without discussion and retraining.**

## When NOT to Lift

You must NEVER manually lift a person from the floor or carry out a full manual lift. This is not only dangerous for you — it is dangerous and undignified for the person.

**If a person falls:** do not attempt to lift them. Follow the floor management protocol:
1. Ensure the person is safe and not acutely injured
2. Call for help — your manager and/or district nurse
3. Keep the person warm and comfortable while waiting
4. Document the fall and all actions taken`;

const l19workbook = `## Learner Workbook — Moving and Handling Principles

**Standard:** Care Certificate Standard 13 | CQC KLOE: S1, S4

### Activity 1 — TILE Assessment

**1.1** You need to assist a service user from their chair to a commode. Complete a TILE assessment:

T (Task): __________________________________________
I (Individual): __________________________________________
L (Load): __________________________________________
E (Environment): __________________________________________

### Activity 2 — Legislation

**2.1** The Manual Handling Operations Regulations 1992 set out a hierarchy of control. What are the THREE steps in this hierarchy?

1. __________ 2. __________ 3. __________

### Activity 3 — Safe Posture

**3.1** List FOUR principles of safe posture when performing a moving and handling task.

1. __________ 2. __________
3. __________ 4. __________

### Activity 4 — After a Fall

**4.1** You arrive at a visit to find a service user on the floor, conscious and saying their hip hurts. What should you do?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Is there a moving and handling task you regularly do that you feel uncertain about? What steps will you take?

__________________________________________
__________________________________________`;

const l19questions = [
  { question: "LOLER 1998 (Lifting Operations and Lifting Equipment Regulations) is relevant to home care because:", options: ["It regulates the lifting of boxes and deliveries", "It requires that hoists, slings, and lifting equipment are regularly inspected and maintained, and that lifting operations are properly planned", "It covers the manual lifting of people by care workers", "It applies only to industrial workplaces"], correctIndex: 1, explanation: "LOLER 1998 requires that lifting equipment (including hoists, slings and stair lifts used in home care) is of adequate strength, properly maintained, examined by a competent person at specified intervals, and that lifting operations are properly planned and supervised. Hoist inspections must be documented." },
  { question: "The Manual Handling Operations Regulations 1992 require employers to approach manual handling risks in which order?", options: ["Assess, then avoid, then reduce", "Avoid (if possible), assess (if unavoidable), reduce risk", "Reduce first, then assess, then avoid", "Report, assess, eliminate"], correctIndex: 1, explanation: "The Regulations (Regulation 4) require a hierarchy: first AVOID manual handling that creates risk (so far as reasonably practicable); then ASSESS any unavoidable manual handling; then REDUCE the risk from those operations to the lowest reasonably practicable level." },
  { question: "Why should you NEVER manually lift a person from the floor without specialist equipment?", options: ["It takes too long", "Manual lifting from the floor creates extreme spinal loading, risks injury to both the worker and the person, and cannot maintain dignity", "It requires two staff members", "You are not insured to do so"], correctIndex: 1, explanation: "Lifting a person from the floor manually creates extreme forces on the spine, high risk of musculoskeletal injury for the care worker, and risk of further injury to the person (particularly if they have a hip fracture or other injury). It must never be attempted. Use floor management protocols and specialist equipment." },
  { question: "An individual moving and handling plan must be completed for each person you support. This plan should be developed with input from:", options: ["The service user's family only", "The care worker who knows the person best", "The occupational therapist (OT) and/or physiotherapist, with input from the person and their family", "CQC inspectors"], correctIndex: 2, explanation: "Individual moving and handling plans require professional input from occupational therapists and/or physiotherapists who can assess the person's specific needs, abilities, and the safest equipment and techniques. The plan should also involve the person receiving care. Care workers implement the plan — they do not create it unilaterally." }
];

const l20content = `## Hoists and Specialist Moving and Handling Equipment

The use of hoists and specialist equipment is a key clinical skill in home care. Hoists must be used for people who cannot weight-bear or where manual handling would create an unacceptable risk of injury. Understanding equipment types, sling selection, and safe operation is a competency all relevant care workers must achieve.

**CQC KLOE:** S1 (Safe care), S4 (Equipment safe), W2 (Safety culture).

**Legislation:**
- LOLER 1998 — inspection and thorough examination of hoists
- PUWER 1998 — safe equipment, maintenance, training
- Manual Handling Operations Regulations 1992

## Types of Hoists

### Mobile (Freestanding) Hoist
- Free-standing wheeled hoist suitable for most transfers
- Available in various leg-spread configurations (leg spreads must be wide enough for the chair/bed)
- Maximum weight capacity is clearly marked — MUST be checked against the person's weight before use
- Requires adequate floor space and manoeuvring room

### Ceiling (Overhead Track) Hoist
- Fixed overhead track system; motor travels along the track
- Requires no floor space manoeuvring
- Often safer in confined spaces (bathrooms, narrow corridors)
- Must be professionally installed; tracked regularly for integrity

### Stand Aid / Active Hoist
- Used for people with some weight-bearing ability and upper body strength
- Examples: Sara Stedy, Molift Raiser
- Reduces work for care workers and maintains the person's ability
- Requires specific assessment from OT — not appropriate for all

### Bath Hoist / Bath Lift
- Allows transfer in and out of the bath safely
- Various types: electric bath lifts, bath boards, bath transfer benches

## Hoist Pre-Use Checks (LOLER Compliance)

Before every use, check the hoist:
- **LOLER inspection date:** check the label — if the hoist has not been inspected within the required period (typically 6 months), do not use and report immediately
- **Overall condition:** check for cracks, corrosion, loose components
- **Battery level** (powered hoists): sufficient charge for the transfer
- **Spreader bar / hanger:** correctly attached and secure
- **Brakes:** lock when applied

**If the hoist fails any check — do not use it. Contact your manager and report.**

## Sling Selection

Using the wrong sling causes injury and can result in the person falling from height.

### Rules for Sling Selection:
- Use ONLY the sling specified in the individual moving and handling plan
- The sling must be the correct type for the transfer (universal, toileting, bathing, hammock)
- Size must be correct — check the label; sling size is stamped on every sling
- Inspect the sling before each use: seams, loops, labels (faded or missing labels mean the sling cannot be used — weight-rated information lost)
- Slings must be LOLER inspected; check the label for the inspection date

### Sling Types:
| Type | Use |
|---|---|
| Universal/standard | General transfers — chair to bed, bed to chair |
| Toileting sling | Transfers to and from toilets — open base design |
| Bathing/hammock | Supine (lying) transfers into bath or for full body support |
| Standing sling | For standing hoists — person must have some weight-bearing ability |

## Safe Hoist Procedure (Two-Person)

Most hoist transfers require two trained care workers:

1. Check hoist (as above); assemble and position
2. Explain the procedure to the person; obtain consent
3. Apply the sling (correct type, correct size, correct position — check seating, leg loops)
4. Attach sling loops to spreader bar — correct colour hooks on correct-coloured loops (if colour-coded)
5. Gently raise the person just off the surface — pause and check: is the sling comfortable? Is the person secure?
6. One worker operates the hoist; one supports the person and guides the transfer
7. Lower slowly and carefully to the destination surface
8. Remove sling after transfer (unless the care plan specifies leaving in situ)
9. Document the transfer and any concerns

**Slings left in situ under a person for extended periods cause pressure damage. Only leave in place if specifically directed by OT with documented risk management.**`;

const l20workbook = `## Learner Workbook — Using Hoists and Equipment

### Activity 1 — LOLER Checks

**1.1** List FOUR pre-use checks you should carry out on a mobile hoist before use.

1. __________ 2. __________
3. __________ 4. __________

**1.2** If the hoist inspection date label shows it has not been inspected within the required period, what should you do?

__________________________________________

### Activity 2 — Sling Selection

**2.1** Why is it important to use only the sling specified in the care plan?

__________________________________________
__________________________________________

**2.2** What are THREE things you should check on a sling before using it?

1. __________ 2. __________ 3. __________

### Activity 3 — Sling Types

**3.1** Which type of sling should be used for a transfer to/from the toilet?

__________________________________________

### Reflection

Have you ever encountered a hoist that gave you concern? What did you do and what would you do now?

__________________________________________
__________________________________________`;

const l20questions = [
  { question: "Under LOLER 1998, hoists used in home care must be inspected by a competent person. The typical inspection interval is:", options: ["Every 12 months only", "Every 6 months", "Every 5 years", "Only when a fault is reported"], correctIndex: 1, explanation: "LOLER 1998 requires that lifting equipment (including hoists) is thoroughly examined by a competent person: at least every 6 months for equipment used to lift people, and every 12 months for other lifting equipment. If the inspection is overdue, the hoist must not be used." },
  { question: "If you arrive at a visit and the sling has faded or missing labels, you should:", options: ["Use it anyway if it looks structurally sound", "Do not use it — missing or faded labels mean the sling cannot be verified as safe and should be taken out of service", "Use a larger size as a precaution", "Attach it to any spreader bar available"], correctIndex: 1, explanation: "The label on a sling contains the weight rating, size, and care instructions. Without a legible label, the sling's safety rating cannot be confirmed. Using an unlabelled sling is unsafe and potentially unlawful under LOLER/PUWER. Report and replace." },
  { question: "For most hoist transfers in home care, how many trained care workers are required?", options: ["One trained care worker is sufficient for all hoist transfers", "Two trained care workers", "Three for mobile hoists, two for ceiling hoists", "The number does not matter as the hoist does all the work"], correctIndex: 1, explanation: "Most hoist transfers require two trained care workers — one to operate the hoist controls and one to support and guide the person. This ensures safety, prevents the person being left unguarded during the transfer, and allows correct positioning in the sling." },
  { question: "Leaving a sling in situ under a person for long periods of time (not specified in the care plan) is harmful because:", options: ["It wastes the sling's lifespan", "It causes pressure damage to the skin and tissues in the areas under the sling loops and seams", "It prevents the person from mobilising independently", "It is against LOLER regulations to leave slings attached to hoists"], correctIndex: 1, explanation: "Slings, particularly loop areas and seams, create localised pressure on the skin when left in situ. This causes pressure damage, which can progress rapidly in vulnerable individuals. Slings should be removed after transfers unless there is a specific OT-documented clinical reason for leaving them in place." }
];

const l21content = `## Manual Handling Techniques: Safe Practice Without Equipment

While hoists and equipment are used for high-risk transfers, care workers regularly perform lower-level manual handling tasks: repositioning, assisting with sit-to-stand, guiding, and using slide sheets. Understanding correct technique protects both you and the person you support.

**CQC KLOE:** S1 (Safe care), S4 (Equipment used safely).

## Handling Belts and Transfer Belts

A handling (or gait) belt is a belt worn around the person's waist to provide a safer grip during assisted standing and walking. It avoids gripping the person's arm or clothing (risk of falls and bruising).

**Rules for handling belts:**
- Only use if specified in the moving and handling plan
- Check the condition before use (stitching, buckle integrity)
- Fit firmly but not tightly — you should be able to slip your fingers under the belt
- Grip the belt — do not pull the person's arm, wrist or shoulder
- Never use a belt as a lifting device to raise a person from the floor

## Slide Sheets

Slide sheets (also called sliding sheets) reduce friction during repositioning, enabling repositioning with minimal force and reduced injury risk.

**Types:**
- **Flat/single slide sheet:** A single slippery sheet placed under the person
- **Tubular/roller sheet:** Two sheets joined at each end — the person lies on one layer while the care worker pushes against the other, which slides
- **Transfer boards with slide material:** For seated transfers

**Uses:**
- Moving a person up the bed (in combination with flat slide sheet or roller slide)
- Lateral repositioning in bed
- Moving from bed to trolley
- Leg lifts when applying slide sheets

**Safe technique:**
1. Explain to the person what you are doing
2. Check the slide sheet condition (tears, stitching)
3. Work with a colleague where required by the care plan
4. Use your body weight (lean forward and back) rather than pulling with arm strength
5. Keep your back in neutral position — bend at hips and knees
6. Move in small, smooth increments — not large, jerky movements

## Assisted Sit-to-Stand

Assisting a person to stand from a seated position is one of the most common manual handling tasks in home care.

**Active assistance (person can weight-bear):**
1. Ensure the chair is at the correct height (feet flat on the floor, hips at 90°)
2. Ensure the person's feet are flat on the floor and slightly apart
3. Ensure the person leans forward — "nose over toes" before standing
4. On a verbal cue ("ready, 1,2,3 up"), assist the person to stand by supporting at the shoulders/handling belt — do NOT pull up under the arms
5. Do not rush — allow the person to push through their feet and use their own strength

**Passive assistance (person cannot weight-bear):** Hoist must be used.

## Lateral (Side) Repositioning in Bed

To reposition a person to one side:
1. Use a slide sheet
2. Move the person to the far side of the bed first (one section at a time: shoulders, then hips, then legs)
3. Flex the knees (if able)
4. Roll the person towards you slowly and smoothly
5. Use pillows/positioning aids to maintain the new position as specified in the care plan

## Turning Schedule for Pressure Area Prevention

People at risk of pressure damage require regular repositioning (minimum 2-hourly if unable to reposition themselves). Document each turn with the time and position. Use a turning clock chart if provided.

## Leg Lifts (Lifting a Person's Legs)

When assisting someone into bed or onto a couch:
1. Do not cradle the whole leg from below — this puts full weight through your spine
2. Cup the heel; support under the calf; maintain the leg straight during the lift
3. Use a slide sheet to reduce friction when moving the legs along the bed

## Communication During Handling

Person-centred manual handling always includes communication:
- Explain what you are about to do
- Agree a signal ("ready, 1,2,3...")
- Tell the person what you need from them
- Reassure throughout
- Stop if the person expresses pain or distress — and report`;

const l21workbook = `## Learner Workbook — Manual Handling Techniques

### Activity 1 — Assisted Stand

**1.1** List the steps for assisting a person from sitting to standing who has some weight-bearing ability.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 2 — Slide Sheets

**2.1** What is the main purpose of a slide sheet in manual handling?

__________________________________________
__________________________________________

**2.2** You need to reposition a person up the bed using a slide sheet. How many care workers would typically be needed?

__________________________________________

### Activity 3 — Handling Belts

**3.1** When fitting a handling belt, what is a simple way to check it is the correct tightness?

__________________________________________

### Reflection

Think about a manual handling task you perform regularly. Are you following the exact technique from your training? If not, what will you change?

__________________________________________
__________________________________________`;

const l21questions = [
  { question: "When assisting a person to stand from a seated position, the most important preparatory step for the person is:", options: ["The care worker positioning themselves directly behind the person", "Ensuring the person leans forward so their 'nose is over their toes' before attempting to stand", "Ensuring the television is off to reduce distractions", "Removing any footwear to reduce slipping risk"], correctIndex: 1, explanation: "'Nose over toes' — leaning the trunk forward to shift the person's centre of gravity over their feet — is biomechanically essential for efficient, safe standing. Without this, the person's weight is behind their feet and standing requires much greater effort and instability." },
  { question: "A tubular slide sheet works by:", options: ["Lifting the person clear of the bed surface", "Creating a frictionless interface between two layers of material so the person can be repositioned with minimal force", "Applying heat to relax muscles before repositioning", "Providing support for the spine during transfers"], correctIndex: 1, explanation: "Tubular (roller) slide sheets consist of two layers joined at each end. The person lies on the inner layer; when the outer layer is pushed or pulled, the inner layer moves with the person, creating a frictionless slide. This drastically reduces the force needed for repositioning and the risk of injury to both the person and the care worker." },
  { question: "If during a manual handling task a person says 'Stop — that's hurting', you should:", options: ["Continue quickly to complete the transfer and then ask about the pain", "Reassure them and continue using a slightly different angle", "Stop the task immediately, lower/support the person safely, and report the pain to your manager", "Give them pain relief and try again in 10 minutes"], correctIndex: 2, explanation: "Pain during a manual handling task is a clinical and safety concern — it may indicate a fracture, musculoskeletal injury, or other condition. The task must be stopped immediately and the person made safe and comfortable. Report to your manager and the clinical team. Never continue a procedure that is causing pain." },
  { question: "Minimum 2-hourly repositioning for people at risk of pressure damage is documented on:", options: ["The daily care record only", "A turning clock chart or equivalent repositioning record, with time and position documented each turn", "Mental health risk assessment forms", "The moving and handling plan, but not the daily record"], correctIndex: 1, explanation: "Repositioning frequency must be documented in a turning record (turning clock chart or equivalent). Without documentation, there is no evidence that repositioning occurred. This is a regulatory requirement (Regulation 17) and a key measure in pressure ulcer prevention audited by CQC." }
];

const l22content = `## Falls Prevention in Home Care

Falls are the leading cause of accidental death and injury in older adults in the UK. Over 250,000 people aged 65 and over are admitted to hospital following a fall each year (NHS England). In home care settings, falls occur frequently and the consequences can be devastating — hip fractures, head injuries, loss of confidence, and death.

**CQC KLOE:** S2 (Risk management — falls), S1 (Safe care), E4 (Healthy lives supported).

**Key Guidance:**
- NICE Guideline CG161 — Falls in older people: assessing risk and prevention (2013, updated)
- NHS England — Falls prevention framework
- Age UK — Staying Steady programme

## Risk Factors for Falls

### Intrinsic Risk Factors (within the person)
- **Age-related changes:** reduced muscle strength (sarcopenia), impaired balance, slower reaction time, reduced vision and hearing
- **Medical conditions:** Parkinson's disease, stroke, cardiac arrhythmia (drop in blood pressure causing syncope), diabetes (hypoglycaemia, peripheral neuropathy), incontinence (rushing to the toilet)
- **Medications:** polypharmacy (4+ medications significantly increases falls risk); specific culprits — benzodiazepines, diuretics, antihypertensives, psychotropics, alpha-blockers
- **Cognitive impairment:** impaired judgement, impulsivity, impaired spatial awareness
- **Postural hypotension:** drop in blood pressure on standing — causes dizziness and falls; common in older adults and with many medications

### Extrinsic Risk Factors (environment)
- Poor lighting (particularly at night)
- Loose rugs, trailing cables, clutter
- Wet or slippery floors
- Incorrect footwear (slippers without backs, worn-down soles)
- Furniture at incorrect heights
- Lack of grab rails
- Poor bed height

## Multifactorial Falls Risk Assessment

NICE CG161 recommends that all people over 65 who have fallen (or are at risk) receive a multifactorial risk assessment by a healthcare professional. This covers:
- Balance and gait assessment
- Medication review
- Vision assessment
- Cardiovascular examination
- Cognitive assessment
- Home environment assessment (occupational therapist)

**Your role:** identify and report risk factors; do not conduct the clinical assessment yourself.

## Falls Prevention Interventions

### Exercise
Strength and balance exercises are the most evidence-based intervention for falls prevention. The Evidence-Based Otago Exercise Programme has been shown to reduce falls by 35% in older adults. Your role may include:
- Encouraging the person to engage with physiotherapy or community exercise classes
- Prompting prescribed exercise routines

### Medication Review
GP or pharmacist review of medications can significantly reduce falls risk. Report any concerns about dizziness or balance changes that correlate with new or changed medications.

### Home Hazard Assessment and Modification
OT assessment of the home environment. Common modifications:
- Grab rails in bathroom and stair handrails
- Adequate lighting (motion-sensor nightlights)
- Remove loose rugs
- Appropriate furniture height
- Personal alarm systems

**Report any identified hazards to your manager.** You can also support the person to access equipment through social services or occupational therapy.

### Footwear
Correct footwear significantly reduces falls risk:
- Correctly fitting, supportive, closed-toe shoes with non-slip soles
- Avoid barefoot walking on hard floors
- Report worn or inappropriate footwear to the family/manager

## The Post-Fall Protocol

If a person falls during your visit:

1. **Do not attempt to lift them** — this risks injury to both you and the person
2. **Remain calm and reassure the person**
3. **Assess the person from where they are:** are they conscious? Do they appear injured? Are they in pain?
4. **Call 999 if:** unconscious, fitting, severe head injury, suspected hip or limb fracture (severe pain, inability to move limb, deformity), unable to get up with assistance
5. **If not seriously injured:** Help the person to a comfortable, warm position on the floor. Place a pillow under their head. Cover with a blanket if available. Offer a drink.
6. **Call your manager:** report immediately
7. **Do not leave the person alone** unless you absolutely must to seek help
8. **Assist the person to rise safely** only if they are assessed as safe to do so and you are trained and authorised — use an appropriate technique (roll to side, use a sturdy chair)
9. **Document everything:** time of fall, circumstances, injuries observed, all actions, responses

## Post-Fall Assessment (After the Event)

All falls must be:
- Documented in full immediately
- Reported to the manager and district nurse
- Reviewed for contributing factors and preventive measures
- Escalated to the GP if there is concern about underlying cause (e.g. new-onset cardiac arrhythmia, medication effect)

A 'Long Lie' — a person found on the floor having been there for more than an hour — is a serious clinical event requiring immediate medical assessment even if no obvious injury is present (hypothermia, pressure damage, rhabdomyolysis risk).`;

const l22workbook = `## Learner Workbook — Falls Prevention

### Activity 1 — Risk Factors

**1.1** List FOUR intrinsic (within the person) and FOUR extrinsic (environmental) risk factors for falls.

Intrinsic: 1. __________ 2. __________
           3. __________ 4. __________

Extrinsic: 1. __________ 2. __________
           3. __________ 4. __________

### Activity 2 — Post-Fall Protocol

**2.1** You arrive at a visit and find Mr W on the floor. He is conscious, says his hip hurts badly and he cannot move his leg. What should you do?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Falls Prevention

**3.1** During a visit you notice the bathroom has no grab rails, the person is wearing backless slippers, and the hallway is very dark. What should you do?

__________________________________________
__________________________________________
__________________________________________

### Reflection

Think about the homes you visit. List ONE specific falls hazard you have observed and what you did (or will do) about it.

__________________________________________
__________________________________________`;

const l22questions = [
  { question: "NICE Guideline CG161 recommends which intervention as the most evidence-based for falls prevention in older adults?", options: ["Prescribing calcium and vitamin D supplements", "Strength and balance exercises (such as the Otago Exercise Programme)", "Restricting the person's mobility to prevent falls", "Increasing medication dosages to improve alertness"], correctIndex: 1, explanation: "NICE CG161 states that strength and balance training (e.g. the Otago Exercise Programme) has the strongest evidence base for falls prevention, with RCT evidence showing a 35% reduction in fall rates. It should be offered to all older adults at high risk of falls." },
  { question: "A 'Long Lie' (person found on the floor for over an hour) is clinically significant because:", options: ["It indicates the person fell deliberately", "Prolonged floor lying causes hypothermia, pressure damage, dehydration, and rhabdomyolysis (muscle breakdown) even in the absence of obvious injury", "It only matters if there is a visible injury", "It should be managed at home and reported to the GP the following day"], correctIndex: 1, explanation: "Lying on a hard floor for over an hour causes significant physiological harm regardless of injury: hypothermia (cold floors), pressure damage, dehydration, and rhabdomyolysis (muscle protein breakdown causing kidney damage). Medical assessment is required urgently — call 999 and report to your manager." },
  { question: "Postural hypotension is a falls risk factor. It refers to:", options: ["Chronically high blood pressure causing dizziness", "A drop in blood pressure when standing up, causing dizziness and potential syncope (fainting)", "Poor posture causing back pain and falls", "Blood pressure that is difficult to measure accurately"], correctIndex: 1, explanation: "Postural (orthostatic) hypotension — a drop in systolic blood pressure of ≥20mmHg on standing — causes dizziness, light-headedness, and falls. It is common in older adults and is exacerbated by many medications including antihypertensives, diuretics, and alpha-blockers. It should be assessed as part of a falls risk review." },
  { question: "If a person falls during your visit and complains of severe hip pain and is unable to move their leg, you should:", options: ["Assist them to stand using the handling belt", "Help them onto a chair as quickly as possible", "Call 999 immediately as a suspected hip fracture is a medical emergency; do not attempt to move them", "Wait 10 minutes to see if the pain reduces before calling for help"], correctIndex: 2, explanation: "Severe hip pain with inability to move the limb following a fall is a classic presentation of a hip fracture, which is a medical emergency. Moving the person without clinical assessment and appropriate equipment can worsen the injury. Call 999 immediately, keep the person still and warm, and contact your manager." }
];

// ═══════════════════════════════════════════════════════════════════════════
// CARE CERTIFICATE STANDARDS 9 AND 11
// ═══════════════════════════════════════════════════════════════════════════

const std9L1content = `## Mental Health Conditions in Care: Recognition and Support

Mental health is as important as physical health — a principle now embedded in legislation, including the Health and Social Care Act 2012, the Mental Health Act 1983 (amended 2007), and the Care Act 2014. One in four people in the UK will experience a mental health problem each year (Mind, 2023), and many people receiving home care services have co-existing mental health conditions.

**CQC KLOE:** E1 (Needs assessed — mental health), C1 (Compassionate care), R1 (Responsive to individual needs).

## Mental Health and the Law

### Mental Health Act 1983 (MHA) / Mental Health Units Act 2018
The MHA provides the legal framework for the compulsory assessment and treatment of people with serious mental disorders. In home care, you are unlikely to be directly involved in MHA processes, but you should:
- Understand that a person may be subject to a community treatment order (CTO) requiring compliance with medication
- Know that MHA does not override MCA — they coexist; the MCA governs capacity for treatment decisions; the MHA governs compulsory psychiatric treatment

### Mental Capacity Act 2005
All decisions about the care of a person with mental health conditions must be made within the MCA framework. A mental health diagnosis does not remove capacity.

### Care Act 2014
Mental well-being is explicitly included in the well-being principle (s.1). People with mental health conditions have the same rights to assessment, support and personalised care as those with physical conditions.

### Equality Act 2010
Many mental health conditions are disabilities under the Equality Act. Reasonable adjustments must be made.

## Common Mental Health Conditions in Home Care

### Depression
The most common mental health condition. In older adults, depression is often underdiagnosed and undertreated. Approximately 40% of people with dementia also have depression.

**Presentation in older adults (may differ from younger adults):**
- Physical symptoms prominent (fatigue, pain, weight loss, sleep disturbance)
- Irritability rather than sadness
- Social withdrawal
- Cognitive decline (pseudodementia — depression mimics dementia)
- Loss of motivation for self-care

**Your role:** observe and document mood and engagement. Report significant changes. Encourage meaningful activity. Do not dismiss depression as 'normal' ageing.

### Anxiety Disorders
Include: generalised anxiety disorder (GAD), panic disorder, phobias, OCD, PTSD.

In home care, anxiety may manifest as:
- Excessive questioning or reassurance-seeking
- Difficulty during personal care (particularly PTSD — past trauma)
- Reluctance to go out or try new things
- Physical symptoms (palpitations, breathlessness, nausea)

**Your role:** a calm, predictable, consistent approach reduces anxiety. Validate feelings rather than dismissing anxiety as excessive. Never force activities that cause fear.

### Psychosis (Schizophrenia, Bipolar Disorder with Psychosis)
Psychosis involves detachment from reality — hallucinations (perceptions without external stimulus), delusions (fixed false beliefs), and disorganised thinking.

**Key points for care workers:**
- People with psychosis are NOT typically dangerous — rates of violence are no higher than the general population and are much lower than media portrayal suggests
- Do not argue with delusional beliefs — this escalates distress without helping
- Do not pretend to share hallucinations — acknowledge the person's experience without reinforcing false beliefs
- Monitor medication compliance (non-compliance is a major trigger for relapse) — report missed doses
- Know the person's relapse indicators (documented in care plan) and report any signs of relapse immediately

### Personality Disorders
Deeply ingrained patterns of behaviour, thought and feeling that cause significant distress or impairment. Borderline Personality Disorder (BPD/EUPS) is the most common in care settings.

People with BPD may experience:
- Intense emotional dysregulation
- Fear of abandonment
- Impulsive behaviour
- Self-harm or suicidal ideation

**Your role:** consistent, boundaried, non-judgemental care is essential. Do not respond to challenging behaviour with punishment or withdrawal. Report self-harm or suicidal ideation immediately.

## Learning Disabilities in Care

A learning disability is defined as a significantly reduced ability to understand new or complex information and to learn new skills, combined with a reduced ability to cope independently, with onset before adulthood.

**Prevalence:** approximately 1.5 million people in England have a learning disability (NHS, 2023).

### Causes
- Chromosomal conditions (Down's syndrome — Trisomy 21; Fragile X syndrome)
- Genetic conditions (Prader-Willi, Williams syndrome)
- Perinatal events (oxygen deprivation at birth)
- Acquired brain injury

### Learning Disabilities and Health Inequality

People with learning disabilities have significantly worse health outcomes than the general population:
- Average life expectancy 20 years shorter (Mencap, 2023)
- Higher rates of undetected physical health conditions
- Diagnostic overshadowing — physical symptoms attributed to the learning disability rather than investigated

**LeDeR (Learning Disabilities Mortality Review) Programme:** NHS review of deaths of people with learning disabilities. Key finding: most premature deaths are preventable.

**Your role:** do not attribute changes in behaviour or presentation to 'their learning disability' without clinical assessment. Report all physical health changes promptly. Ensure health appointments are attended and followed up.

### Communication and Learning Disabilities

People with learning disabilities have highly variable communication abilities. Support strategies:
- Simple, clear language — short sentences
- Visual supports (Makaton symbols, easy read materials, photographs)
- Consistent routine to reduce anxiety
- Time to process and respond — do not rush
- Verify understanding ("Can you tell me what we've agreed?")

### Autism Spectrum Condition (ASC)

Autism is not a learning disability (though co-occurrence is common). It is a lifelong neurodevelopmental condition characterised by:
- Differences in social communication and interaction
- Rigid, repetitive behaviours and patterns
- Sensory processing differences (hypo or hyper-sensitivity to sound, light, touch, smell, taste)

**Supporting autistic people in home care:**
- Predictability and routine are extremely important — changes must be communicated in advance
- Respect sensory needs (preferred lighting, noise level, clothing textures)
- Do not interpret limited eye contact or flat affect as rudeness or disengagement
- Use direct, unambiguous communication (avoid idioms, sarcasm)`;

const std9L1workbook = `## Learner Workbook — Mental Health Conditions and Learning Disabilities

**Standard:** Care Certificate Standard 9

### Activity 1 — Depression in Older Adults

**1.1** How might depression present differently in older adults compared to a younger person?

__________________________________________
__________________________________________
__________________________________________

### Activity 2 — Psychosis

**2.1** A person you support tells you they can see strangers in their room, which you cannot see. How should you respond?

__________________________________________
__________________________________________
__________________________________________

### Activity 3 — Learning Disabilities

**3.1** What is 'diagnostic overshadowing' and why is it a clinical risk?

__________________________________________
__________________________________________

**3.2** Name TWO communication strategies you might use when supporting a person with a learning disability.

1. __________________________________________
2. __________________________________________

### Activity 4 — Autism

**4.1** Describe TWO ways you would adapt your approach to care for an autistic person you support.

1. __________________________________________
2. __________________________________________

### Reflection

Have you ever made assumptions about someone's ability because of a mental health or learning disability diagnosis? What would you do differently?

__________________________________________
__________________________________________`;

const std9L1questions = [
  { question: "Diagnostic overshadowing in people with learning disabilities refers to:", options: ["Providing too much shade from sunlight during outdoor activities", "Attributing new physical or behavioural symptoms to the learning disability rather than investigating possible medical causes", "Conducting assessments in shadowed (low light) environments", "Using disability as a reason to avoid additional assessments"], correctIndex: 1, explanation: "Diagnostic overshadowing is a well-documented clinical risk where healthcare professionals attribute symptoms to a pre-existing condition (e.g. a learning disability or mental health condition) without considering other explanations. This leads to missed diagnoses and is a major contributor to the health inequalities and premature deaths documented in the LeDeR Programme." },
  { question: "Under the Equality Act 2010, which statement about mental health conditions and disability is accurate?", options: ["Mental health conditions are never classified as disabilities", "Only severe mental health conditions requiring hospitalisation qualify as disabilities", "Many mental health conditions (those with a substantial and long-term adverse effect on daily activities) qualify as disabilities, requiring reasonable adjustments", "Mental health conditions are addressed under separate legislation and not the Equality Act"], correctIndex: 2, explanation: "The Equality Act 2010 defines disability as a physical or mental impairment that has a substantial and long-term adverse effect on normal day-to-day activities. Many mental health conditions — including depression, anxiety disorders and bipolar disorder — qualify. Reasonable adjustments are legally required." },
  { question: "When supporting a person with psychosis who describes hearing voices, the most therapeutic response is:", options: ["Firmly tell them that the voices are not real", "Pretend to hear the voices yourself to validate their experience", "Acknowledge that the experience is real and distressing for them without reinforcing the content of the delusion; continue with calm, supportive care", "Ignore the behaviour and change the subject"], correctIndex: 2, explanation: "Arguing with psychotic experiences escalates distress without any therapeutic benefit. Pretending to share hallucinations reinforces false perceptions. The evidence-based approach is to acknowledge the person's experience empathetically ('That sounds very frightening') without confirming or denying the specific content, and to maintain a calm, supportive presence." },
  { question: "The LeDeR (Learning Disabilities Mortality Review) Programme found that:", options: ["People with learning disabilities have the same life expectancy as the general population", "Most premature deaths of people with learning disabilities are preventable and result from treatable conditions that were not identified or managed appropriately", "Learning disabilities are the primary cause of premature death in this group", "Hospital-acquired infections are the main cause of premature death"], correctIndex: 1, explanation: "The LeDeR Programme has consistently found that people with learning disabilities die on average 20+ years younger than the general population, and that the majority of these premature deaths are potentially preventable — resulting from undetected or poorly managed physical health conditions. Diagnostic overshadowing is a major contributing factor." }
];

const std11L1content = `## Safeguarding Children: Your Responsibilities in a Home Care Setting

Home care workers provide care in private homes where children may be present. This means you may encounter situations involving concerns about child welfare — and your safeguarding responsibilities extend to children as well as adults.

**CQC KLOE:** S3 (Protected from abuse, safeguarding children applies where children are present).

**Legislation:**
- Children Act 1989 — paramountcy principle: the welfare of the child is paramount
- Children Act 2004 — Every Child Matters; Section 47 duty to investigate
- Working Together to Safeguard Children 2023 — statutory guidance
- Domestic Violence, Crime and Victims Act 2004
- Serious Case Review guidance

## The Paramountcy Principle

The Children Act 1989, section 1 establishes that when a court determines any question relating to a child, the child's welfare is the paramount consideration. While this is technically a legal principle for courts, it underpins all professional safeguarding practice — the child's welfare always comes first.

## When Might a Home Care Worker Encounter Child Safeguarding Concerns?

1. **Children living in the home of the adult you support** — you may observe interactions, conditions, or the behaviour of children during your visit
2. **Children visiting during your care visit** — grandchildren, family friends
3. **Service users who are parents or grandparents** — capacity, mental health, substance misuse may affect their ability to care for children
4. **Disclosure** — an adult service user discloses abuse of a child; or a child present in the home makes a disclosure

## Categories of Child Abuse

Working Together to Safeguard Children 2023 identifies four categories:

### 1. Physical Abuse
Inflicting physical harm. Includes hitting, shaking, burning, scalding, drowning, suffocating. May be caused by deliberately inducing illness.

**Indicators:** unexplained bruising (particularly in non-mobile children — bruising in a baby who cannot yet roll or crawl has no innocent explanation), burns with clear demarcation, bites, injuries inconsistent with explanation, frequent injuries.

### 2. Emotional Abuse
The persistent emotional maltreatment of a child causing severe and persistent adverse effects on emotional development.

**Indicators:** very low self-esteem, extreme attention-seeking, delayed emotional development, age-inappropriate behaviours, hypervigilance (always watching and waiting for the next bad thing), very anxious or clingy.

### 3. Sexual Abuse
Involving children in sexual activity. Includes grooming, exploitation, viewing abusive images.

**Indicators:** age-inappropriate sexual knowledge or behaviour, physical symptoms (unexplained genital injury), regression to younger behaviours, self-harm, nightmares, fear of a specific adult.

### 4. Neglect
The persistent failure to meet a child's basic needs. The most common category of child abuse in the UK.

**Indicators:** very dirty, unwashed appearance; inappropriate clothing for weather; constant hunger; always tired; poor attendance at school; untreated medical/dental conditions; left alone unsafely.

## Child Sexual Exploitation (CSE) and Child Criminal Exploitation (CCE)

CSE and CCE are forms of abuse where children (under 18) are exploited. You may see indicators in young people:
- Unexplained gifts, money, or new phone/clothing
- Going missing frequently
- Associating with older, controlling individuals
- Signs of self-harm or substance use
- Changes in behaviour or school performance

## Female Genital Mutilation (FGM)

FGM is a criminal offence under the Female Genital Mutilation Act 2003. Care workers have a mandatory reporting duty (since April 2015) to the police when they discover that FGM has been carried out on a child under 18 or a woman who was subjected to FGM while under 18. This is a **mandatory police referral, not a discretionary social care referral.**

## Your Safeguarding Responsibilities

As a care worker, you must:

1. **Recognise** indicators of abuse or neglect
2. **Report immediately** to your manager — do not investigate yourself
3. **Preserve evidence** — do not touch, photograph or discuss
4. **Record** what you observed objectively and factually, with the time and date
5. **Not promise confidentiality** to a child or adult who discloses
6. **Not confront** alleged abusers

## Information Sharing for Safeguarding Children

The safeguarding of a child ALWAYS overrides confidentiality. When there is a risk of harm to a child:
- Share information with children's social care, the police, or your manager
- You do not need the family's consent to share safeguarding information
- Document what you shared, with whom, and why

**Working Together to Safeguard Children 2023** is clear: "Fears about sharing information must not be allowed to stand in the way of the need to promote the welfare and protect the safety of children."

## Multi-Agency Working

Child safeguarding involves multiple agencies: social care, police, health, education, NSPCC. As a care worker, you are part of this network. Your observations may be the crucial information that completes a picture of concern.

**The MASH (Multi-Agency Safeguarding Hub):** the first point of contact for child safeguarding referrals in most local authorities. Referrals from your manager will go here.

## Domestic Violence and Children

Witnessing domestic violence is a form of emotional abuse and neglect. Children in homes where domestic violence occurs are at significantly higher risk of direct abuse. Signs:
- Adult service user shows signs of controlling behaviour from partner
- Fear around partner's return
- Children appear anxious, frightened
- Unexplained injuries to the adult

Report any concerns about domestic violence to your manager. This includes concerns about the safety of an adult AND the impact on any children in the household.`;

const std11L1workbook = `## Learner Workbook — Safeguarding Children

**Standard:** Care Certificate Standard 11

### Activity 1 — Categories of Abuse

**1.1** Describe ONE indicator you might observe for each category of child abuse:

Physical: __________________________________________
Emotional: __________________________________________
Sexual: __________________________________________
Neglect: __________________________________________

### Activity 2 — Making a Report

**2.1** During a visit, you notice a young child in the home has a large unexplained bruise on their cheek and appears very fearful. The parent is your service user. What should you do?

__________________________________________
__________________________________________
__________________________________________

**2.2** Should you tell the parent you are going to report your concern?

__________________________________________
Why: __________________________________________

### Activity 3 — Legislation

**3.1** What is the 'paramountcy principle' from the Children Act 1989?

__________________________________________
__________________________________________

**3.2** Under the Female Genital Mutilation Act 2003, what is the mandatory reporting duty for care workers?

__________________________________________
__________________________________________

### Reflection

Have you ever been in a situation where you were concerned about a child's welfare? How did you respond? What would you do differently now?

__________________________________________
__________________________________________`;

const std11L1questions = [
  { question: "The Children Act 1989 'paramountcy principle' states that:", options: ["Parents' rights are paramount in all decisions about their children", "The welfare of the child is the paramount consideration in any decision-making", "Professionals must always defer to the views of both parents equally", "The local authority has paramount authority over all child welfare matters"], correctIndex: 1, explanation: "Section 1 of the Children Act 1989 establishes that when a court considers any matter relating to a child, the child's welfare must be the paramount consideration. This principle underpins all professional safeguarding practice — protecting the child's welfare takes precedence over all other considerations." },
  { question: "Working Together to Safeguard Children 2023 states that regarding information sharing and child safeguarding:", options: ["Confidentiality always takes priority over sharing concerns about child welfare", "Information sharing must always have parental consent before proceeding", "'Fears about sharing information must not be allowed to stand in the way of the need to promote the welfare and protect the safety of children'", "Only police officers may share child safeguarding information without consent"], correctIndex: 2, explanation: "Working Together to Safeguard Children 2023 is explicit that safeguarding a child overrides information-sharing restrictions. Confidentiality must not prevent professionals from sharing information when a child may be at risk of harm. Parental consent is not required where obtaining it would place the child at greater risk." },
  { question: "Female Genital Mutilation (FGM) requires which type of report when discovered in a child under 18?", options: ["Discretionary referral to social care if the care worker judges the risk is high", "Internal incident report only", "Mandatory police referral — this is a criminal offence and the mandatory reporting duty requires direct police notification", "Referral to the GP for clinical assessment before any other action"], correctIndex: 2, explanation: "Since April 2015, the FGM mandatory reporting duty requires regulated health and social care professionals and teachers to report directly to the police (not just social care) when they discover that FGM has been carried out on a girl under 18. This is a mandatory legal duty with no professional discretion." },
  { question: "Witnessing domestic violence is classified as which type of child abuse?", options: ["Physical abuse only if the child is physically hurt during incidents", "Not classified as abuse — it is a family matter", "A form of emotional abuse and neglect, recognised in child safeguarding law and policy", "Only a concern if the child reports being frightened"], correctIndex: 2, explanation: "Witnessing domestic violence causes significant psychological harm to children and is recognised in Working Together to Safeguard Children and the Children Act as a form of emotional abuse and neglect. Children in homes with domestic violence are also at significantly higher risk of direct physical abuse." }
];

// ═══════════════════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════════════════

async function main() {
  console.log("Starting comprehensive lesson update...\n");

  // ── Dementia Lessons 3–5 ────────────────────────────────────────────────
  await updateLesson(3, l3content, l3workbook, l3questions);
  console.log("✓ Lesson 3: Managing Behaviour Changes");
  await updateLesson(4, l4content, l4workbook, l4questions);
  console.log("✓ Lesson 4: Supporting Daily Living");
  await updateLesson(5, l5content, l5workbook, l5questions);
  console.log("✓ Lesson 5: Dementia Integration");

  // ── End of Life Lessons 7–10 ────────────────────────────────────────────
  await updateLesson(7, l7content, l7workbook, l7questions);
  console.log("✓ Lesson 7: Comfort and Palliative Care");
  await updateLesson(8, l8content, l8workbook, l8questions);
  console.log("✓ Lesson 8: Emotional & Spiritual Support");
  await updateLesson(9, l9content, l9workbook, l9questions);
  console.log("✓ Lesson 9: Communicating with Families");
  await updateLesson(10, l10content, l10workbook, l10questions);
  console.log("✓ Lesson 10: Documentation & Reporting");

  // ── PEG Lessons 11–14 ───────────────────────────────────────────────────
  await updateLesson(11, l11content, l11workbook, l11questions);
  console.log("✓ Lesson 11: PEG Tube Overview");
  await updateLesson(12, l12content, l12workbook, l12questions);
  console.log("✓ Lesson 12: Safe Feeding Procedure");
  await updateLesson(13, l13content, l13workbook, l13questions);
  console.log("✓ Lesson 13: Tube Care & Maintenance");
  await updateLesson(14, l14content, l14workbook, l14questions);
  console.log("✓ Lesson 14: Troubleshooting & Emergencies");

  // ── Nutrition Lessons 15–18 ─────────────────────────────────────────────
  await updateLesson(15, l15content, l15workbook, l15questions);
  console.log("✓ Lesson 15: Principles of Good Nutrition");
  await updateLesson(16, l16content, l16workbook, l16questions);
  console.log("✓ Lesson 16: Hydration in Home Care");
  await updateLesson(17, l17content, l17workbook, l17questions);
  console.log("✓ Lesson 17: Special Diets & Restrictions");
  await updateLesson(18, l18content, l18workbook, l18questions);
  console.log("✓ Lesson 18: Dysphagia Awareness");

  // ── Moving & Handling Lessons 19–22 ────────────────────────────────────
  await updateLesson(19, l19content, l19workbook, l19questions);
  console.log("✓ Lesson 19: Moving & Handling Principles");
  await updateLesson(20, l20content, l20workbook, l20questions);
  console.log("✓ Lesson 20: Using Hoists & Equipment");
  await updateLesson(21, l21content, l21workbook, l21questions);
  console.log("✓ Lesson 21: Manual Handling Techniques");
  await updateLesson(22, l22content, l22workbook, l22questions);
  console.log("✓ Lesson 22: Fall Prevention");

  // ── Care Certificate Standards 9 & 11 ──────────────────────────────────
  const std9Id = await upsertCourse(
    "Care Certificate Standard 9 — Mental Health, Dementia & Learning Disability Awareness",
    "Recognising and supporting people with mental health conditions, dementia and learning disabilities. Covers legislation, communication, health inequalities and person-centred approaches.",
    "Care Certificate",
    50,
  );
  await upsertLesson(std9Id, 1, "Mental Health Conditions and Learning Disabilities in Care", std9L1content, std9L1workbook, std9L1questions, 25);
  console.log("\n✓ Standard 9: Mental Health, Dementia & Learning Disability");

  const std11Id = await upsertCourse(
    "Care Certificate Standard 11 — Safeguarding Children",
    "Child safeguarding responsibilities for care workers working in homes where children are present. Covers legislation, categories of abuse, recognition, reporting and information sharing.",
    "Care Certificate",
    45,
  );
  await upsertLesson(std11Id, 1, "Child Safeguarding: Recognition, Reporting and Your Responsibilities", std11L1content, std11L1workbook, std11L1questions, 25);
  console.log("✓ Standard 11: Safeguarding Children");

  await pool.end();
  console.log("\n✅ All 19 remaining lessons updated and Standards 9 & 11 added!");
}

main().catch(err => {
  console.error("Update failed:", err);
  process.exit(1);
});

import { db } from "@workspace/db";
import { lessonsTable, quizzesTable, coursesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };
type QQ = { questionText: string; options: string[]; correctAnswer: number };

// ══ MEDICATION & HEALTH MONITORING ════════════════════════════════════════

const MED_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Medication prompts vs administration": {
    content: `## Medication Prompts vs Administration

Understanding the difference between prompting and administering medication is one of the most important distinctions in home care. The two roles carry different legal responsibilities — and crossing the line without the correct training and care-plan authority can put you and the service user at serious risk.

**Regulation 12** — Safe Care and Treatment. **CQC KLOE:** S2.

## The Distinction

| Prompting | Administration |
|---|---|
| Reminding the person it is time to take their medication | Physically giving, pouring, applying, or inserting medication |
| The person takes the medication themselves | The care worker handles and gives the medication |
| Lower level of responsibility | Higher level of responsibility |
| May be in scope for care workers without formal medication training | Requires formal medication training and specific care-plan authority |

**Examples of prompting:**
- *"It's 8am, time for your tablets"*
- Handing the person their blister pack so they can pop and take their own tablets
- Reminding someone to use their inhaler

**Examples of administration:**
- Putting tablets into the person's mouth
- Applying a topical patch or cream
- Using an eye drop bottle
- Measuring and giving liquid medication
- Giving a pre-filled syringe

## Your Authorisation

Your specific role depends on:
1. **Your employer's medication policy** — read and know this document
2. **Your individual care plan** for each service user — it will specify exactly what you are authorised to do
3. **Your training level** — many employers require completion of a recognised medication training course (often Level 3 Award in Medication Administration) before authorising administration tasks

You must **never exceed** your authorised role. If you are unsure what you are authorised to do for a specific service user, ask your manager before the visit.

## Controlled Drugs

Controlled drugs (CDs) such as morphine and oxycodone carry the highest risk. In home care:
- CDs must be stored in a locked, fixed box in the service user's home
- You must count and record the stock on every visit in the CD register (two signatures required in many services)
- Any discrepancy must be reported immediately to your manager and the prescribing GP

Never administer a controlled drug without specific training and written authorisation.

## Refusing Administration Requests

If a family member or the service user themselves asks you to administer medication in a way not covered by your care plan:
- Politely decline
- Explain your role limits
- Report the request to your manager
- Document what was asked and your response

This protects you legally and protects the service user clinically.`,

    workbook: `## Learner Workbook — Medication Prompts vs Administration

---

### Activity 1 — Prompt or administration?

For each action, write P (prompt) or A (administration):

| Action | P or A |
|---|---|
| Reminding the service user it is time for their tablets | |
| Handing a pre-filled insulin pen to the person so they can inject themselves | |
| Applying a morphine patch to the service user's shoulder | |
| Watching while the person pops and swallows their own tablets | |
| Giving liquid paracetamol measured in a medicine cup | |

---

### Activity 2 — Scenario

You arrive for a visit and the service user's daughter asks you to give her mother a different antibiotic she has bought at the pharmacy because "the GP isn't doing enough." Your care plan only covers prompting for existing prescribed medication.

Write your response:

---

### Activity 3 — Know your policy

Write down three things you would look for in your employer's medication policy:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "Handing a person their blister pack so they can take their own tablets is best described as:",
        options: ["Medication administration requiring full training", "Medication prompting", "A controlled drug procedure", "Outside the care worker role entirely"],
        correctIndex: 1,
        explanation: "Prompting includes reminding the person and placing medication within their reach. They take it themselves. This is distinct from administration, where the care worker physically gives or applies the medication.",
      },
      {
        question: "Your care plan authorises you to prompt for oral medication. The service user asks you to also apply their prescribed eye drops. What do you do?",
        options: ["Apply the eye drops — it is a small difference", "Decline, explain your role limits, and report to your manager to update the care plan if appropriate", "Apply them only if the service user insists", "Skip the eye drops entirely and say nothing"],
        correctIndex: 1,
        explanation: "Applying eye drops is administration, not prompting. Exceeding your authorised role is a clinical risk and a professional boundary violation. Report and let the manager arrange appropriate authorisation.",
      },
      {
        question: "What does the care plan specify regarding medication?",
        options: ["It gives general guidance but care workers can use their judgement", "Exactly what you are authorised to do for that specific service user — it must be followed precisely", "The GP's full medication list for the person", "What medication the person does not need"],
        correctIndex: 1,
        explanation: "The care plan is your authority document. It specifies exactly what medication support you are authorised to provide for that individual. Going beyond it — or falling short — requires reporting.",
      },
    ],
  },

  "MAR chart accuracy": {
    content: `## MAR Chart Accuracy

The Medication Administration Record (MAR chart) is the legal record of every medication given, prompted, or refused. An accurate MAR protects the service user from missed or double doses, and protects you legally. Errors or omissions can cause serious harm.

**Regulation 12** — Safe Care and Treatment. **NMC and RPS guidance on medication records.**

## What Is a MAR Chart?

A MAR chart is a printed or digital document that lists:
- Every medication the person is prescribed
- The dose, route, and times it should be taken
- Spaces to record each administration or prompt
- Codes for recording special situations

In home care, a paper MAR chart is often kept in the service user's home alongside their medication.

## Completing a MAR Chart

### Before giving or prompting medication

1. **Check the right person** — confirm you are at the right address with the right service user
2. **Check the right medication** — read the label; compare to the MAR chart
3. **Check the right dose** — compare the chart to the label
4. **Check the right time** — is it due now?
5. **Check the right route** — oral? Topical? Inhaled?
6. **Check expiry date** — never give expired medication
7. **Check for allergies** — as per the care plan

### Signing the MAR

- Sign or initial in the correct box **immediately after** prompting or administering — never in advance
- Use a pen, not pencil — MAR charts are legal documents
- If you forget to sign immediately, you may sign later with the actual time in a clear, legible way and add a note — never backdate
- Never cross out a colleague's signature

### Recording codes

Most MAR charts use standard codes for situations beyond simple administration:
- **R** — Refused
- **NA** — Not available (medication supply issue)
- **A** — Away / not at home
- **O** — Omitted with reason

Always add a brief note when using a code — e.g. *"R — service user declined, said he felt sick. Reported to manager."*

## Common Errors and How to Avoid Them

| Error | Prevention |
|---|---|
| Signing for medication not yet given | Always sign immediately after |
| Signing in wrong box | Check the row and column carefully |
| Failing to record a refusal | Always document R and reason |
| Using correction fluid (Tipp-Ex) | Cross out with a single line, sign, date, add note |
| Failing to report a concern noted on the MAR | Any concern is a management matter |

## Refusals

When a service user refuses medication:
1. Record **R** on the MAR with reason and time
2. Notify your manager immediately (same day — not at the end of the week)
3. Some medication is critical — the manager will arrange a GP response
4. Never force medication, threaten, or attempt to trick the person

## Stock Counts

For some service users you will be expected to count and reconcile remaining medication against what the MAR shows has been given. Any discrepancy — too many or too few tablets remaining — must be reported immediately.`,

    workbook: `## Learner Workbook — MAR Chart Accuracy

---

### Activity 1 — Correct signing

Number these actions in the correct order for recording on a MAR chart:

- [ ] Sign in the correct box immediately
- [ ] Check the right person, medication, dose, time, and route
- [ ] Note the time of administration
- [ ] Give or prompt the medication

---

### Activity 2 — Code practice

Write what code and note you would record for each situation:

| Situation | Code | Note to add |
|---|---|---|
| Service user refused their afternoon tablets | | |
| Medication supply ran out — no tablets in the home | | |
| Service user was out at a hospital appointment | | |

---

### Activity 3 — Error correction

You realise you signed in the wrong row on the MAR chart 10 minutes ago. What should you do?

(Remember: never use correction fluid on a legal document)`,

    lessonQuestions: [
      {
        question: "When should you sign a MAR chart entry for medication you have prompted or administered?",
        options: ["At the end of your shift when you write up your notes", "Immediately after prompting or administering — never before", "At the beginning of the visit for the whole day's medications", "When the manager countersigns"],
        correctIndex: 1,
        explanation: "Signing before administration is fraudulent and could result in missed doses (if the administration then doesn't happen). Signing immediately after is the only safe and legally correct approach.",
      },
      {
        question: "A service user refuses their blood pressure medication. You should record this as:",
        options: ["Leave the box blank and check again next visit", "R — with the reason and time, and report to your manager on the same day", "Administer it at the next dose time and don't mention the refusal", "Cross out the medication row entirely"],
        correctIndex: 1,
        explanation: "Refusals must always be documented with a reason (R code) and reported on the same day. Blood pressure medication is clinically important — missing doses can cause serious harm. The manager needs to arrange a GP response.",
      },
      {
        question: "You made an error on a MAR chart. The correct way to correct it is to:",
        options: ["Use correction fluid (Tipp-Ex) to hide the error", "Cross through with a single line, add your initials, date, and a brief note explaining the correction", "Tear out the page and start again", "Leave it and add a note at the bottom of the chart"],
        correctIndex: 1,
        explanation: "MAR charts are legal records. Correction fluid is never acceptable. A single line through the error, with your initials, date and a note, preserves the record while making the correction clear.",
      },
    ],
  },

  "Side-effect awareness": {
    content: `## Side-Effect Awareness

Medications used in home care can cause a wide range of side effects. As a care worker you will often be the first person to notice a new symptom — and your observation and reporting can prevent serious harm.

**Regulation 12** — Safe Care and Treatment. **CQC KLOE:** S2, W1.

## Why Side-Effect Awareness Matters

Older people receiving home care often take multiple medications (polypharmacy — four or more medications). Each medication carries its own side-effect profile, and the combination can produce further effects not attributable to any single drug. You cannot know every drug interaction, but you can:
- Know the common side effects of medications your service users take
- Know the general warning signs that a medication may be causing harm
- Know when and how to report

## Common Medication Categories and Side Effects

| Medication type | Common examples | Key side effects to watch for |
|---|---|---|
| **Antihypertensives** (blood pressure) | Amlodipine, ramipril, lisinopril | Dizziness on standing (postural hypotension), ankle swelling, dry cough (ACE inhibitors) |
| **Diuretics** (water tablets) | Furosemide, spironolactone | Dehydration, dizziness, increased urination, low potassium (muscle weakness, cramps) |
| **Anticoagulants** (blood thinners) | Warfarin, apixaban, rivaroxaban | Unusual bruising, prolonged bleeding, blood in urine or stools, coughing blood |
| **Antidepressants** | Sertraline, mirtazapine, citalopram | Nausea (especially at start), drowsiness, increased falls risk |
| **Antipsychotics** | Quetiapine, risperidone | Excessive sedation, movement problems, falls, swallowing difficulties |
| **Opioids** | Morphine, codeine, tramadol | Constipation, nausea, drowsiness, respiratory depression (in overdose) |
| **NSAIDs** (anti-inflammatory) | Ibuprofen, naproxen | Stomach pain, GI bleeding (dark stools), worsening kidney function |
| **Diuretics + antihypertensives** combined | — | Increased falls risk; check blood pressure if trained |

## General Warning Signs to Report

Regardless of medication type, report the following to your manager **promptly**:
- New or worsening dizziness or falls
- Unexplained bruising or bleeding
- Skin rash or hives (possible allergic reaction — urgent)
- Difficulty breathing (urgent — call 999 if severe)
- Confusion or sudden drowsiness
- Dark stools or blood in urine
- Swelling of lips, face, or throat (anaphylaxis — call 999 immediately)

## Your Role

- Know what medications your service users take (listed in the care plan)
- Ask your manager to explain key side effects for specific medications if you are unsure
- Observe and report — you are not expected to diagnose
- Document any observations in the care records
- Never stop, reduce, or change medication timing without clinical instruction`,

    workbook: `## Learner Workbook — Side-Effect Awareness

---

### Activity 1 — Side-effect recognition

For each side effect, identify a medication category that commonly causes it:

| Side effect | Likely medication category |
|---|---|
| Persistent dry cough | |
| Unusual bruising and prolonged bleeding | |
| Severe constipation | |
| Dizziness on standing up | |
| Dark, tarry stools | |

---

### Activity 2 — Urgent or report?

For each observation, decide: call 999 (urgent), report to manager (same day), or document and monitor:

| Observation | Response |
|---|---|
| Swelling of lips and difficulty breathing | |
| New ankle swelling in a person on amlodipine | |
| Mild nausea after starting a new antidepressant | |
| Unexplained bruise on arm in a person on warfarin | |

---

### Activity 3 — Reflection

List the medications taken by one service user you support (use the care plan). For each one, write one side effect you would watch for:`,

    lessonQuestions: [
      {
        question: "A service user taking warfarin has a large unexplained bruise on their arm that was not there yesterday. You should:",
        options: ["Assume it is from a bump and say nothing", "Document the bruise accurately and report to your manager today", "Apply a cold compress and monitor", "Stop the warfarin until the GP reviews"],
        correctIndex: 1,
        explanation: "Warfarin and other anticoagulants increase bleeding risk. Unexplained bruising must be documented and reported — it may indicate the anticoagulation level is too high and requires a clinical review.",
      },
      {
        question: "A service user taking furosemide (a diuretic) complains of muscle cramps and weakness. This may indicate:",
        options: ["Normal exercise soreness", "Low potassium (hypokalaemia) — a known side effect of diuretics; report to manager for GP review", "Dehydration only — give more fluids", "Normal ageing changes unrelated to medication"],
        correctIndex: 1,
        explanation: "Furosemide depletes potassium, which can cause muscle weakness and cramps. This is a clinically significant side effect requiring GP review. Report it.",
      },
      {
        question: "A service user develops sudden swelling of the lips and difficulty breathing after taking their lisinopril. What should you do?",
        options: ["Monitor and report to manager later", "Call 999 immediately — this is anaphylaxis, a medical emergency", "Give antihistamine and monitor", "Remove the lisinopril from their medication"],
        correctIndex: 1,
        explanation: "Angioedema (lip/face/throat swelling with difficulty breathing) is a rare but life-threatening side effect of ACE inhibitors like lisinopril. Call 999 immediately — do not wait.",
      },
    ],
  },

  "Pain recognition": {
    content: `## Pain Recognition

Pain is the most common symptom experienced by people in home care. It is also one of the most underreported — particularly in people who cannot communicate verbally. Your ability to recognise pain that someone cannot express is a critical care skill.

**Regulation 9** — Person-centred care. **CQC KLOE:** S2, C1. **Care Certificate Standard 13** — Health and Safety.

## Why Pain Is Often Missed

- People with dementia or communication difficulties cannot describe pain in words
- Older people may accept pain as "normal" or fear bothering staff
- Cultural factors may lead some people to minimise pain
- Staff see so many visits that changes in behaviour can be missed

Unrecognised and untreated pain leads to: distress, behavioural changes, depression, reduced mobility, poor nutrition, and further physical deterioration.

## Verbal Pain Assessment

For people who can communicate, use simple direct questions:
- *"Are you in any pain?"*
- *"On a scale of 0 to 10, how bad is the pain?"*
- *"Can you show me where it hurts?"*
- *"Is it constant or does it come and go?"*
- *"What makes it better or worse?"*

Use a visual pain scale if the person struggles with numbers (faces ranging from happy to very distressed).

## Non-Verbal Pain Indicators (PAINAD)

The **Pain Assessment in Advanced Dementia (PAINAD)** scale helps care workers identify pain in people with cognitive impairment. It observes:

| Domain | Signs of pain |
|---|---|
| **Breathing** | Laboured breathing, hyperventilation, short of breath |
| **Negative vocalisation** | Moaning, groaning, crying, calling out |
| **Facial expression** | Frowning, grimacing, wincing, sad or frightened expression |
| **Body language** | Rigid, tense, fist clenching, knees pulled up, fidgeting, striking out |
| **Consolability** | Not able to be consoled or distracted from distress |

You do not need to formally score PAINAD — but knowing these domains helps you recognise pain and describe it accurately to your manager.

## Common Causes of Pain in Home Care

- Arthritis and joint conditions — worse on movement
- Pressure ulcers — pain or burning at bony prominences
- Dental pain — resisting oral care, refusing to eat
- Urinary tract infections — burning, lower abdominal pain
- Constipation — abdominal discomfort
- Neuropathic pain — burning, shooting, tingling (especially in diabetes, stroke)
- Cancer pain — varies by site and stage

## Reporting Pain

When you identify or suspect pain, document and report:
- What you observed (using PAINAD domains)
- When it started or worsened
- Whether it appears related to a specific activity or position
- What you did — any comfort measures
- Whether existing pain relief was given

Do not wait until the next care plan review if you are concerned about new or uncontrolled pain. Call your manager on the same day.`,

    workbook: `## Learner Workbook — Pain Recognition

---

### Activity 1 — PAINAD domains

Without looking at your notes, list four domains observed in the PAINAD approach:

1.
2.
3.
4.

---

### Activity 2 — Non-verbal pain recognition

Mrs S has dementia and cannot speak clearly. During her morning wash you notice she is:
- Grimacing when you move her legs
- Making moaning sounds when you reposition her
- Clenching her fists

Using the PAINAD domains, what does this suggest and what should you do?

---

### Activity 3 — Documentation

Write a care note documenting your observations of Mrs S above, as you would in the care record:`,

    lessonQuestions: [
      {
        question: "A service user with dementia is grimacing, moaning, and has their knees pulled up during personal care. Using PAINAD, this suggests:",
        options: ["Normal resistance to personal care", "Significant pain — document the specific observations and report to your manager", "A behavioural disturbance requiring a dementia specialist referral", "Sundowning behaviour"],
        correctIndex: 1,
        explanation: "These are multiple PAINAD indicators — facial expression, vocalisation, and body language. They strongly suggest pain. Document specifically what you observed and report for clinical assessment.",
      },
      {
        question: "A service user who has always enjoyed meals suddenly starts refusing to eat and winces when chewing. The most likely cause is:",
        options: ["Loss of appetite due to depression only", "Dental pain — this requires documentation, reporting, and a dental or GP referral", "Normal ageing-related changes to appetite", "Medication side effects from a new diuretic"],
        correctIndex: 1,
        explanation: "Resistance to eating accompanied by facial pain indicators suggests dental pain. This is common and treatable. Report immediately — dental pain in people who cannot communicate is frequently missed.",
      },
      {
        question: "You identify what you believe is new, significant pain in a service user. When should you report this?",
        options: ["At the next weekly team meeting", "In writing at the end of the month", "On the same day — call your manager during or immediately after the visit", "At the next care plan review"],
        correctIndex: 2,
        explanation: "Uncontrolled pain requires prompt assessment. Waiting causes ongoing suffering and can indicate a serious underlying condition. Same-day reporting allows clinical review and pain management to begin.",
      },
    ],
  },

  "Recognising deterioration (soft signs)": {
    content: `## Recognising Deterioration — Soft Signs

Care workers often spend more time with service users than any healthcare professional. This puts you in the ideal position to notice early, subtle signs that someone's condition is changing. These are sometimes called 'soft signs' — they may not seem alarming on their own, but a pattern of change is always clinically significant.

**Regulation 12** — Safe Care and Treatment. **CQC KLOE:** S2. **NEWS2** (National Early Warning Score) — clinical background.

## What Are Soft Signs?

Soft signs are early, subtle indicators that a person's health is deteriorating. They differ from hard signs (e.g. temperature 40°C, oxygen saturation 85%) that are unambiguously abnormal.

**Soft signs include:**
- **Behaviour change** — more withdrawn, more confused, less engaged than usual
- **Reduced appetite or fluid intake** — refusing meals or drinks they normally enjoy
- **Increased fatigue** — sleeping more, less responsive
- **Change in urine** — darker colour, stronger smell, cloudy
- **New confusion** — a person who is normally oriented becoming disorientated
- **Skin changes** — increased pallor, clamminess, or mottling
- **Reporting not feeling right** — *"I just don't feel myself today"*
- **Falling more frequently**
- **Not wanting to get up** — when they normally want to

The key is that you know this person — you know their baseline. A change from their personal baseline is more significant than any absolute figure.

## The SBAR Tool

When reporting deterioration to your manager or to a healthcare professional, use the **SBAR** framework to communicate clearly:

| Letter | Meaning | Example |
|---|---|---|
| **S** | Situation | *"Mrs R seems unwell — she's much more confused than usual"* |
| **B** | Background | *"She has Type 2 diabetes and UTIs in the past. I'm her care worker from Unique Homecare"* |
| **A** | Assessment | *"She hasn't eaten or drunk since yesterday, her urine is very dark, and she has a temperature"* |
| **R** | Recommendation | *"I think she needs a clinical review today — could you advise?"* |

Practise SBAR — it gets the right information across quickly and clearly.

## Common Deterioration Scenarios in Home Care

### Urinary tract infection (UTI)
- Dark, cloudy, or smelly urine
- New confusion (especially in older adults)
- Increased frequency or pain on urination
- Sometimes NO urinary symptoms — just confusion and general unwellness

### Chest infection / pneumonia
- New cough or worsening existing cough
- Breathlessness at rest or on minimal exertion
- Reduced oxygen saturation (if you check)
- High temperature and confusion

### Dehydration
- Dark urine, dry mouth, confusion, dizziness, reduced skin turgor

### Hypoglycaemia (low blood sugar — in people with diabetes)
- Shakiness, sweating, confusion, pallor, loss of consciousness

## When to Call 999 Directly

Call 999 immediately (do not wait for your manager) if:
- The person is unconscious or unresponsive
- They have difficulty breathing or stopped breathing
- Chest pain, especially with sweating and nausea
- Stroke signs (FAST: Face drooping, Arm weakness, Speech difficulty, Time to call 999)
- Blood glucose is very low and the person is not improving with oral glucose`,

    workbook: `## Learner Workbook — Recognising Deterioration

---

### Activity 1 — SBAR practice

A service user with diabetes is more confused than usual, has not eaten breakfast, is sweating and shaking. Practice writing an SBAR report:

**S** (Situation):

**B** (Background — use a fictional service user):

**A** (Assessment):

**R** (Recommendation):

---

### Activity 2 — Soft signs checklist

For a service user you regularly support, describe their normal baseline in each area:

| Area | Their normal baseline |
|---|---|
| Appetite | |
| Fluid intake | |
| Urine colour | |
| Level of alertness | |
| Mobility | |

How would you recognise if any of these changed significantly?

---

### Activity 3 — Scenario

Mrs G usually greets you cheerfully and eats her whole breakfast. Today she is barely responsive, has not eaten, and her urine is dark and cloudy. She has a history of UTIs.

List your immediate actions in order:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "A service user with diabetes is shaking, sweating, and becoming confused. This most likely indicates:",
        options: ["A UTI causing confusion", "Low blood sugar (hypoglycaemia) — give oral glucose if the person can swallow and call 999 if they do not improve", "Normal tiredness after a poor night's sleep", "A side effect of their blood pressure medication"],
        correctIndex: 1,
        explanation: "Shakiness, sweating, confusion, and pallor in a person with diabetes are classic hypoglycaemia signs. Give oral glucose (sugary drink, glucose gel) if the person can swallow. Call 999 if they deteriorate or lose consciousness.",
      },
      {
        question: "What does the 'A' in SBAR stand for when reporting concern about a service user?",
        options: ["Action — what you have already done", "Assessment — your clinical impression and observations", "Authorisation — who has agreed to your call", "Advice — what you are asking for"],
        correctIndex: 1,
        explanation: "SBAR = Situation, Background, Assessment, Recommendation. Assessment is your summary of the key observations and what you think may be happening — not a diagnosis, but your professional impression.",
      },
      {
        question: "A normally alert service user with no history of dementia is suddenly confused and their urine is dark and smelly. This pattern most strongly suggests:",
        options: ["Normal variation in older adults", "A urinary tract infection (UTI) — report to manager today for GP review", "Dehydration only — give extra fluids", "Sundowning behaviour"],
        correctIndex: 1,
        explanation: "Sudden confusion in an older adult alongside urinary changes is a classic UTI presentation. UTIs in older adults often present without typical urinary symptoms. Same-day escalation for antibiotic treatment is important.",
      },
    ],
  },

  "Vital signs awareness (non-clinical)": {
    content: `## Vital Signs Awareness (Non-Clinical)

As a care worker you are not a healthcare professional, but you are often the only person who sees a service user daily. Understanding what normal vital signs look like — and what concerns you — allows you to communicate clearly when you raise a concern.

**Care Certificate Standard 13** — Health and Safety. **CQC KLOE:** S2.

## The Key Vital Signs

### 1. Pulse (Heart Rate)

**Normal range for adults:** 60–100 beats per minute

**How to check (if your care plan and training allows):** Place two fingers on the inside of the wrist below the thumb. Count beats for 30 seconds and multiply by two.

**Concerns:**
- Below 50 — bradycardia; dizziness, weakness
- Above 100 at rest — tachycardia; may indicate infection, dehydration, pain, anxiety
- Irregular rhythm — report to manager; may need ECG

### 2. Respiratory Rate

**Normal range for adults:** 12–20 breaths per minute

**How to observe:** Count the rise and fall of the chest for one full minute.

**Concerns:**
- Below 8 — may indicate respiratory depression (opioid side effect or critical illness)
- Above 25 at rest — significant distress; report urgently
- Noisy, laboured, or gasping breathing at any rate — urgent clinical concern

### 3. Temperature

**Normal range:** 36.1–37.2°C

**Concerns:**
- Above 38°C — fever; indicates infection or inflammatory process
- Below 36°C — hypothermia risk (especially in cold homes, frail older adults)

### 4. Blood Pressure

Blood pressure monitoring is generally a nursing or clinical task in home care and is not routinely expected of care workers unless specifically trained and care-plan authorised.

**Be aware:** Postural hypotension (blood pressure dropping on standing) is common in older adults taking antihypertensives or diuretics. Signs: dizziness, unsteadiness, or fainting when standing up quickly. Report to manager.

### 5. Oxygen Saturation (SpO2)

**Normal range:** 94–99% (for adults without COPD)
**In COPD:** Target range may be lower (88–92%) — check the care plan

A pulse oximeter clips on the fingertip and gives an SpO2 reading. If the care plan authorises you to use one:
- Ensure the finger is warm and not nail-varnished
- Below 92% in a person without COPD — report urgently
- Trust clinical worsening of the person over the number alone

## Your Role in Vital Signs

Unless specifically trained and authorised in the care plan, you observe and report — you do not take formal vital signs measurements. Your value is in:
- Noticing that the person looks more breathless than usual
- Noticing that their lips are bluish
- Noticing that they feel hot to the touch
- Reporting these observations clearly using SBAR

## Documenting Observations

Record any vital signs observations in the care notes. If you are authorised to use equipment, record the date, time, and reading alongside any action taken.`,

    workbook: `## Learner Workbook — Vital Signs Awareness

---

### Activity 1 — Normal ranges

Complete the table from memory:

| Vital sign | Normal adult range | One concern above/below |
|---|---|---|
| Pulse | | |
| Respiratory rate | | |
| Temperature | | |
| Oxygen saturation | | |

---

### Activity 2 — Scenario

You arrive at Mr B's home and notice he is sitting up, leaning forward, breathing fast and laboured. His lips appear slightly blue. He is on COPD medication. His usual SpO2 is around 90%.

Write the actions you would take, in order:

1.
2.
3.

---

### Activity 3 — Postural hypotension

Describe what postural hypotension is, who is at risk, and two things you can do to reduce falls risk when helping a service user to stand:`,

    lessonQuestions: [
      {
        question: "A service user's respiratory rate is 28 breaths per minute at rest. You should:",
        options: ["Record it and check again next visit", "Report to your manager urgently — this is significantly elevated and requires clinical assessment", "Ask them to breathe more slowly", "Administer their inhaler"],
        correctIndex: 1,
        explanation: "A respiratory rate of 25+ at rest is a significant early warning sign. 28 requires urgent clinical assessment. This is a NEWS2 amber-red flag that should trigger immediate escalation.",
      },
      {
        question: "A service user stands up and immediately becomes dizzy and unsteady. This is most likely:",
        options: ["Normal in older adults — no action needed", "Postural hypotension — blood pressure dropping on standing; support them back to sitting and report to manager", "A stroke — call 999 immediately", "Low blood sugar — give glucose"],
        correctIndex: 1,
        explanation: "Postural hypotension is common in older adults, particularly those on antihypertensives or diuretics. Support to sitting prevents a fall. Report to manager as medication review may be needed. FAST signs would indicate stroke.",
      },
      {
        question: "An oxygen saturation reading of 88% in a person without COPD indicates:",
        options: ["Normal range — no action needed", "Slightly low — offer a cough and recheck", "Significantly low — report to manager urgently or call 999 if the person is acutely distressed", "Normal variation throughout the day"],
        correctIndex: 2,
        explanation: "Normal SpO2 is 94–99%. 88% in a person without COPD is a significant concern — well below normal. Urgent escalation is required. If the person is in respiratory distress, call 999.",
      },
    ],
  },
};

export const MED_QUIZ: QQ[] = [
  { questionText: "Which of the following is medication administration (not prompting)?", options: ["Reminding the person it is time for their tablets", "Handing the person their blister pack to take themselves", "Applying a prescribed topical patch to the person's skin", "Watching the person take their own tablets"], correctAnswer: 2 },
  { questionText: "When should you sign a MAR chart entry?", options: ["At the start of the visit", "Immediately after prompting or administering", "At the end of your shift", "When the manager countersigns"], correctAnswer: 1 },
  { questionText: "A service user on warfarin develops unexplained bruising. You should:", options: ["Apply a plaster and monitor", "Document and report to manager today — warfarin increases bleeding risk", "Stop the warfarin until the GP reviews", "Reassure them it is normal"], correctAnswer: 1 },
  { questionText: "A service user is showing signs of pain (grimacing, moaning, tense body) but cannot speak. This is best assessed using:", options: ["The GCS (Glasgow Coma Scale)", "PAINAD — Pain Assessment in Advanced Dementia", "A verbal numerical pain scale", "No assessment — if they can't speak they are not in pain"], correctAnswer: 1 },
  { questionText: "What does the 'S' in SBAR stand for?", options: ["Safety", "Situation", "Symptoms", "Status"], correctAnswer: 1 },
  { questionText: "A service user's urine is dark and cloudy and they are more confused than usual. This pattern suggests:", options: ["Normal variation", "A UTI — report to manager today for GP review", "Dehydration only", "A side effect of their antidepressant"], correctAnswer: 1 },
  { questionText: "Normal adult oxygen saturation (without COPD) is:", options: ["88–92%", "90–94%", "94–99%", "99–100% only"], correctAnswer: 2 },
  { questionText: "A service user develops sudden lip swelling and difficulty breathing after taking lisinopril. You should:", options: ["Report to manager", "Call 999 immediately — this is anaphylaxis", "Give antihistamine and monitor", "Remove the medication"], correctAnswer: 1 },
  { questionText: "A care worker decides on their own initiative to crush a service user's medication into food because the person refuses it. This is:", options: ["Acceptable if it is in the service user's best interests", "Lawful if the family agree", "Unlawful — covert medication requires a formal documented plan authorised by a prescribing clinician", "Acceptable as a one-off measure"], correctAnswer: 2 },
  { questionText: "A service user with diabetes is shaking, sweating, and confused. Your first action should be:", options: ["Call the GP", "Offer oral glucose (sugary drink) if the person can swallow, and call 999 if they do not improve", "Help them to bed and monitor", "Give their next insulin dose"], correctAnswer: 1 },
];

// ══ SKIN INTEGRITY & PRESSURE CARE ═══════════════════════════════════════

const SKIN_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Pressure sore prevention": {
    content: `## Pressure Sore Prevention

Pressure ulcers (also called pressure sores or bedsores) are a largely preventable harm. They cause significant pain, reduce quality of life, lead to serious infection, and can be fatal. The CQC treats new pressure ulcers in care settings as a serious harm indicator.

**Regulation 12** — Safe Care and Treatment. **NICE NG89** — Pressure ulcers: prevention and management. **CQC KLOE:** S2.

## What Is a Pressure Ulcer?

A pressure ulcer is localised damage to the skin and/or underlying tissue, usually over a bony prominence, resulting from sustained pressure, or pressure in combination with shear and friction.

**Common sites:** heels, sacrum (base of spine), hip bones, ankles, elbows, back of head, ears.

## Categories of Pressure Damage

The NPUAP/EPUAP international classification has four categories:

| Category | Appearance | What it means |
|---|---|---|
| **1** | Non-blanching redness on intact skin | First sign of damage; skin intact but at risk |
| **2** | Partial-thickness skin loss — blister or shallow open ulcer | Epidermis and/or dermis damaged |
| **3** | Full-thickness skin loss; subcutaneous tissue visible | Deep tissue damage; no muscle or bone visible yet |
| **4** | Full-thickness tissue loss; bone, tendon or muscle exposed | Most severe; life-threatening risk of infection |

**Key test:** Press the red area with a fingertip for 3 seconds. If it blanches (goes white) — blood is still circulating and skin is intact. If it does NOT blanch — pressure damage has occurred. Report immediately.

## Risk Factors

- Limited mobility or immobility
- Poor nutrition and hydration
- Continence problems (moisture damage)
- Low body weight (bony prominences more prominent)
- Age (skin becomes thinner and more fragile)
- Medical conditions (diabetes, vascular disease, neurological conditions)
- Previous pressure ulcer history

## Prevention Strategies

**1. Regular repositioning** — the cornerstone of prevention; see Repositioning lesson
**2. Skin inspection** — check vulnerable areas at every care visit; use bathing and personal care as your observation window
**3. Nutrition and hydration** — well-nourished skin has better integrity; report concerns about intake
**4. Moisture management** — keep skin dry; use barrier cream as care-planned; prompt continence support
**5. Pressure-relieving equipment** — mattresses, cushions; ensure they are in working order
**6. Minimise friction and shear** — when moving, use slide sheets rather than dragging; do not elevate bed head above 30 degrees for extended periods

## Reporting

Any Category 1 pressure damage (non-blanching redness) must be reported immediately to your manager — not at the end of the week, and not "monitored and reviewed at the next visit."

A Category 2 or above is a reportable serious incident in many services. Follow your employer's policy.`,

    workbook: `## Learner Workbook — Pressure Sore Prevention

---

### Activity 1 — Category identification

Describe the appearance of each pressure ulcer category:

| Category | Appearance |
|---|---|
| 1 | |
| 2 | |
| 3 | |
| 4 | |

---

### Activity 2 — Blanch test

Explain the blanch test and what the result means:

Procedure:

Blanching result (goes white):

Non-blanching result:

---

### Activity 3 — Prevention plan

For a service user with limited mobility, low body weight, and incontinence, list five specific prevention actions you would implement during your visits:

1.
2.
3.
4.
5.`,

    lessonQuestions: [
      {
        question: "You notice persistent redness on a service user's heel that does NOT go white when you press it. This is:",
        options: ["Normal redness from their shoe — check again next visit", "A Category 1 pressure ulcer (non-blanching) — report to manager immediately", "Moisture-associated skin damage — apply barrier cream", "Category 4 pressure damage"],
        correctIndex: 1,
        explanation: "Non-blanching redness is a Category 1 pressure ulcer — the earliest sign of pressure damage. Immediate reporting is required. 'Wait and see' approaches allow the ulcer to progress to deeper, more serious categories.",
      },
      {
        question: "Which body site is at highest risk of pressure damage for a person who is mainly in bed?",
        options: ["The shins", "The sacrum (base of spine) and heels", "The upper arms", "The knees"],
        correctIndex: 1,
        explanation: "The sacrum and heels are the highest-risk sites for bed-bound individuals. They are bony prominences subjected to sustained pressure. Heels should be floated off the mattress using pillows as care-planned.",
      },
      {
        question: "Shear is a factor in pressure ulcer development. What is shear?",
        options: ["Excessive moisture from incontinence", "Forces that act on the skin in different directions — e.g. sliding down a bed while the skin surface stays in place, tearing underlying tissue", "Friction from rubbing skin together", "High temperature causing skin breakdown"],
        correctIndex: 1,
        explanation: "Shear occurs when underlying tissues move in different directions to the skin surface — as when a person slides down a bed while the skin stays on the mattress, tearing blood vessels and tissue layers. Slide sheets and correct bed elevation reduce shear.",
      },
    ],
  },

  "Repositioning": {
    content: `## Repositioning

Regular repositioning is the most effective way to prevent pressure ulcers in people with limited mobility. It is a clinical priority that must be documented, followed, and never skipped for convenience.

**NICE NG89** — Pressure ulcers. **Regulation 12.** CQC KLOE: S2.

## Why Repositioning Works

Pressure ulcers form when sustained pressure cuts off blood flow to tissue over bony prominences. Repositioning relieves this pressure, allowing blood to return and tissue to recover.

The frequency required depends on the person's risk level and is specified in the care plan following a risk assessment (e.g. Waterlow score). Common schedules:
- **Every 2 hours** for high-risk individuals
- **Every 4 hours** for moderate risk with pressure-relieving equipment

## Repositioning in Bed

### Positions used in a 24-hour cycle

| Position | Description |
|---|---|
| **Supine (back)** | Lying flat on back; heels must be raised off mattress using pillows |
| **30° tilt (right)** | Tilted onto the right side at approximately 30°; avoids direct pressure on the bony hip |
| **30° tilt (left)** | As above to the left |
| **Prone (front)** | Face down; used only if care-planned and the person can tolerate it |

**The 30° tilt** is preferable to the 90° lateral position because it avoids placing direct pressure on the greater trochanter (hip bone).

### Safe repositioning technique

1. Explain what you are going to do
2. Use slide sheets or a hoist as specified in the care plan and your manual handling training
3. Ensure the person's position is stable and comfortable
4. **Check pressure areas** after repositioning — sacrum, heels, hips
5. Apply heel protectors or pillow elevation if care-planned
6. **Document** the reposition — time, position, any skin observations

## Repositioning in a Chair

People sitting for extended periods also develop pressure ulcers — on the sacrum, ischial tuberosities (sitting bones), and heels.

- Do not leave a person in a chair for more than 2 hours without a position change
- A pressure-relieving cushion is not a substitute for repositioning
- Small weight shifts (leaning slightly forward, rocking) can help if the person can self-reposition
- Ensure feet are flat on the floor or on a footrest — dangling heels increase pressure

## Documentation

Use a repositioning chart if provided. Record:
- Time of each reposition
- Position used
- Any skin changes observed
- Any equipment adjusted

If a scheduled reposition was not possible (person refused, asleep), document the reason and report if this is a pattern.

## Common Errors

- Skipping repositions due to time pressure — never acceptable; this causes serious harm
- Dragging rather than using slide sheets — causes shear and friction
- Positioning directly on the hip bone (90° turn) — use 30° tilt
- Failing to document repositions — no record = it did not happen in a CQC inspection`,

    workbook: `## Learner Workbook — Repositioning

---

### Activity 1 — 30° tilt vs 90° lateral

Explain why the 30° tilt is preferred over the 90° lateral position:

---

### Activity 2 — Chair repositioning

Mr A spends most of his day in a riser-recliner chair. He has a pressure-relieving cushion. What else should you do during your visits to prevent pressure damage?

---

### Activity 3 — Documentation

Write a repositioning log entry for: left 30° tilt at 10:00, no skin concerns noted, right 30° tilt at 12:00, Category 1 redness on right heel — reported to manager.`,

    lessonQuestions: [
      {
        question: "Why is the 30° tilt position preferred over the 90° lateral position for pressure care?",
        options: ["30° is more comfortable for the person", "30° avoids direct pressure on the bony hip (greater trochanter); 90° creates high-pressure concentration on it", "30° requires less effort from staff", "90° causes more shear on the mattress"],
        correctIndex: 1,
        explanation: "The 90° lateral position places direct pressure on the greater trochanter — a bony prominence with high pressure ulcer risk. The 30° tilt distributes pressure more broadly over soft tissue.",
      },
      {
        question: "A service user is in their riser-recliner chair with a pressure-relieving cushion. When should they be repositioned?",
        options: ["Only at mealtimes", "Every 2 hours or according to their care plan — a cushion is not a substitute for repositioning", "Once a day when they go to bed", "Only if they complain of discomfort"],
        correctIndex: 1,
        explanation: "Pressure-relieving cushions reduce but do not eliminate pressure. Regular repositioning (at least every 2 hours for high-risk individuals) is still required. This includes standing, weight shifts, or position changes.",
      },
      {
        question: "You are due to reposition a service user but they are asleep and you do not want to disturb them. What should you do?",
        options: ["Skip the reposition and document nothing", "Attempt a gentle reposition if possible; if not, document the reason and report if this is a pattern", "Reposition them without waking them up and say nothing", "Wait until the next visit to reposition"],
        correctIndex: 1,
        explanation: "Missed repositions must be documented with the reason. If a person is consistently refusing or unable to be repositioned, the care plan needs clinical review. Skipping without documenting is unacceptable.",
      },
    ],
  },

  "Moisture-associated skin damage": {
    content: `## Moisture-Associated Skin Damage

Moisture-associated skin damage (MASD) is distinct from pressure ulcers but is frequently confused with them. Understanding the difference allows you to report accurately and ensure the right treatment is applied.

**NICE NG89.** CQC KLOE: S2.

## What Is MASD?

MASD is skin damage caused by prolonged contact with moisture — most commonly urine, faeces, perspiration, or wound exudate. The most common form in home care is **incontinence-associated dermatitis (IAD)**.

## MASD vs Pressure Ulcers

| Feature | MASD (IAD) | Pressure Ulcer |
|---|---|---|
| Location | Across the perineal area, skin folds, thighs | Over bony prominences (sacrum, heels, hips) |
| Shape | Diffuse, irregular edges | Defined circular/oval shape |
| Depth | Usually superficial — surface damage | Can be deep (through skin into tissue) |
| Colour | Red, pink, inflamed | Non-blanching red (Cat 1) to cavity (Cat 4) |
| Cause | Moisture and skin irritants | Sustained pressure |
| Blanching? | Often blanches in early stages | Non-blanching if pressure ulcer |

Both can co-exist — a person with incontinence and immobility may have both IAD and sacral pressure ulcers simultaneously.

## Recognising MASD

- Red, inflamed skin in the perineal area, inner thighs, buttocks, and skin folds
- Skin may appear macerated (soft, white, waterlogged)
- Erosion or superficial skin breakdown
- Satellite lesions (small separate red areas around the main site) suggest fungal involvement

## Prevention and Management

**Prevention:**
1. **Prompt continence management** — do not leave soiled pads on for extended periods
2. **Gentle cleansing** — warm water and pH-neutral skin cleansers, soft cloths; avoid soap (alkaline — disrupts skin pH)
3. **Pat dry** — do not rub; friction worsens damage
4. **Barrier cream or film** — if care-planned (e.g. Cavilon, Sudocrem); applied after cleansing to protect the skin

**You must only apply topical products specified in the care plan.** A nurse or GP should prescribe barrier products — do not apply whatever is in the home without care-plan authority.

## Reporting

Report any MASD to your manager:
- At first observation — document location, size, and appearance
- Any worsening — increasing redness, skin breaking down, malodour
- Any possible fungal involvement — raised satellite lesions, white deposits

Accurate reporting ensures a nurse review and appropriate prescription of barrier and antifungal products.`,

    workbook: `## Learner Workbook — Moisture-Associated Skin Damage

---

### Activity 1 — MASD vs pressure ulcer

Complete the comparison table:

| Feature | MASD/IAD | Pressure Ulcer |
|---|---|---|
| Typical location | | |
| Shape | | |
| Main cause | | |
| Blanching? | | |

---

### Activity 2 — Prevention steps

List five prevention actions for MASD during continence care:

1.
2.
3.
4.
5.

---

### Activity 3 — Scenario

During a morning wash you notice that Mrs J has red, macerated skin in the perineal area and inner thighs. She wears continence pads. The care plan does not mention any barrier cream.

What should you do? Can you apply barrier cream from her bathroom cabinet?`,

    lessonQuestions: [
      {
        question: "Incontinence-associated dermatitis (IAD) typically appears:",
        options: ["Over bony prominences such as the sacrum and heels", "As diffuse redness in the perineal area, inner thighs, and skin folds", "As a clearly defined round ulcer", "Only on the feet and ankles"],
        correctIndex: 1,
        explanation: "IAD appears across moist skin areas — the perineum, inner thighs, buttocks, and skin folds. Its diffuse, irregular pattern distinguishes it from the more defined circular shape of a pressure ulcer over a bony prominence.",
      },
      {
        question: "You notice possible MASD during a continence pad change. Which cleansing approach is most appropriate?",
        options: ["Use soap and a rough flannel to clean thoroughly", "Use warm water and a pH-neutral cleanser with a soft cloth, then pat dry", "Use alcohol wipes for thorough disinfection", "Rub vigorously to remove all moisture"],
        correctIndex: 1,
        explanation: "pH-neutral cleansers preserve the skin's acid mantle (natural protective layer). Soap is alkaline and disrupts this. Gentle patting avoids further friction damage to already compromised skin.",
      },
      {
        question: "Can you apply barrier cream from a service user's bathroom cabinet to prevent MASD if it is not in the care plan?",
        options: ["Yes — barrier cream is harmless and preventative", "No — topical products must be care-plan authorised; report the skin concern and await instruction", "Yes if the service user asks you to", "Yes if another care worker told you it was fine"],
        correctIndex: 1,
        explanation: "Applying any topical product without care-plan authorisation exceeds your role. Some products are contraindicated with certain skin conditions or medications. Report the concern so a nurse can prescribe appropriate products.",
      },
    ],
  },

  "Equipment use (cushions, mattresses)": {
    content: `## Pressure-Relieving Equipment — Cushions and Mattresses

Pressure-relieving equipment is a key component of pressure ulcer prevention. Understanding what equipment is prescribed, how it works, and how to check it is working correctly is an essential care worker skill.

**NICE NG89** — Pressure ulcers. **Regulation 12.**

## Types of Pressure-Relieving Mattresses

| Type | How it works | When used |
|---|---|---|
| **High-specification foam** | Contours to the body to redistribute pressure | Lower-to-moderate risk; most common in home care |
| **Alternating pressure** | Air cells alternately inflate and deflate, cycling pressure | Moderate-to-high risk; has a pump that must be running |
| **Continuous low pressure** | Maintains constant low pressure across a larger area | Moderate-to-high risk |
| **Dynamic systems** | Sophisticated alternating + position sensing | Very high risk; prescribed by tissue viability team |

## Checking a Mattress Is Working

**For foam mattresses:**
- Press your hand into the surface; you should feel resistance and even distribution
- The person should not be "bottoming out" (sinking through to the base) — if they are, the mattress has failed and must be reported

**For alternating pressure mattresses:**
- The pump should be running (you can hear and feel it operating)
- Cells should be inflating and deflating alternately
- Check the pump settings match what is care-planned
- If the pump is switched off or alarming — check and restart per manufacturer instructions; report to manager

**Common problems to report:**
- Pump switched off (by the service user or family)
- Mattress deflated or leaking
- Mattress too small for the bed (person's legs hang off the edge)
- Mattress not appropriate for the person's weight (check weight limits)

## Types of Pressure-Relieving Cushions

| Type | Description |
|---|---|
| **Foam cushion** | Contoured or shaped foam; basic pressure relief |
| **Gel cushion** | Gel pad that distributes pressure; easy to clean |
| **Air-filled cushion** | Inflated to the correct pressure for the individual |
| **Hybrid (gel/foam)** | Combined properties |

## Checking a Cushion Is Working

- **Air cushions:** Press the centre; your hand should sink slowly — if it drops immediately to the seat, it is underinflated; if it barely moves, it is overinflated. Both are ineffective.
- **Foam/gel cushions:** Check for signs of collapse (sitting bones are clearly felt through the cushion)
- Check the cushion is the correct size for the chair and the service user
- Ensure the service user is sitting on the cushion correctly — some have an orientation (front/back)

## Your Reporting Responsibilities

**Never switch off or remove pressure-relieving equipment without clinical instruction.** Even if the service user asks.

Report to your manager:
- Any equipment that appears damaged, deflated, switched off, or incorrectly set up
- Any concern that the equipment is not appropriate for the person's weight or size
- Any request from the service user or family to remove the equipment`,

    workbook: `## Learner Workbook — Pressure-Relieving Equipment

---

### Activity 1 — Equipment check

For an alternating pressure mattress, list three things you would check at each visit:

1.
2.
3.

---

### Activity 2 — Scenario

You arrive at Mr W's home and find the alternating pressure pump is switched off. His daughter says she turned it off because the noise was disturbing his sleep.

What do you do? Who do you contact and why?

---

### Activity 3 — Cushion check

Describe how you would check whether an air-filled pressure cushion is correctly inflated:`,

    lessonQuestions: [
      {
        question: "You arrive for a visit and the alternating pressure mattress pump is switched off. You should:",
        options: ["Leave it off as the family may have had a reason", "Switch it back on, document what you found, and report to your manager", "Remove the mattress as it is not working", "Ask the service user if they want it on"],
        correctIndex: 1,
        explanation: "An alternating pressure mattress that is switched off provides no pressure relief. Restart it, document the finding (including the reason given if known), and report to your manager so the family and clinical team can be informed.",
      },
      {
        question: "When pressing on a foam mattress, the service user's hip bones are clearly felt through it. This indicates:",
        options: ["The mattress is working correctly", "'Bottoming out' — the mattress has failed and must be reported for replacement", "The person needs to lose weight", "Normal compression under a person's weight"],
        correctIndex: 1,
        explanation: "Bottoming out means the foam has compressed fully and provides no pressure redistribution. The person is lying directly on the base — equivalent to having no pressure relief. Report immediately for replacement.",
      },
      {
        question: "A service user asks you to remove their pressure-relieving cushion because they find it uncomfortable. What should you do?",
        options: ["Remove it — the service user has the right to choose", "Explain why it is important, document their preference, and report to your manager without removing it without clinical advice", "Remove it and note it as a refusal", "Ask the family to make the decision"],
        correctIndex: 1,
        explanation: "While respecting autonomy, pressure-relieving equipment is clinically prescribed. Removing it without clinical review could cause a pressure ulcer. Report the preference to your manager so a clinical review can consider alternatives and document the discussion.",
      },
    ],
  },
};

export const SKIN_QUIZ: QQ[] = [
  { questionText: "Non-blanching redness on intact skin over a bony prominence is classified as:", options: ["Category 2 pressure ulcer", "Category 1 pressure ulcer", "Moisture-associated skin damage", "Normal skin reaction"], correctAnswer: 1 },
  { questionText: "The blanch test involves:", options: ["Pressing the red area and checking if it goes white — blanching means blood still circulates", "Measuring the temperature of the skin", "Taking a skin scraping", "Applying barrier cream and observing the response"], correctAnswer: 0 },
  { questionText: "The 30° tilt position is preferred to the 90° lateral because:", options: ["It is easier for staff", "It avoids direct pressure on the bony hip (greater trochanter)", "The person can watch TV more easily", "It requires less documentation"], correctAnswer: 1 },
  { questionText: "Moisture-associated skin damage (IAD) typically appears:", options: ["As a round ulcer over the sacrum", "As diffuse redness in the perineal area and skin folds", "Only at bony prominences", "On the heels and ankles"], correctAnswer: 1 },
  { questionText: "You find an alternating pressure mattress pump switched off. You should:", options: ["Leave it — it may have been turned off for a clinical reason", "Restart it, document what you found, and report to your manager", "Remove the mattress and use a standard one", "Ask the service user if they want it on"], correctAnswer: 1 },
  { questionText: "A service user is 'bottoming out' on their foam mattress. This means:", options: ["They are in the correct position", "The foam has compressed fully — it provides no pressure relief and must be reported for replacement", "The mattress is too firm", "The person has gained weight"], correctAnswer: 1 },
  { questionText: "Which pH-appropriate product should be used to cleanse skin during continence care?", options: ["Soap and a rough flannel", "Alcohol wipes", "Warm water and a pH-neutral skin cleanser with a soft cloth", "Standard shower gel"], correctAnswer: 2 },
  { questionText: "How often should a high-risk immobile person be repositioned?", options: ["Once per day", "Every 4 hours minimum", "Every 2 hours or as specified in their care plan", "Only when they ask"], correctAnswer: 2 },
  { questionText: "Can you apply barrier cream to prevent MASD without a care plan instruction?", options: ["Yes — it is always safe", "No — topical products require care-plan authorisation; report and await instruction", "Yes if the service user requests it", "Yes if another care worker recommends it"], correctAnswer: 1 },
  { questionText: "Common sites for pressure ulcers in a bed-bound person include:", options: ["Elbows and wrists only", "Sacrum and heels primarily", "The abdomen", "The face and scalp"], correctAnswer: 1 },
];

// ══ MOBILITY & MANUAL HANDLING ════════════════════════════════════════════

const MOB_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Safe transfers": {
    content: `## Safe Transfers

Transfers — moving a service user from one position to another — are among the highest-risk activities in home care. They cause injury to both care workers and service users when done without proper training, equipment, or risk assessment.

**Manual Handling Operations Regulations 1992.** Health and Safety at Work Act 1974. **Regulation 12.** CQC KLOE: S2.

## Risk Assessment Before Every Transfer

Before any transfer, ask:
1. **Who is the person?** — weight, mobility level, cognition, cooperation, pain
2. **What equipment is needed?** — care plan specifies: hoist, slide sheet, stand-aid, transfer belt?
3. **What is the environment?** — space, obstacles, floor surface, furniture position
4. **Are there two care workers?** — many transfers require two; the care plan will specify
5. **Is the person willing?** — consent must be obtained at each transfer

If the risk assessment reveals a concern not addressed in the care plan (e.g. the person has become much heavier, or the equipment is missing), do not attempt the transfer and contact your manager.

## Types of Transfer

### Sit-to-stand
- **With a stand-aid (Sara Stedy / Raizer):** for people who can bear weight with support
- **Without equipment:** only if care-planned and low risk; use a transfer belt if specified; position feet shoulder-width apart, nose over toes, lean forward to activate the core before standing

### Bed-to-chair
- Ensure the bed and chair are at the correct height
- Use slide sheets to assist movement to the edge of the bed first
- Ensure the chair is stable and not on wheels before transfer

### Chair-to-chair / car transfers
- Pivot transfer using a transfer board if care-planned
- Ensure brakes are applied to any wheeled chair

## Prohibited Techniques

The following techniques must NEVER be used:
- **The drag lift / axillary lift** — lifting under the armpits; causes shoulder dislocation and spinal injury
- **Manual lifts from the floor** — always use a hoist or emergency equipment for a fallen person
- **Single-handed transfers** where two workers are specified

## After a Transfer

- Ensure the person is safely positioned — not at the edge of a chair, feet flat
- Check for pain or discomfort
- Check the environment — slide sheets removed from under them?
- Document the transfer if required by the care plan

## Protecting Yourself

- Never twist — pivot your feet to turn
- Keep the load close to your body
- Maintain a stable base of stance (feet apart, slight knee bend)
- Use equipment — it exists to protect both you and the service user
- Seek help if the transfer requires two workers`,

    workbook: `## Learner Workbook — Safe Transfers

---

### Activity 1 — Pre-transfer risk assessment

Before transferring Mr K from bed to chair, list five things you must check:

1.
2.
3.
4.
5.

---

### Activity 2 — Prohibited technique

Explain why the drag lift (lifting under the armpits) is prohibited:

---

### Activity 3 — Scenario

You are supporting a service user who needs to transfer from bed to chair. Their care plan says this requires two care workers. Your colleague has called in sick and no replacement has arrived. What should you do?`,

    lessonQuestions: [
      {
        question: "A service user's care plan specifies a two-worker hoist transfer. Your colleague is running late. What should you do?",
        options: ["Attempt the transfer alone carefully as it is just this once", "Wait for the second worker; do not attempt the transfer alone; contact your manager", "Ask the service user if they can manage with one worker", "Skip the transfer and visit again later"],
        correctIndex: 1,
        explanation: "Care plan specifications exist because of assessed risk. A two-worker transfer done alone significantly increases the risk of injury to both parties. Contact your manager and await the correct staffing.",
      },
      {
        question: "The drag lift (lifting under the armpits to raise a person) is prohibited because:",
        options: ["It is illegal under the Manual Handling Regulations", "It causes shoulder dislocation and spinal injury in both the person and the care worker", "It requires specialist training to do safely", "It takes too long to perform"],
        correctIndex: 1,
        explanation: "The drag lift places extreme force on the shoulder joint (risk of dislocation) and the care worker's spine. It has been prohibited in care settings for decades and must never be used.",
      },
      {
        question: "After completing a bed-to-chair transfer, which of the following must you check?",
        options: ["That the transfer took less than 5 minutes", "That the slide sheets have been removed from under the person and they are safely positioned", "That the hoist sling is still attached", "That you have told the office the transfer was completed"],
        correctIndex: 1,
        explanation: "Slide sheets left under a seated person create a falls and pressure risk. Safe positioning and equipment removal are essential post-transfer checks.",
      },
    ],
  },

  "Hoist training": {
    content: `## Hoist Training

A hoist is a mechanical device that fully lifts a person using a sling. It is used when a person cannot weight-bear at all or for transfers where manual techniques pose too high a risk.

**Manual Handling Operations Regulations 1992.** Lifting Operations and Lifting Equipment Regulations (LOLER) 1998.

## Types of Hoist

| Type | Description | Use |
|---|---|---|
| **Mobile hoist** | Wheeled frame with boom; moved by care workers | Most common in home care |
| **Ceiling track hoist** | Fixed track on ceiling; moves along predetermined path | In adapted homes |
| **Standing/sit-to-stand hoist** | Supports partial weight-bearing; requires some cooperation | For people with some leg strength |

## Types of Sling

The correct sling for the correct person is critical to safety. Slings are usually prescribed to a specific person.

- **Universal sling** — general transfers; fits under the whole body
- **Divided-leg sling** — legs through separate loops; preferred by many for personal care
- **Bathing sling** — mesh or padded for hydrotherapy
- **Amputee sling** — adapted for those without one or both legs

**Never use a sling not prescribed for that person.** Incorrect slings cause falls, discomfort, or injury.

## Pre-Use Checks (TILE — adapted for equipment)

Before every hoist use:
1. **Sling integrity** — check for tears, fraying, worn stitching, and correct labelling
2. **Sling safe working load** — matches the person's weight
3. **Hoist mechanics** — spreader bar moves freely, locks function, wheels move and brake
4. **Battery charge** — sufficient for the transfer
5. **LOLER** — hoists must be inspected by a competent person every 6 months; check the inspection label is in date
6. **Service user consent and cooperation** — explain each step

## Two-Person Hoist Technique

Most hoist transfers in home care require two care workers.

**Sequence:**
1. Position the chair/bed for the landing; apply brakes to wheelchair if applicable
2. Help the person into the sling while seated or lying — tuck the sling behind them carefully
3. Attach sling loops to the spreader bar (ensure correct hook attachment — short loops to inner hooks, long loops to outer, as per sling instructions)
4. Raise the hoist slowly — pause when the sling takes the person's weight; check comfort
5. One care worker controls the hoist; the second guides the person and holds the sling steady
6. Position over the landing surface, lower slowly
7. Remove sling loops from spreader bar
8. Remove the sling from under the person (or leave in place if care-planned for all transfers)
9. Ensure the person is safely positioned; document

## Never Use a Hoist Alone

Using a hoist without a second worker (unless the care plan specifically authorises solo hoist use after training) is prohibited. If a person is in the hoist and something goes wrong, you cannot manage the hoist and the person safely alone.`,

    workbook: `## Learner Workbook — Hoist Training

---

### Activity 1 — Pre-use checks

List five pre-use checks you would perform before a hoist transfer:

1.
2.
3.
4.
5.

---

### Activity 2 — Sling safety

Mr B has been given a divided-leg sling. The only sling available today is a universal sling belonging to another service user. What should you do?

---

### Activity 3 — Sequence ordering

Put these hoist transfer steps in the correct order (number 1–8):

- [ ] Position the service user over the landing surface and lower slowly
- [ ] Attach sling loops to the spreader bar correctly
- [ ] Help the person into the sling while seated/lying
- [ ] Ensure the person is safely positioned; document
- [ ] Position the chair/bed for landing; apply brakes
- [ ] Raise the hoist slowly — pause to check comfort
- [ ] Perform pre-use checks on the hoist and sling
- [ ] Remove sling from spreader bar`,

    lessonQuestions: [
      {
        question: "A hoist sling has a small tear near one of the loop attachment points. What should you do?",
        options: ["Use it carefully just for this one transfer", "Do not use it; report to your manager and source a replacement sling before any transfer", "Tape the tear with duct tape and continue", "Use it but have a second care worker hold the sling"],
        correctIndex: 1,
        explanation: "A damaged sling is a serious safety risk — it could fail during a transfer, causing the person to fall. No hoist transfer should proceed with a damaged sling.",
      },
      {
        question: "Under which regulation must hoists be inspected by a competent person every 6 months?",
        options: ["Manual Handling Operations Regulations 1992", "Lifting Operations and Lifting Equipment Regulations (LOLER) 1998", "Health and Safety at Work Act 1974", "Provision and Use of Work Equipment Regulations (PUWER) 1998"],
        correctIndex: 1,
        explanation: "LOLER 1998 requires that lifting equipment used at work (including hoists used by care workers) is inspected by a competent person at least every 6 months. Check that the inspection label is in date before use.",
      },
      {
        question: "During a hoist transfer the service user says they are in pain as you raise them. What should you do?",
        options: ["Continue to complete the transfer as stopping mid-transfer is more dangerous", "Lower them back to the starting surface, check sling positioning, and do not proceed until the discomfort is understood and addressed", "Raise more quickly so the transfer is over sooner", "Ask them to tolerate the pain for a moment"],
        correctIndex: 1,
        explanation: "Pain during a hoist transfer indicates a problem — incorrect sling position, the wrong sling type, or a clinical concern. Lower the person safely, assess the cause, and seek clinical guidance before attempting again.",
      },
    ],
  },

  "Slide sheets": {
    content: `## Slide Sheets

Slide sheets are low-friction fabric sheets used to assist with repositioning and transfers. They dramatically reduce the effort required and protect both the care worker's back and the service user's skin from friction damage.

**Manual Handling Operations Regulations 1992.** Health and Safety at Work Act 1974.

## Types of Slide Sheet

| Type | Description | Use |
|---|---|---|
| **Flat slide sheet (pair)** | Two sheets used together; layered under the person | Repositioning in bed |
| **Tubular slide sheet** | Continuous loop; person placed inside | Sitting up in bed, moving up/down the bed |
| **Transfer board** | Rigid; bridging gap between surfaces | Chair-to-chair, bed-to-chair when weight-bearing is limited |
| **Roller slide** | Rigid tube with rotating surface | Moving along a surface |

## Using a Pair of Flat Slide Sheets

Flat slide sheets are placed under a person to allow repositioning with minimal friction.

### Procedure for repositioning up the bed

1. Gain consent; explain the procedure
2. Lower the bed head to as flat as possible (safely)
3. Roll the person to one side (care-planned technique); place a folded slide sheet against their back
4. Roll back; pull the slide sheet under them; the two sheets now sit with their low-friction surfaces together
5. Two care workers — one on each side of the bed
6. Each care worker holds the top edge of the slide sheet (not the person) at hip level — keep back straight, feet apart
7. On a count, both workers slide the person up the bed simultaneously using leg muscles
8. Remove slide sheets — roll the person to each side to retrieve
9. Reposition comfortably; document

### Safety rules

- Never place slide sheets under someone without a second worker in most cases
- Always remove slide sheets from under the person after the transfer — leaving them in place creates falls risk
- Do not use slide sheets on people who have a hoist-only care plan
- Care workers should not grip the person — grip the sheet

## Protecting Your Own Back

- Keep the load close — do not reach over a wide bed from one side
- Use the power of your legs — bend your knees slightly; do not bend at the waist
- Keep your back straight throughout
- Pivot your feet when turning — never twist your spine
- Use the bed's height adjustment — raise the bed to avoid stooping

## Documentation

Document all repositioning and equipment use. If the service user refused use of slide sheets, document and report.`,

    workbook: `## Learner Workbook — Slide Sheets

---

### Activity 1 — Types

Match each slide sheet type to its best use:

| Type | Best use |
|---|---|
| Flat pair | |
| Tubular slide sheet | |
| Transfer board | |

*(Uses: chair-to-chair transfers; repositioning in bed; sitting up in bed / moving up and down bed)*

---

### Activity 2 — Safety rules

List three things you must NEVER do when using slide sheets:

1.
2.
3.

---

### Activity 3 — Back protection

Explain three techniques to protect your own back when using slide sheets:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "After using flat slide sheets to reposition a service user in bed, what must you do before leaving?",
        options: ["Leave them in place for the next visit", "Remove the slide sheets by rolling the person to each side — leaving them creates a falls risk", "Push them to the edge of the bed", "Ask the service user to remove them"],
        correctIndex: 1,
        explanation: "Slide sheets left under a person create slipping and falls risk — the surface remains low-friction. Always remove them fully after use.",
      },
      {
        question: "When using slide sheets, care workers should grip:",
        options: ["The person's clothing to guide them", "The slide sheet, not the person — this protects both from injury", "The person's shoulders", "The bed rail"],
        correctIndex: 1,
        explanation: "Gripping the person can cause soft tissue damage, discomfort, and loss of control. Gripping the slide sheet provides safe, even force distribution and is better mechanical control.",
      },
      {
        question: "What posture should you maintain when using slide sheets to reposition a person in bed?",
        options: ["Lean forward from the waist for control", "Straight back, slight knee bend, feet apart — use leg muscles, not back muscles", "Twist to face the direction of movement", "Stand as close to the wall as possible"],
        correctIndex: 1,
        explanation: "Bending at the waist and twisting the spine are the leading causes of care worker back injury. Proper posture — straight back, knee bend, feet apart, using leg power — protects your musculoskeletal health.",
      },
    ],
  },

  "Falls prevention": {
    content: `## Falls Prevention

Falls are the leading cause of injury death in older adults and one of the most common serious incidents in home care. A fall can be life-changing — causing fractures, head injuries, loss of confidence, and reduced mobility. Most falls in home care are preventable.

**CQC KLOE:** S2, W1. **NICE CG161** — Falls in older people. **Regulation 12.**

## Risk Factors for Falls

### Intrinsic (person-related) factors
- Age (over 65)
- Previous falls history
- Muscle weakness or poor balance
- Postural hypotension (blood pressure drop on standing)
- Vision impairment
- Cognitive impairment / dementia
- Medications — particularly sedatives, antidepressants, antihypertensives, diuretics
- Pain, chronic conditions

### Extrinsic (environmental) factors
- Poor lighting
- Slippery or uneven floors
- Loose rugs and mats
- Trailing cables
- Unsuitable footwear (slippers without grip, worn soles)
- Furniture not at the right height

## Environmental Hazard Assessment

Each visit is an opportunity to observe the environment. Report any hazards to your manager:
- Wet floor (spill, post-bathing)
- Loose rug
- Poor lighting (bulb needs replacing, blind not open)
- Clutter in walking routes
- Missing or broken grab rails

## Prevention Strategies in Practice

- **Footwear check** — ensure the person wears well-fitting footwear with grip; avoid walking in socks or worn-down slippers
- **Lighting** — open curtains and blinds during your visit; turn on lights in dim areas
- **Clear pathways** — remove obstacles from key routes (bed to bathroom, kitchen to living room)
- **Rise slowly** — when assisting someone to stand, pause at the edge of the bed or seat for 30 seconds before walking to prevent postural hypotension
- **Fall-alert devices** — ensure the person can reach their call alarm; assist with wearing it
- **Walking aids** — ensure zimmer frames, walking sticks, and rollators are available and in good condition (rubber ferrules intact, wheels moving)

## Responding to a Fall

If you find someone who has fallen or witness a fall:
1. **Do not move them immediately** — first check for injury, level of consciousness, pain
2. Call 999 if: unconscious, serious injury, suspected fracture, cannot get up safely
3. If no serious injury and the person wants to get up — use a technique from your training (raisingsequence); never drag
4. If they cannot get up — make them comfortable on the floor (pillow, blanket), stay with them, call 999 or manager
5. Document the fall fully — time, location, how found, injuries, action taken
6. Complete an incident report

**Do not leave someone on the floor to call for help if they are injured — phone from their location.**`,

    workbook: `## Learner Workbook — Falls Prevention

---

### Activity 1 — Environmental hazard audit

During a fictional home visit, list five environmental hazards you might find and what you would do about each:

| Hazard | Action |
|---|---|
| | |
| | |
| | |
| | |
| | |

---

### Activity 2 — Responding to a fall

Mrs P is found on the bathroom floor. She is conscious, says her hip hurts a lot, and cannot move her leg. What should you do?

---

### Activity 3 — Risk factor identification

For a service user you support, identify two intrinsic and two extrinsic falls risk factors and suggest one prevention action for each:

| Risk factor (intrinsic) | Prevention action |
|---|---|
| | |
| | |

| Risk factor (extrinsic) | Prevention action |
|---|---|
| | |
| | |`,

    lessonQuestions: [
      {
        question: "You arrive and find a service user on the floor, conscious, complaining of severe hip pain, and unable to move their leg. What should you do first?",
        options: ["Help them up carefully", "Call 999 — suspected hip fracture; do not attempt to move them; make them comfortable and stay with them", "Call your manager and wait for instructions", "Try to lift them into a chair with a second call"],
        correctIndex: 1,
        explanation: "Suspected hip fracture (severe pain, inability to move the leg after a fall in an older person) requires emergency response. Moving them before paramedics assess risks further injury.",
      },
      {
        question: "A service user tends to feel dizzy when standing up. Which prevention strategy directly addresses this?",
        options: ["Give them extra fluid before standing", "Pause at the edge of the bed for 30 seconds before walking, to allow blood pressure to equalise", "Raise the head of the bed permanently", "Advise them to stand up quickly so the dizziness passes faster"],
        correctIndex: 1,
        explanation: "Postural hypotension — blood pressure dropping when standing — causes dizziness and falls. A 30-second pause at the edge of the sitting surface allows the body to adjust before walking begins.",
      },
      {
        question: "You notice the rubber tip (ferrule) on a service user's zimmer frame is worn smooth. You should:",
        options: ["Continue using it as it will last a bit longer", "Report to your manager for replacement — worn ferrules reduce grip and increase falls risk significantly", "Remove the ferrule entirely", "Tape over the worn area"],
        correctIndex: 1,
        explanation: "Worn ferrules dramatically reduce the anti-slip grip of walking aids. This is a significant falls risk. Report for replacement — replacement ferrules are inexpensive and readily available.",
      },
    ],
  },

  "Posture and body mechanics": {
    content: `## Posture and Body Mechanics

Back and musculoskeletal injuries are the most common occupational injuries in home care. Understanding and applying correct body mechanics protects your long-term health — and your ability to continue working in the role you chose.

**Manual Handling Operations Regulations 1992.** Health and Safety at Work Act 1974. **RIDDOR** — if you sustain an injury at work, it may need to be reported.

## Your Employer's Duty and Your Duty

**Your employer must:**
- Avoid hazardous manual handling where reasonably practicable
- Assess any hazardous handling that cannot be avoided
- Reduce the risk of injury to the lowest level reasonably practicable
- Provide training and equipment

**You must:**
- Follow safe systems of work
- Use equipment provided
- Report hazards and injuries
- Not put yourself or others at risk

## Core Principles of Good Body Mechanics

### 1. Stable base of support
- Feet shoulder-width apart
- Slight bend in the knees
- Weight evenly distributed

### 2. Neutral spine
- Back straight — neither arched nor rounded
- Natural S-curve of the spine maintained
- Core gently engaged (not braced forcefully)

### 3. Keep the load close
- The further a load is from your body, the greater the leverage force on your back
- Move as close to the person or object as possible

### 4. Use your legs, not your back
- Power comes from the large muscle groups in your legs and hips
- Lower by bending the knees, not bending forward at the waist

### 5. Never twist
- Twisting the spine while loaded is the most common cause of back injury
- To change direction, pivot your feet — step to face the new direction before moving

### 6. Communicate and coordinate
- With a second worker, always agree a count before any simultaneous action
- Use verbal cues: *"Ready? On three: one, two, three."*

## Applying Good Posture in Common Tasks

| Task | Key posture points |
|---|---|
| Making a bed | Adjust bed height; work from both sides; keep back straight |
| Helping to dress (in a chair) | Kneel or crouch to foot level; do not bend at waist |
| Picking up fallen objects | Use a long-handled grabber where possible; if lifting — feet apart, kneel down |
| Using slide sheets | Straight back, slight knee bend, grip sheet not person, drive with legs |

## Reporting Injuries and Near Misses

If you sustain a back injury or near miss during a manual handling task, report it to your manager immediately:
- This triggers a risk assessment review
- It may be reportable under RIDDOR (Reporting of Injuries, Diseases and Dangerous Occurrences Regulations)
- Getting early treatment is critical — untreated back injuries become chronic`,

    workbook: `## Learner Workbook — Posture and Body Mechanics

---

### Activity 1 — Five principles

List the five core principles of good body mechanics in your own words:

1.
2.
3.
4.
5.

---

### Activity 2 — Self-assessment

During your next week of work, keep a mental note of:
- One task where you maintained excellent posture
- One task where you could have done better

Write your reflection here:

Good posture moment:

Could improve:

---

### Activity 3 — Reporting

You pull your lower back during a hoist transfer. Your manager is not immediately available. List three actions you should take:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "Why should you never twist your spine when performing a manual handling task?",
        options: ["It wastes time", "Twisting the spine while loaded is one of the most common causes of serious back injury", "Twisting is allowed if done slowly", "It looks unprofessional"],
        correctIndex: 1,
        explanation: "Twisting the spine under load places extreme rotational force on spinal discs and muscles, causing disc herniation, muscle tears, and chronic injury. Always pivot your feet to change direction instead.",
      },
      {
        question: "When helping a service user to dress their feet while they sit in a chair, the correct posture approach is:",
        options: ["Bend forward from the waist to reach their feet", "Kneel or crouch down to the foot level, keeping your back straight and using your legs", "Sit on the floor with your legs crossed", "Ask the service user to lift their feet up to you"],
        correctIndex: 1,
        explanation: "Bending forward from the waist places the entire weight of your upper body as a lever on your lumbar spine. Kneeling or crouching keeps your back in a neutral position and uses your legs for power.",
      },
      {
        question: "You sustain a lower back strain during a care task. What should you do?",
        options: ["Continue with the rest of your visits — it will settle", "Report to your manager immediately, seek medical attention, and document the incident", "Take some paracetamol and review at the end of the week", "Avoid all manual handling tasks quietly for a few days"],
        correctIndex: 1,
        explanation: "Immediate reporting triggers a risk assessment review, RIDDOR obligations may apply, and early treatment is critical for recovery. Continuing to work without reporting puts you and service users at risk.",
      },
    ],
  },
};

export const MOB_QUIZ: QQ[] = [
  { questionText: "Your care plan specifies a two-worker hoist transfer. Your colleague has not arrived. You should:", options: ["Attempt it alone carefully", "Wait; contact manager; do not attempt alone", "Ask the service user if they want to try standing", "Skip this transfer and document a refusal"], correctAnswer: 1 },
  { questionText: "The drag lift (lifting under the armpits) is prohibited because:", options: ["It is difficult to perform", "It causes shoulder dislocation and spinal injury", "It requires specialist equipment", "It takes too long"], correctAnswer: 1 },
  { questionText: "After repositioning with flat slide sheets, you must:", options: ["Leave them in place for the next repositioning", "Remove them — leaving them creates a slipping and falls risk", "Roll them to the side of the bed", "Ask the service user to remove them"], correctAnswer: 1 },
  { questionText: "You find a service user on the floor with severe hip pain and an immovable leg. Your first action is:", options: ["Help them up to a chair", "Call 999 — do not move them; make comfortable and stay", "Call your manager for advice", "Try a hoist transfer to get them up safely"], correctAnswer: 1 },
  { questionText: "A hoist sling has a small tear near the attachment loop. You should:", options: ["Use it carefully for one transfer", "Do not use it; report to manager for replacement", "Tape the tear and continue", "Use a sling from another service user"], correctAnswer: 1 },
  { questionText: "Under which regulation must hoists be inspected every 6 months?", options: ["MHOR 1992", "LOLER 1998", "HSWA 1974", "COSHH 2002"], correctAnswer: 1 },
  { questionText: "The 30-second pause at the edge of a bed before walking is designed to prevent:", options: ["Muscle cramps", "Postural hypotension and falls on standing", "Pressure damage to the sacrum", "Slide sheet slippage"], correctAnswer: 1 },
  { questionText: "When using slide sheets, care workers should grip:", options: ["The person's clothing", "The slide sheet — not the person", "The bed rail", "The person's shoulders"], correctAnswer: 1 },
  { questionText: "Why should you never twist your spine during a manual handling task?", options: ["It wastes time", "Twisting under load is a leading cause of serious back injury", "It is against the care plan", "It exposes the person to risk of falls"], correctAnswer: 1 },
  { questionText: "You notice a zimmer frame ferrule (rubber tip) is worn smooth. You should:", options: ["Continue using it", "Report to manager for replacement — worn ferrules increase falls risk", "Remove the ferrule entirely", "Advise the service user to walk carefully"], correctAnswer: 1 },
];

// ══ INFECTION PREVENTION & CONTROL ════════════════════════════════════════

const IPC_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "PPE use": {
    content: `## Personal Protective Equipment (PPE) Use

PPE is equipment worn to protect the care worker and the service user from the transmission of infection. In home care, correct PPE use is a fundamental standard that applies at every visit.

**Health and Safety at Work Act 1974.** PPE at Work Regulations 1992. **Regulation 12.** CQC KLOE: S2.

## Standard Precautions

Standard precautions are the minimum level of infection control applied to every service user regardless of their diagnosis or known infection status. This is because many infections are undiagnosed.

Standard precautions include:
- Hand hygiene (before and after all care)
- Appropriate PPE for the task
- Safe disposal of waste
- Safe handling of sharps (if applicable)
- Clean environment

## PPE in Home Care

The main PPE used by home care workers:

| Item | When to use |
|---|---|
| **Disposable gloves** | Any direct contact with bodily fluids, mucous membranes, non-intact skin; continence care; wound care; oral care |
| **Apron** | Any personal care task; any risk of splashing or contamination |
| **Surgical face mask** | When close contact with a service user with respiratory symptoms; as directed by the care plan or outbreak protocol |
| **Fluid-resistant face mask (FRSM)** | During aerosol-generating procedures (typically a nursing or clinical role) |
| **Eye protection (visor/goggles)** | When splashing of fluids to the face is likely |

## Donning (Putting On) Order

Always put PPE on before entering the care situation:
1. **Apron** — tie at back
2. **Mask** — mould to nose bridge; check seal
3. **Gloves** — pull over apron cuffs

## Doffing (Taking Off) Order

The doffing sequence is critical — PPE is contaminated on the outside. Remove in this order to avoid self-contamination:
1. **Gloves** — peel off inside out; dispose
2. **Apron** — break or tear at the neck; fold contaminated surface inward; dispose
3. **Mask** — remove by the ear loops or ties — do NOT touch the front
4. **Hand hygiene** after each removal step

**The front of all PPE is contaminated.** Touch only the clean parts when doffing.

## Glove Use

- **Single use only** — never re-use or wash disposable gloves
- Change gloves between different care tasks on the same visit (e.g. after oral care, before continence care)
- Wearing gloves does not replace hand hygiene
- Gloves should be latex-free (latex allergy is common in both service users and care workers)

## Waste Disposal

Used PPE goes into a **clinical waste bag** (yellow or tiger-stripe) if it is contaminated with bodily fluids. If clean (e.g. worn as a general barrier), it can go into household waste.

Follow your employer's specific waste guidance for the home care setting.`,

    workbook: `## Learner Workbook — PPE Use

---

### Activity 1 — Donning/doffing sequence

Write the correct order for donning and doffing PPE:

**Donning order:**
1.
2.
3.

**Doffing order:**
1.
2.
3.

---

### Activity 2 — When to use which PPE

For each task, identify the minimum PPE required:

| Task | Minimum PPE |
|---|---|
| Changing a continence pad | |
| Preparing food only (no personal care) | |
| Helping someone with a known respiratory infection | |
| Oral care | |

---

### Activity 3 — Common mistakes

List three PPE mistakes that could result in self-contamination or infection spread:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "When removing (doffing) PPE, which item is removed first to prevent self-contamination?",
        options: ["Apron", "Mask", "Gloves — peel off inside out without touching the outside", "Eye protection"],
        correctIndex: 2,
        explanation: "Gloves are removed first because they are the most contaminated item. Peeling them off inside out contains any contamination within the glove. Removing other items with contaminated gloves risks transferring pathogens to your face.",
      },
      {
        question: "A care worker reuses their gloves between two continence care tasks on the same visit. This is:",
        options: ["Acceptable if the tasks are on the same service user", "Unacceptable — disposable gloves are single use only and must be changed and hands washed between tasks", "Acceptable if they were wiped with an alcohol wipe between tasks", "Acceptable if the care plan permits it"],
        correctIndex: 1,
        explanation: "Reusing disposable gloves transfers contamination between tasks. Cross-contamination within the same person can transfer bacteria (e.g. from faeces to the face during oral care). Always change and perform hand hygiene between tasks.",
      },
      {
        question: "Used PPE contaminated with bodily fluids should be disposed of in:",
        options: ["The household kitchen bin", "A yellow or tiger-stripe clinical waste bag", "Down the toilet", "A separate sealed bag in the bathroom bin"],
        correctIndex: 1,
        explanation: "Clinical waste contaminated with bodily fluids requires separate clinical waste disposal. Check your employer's guidance for home care — you may need to bag and take it away or use specific bags provided.",
      },
    ],
  },

  "Hand hygiene": {
    content: `## Hand Hygiene

Hand hygiene is the single most effective measure for preventing the spread of infection. The World Health Organisation (WHO) states that clean hands save lives. In home care, where you move between multiple service users in a single day, your hands are a vehicle for transmission — proper hygiene breaks that chain.

**CQC KLOE:** S2. **Regulation 12.** WHO Hand Hygiene Guidelines.

## The WHO Five Moments for Hand Hygiene

The WHO five moments define exactly when hand hygiene must be performed:

1. **Before touching a patient/service user**
2. **Before a clean/aseptic procedure**
3. **After bodily fluid exposure risk**
4. **After touching a patient/service user**
5. **After touching a patient's surroundings**

In home care, remember: you are touching the service user's surroundings at every visit. Any surface in their home environment counts as their surroundings.

## Soap and Water vs Alcohol Gel

| Soap and water | Alcohol gel |
|---|---|
| Physically removes microorganisms | Kills most microorganisms but does not remove them |
| Required for **visible dirt or contamination** | Can be used when hands are not visibly soiled |
| Required for **C.diff (Clostridioides difficile)** — alcohol gel does NOT kill C.diff spores | Effective against most bacteria and viruses including COVID-19 |
| Required after removing gloves if contaminated | Convenient for between-task use |
| At least **20 seconds** with soap; dry thoroughly | 6-step technique; allow to dry |
| Required when entering and leaving a home where C.diff is present | — |

## The 6-Step Handwashing Technique (WHO Method)

1. Wet hands; apply soap; rub **palm to palm**
2. Rub **right palm over left dorsum** (back of hand) and vice versa
3. Rub **palm to palm with fingers interlaced**
4. Rub **backs of fingers** against opposing palms (interlocked)
5. Rub **left thumb clasped in right palm** and vice versa
6. Rub **fingertips of right hand in left palm** and vice versa

Rinse; dry thoroughly with a paper towel; use the towel to turn off the tap.

This takes at least **20 seconds.** Drying is essential — wet hands transfer organisms more effectively than dry hands.

## Common Mistakes in Hand Hygiene

- Wrists and backs of hands missed
- Thumbs missed (most commonly missed area)
- Rinsing but not drying
- Applying alcohol gel over dirty or contaminated hands
- Not performing hand hygiene because gloves were worn
- Using gel with C.diff patients

## Skin Care

Frequent handwashing dries and cracks the skin — and cracked skin is a reservoir for microorganisms. Use the employer-supplied hand moisturiser after washing. Report any skin conditions (dermatitis, eczema) to your manager — broken skin creates a two-way infection risk.

## Your Hands at Work

Keep nails short and clean — long nails harbour bacteria and make the correct technique impossible. Remove hand jewellery (including rings with stones) before clinical care — these create areas that cannot be reached by handwashing.`,

    workbook: `## Learner Workbook — Hand Hygiene

---

### Activity 1 — WHO five moments

List the five moments for hand hygiene in your own words:

1.
2.
3.
4.
5.

---

### Activity 2 — Soap vs gel

For each scenario, decide whether soap and water or alcohol gel is appropriate:

| Scenario | Soap and water or Gel? |
|---|---|
| Hands visibly dirty after a continence task | |
| Between tasks when hands appear clean | |
| After working with a service user with C.diff | |
| Before an oral care task (hands appear clean) | |

---

### Activity 3 — Technique check

The thumbs are the most commonly missed area in handwashing. Which step of the WHO 6-step technique specifically addresses the thumbs?

Step number: ___ 
Describe the technique:`,

    lessonQuestions: [
      {
        question: "A service user has Clostridioides difficile (C.diff). After their care, you should:",
        options: ["Use alcohol hand gel — it is quicker and effective", "Wash hands with soap and water — alcohol gel does not kill C.diff spores", "Use both soap and gel in succession", "Use a disposable wipe for speed"],
        correctIndex: 1,
        explanation: "C.diff produces spores that are resistant to alcohol-based products. Soap and water physically removes spores from the hands. After any C.diff care, only soap and water is effective.",
      },
      {
        question: "The WHO 6-step handwashing technique should take at least:",
        options: ["5 seconds", "10 seconds", "20 seconds", "30 seconds minimum always"],
        correctIndex: 2,
        explanation: "20 seconds is the minimum time needed to complete the WHO 6-step technique effectively. Less time means steps are rushed and areas are missed. Time yourself occasionally to check your practice.",
      },
      {
        question: "After a care task, you apply alcohol hand gel but your hands are visibly soiled. This is:",
        options: ["Adequate — alcohol gel kills all organisms", "Inadequate — visibly soiled hands must be washed with soap and water first", "Adequate if you apply a double dose of gel", "A matter of personal preference"],
        correctIndex: 1,
        explanation: "Alcohol gel cannot penetrate organic matter such as blood, faeces, or soil. Physically removing contamination with soap and water is required first. Gel on soiled hands is not effective infection control.",
      },
    ],
  },

  "Managing outbreaks": {
    content: `## Managing Outbreaks

An outbreak is when two or more cases of the same infection occur linked in time and place among people in contact with each other. In home care, outbreaks of gastroenteritis, respiratory illness, or COVID-19 require specific, prompt responses.

**Health Protection (Notification) Regulations 2010.** CQC KLOE: S2.

## Recognising an Outbreak

You may be the first person to recognise that multiple service users (or staff) are becoming unwell with similar symptoms. Common home care outbreaks:

| Outbreak type | Key symptoms |
|---|---|
| **Norovirus (gastroenteritis)** | Sudden onset vomiting and/or diarrhoea; usually 12–48h incubation |
| **Influenza** | Fever, muscle aches, cough, fatigue; rapid onset |
| **COVID-19 and other respiratory** | Cough, fever, breathlessness; variable onset |
| **Clostridium difficile (C.diff)** | Watery diarrhoea (3+ times in 24h), abdominal cramps; linked to recent antibiotic use |

## Your Immediate Responsibilities

When you suspect or identify an outbreak:
1. **Report immediately** to your manager — do not wait until the end of the day
2. **Follow your manager's instructions** — they will coordinate with the local public health team (UKHSA) if required
3. **Notify the manager** of any similar symptoms you have yourself — care workers can spread infection

## Isolation Principles in Home Care

Unlike a hospital, true isolation is difficult in a private home. However:
- Visit **known or suspected cases last** on your run where possible
- Use **full PPE** as specified in the care plan or outbreak protocol (apron, gloves, mask for respiratory)
- Minimise time in communal areas and limit the spread of contaminated materials
- Do not attend if you have symptoms — report to your manager; staff with gastroenteritis symptoms should not return to work for **48 hours after the last episode of vomiting or diarrhoea**

## Spillage of Bodily Fluids

Blood and body fluid spillages must be cleaned immediately:
1. **Wear gloves and apron**
2. Absorb excess fluid with paper towels and dispose in clinical waste
3. Apply **1,000ppm chlorine solution** (e.g. diluted bleach, Haz-Tab) to the area
4. Leave for 2–3 minutes (contact time)
5. Wipe clean; dispose of cloths in clinical waste
6. Remove PPE; wash hands with soap and water

For large or blood spillages, use a **spillage kit** if provided by your employer.

## Communication and Documentation

Document any outbreak-related concerns in the care record. Your manager will coordinate:
- Notification to the local health protection team if required
- Communication to service users' families
- Enhanced cleaning protocols
- Staff exclusion guidance`,

    workbook: `## Learner Workbook — Managing Outbreaks

---

### Activity 1 — Outbreak recognition

You are on your morning run and two service users in the same area have sudden vomiting and diarrhoea. What should you do?

List your immediate actions:
1.
2.
3.

---

### Activity 2 — Spillage procedure

A service user has vomited on the floor. Write out the spillage procedure step by step:

1.
2.
3.
4.
5.
6.

---

### Activity 3 — Staff exclusion

You begin vomiting on your way home from work. What must you do before your next shift?`,

    lessonQuestions: [
      {
        question: "A care worker with norovirus symptoms wants to return to work after 24 hours as they feel better. They should:",
        options: ["Return after 24 hours if they feel well", "Wait 48 hours after the last episode of vomiting or diarrhoea before returning", "Return immediately with extra PPE", "Return after one formed stool"],
        correctIndex: 1,
        explanation: "The 48-hour exclusion rule after the last episode of vomiting or diarrhoea is a public health standard. Returning earlier risks transmitting norovirus to vulnerable service users.",
      },
      {
        question: "A service user has a large vomiting spillage on the floor. After removing excess fluid with paper towels, what cleaning agent should be applied?",
        options: ["Standard household cleaner", "Alcohol hand gel", "1,000ppm chlorine solution (diluted bleach/Haz-Tab)", "Hot water and washing-up liquid"],
        correctIndex: 2,
        explanation: "Chlorine-based solutions at the correct dilution are virucidal and bactericidal — effective against norovirus, C.diff, and most pathogens responsible for outbreaks. Standard cleaners are not sufficient for bodily fluid spillage.",
      },
      {
        question: "You suspect two of your service users may have the same gastrointestinal illness. When should you report this?",
        options: ["At the end of your shift when you write your notes", "Immediately — the same day, before your next visit", "At the next team meeting", "After a third case is confirmed"],
        correctIndex: 1,
        explanation: "Outbreak identification and response depends on prompt reporting. Immediate escalation allows your manager to coordinate a public health response, prevent further spread, and implement enhanced precautions.",
      },
    ],
  },

  "Environmental cleanliness": {
    content: `## Environmental Cleanliness

The home environment — surfaces, equipment, and materials — can harbour and transmit infectious organisms. As a care worker in a person's home, you have a role in maintaining cleanliness standards without overstepping into domestic housekeeping that is outside your care role.

**Regulation 12** — Safe Care and Treatment. **CQC KLOE:** S2.

## Your Role in the Home Environment

Your infection prevention role focuses on:
- **Equipment you use** during care tasks
- **Clinical areas** — bathroom, commode, pad disposal
- **Your own equipment** — bag, uniform, phone

You are generally **not** responsible for general household cleaning unless specified in the care plan. However, if you observe serious hygiene risks, you must report them.

## Cleaning Standards

There are three levels of decontamination:

| Level | Description | When used |
|---|---|---|
| **Cleaning** | Removes visible dirt and most organisms using water, detergent, and mechanical action | Surfaces, equipment used for personal care |
| **Disinfection** | Kills most organisms using a chemical agent (e.g. chlorine, alcohol-based wipes) | After body fluid spillage, clinical equipment, commodes |
| **Sterilisation** | Kills all organisms including spores | Surgical instruments — not a care worker role in home care |

## Cleaning Reusable Equipment

Any equipment you reuse between tasks or service users must be cleaned:

### Commodes
After every use:
1. Wear gloves and apron
2. Empty the pan; dispose of waste; rinse
3. Clean the pan and seat with a **commode cleaning product** (usually a chlorine-based wipe or solution)
4. Allow to dry or dry with a paper towel
5. Document as per the care plan

### Wash bowls
- Use separate bowls for different body areas (face/top, perineal area)
- Clean after use with hot water and detergent
- Allow to air dry inverted (upside down)
- Check for cracks — cracked bowls harbour bacteria

### Hoists and slings
- Wipe down the hoist frame after every use with an appropriate wipe
- Slings are usually single-person or subject to a laundering schedule — follow the care plan

## Your Equipment and Uniform

- **Bag** — do not place your bag on floors or surfaces with spillage; wipe down regularly
- **Phone** — phones carry bacteria; avoid touching your phone during care tasks; wipe with an antibacterial wipe
- **Uniform** — change between shifts if contaminated; wash at 60°C minimum; do not wear home care uniforms shopping or in other public settings

## Reporting Environmental Hazards

If you identify a significant environmental hygiene risk — rodent infestation, severe clutter preventing safe care, sewage leak — report to your manager immediately. This goes beyond your cleaning role and requires safeguarding or housing referral.`,

    workbook: `## Learner Workbook — Environmental Cleanliness

---

### Activity 1 — Three levels of decontamination

Match each example to the correct level:

| Example | Level (Cleaning/Disinfection/Sterilisation) |
|---|---|
| Wiping down a commode after use with chlorine wipes | |
| Washing a wash bowl with hot water and detergent | |
| Surgical instrument reprocessing | |

---

### Activity 2 — Commode cleaning

Write out the correct procedure for cleaning a commode after use:

1.
2.
3.
4.
5.

---

### Activity 3 — Reflection

Think about items of equipment or surfaces you routinely handle in care visits. Are there any you have not been cleaning as thoroughly as you should? Write one improvement:`,

    lessonQuestions: [
      {
        question: "Which level of decontamination is appropriate for cleaning a commode after use?",
        options: ["Cleaning only — hot water and detergent is sufficient", "Disinfection — using a chlorine-based product after removing visible soiling", "Sterilisation — commodes must be sent for autoclaving", "No cleaning needed if the person has no known infection"],
        correctIndex: 1,
        explanation: "Commodes come into contact with faeces and urine. After removing visible soiling (cleaning), disinfection with a chlorine-based product is required to kill pathogens. Sterilisation is for surgical instruments.",
      },
      {
        question: "A wash bowl used for perineal care has a crack in it. You should:",
        options: ["Continue using it as a crack does not affect function", "Report it for replacement — cracks harbour bacteria that cannot be removed by cleaning", "Clean it with extra bleach to sterilise the crack", "Use it for face washing only"],
        correctIndex: 1,
        explanation: "Cracks in wash bowls create a surface area that cannot be cleaned effectively — bacteria adhere inside the crack and contaminate subsequent uses. All cracked equipment should be replaced.",
      },
      {
        question: "You use your mobile phone during a care visit to check a message. After the visit you should:",
        options: ["Wash your hands only — the phone is not a risk", "Wipe the phone with an antibacterial wipe and perform hand hygiene", "Avoid using the phone in future", "Clean the phone with soap and water"],
        correctIndex: 1,
        explanation: "Mobile phones carry significant bacterial loads and can transfer organisms between your hands and the care environment. Wiping with an antibacterial wipe after care visits reduces this risk.",
      },
    ],
  },
};

export const IPC_QUIZ: QQ[] = [
  { questionText: "When doffing PPE, the correct removal order is:", options: ["Mask, gloves, apron", "Gloves, apron, mask", "Apron, gloves, mask", "Any order is acceptable"], correctAnswer: 1 },
  { questionText: "Alcohol hand gel is NOT effective against:", options: ["MRSA", "COVID-19", "Clostridioides difficile (C.diff) spores", "E.coli"], correctAnswer: 2 },
  { questionText: "The WHO five moments for hand hygiene include:", options: ["Before touching a patient and after touching a patient's surroundings", "Only before and after every care task", "Only when hands are visibly dirty", "Only after bodily fluid contact"], correctAnswer: 0 },
  { questionText: "A care worker with diarrhoea and vomiting may return to work:", options: ["After 24 hours if feeling better", "After 48 hours following the last episode of diarrhoea or vomiting", "Once they have taken antibiotics for 24 hours", "Immediately with extra PPE"], correctAnswer: 1 },
  { questionText: "The correct cleaning agent for a body fluid spillage is:", options: ["Standard household cleaner", "Hot water and washing-up liquid", "1,000ppm chlorine solution (diluted bleach or Haz-Tab)", "Alcohol hand gel applied to the floor"], correctAnswer: 2 },
  { questionText: "Disposable gloves should be changed:", options: ["Once per visit", "Between different care tasks on the same service user", "Only when visibly soiled", "At the end of the shift"], correctAnswer: 1 },
  { questionText: "Standard precautions apply:", options: ["Only to service users with a known infection", "Only when performing wound care", "To every service user regardless of diagnosis", "Only when directed by the care plan"], correctAnswer: 2 },
  { questionText: "A wash bowl used for personal care has a crack in it. You should:", options: ["Continue using it — the crack is aesthetic only", "Report for replacement — cracks harbour bacteria that cannot be cleaned", "Use extra bleach inside the crack", "Use it for face washing only"], correctAnswer: 1 },
  { questionText: "The WHO minimum recommended handwashing time is:", options: ["5 seconds", "10 seconds", "20 seconds", "60 seconds"], correctAnswer: 2 },
  { questionText: "The most commonly missed area in hand hygiene is:", options: ["The palms", "The fingertips", "The thumbs", "The wrists"], correctAnswer: 2 },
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

export async function seedClinicalMovingCourses() {
  await seedOneCourse(
    "Medication & Health Monitoring",
    MED_RICH,
    MED_QUIZ,
    "Medication & Health Monitoring — Final Assessment",
  );
  await seedOneCourse(
    "Skin Integrity & Pressure Care",
    SKIN_RICH,
    SKIN_QUIZ,
    "Skin Integrity & Pressure Care — Final Assessment",
  );
  await seedOneCourse(
    "Mobility & Manual Handling",
    MOB_RICH,
    MOB_QUIZ,
    "Mobility & Manual Handling — Final Assessment",
  );
  await seedOneCourse(
    "Infection Prevention & Control",
    IPC_RICH,
    IPC_QUIZ,
    "Infection Prevention & Control — Final Assessment",
  );
}

export const originalClinicalMovingWorkbooks = [
  ...Object.entries(MED_RICH).map(([lessonTitle, { workbook }]) => ({
    courseTitle: "Medication & Health Monitoring",
    lessonTitle,
    workbook,
  })),
  ...Object.entries(SKIN_RICH).map(([lessonTitle, { workbook }]) => ({
    courseTitle: "Skin Integrity & Pressure Care",
    lessonTitle,
    workbook,
  })),
  ...Object.entries(MOB_RICH).map(([lessonTitle, { workbook }]) => ({
    courseTitle: "Mobility & Manual Handling",
    lessonTitle,
    workbook,
  })),
  ...Object.entries(IPC_RICH).map(([lessonTitle, { workbook }]) => ({
    courseTitle: "Infection Prevention & Control",
    lessonTitle,
    workbook,
  })),
];

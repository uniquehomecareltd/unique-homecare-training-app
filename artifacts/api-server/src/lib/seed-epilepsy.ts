import { db } from "@workspace/db";
import { coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };

const richContent: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Understanding Epilepsy": {
    content: `## Understanding Epilepsy

Epilepsy is one of the most common neurological conditions in the world. As a care worker, you may support people who live with epilepsy every day. Understanding it properly — and dispelling the myths around it — is essential for providing safe, confident, and compassionate care.

---

## What Is Epilepsy?

Epilepsy is a neurological condition characterised by a tendency to have **recurrent seizures**. A seizure occurs when there is a sudden, abnormal burst of electrical activity in the brain that disrupts normal brain function.

**A single seizure does not mean a person has epilepsy.** Epilepsy is usually diagnosed after two or more unprovoked seizures.

---

## How the Brain Is Involved

The brain communicates through electrical signals between nerve cells (neurons). In epilepsy, this electrical activity becomes disrupted — either in one area of the brain (focal seizures) or across the whole brain (generalised seizures). The type of seizure a person experiences depends on where this disruption begins.

---

## How Common Is Epilepsy?

- Approximately **600,000 people** in the UK have epilepsy
- 1 in 100 people will develop epilepsy during their lifetime
- Around **87 people are diagnosed with epilepsy every day** in the UK
- Epilepsy affects people of all ages, genders, ethnicities, and backgrounds
- Around **70% of people with epilepsy** could have their seizures well controlled with appropriate medication

---

## Causes of Epilepsy

In around **50% of cases**, no clear cause is identified — this is called **idiopathic epilepsy**.

Known causes include:

| Cause | Examples |
|---|---|
| **Structural** | Brain injury, stroke, tumour, scarring from previous infection |
| **Genetic** | Inherited conditions affecting brain development |
| **Metabolic** | Low blood sugar, sodium imbalance, vitamin B6 deficiency |
| **Immune** | Autoimmune conditions affecting the brain |
| **Infectious** | Meningitis, encephalitis, cerebral abscess |
| **Unknown** | No identifiable cause found |

---

## Epilepsy Is Not…

There are many myths about epilepsy that lead to stigma and poor support. As a care worker, you should be able to challenge these.

| Myth | Truth |
|---|---|
| "Epilepsy is a mental illness" | Epilepsy is a neurological (brain) condition — not a psychiatric one |
| "All seizures look the same" | There are many different seizure types — not all involve shaking or loss of consciousness |
| "People with epilepsy cannot live independently" | Most people with epilepsy lead full, independent lives with appropriate support |
| "You should put something in their mouth during a seizure" | Never — this is dangerous and can cause serious injury |
| "Epilepsy means a person cannot work or drive" | Most people with well-controlled epilepsy can work; driving rules depend on seizure control |
| "Epilepsy is caused by evil spirits or stress" | Epilepsy has biological causes — it is a medical condition |

---

## Epilepsy and Learning Disabilities

People with a learning disability are significantly more likely to have epilepsy — up to **1 in 3 people with a learning disability** may also have epilepsy. This means care workers in learning disability services need particularly strong epilepsy awareness. Seizures may also be harder to recognise in this population as they may present differently.

---

## SUDEP — Sudden Unexpected Death in Epilepsy

SUDEP is a rare but serious risk for some people with epilepsy. It most commonly occurs during or after a tonic-clonic seizure, often at night. Risk is higher when seizures are poorly controlled. Good monitoring, medication adherence, and not sleeping alone can reduce the risk. If you support someone with epilepsy overnight, be aware of SUDEP and follow any specific guidance in their care plan.`,

    workbook: `## Learner Workbook — Understanding Epilepsy

### Activity 1 — Key Facts

**1.1** How many people in the UK have epilepsy?

__________________________________________

**1.2** What percentage of people with epilepsy could have their seizures well controlled with medication?

__________________________________________

**1.3** What does it mean if epilepsy is described as "idiopathic"?

__________________________________________
__________________________________________

---

### Activity 2 — Myths and Facts

**2.1** A colleague tells you that epilepsy is a mental illness. How would you respond?

__________________________________________
__________________________________________

**2.2** A service user's family member says you should always put something in their relative's mouth during a seizure to stop them swallowing their tongue. What would you tell them?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 3 — Causes

**3.1** List THREE possible structural causes of epilepsy.

1. __________________________________________
2. __________________________________________
3. __________________________________________

---

### Activity 4 — SUDEP

**3.2** What does SUDEP stand for, and what is one factor that increases the risk?

SUDEP: __________________________________________

Risk factor: __________________________________________`,

    lessonQuestions: [
      {
        question: "What does it mean if a person is diagnosed with idiopathic epilepsy?",
        options: [
          "Their epilepsy was caused by a brain injury",
          "No clear cause for their epilepsy has been identified",
          "Their epilepsy is caused by a genetic condition",
          "Their epilepsy is unlikely to respond to medication",
        ],
        correctIndex: 1,
        explanation: "Idiopathic means 'of unknown cause'. Around 50% of epilepsy cases have no identifiable structural, genetic, or metabolic cause.",
      },
      {
        question: "Approximately how many people in the UK have epilepsy?",
        options: ["60,000", "200,000", "600,000", "1.2 million"],
        correctIndex: 2,
        explanation: "Approximately 600,000 people in the UK have epilepsy — around 1 in 100 people. It is one of the most common neurological conditions.",
      },
      {
        question: "Which of the following statements about epilepsy is TRUE?",
        options: [
          "All seizures involve shaking and loss of consciousness",
          "Epilepsy is a mental illness caused by stress",
          "Most people with epilepsy can live full, independent lives with appropriate support",
          "A single seizure is enough to diagnose epilepsy",
        ],
        correctIndex: 2,
        explanation: "Most people with epilepsy lead full, independent lives — particularly when seizures are well controlled. Epilepsy is not a mental illness, seizures vary widely in presentation, and a single seizure is not sufficient for diagnosis.",
      },
    ],
  },

  "Types of Seizures": {
    content: `## Types of Seizures

Seizures do not all look the same. There are many different types, and recognising them is one of the most important skills a care worker can develop. Knowing what type of seizure a person has also informs what first aid they need.

---

## The Two Main Categories

### 1. Generalised Seizures
Electrical disruption affects both hemispheres (sides) of the brain from the start. The person is usually unconscious and has no memory of the seizure.

### 2. Focal Seizures (also called Partial Seizures)
Electrical disruption starts in one specific area of the brain. The person may or may not lose consciousness depending on whether the seizure spreads.

---

## Generalised Seizure Types

### Tonic-Clonic Seizure (formerly Grand Mal)
The most recognised seizure type. Usually happens in two phases:

**Tonic phase (stiffening):**
- The person may cry out as air is forced from the lungs
- They lose consciousness and fall (if standing)
- The body becomes rigid and stiff

**Clonic phase (jerking):**
- Rhythmic jerking movements of the limbs
- Possible loss of bladder or bowel control
- Breathing may be noisy or irregular
- Face may turn blue (cyanosis) briefly

**After the seizure (postictal phase):**
- Gradual return to consciousness
- Confusion, exhaustion, headache
- May sleep for a prolonged period
- May have no memory of the seizure

> Typically lasts 1–3 minutes. If it continues beyond 5 minutes, call 999.

---

### Absence Seizure (formerly Petit Mal)
- Brief episodes of staring or "switching off"
- The person stops what they are doing and appears vacant
- May blink rapidly or make small movements
- Usually lasts only a few seconds
- No falling or convulsing
- Person resumes activity as if nothing happened — they may not be aware it occurred
- More common in children but can occur in adults

---

### Myoclonic Seizure
- Sudden, brief muscle jerks — like an electric shock
- Usually affects the arms, legs, or whole body
- Often occur in the morning
- Person usually remains conscious
- Can cause the person to drop objects or fall

---

### Atonic Seizure (Drop Attack)
- Sudden loss of muscle tone
- Person may suddenly slump or fall to the floor
- Very brief — over in seconds
- High risk of head injury due to the sudden fall

---

### Tonic Seizure
- Sudden stiffening of muscles without the clonic (jerking) phase
- Usually brief
- Can cause falling

---

## Focal Seizure Types

### Focal Aware Seizure (formerly Simple Partial)
- The person remains conscious and aware
- May experience unusual sensations: tingling, strange smells or tastes, déjà vu, fear, or visual disturbances
- Limb may twitch on one side
- Person can often describe what they felt afterwards
- Can act as a **warning (aura)** that a larger seizure is coming

### Focal Impaired Awareness Seizure (formerly Complex Partial)
- Consciousness is affected — the person appears confused or "absent"
- May perform repetitive, automatic movements: lip-smacking, hand-rubbing, picking at clothing, walking in circles
- May appear drunk or distressed
- Should not be restrained
- Usually lasts 1–3 minutes, followed by confusion

### Focal to Bilateral Tonic-Clonic Seizure
- A focal seizure that spreads across both sides of the brain
- Begins with focal features, then progresses to a tonic-clonic seizure

---

## Status Epilepticus

**Status epilepticus** is a medical emergency. It occurs when:
- A seizure lasts more than 5 minutes, OR
- A person has two or more seizures without recovering consciousness between them

**Call 999 immediately.** Administer rescue medication if prescribed and you are trained to do so.`,

    workbook: `## Learner Workbook — Types of Seizures

### Activity 1 — Seizure Types

**1.1** Match the seizure description to its name.

| Description | Seizure Type |
|---|---|
| Blank staring, lasting a few seconds, person resumes activity unaware | |
| Sudden muscle stiffening then rhythmic jerking, loss of consciousness | |
| Sudden loss of muscle tone, person slumps or falls | |
| Brief muscle jerks, often in the morning, person remains conscious | |
| Person appears confused, makes automatic repetitive movements | |

*(Types: Absence / Tonic-clonic / Atonic / Myoclonic / Focal impaired awareness)*

---

### Activity 2 — Tonic-Clonic Seizure

**2.1** Describe what happens during the TONIC phase of a tonic-clonic seizure.

__________________________________________
__________________________________________

**2.2** What is the postictal phase and what symptoms might a person experience?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 3 — Status Epilepticus

**3.1** Define status epilepticus. When should you call 999?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 4 — Recognising Seizures

**3.2** You are visiting Mr Barker. He suddenly stops speaking mid-sentence, stares blankly for about 10 seconds, blinks several times, then continues the conversation as if nothing happened. What type of seizure do you think this was, and what should you do?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "A service user suddenly falls to the floor with no warning, remains still for a few seconds and then gets up. They have no memory of it. This is most likely:",
        options: [
          "A tonic-clonic seizure",
          "An absence seizure",
          "An atonic (drop attack) seizure",
          "A focal aware seizure",
        ],
        correctIndex: 2,
        explanation: "An atonic seizure involves a sudden loss of muscle tone causing the person to slump or fall. It is very brief and the person may recover quickly, though they are at high risk of head injury from the fall.",
      },
      {
        question: "A focal aware seizure is significant because it may indicate:",
        options: [
          "That the person needs emergency medication immediately",
          "An aura — a warning that a larger generalised seizure may follow",
          "That the person is having a stroke",
          "That the person's medication needs to be stopped",
        ],
        correctIndex: 1,
        explanation: "A focal aware seizure can serve as an aura — a warning sign that a larger tonic-clonic seizure may follow. This is important to document and monitor so the care team can identify patterns.",
      },
      {
        question: "A tonic-clonic seizure has lasted 6 minutes and the person has not regained consciousness. You should:",
        options: [
          "Wait until it reaches 10 minutes before calling 999",
          "Call 999 immediately — this meets the criteria for status epilepticus",
          "Place something in the person's mouth to protect their airway",
          "Restrain their movements to prevent injury",
        ],
        correctIndex: 1,
        explanation: "A seizure lasting more than 5 minutes meets the definition of status epilepticus and requires a 999 call immediately. Administer rescue medication if prescribed and you are trained to do so. Never restrain or put anything in the mouth.",
      },
    ],
  },

  "First Aid for Seizures": {
    content: `## First Aid for Seizures

Knowing what to do — and crucially, what NOT to do — during a seizure can prevent serious injury and save lives. The correct response varies depending on the type of seizure, so this lesson covers the most important scenarios.

---

## Golden Rules for ALL Seizures

Before learning type-specific responses, these rules apply to every seizure:

✅ **Stay calm** — your calm presence reassures the person and any bystanders  
✅ **Stay with the person** throughout the seizure and the recovery period  
✅ **Time the seizure** — note when it started  
✅ **Protect from injury** — clear the area of hard or sharp objects  
✅ **Do not restrain** — never hold the person down or restrict their movements  
✅ **Do not put anything in their mouth** — including your fingers, a spoon, or a wallet  
✅ **Do not give food or drink** until fully recovered  
✅ **Preserve dignity** — use a coat or blanket to screen the person from bystanders if in public  

---

## First Aid for Tonic-Clonic Seizures

### During the Seizure

1. **Cushion the head** — place something soft (folded jacket, bag) under their head
2. **Clear the area** — move furniture or hard objects away
3. **Loosen any tight clothing** around the neck — tie or collar
4. **Time the seizure** from when it began
5. **Do not restrain** — let the movements happen
6. **Do not put anything in the mouth** — a person cannot swallow their tongue; this myth causes serious injury

### When Movements Stop

1. **Place in the recovery position** — on their side, head tilted back slightly to keep the airway open
2. **Check breathing** — look, listen, feel
3. **Stay with them** — talk to them gently as consciousness returns
4. **Allow them to recover at their own pace** — do not rush them up
5. **Offer reassurance** — they may be confused, frightened, or embarrassed

### The Recovery Position (Step by Step)

1. Kneel beside the person
2. Place the arm nearest to you out at a right angle, elbow bent with hand pointing upward
3. Bring their far arm across the chest, hold the back of their hand against their near cheek
4. With your other hand, pull up the far knee so the foot is flat on the floor
5. Keeping their hand against their cheek, pull on the bent knee to roll them towards you onto their side
6. Tilt the head back gently to open the airway
7. Check breathing

---

## When to Call 999

Call 999 immediately if:
- ⏱ The seizure lasts **more than 5 minutes**
- 🔄 The person has **another seizure without recovering** between them
- 🤕 The person is **injured** during the seizure (especially head injury)
- 💧 The person **does not regain consciousness** after the jerking stops
- 🌊 The seizure occurs in **water**
- 🫁 Breathing does not return to normal after the seizure
- 🆕 It is the person's **first ever seizure**
- 🤰 The person is **pregnant**
- 🧓 The person has **diabetes**

---

## First Aid for Absence Seizures

- **Do not restrain** — gently guide away from danger if near a hazard (e.g. a hot stove, a road)
- **Stay with the person** until fully recovered
- **Speak calmly** — do not bombard with questions immediately after
- **Record** the episode — time, duration, behaviour observed
- Usually no need to call 999 unless it is the first episode or the person is injured

---

## First Aid for Focal Impaired Awareness Seizures

- **Do not restrain** — the person may resist and become distressed
- **Gently guide** away from danger if needed — use a calm, gentle touch
- **Stay with them** — speak calmly and simply: *"You're safe. I'm here."*
- **Do not put anything in the mouth**
- Allow the confusion to pass — do not expect logical responses
- Record the episode and report to manager

---

## Rescue Medication

Some people with epilepsy are prescribed **rescue (emergency) medication** for prolonged or cluster seizures. Common types:

| Medication | Route | Notes |
|---|---|---|
| **Midazolam (Buccolam)** | Into the cheek (buccal) | Most common rescue medication in home care — does not require swallowing |
| **Diazepam (Stesolid)** | Rectal | Less commonly used but still prescribed |
| **Diazepam nasal spray** | Nasal | Newer option — easier to administer |

**You must be specifically trained and signed off to administer rescue medication.** If it is in the care plan, your manager will arrange this training separately. You must also know when to give it — the trigger point will be written in the care plan (e.g. "administer if seizure lasts more than 5 minutes").

After administering rescue medication, call 999 regardless of whether the seizure stops.

---

## After the Seizure — What to Expect

- Confusion, drowsiness, and disorientation are normal
- The person may sleep for up to an hour or more — this is fine unless breathing is abnormal
- They may have no memory of the seizure
- They may feel embarrassed, especially if they lost bladder or bowel control — handle this with sensitivity and complete dignity
- They may have a headache or muscle aches for hours afterwards
- Document everything and report to your manager`,

    workbook: `## Learner Workbook — First Aid for Seizures

### Activity 1 — What to Do

**1.1** List FIVE things you should always do during any seizure.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

**1.2** List THREE things you must NEVER do during a seizure.

1. __________________________________________
2. __________________________________________
3. __________________________________________

---

### Activity 2 — Tonic-Clonic First Aid

**2.1** In the correct order, list the steps you would take when a tonic-clonic seizure begins.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

**2.2** When the jerking stops, what position should you place the person in and why?

__________________________________________
__________________________________________

---

### Activity 3 — When to Call 999

**3.1** List FOUR situations during or after a seizure when you should call 999.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

---

### Activity 4 — Rescue Medication

**3.2** What is buccal midazolam, how is it given, and what must you do after administering it?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "During a tonic-clonic seizure, what should you do with the person's head?",
        options: [
          "Hold it firmly to prevent it from hitting the floor",
          "Cushion it with something soft such as a folded jacket",
          "Turn it to the side immediately and hold it in position",
          "Elevate it with a pillow to improve blood flow",
        ],
        correctIndex: 1,
        explanation: "Cushioning the head with something soft protects it from impact without restraining the person's movements. Do not hold the head firmly — this is a form of restraint.",
      },
      {
        question: "A service user's tonic-clonic seizure begins at 09:02 and is still continuing at 09:07. You should:",
        options: [
          "Continue monitoring and call 999 if it reaches 10 minutes",
          "Call 999 immediately — the seizure has exceeded 5 minutes",
          "Administer rescue medication and wait to see if it helps before calling 999",
          "Contact the manager and wait for their advice before calling 999",
        ],
        correctIndex: 1,
        explanation: "Any seizure lasting more than 5 minutes is a medical emergency (status epilepticus) and requires an immediate 999 call. Administer rescue medication if prescribed and trained to do so — but always call 999 as well.",
      },
      {
        question: "Why should you NEVER put anything in a person's mouth during a seizure?",
        options: [
          "It could damage the medication they may need later",
          "It is not necessary — a person cannot swallow their tongue, and objects in the mouth cause serious injury",
          "It is only dangerous if the person is conscious",
          "It is only a risk if the object is hard — soft objects are safe",
        ],
        correctIndex: 1,
        explanation: "The belief that a person can swallow their tongue during a seizure is a dangerous myth. The tongue cannot be swallowed. Putting anything in the mouth during a seizure risks broken teeth, jaw injury, and injury to the care worker.",
      },
    ],
  },

  "Epilepsy Medication and Rescue Therapy": {
    content: `## Epilepsy Medication and Rescue Therapy

For most people with epilepsy, medication is the primary way seizures are controlled. Understanding how these medications work — and your role in supporting their safe use — is a critical part of epilepsy care.

---

## Anti-Epileptic Drugs (AEDs)

**Anti-epileptic drugs (AEDs)** do not cure epilepsy — they reduce the frequency and severity of seizures by stabilising the electrical activity in the brain. They are taken daily, usually long-term.

Around **70% of people with epilepsy** can achieve good seizure control with AEDs. For others, seizures may be reduced but not eliminated.

---

## How AEDs Work

Different AEDs work in different ways:
- Some **stabilise nerve membranes**, reducing the likelihood of abnormal electrical discharges
- Some **enhance inhibitory signals** in the brain (increasing GABA, a calming neurotransmitter)
- Some **block excitatory signals** that trigger abnormal activity
- Some work through multiple mechanisms

---

## Common AEDs You May Encounter

| Medication | Brand Name | Commonly Used For | Key Points |
|---|---|---|---|
| **Sodium valproate** | Epilim | Many seizure types | Must not be taken during pregnancy; regular blood tests needed |
| **Lamotrigine** | Lamictal | Focal and generalised seizures | Rash can occur — report immediately |
| **Levetiracetam** | Keppra | Many seizure types | Can cause mood changes or irritability |
| **Carbamazepine** | Tegretol | Focal seizures | Interacts with many other medications |
| **Phenytoin** | Epanutin | Tonic-clonic seizures | Narrow therapeutic window — blood levels must be monitored |
| **Topiramate** | Topamax | Many seizure types | Can cause word-finding difficulties and weight loss |
| **Clobazam** | Frisium | Adjunctive treatment | Benzodiazepine — can cause drowsiness |
| **Ethosuximide** | Zarontin | Absence seizures | Generally well tolerated |

---

## Why Adherence Is Critical

AEDs only work if taken consistently. **Missing doses is the most common cause of breakthrough seizures** — even in people whose epilepsy has been well controlled for years.

Your role in medication prompting or administration includes:
- Ensuring the medication is taken at the correct time each day
- Noting any missed doses on the MAR chart and reporting to the manager
- Never encouraging a person to "skip" a dose or adjust their dose
- Being aware that some medications must never be stopped suddenly (see below)

---

## Never Stop AEDs Suddenly

Stopping AEDs abruptly — without medical supervision — can trigger **severe withdrawal seizures or status epilepticus**. If a service user says they want to stop their medication, or you believe a medication has run out, contact your manager immediately. Do not advise them to simply stop.

---

## Side Effects to Watch For

| Side Effect | Possible AED | Action |
|---|---|---|
| Skin rash | Lamotrigine, carbamazepine | Report to manager immediately — can indicate serious reaction |
| Excessive drowsiness | Most AEDs | Report if new or worsening |
| Mood changes, aggression | Levetiracetam | Report and document |
| Unsteadiness, dizziness | Phenytoin, carbamazepine | Falls risk — ensure risk assessment is updated |
| Nausea or vomiting | Many AEDs | Document — missed absorption may reduce seizure control |
| Swollen gums | Phenytoin | Report — requires dental monitoring |

---

## Rescue (Emergency) Medication

Rescue medication is prescribed for some people to be given if a seizure is prolonged or they have a cluster of seizures. It is not routine medication — it is emergency medication for use when specified criteria are met.

### Buccal Midazolam (e.g. Buccolam, Epistatus)

The most common rescue medication used in community care settings.

- **Route:** Buccal — placed between the gum and cheek, not swallowed
- **How it works:** Absorbed quickly through the mucous membrane into the bloodstream
- **Effect:** Acts quickly to stop prolonged seizures
- **When to give:** Only when specified in the care plan (e.g. "give if seizure lasts more than 5 minutes")
- **After giving:** Call 999 regardless of whether the seizure stops — midazolam can cause respiratory depression and the person needs monitoring

### Rectal Diazepam (e.g. Stesolid)

- **Route:** Rectal tube inserted into the rectum
- **Less commonly used** in community settings due to the more invasive administration route
- Still prescribed for some individuals

### Intranasal Diazepam

- **Route:** Sprayed into the nose
- Increasingly used as an alternative to rectal administration

---

## Your Role in Rescue Medication

You **must not** administer rescue medication unless:
1. It is in the care plan
2. You have received specific training
3. You have been signed off as competent
4. The trigger conditions specified in the care plan have been met

If a service user requires rescue medication and it has not been administered (e.g. you are not trained, or it was not available), call 999 immediately and report to your manager.`,

    workbook: `## Learner Workbook — Epilepsy Medication and Rescue Therapy

### Activity 1 — AEDs

**1.1** What does AED stand for?

__________________________________________

**1.2** What percentage of people with epilepsy can achieve good seizure control with AEDs?

__________________________________________

**1.3** Why is it so important that AEDs are taken consistently and never stopped suddenly?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 2 — Side Effects

**2.1** You notice a service user has developed a new skin rash. They take lamotrigine. What should you do, and why is this urgent?

__________________________________________
__________________________________________
__________________________________________

**2.2** A service user taking phenytoin is noticeably more unsteady on their feet than usual. What two things does this suggest you should do?

1. __________________________________________
2. __________________________________________

---

### Activity 3 — Rescue Medication

**3.1** What is buccal midazolam, and how is it given?

__________________________________________
__________________________________________

**3.2** After administering buccal midazolam, what must you always do?

__________________________________________
__________________________________________

**3.3** Under what THREE conditions are you permitted to administer rescue medication?

1. __________________________________________
2. __________________________________________
3. __________________________________________`,

    lessonQuestions: [
      {
        question: "A service user with epilepsy tells you they have decided to stop taking their AED because they haven't had a seizure in a year. You should:",
        options: [
          "Support their decision — if they haven't had seizures, the medication may no longer be needed",
          "Advise them to halve the dose first before stopping completely",
          "Contact your manager immediately — stopping AEDs abruptly can trigger severe seizures or status epilepticus",
          "Document their decision and respect their autonomy without taking any further action",
        ],
        correctIndex: 2,
        explanation: "AEDs must never be stopped suddenly without medical supervision. Doing so can trigger severe withdrawal seizures or status epilepticus. The person's wish to stop must be managed through their prescribing doctor — contact your manager immediately.",
      },
      {
        question: "A service user's care plan states: 'Administer buccal midazolam if seizure exceeds 5 minutes.' A seizure has now lasted 6 minutes. After giving the midazolam, you should:",
        options: [
          "Monitor and only call 999 if the seizure continues for another 5 minutes",
          "Call 999 immediately regardless of whether the seizure stops",
          "Wait for the midazolam to work before deciding whether to call 999",
          "Contact the manager and wait for their instruction before calling 999",
        ],
        correctIndex: 1,
        explanation: "After administering rescue medication you must always call 999 immediately. Midazolam can cause respiratory depression and the person needs paramedic monitoring — do not wait to see if the seizure stops.",
      },
      {
        question: "Which AED side effect requires immediate reporting to your manager due to the risk of a serious allergic reaction?",
        options: [
          "Mild drowsiness in the first week of starting a new AED",
          "A new skin rash, particularly with lamotrigine or carbamazepine",
          "Slightly increased appetite",
          "Occasional mild headache",
        ],
        correctIndex: 1,
        explanation: "A new skin rash with lamotrigine or carbamazepine can indicate Stevens-Johnson syndrome — a rare but potentially life-threatening reaction. It must be reported to the manager immediately so medical advice can be sought.",
      },
    ],
  },

  "Living with Epilepsy — Triggers and Safety": {
    content: `## Living with Epilepsy — Triggers and Safety

Most people with epilepsy live full, active lives. Your role as a care worker is to support independence while being aware of the specific risks that epilepsy brings — and helping to manage them in a person-centred way.

---

## Seizure Triggers

A trigger is something that makes a seizure more likely to occur in a person whose threshold for seizures is already lowered by their epilepsy. Triggers vary between individuals — not everyone is affected by the same things.

**Common seizure triggers:**

| Trigger | Notes |
|---|---|
| **Missed medication** | The most common and preventable trigger |
| **Sleep deprivation** | Lack of sleep significantly lowers the seizure threshold |
| **Alcohol** | Can trigger seizures both during and after drinking |
| **Illness and fever** | Infection raises body temperature which can trigger seizures |
| **Stress and anxiety** | Emotional stress is a recognised trigger for many people |
| **Hormonal changes** | Some women experience seizures linked to their menstrual cycle (catamenial epilepsy) |
| **Flickering lights (photosensitivity)** | Only affects around 3% of people with epilepsy — despite common belief |
| **Overheating** | Hot baths, saunas, or vigorous exercise in some people |
| **Dehydration** | Not drinking enough fluid can lower the threshold |

**Important:** Most people with epilepsy are NOT photosensitive. This is widely overestimated. Always check the individual's care plan.

---

## Risk Management in the Home

The home environment requires specific adaptations for people with epilepsy who have frequent or uncontrolled seizures. These should be in the care plan and risk assessment — but as a care worker you should be aware of the principles.

### Kitchen
- Use a microwave rather than a hob where possible
- If using the hob, use back rings only and stay present
- Fill kettles with minimal water to reduce burns risk if dropped
- Use a tray or trolley to carry hot items rather than carrying directly

### Bathroom
- Showers are safer than baths for people with seizures
- Non-slip mats and grab rails should be fitted
- If baths are used: shallow water, warm rather than hot, door unlocked, care worker nearby or in the room

### Bedroom and Sleeping
- Low beds reduce fall height
- Firm mattresses are safer than very soft ones
- Bed rails can be a hazard (risk of entrapment) — seek OT advice
- SUDEP risk is highest during sleep — consider monitoring if overnight support is provided

### General Home Safety
- Cushioned furniture edges or corner guards if falls are frequent
- Ensure the person is seated rather than standing when possible during vulnerable moments
- Ensure smoke alarms are fitted

---

## Promoting Independence

Safety planning should always be proportionate and agreed with the person. Epilepsy does not mean a person should stop living their life. Your role is to:

- Follow the care plan — it sets out what risks have been assessed and agreed
- Support people to maintain activities that are important to them
- Raise safety concerns with the manager rather than unilaterally restricting activities
- Ensure the person has a say in their own risk management

---

## Driving and Epilepsy

People with epilepsy must **notify the DVLA** of their condition. The general rule in the UK is:

- **Car licence:** Must be seizure-free for **12 months** (or 12 months since waking seizures only) before driving again
- **HGV/PSV licence:** Must be seizure-free for **10 years** off medication
- **It is the person's legal responsibility** to notify the DVLA — not yours to report them
- If you have concerns that a person is driving unsafely, discuss with your manager

---

## Emotional Wellbeing

Living with epilepsy can have a significant impact on mental health. People with epilepsy are twice as likely to experience depression and anxiety as the general population.

Challenges may include:
- Fear of when the next seizure will occur
- Loss of driving licence and independence
- Embarrassment about seizures in public
- Impact on relationships and work
- Stigma and misconceptions from others

Your role:
- Listen and acknowledge — do not minimise the emotional impact
- Encourage open conversation about concerns
- Report signs of low mood or anxiety to your manager
- Know that the person can be referred to epilepsy specialist nurses, counselling, and support groups such as **Epilepsy Action** or **Epilepsy Society**`,

    workbook: `## Learner Workbook — Living with Epilepsy: Triggers and Safety

### Activity 1 — Triggers

**1.1** List FIVE common seizure triggers.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

**1.2** What is the most common and most preventable seizure trigger?

__________________________________________

**1.3** Approximately what percentage of people with epilepsy are photosensitive?

__________________________________________

---

### Activity 2 — Home Safety

**2.1** A service user has frequent tonic-clonic seizures. List THREE bathroom safety measures you would expect to see in their home risk assessment.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**2.2** Why are showers generally considered safer than baths for people with epilepsy?

__________________________________________
__________________________________________

---

### Activity 3 — Driving

**3.1** How long must a person with epilepsy be seizure-free before they can drive a car in the UK?

__________________________________________

**3.2** Whose responsibility is it to notify the DVLA about an epilepsy diagnosis?

__________________________________________

---

### Activity 4 — Emotional Wellbeing

**3.3** A service user says they feel anxious all the time because they never know when the next seizure will happen. How would you respond?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "What is the most common and most preventable trigger for seizures in people with epilepsy?",
        options: [
          "Exposure to flickering lights",
          "Stress and anxiety",
          "Missed medication",
          "Overheating",
        ],
        correctIndex: 2,
        explanation: "Missed medication is the most common and most preventable cause of breakthrough seizures. Consistent medication adherence is one of the most important things a care worker can support.",
      },
      {
        question: "Approximately what percentage of people with epilepsy are photosensitive (triggered by flickering lights)?",
        options: ["Around 50%", "Around 30%", "Around 10%", "Around 3%"],
        correctIndex: 3,
        explanation: "Despite the popular association between epilepsy and flickering lights, only around 3% of people with epilepsy are photosensitive. Always check the individual's care plan rather than assuming.",
      },
      {
        question: "In the UK, how long must a person with epilepsy be seizure-free before they can legally drive a car?",
        options: ["6 months", "12 months", "2 years", "5 years"],
        correctIndex: 1,
        explanation: "The DVLA requires a person with epilepsy to be seizure-free for 12 months before driving a car. The rules for HGV/PSV licences are more stringent (10 years seizure-free off medication).",
      },
    ],
  },

  "Seizure Recording, Care Planning and Communication": {
    content: `## Seizure Recording, Care Planning and Communication

Accurate recording and clear communication are what turn good seizure first aid into good epilepsy care. What you observe and document helps clinicians, managers, and the whole care team to understand the person's epilepsy better and adjust treatment where needed.

---

## Why Recording Matters

A detailed seizure record:
- Helps the neurologist or epilepsy nurse understand whether medication is working
- Identifies patterns and triggers
- Supports decisions about rescue medication thresholds
- Provides evidence for insurance, welfare benefits, and driving licence assessments
- Creates a legal record of your actions during and after the seizure

---

## The Seizure Diary

Many people with epilepsy keep a **seizure diary** — a log of every seizure, including date, time, duration, and type. In home care, you may be responsible for contributing to this.

Some services use the **Epilepsy12** outcomes framework or the **Epilepsy Action seizure diary** — your manager will advise on the format used.

---

## What to Record During and After a Seizure

Use the following structure to ensure you capture everything relevant:

### Before the Seizure
- Any warning signs or aura the person reported
- What they were doing at the time
- Any possible trigger (e.g. had not taken medication, poor night's sleep, unwell)

### During the Seizure
- Exact time it started
- What you observed first (e.g. "stiffened and fell", "went blank")
- What the seizure looked like — describe movements, sounds, colour changes
- Which parts of the body were affected
- Whether consciousness was lost or maintained
- Duration of the seizure (time it stopped)
- Whether rescue medication was given, and at what time

### After the Seizure (Postictal Phase)
- How long it took for the person to recover
- Level of consciousness on recovery
- Any complaints (headache, confusion, sore muscles)
- Whether the person was incontinent
- Whether they slept — for how long
- Time you called 999 (if applicable), time paramedics arrived

---

## Example Seizure Record Entry

*Date: 23 June 2026 | Time: 10:42 | Duration: 2 min 30 sec*

*Pre-seizure: Mr Wallace reported feeling "strange" approximately 30 seconds before — tingling in left hand (usual aura). No known trigger.*

*During: Mr Wallace stiffened and slowly slid to the floor from the sofa. Tonic phase approximately 20 seconds. Clonic phase: bilateral rhythmic jerking predominantly in arms and legs, approximately 2 minutes. Face briefly cyanosed. No rescue medication administered (seizure within 5-minute threshold). Head cushioned with cushion. Area cleared.*

*Post-ictal: Mr Wallace returned to full consciousness at approximately 10:46. Initially confused, not aware of seizure. Headache reported. Slept 10:55–11:45. Fully alert on waking. No injury sustained.*

*Reported to manager at 10:48. Entry recorded in seizure diary.*

---

## The Epilepsy Care Plan

Every person with epilepsy in your care should have an **epilepsy-specific section in their care plan** that includes:

- Type(s) of seizure they experience
- What their seizures typically look like (their individual presentation)
- Known triggers
- Whether they have an aura or warning
- First aid instructions specific to them
- Rescue medication: type, dose, when to give, where it is stored
- When to call 999
- Who to contact (manager, next of kin, GP, epilepsy nurse)
- SUDEP risk level and any overnight monitoring guidance

---

## Communicating with the Care Team

### Reporting to Your Manager
After any seizure, contact your manager and give a verbal summary using the SBAR framework:
- **S**ituation: "Mr Wallace had a tonic-clonic seizure this morning"
- **B**ackground: "He has epilepsy — last seizure was 3 weeks ago"
- **A**ssessment: "Seizure lasted approximately 2 minutes and 30 seconds. He recovered fully. No rescue medication needed."
- **R**ecommendation: "I've documented it in the seizure diary and his care notes. I wanted to flag it to you."

### Communicating with Other Professionals
You may communicate with:
- **Epilepsy specialist nurses** — clinical experts who manage medication and provide guidance
- **GPs** — for medication reviews and general health concerns
- **Neurologists** — specialists who review and adjust treatment plans
- **Paramedics** — on any 999 call, give a clear account of seizure type, duration, and any medication given

Always share your written record with the clinical team when requested.

---

## Confidentiality and Information Sharing

Information about a person's epilepsy is special category data under UK GDPR. You must:
- Only share it with those who need to know for care purposes
- Not discuss it with the person's family without consent
- Store written records securely`,

    workbook: `## Learner Workbook — Seizure Recording, Care Planning and Communication

### Activity 1 — What to Record

**1.1** List FIVE things you should record DURING a seizure.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

---

### Activity 2 — Writing a Seizure Record

**2.1** Using the scenario below, write a seizure record entry.

*You are visiting Mrs Ali at 14:15. She is sitting at the kitchen table. She suddenly goes blank, makes lip-smacking movements, and her hands begin to fidget with her cup. After approximately 90 seconds she stops and appears confused. She does not remember any of it. She had missed her lunchtime medication. She returns to normal after about 5 minutes.*

Date/Time: _______________  Duration: _______________

Pre-seizure: __________________________________________
__________________________________________

During: __________________________________________
__________________________________________
__________________________________________

Post-ictal: __________________________________________
__________________________________________

Action taken: __________________________________________
__________________________________________

---

### Activity 3 — Care Plan

**3.1** List FOUR things an epilepsy care plan should contain.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

---

### Activity 4 — SBAR

**3.2** Write an SBAR report to your manager about Mrs Ali's seizure from Activity 2.

S: __________________________________________
B: __________________________________________
A: __________________________________________
R: __________________________________________`,

    lessonQuestions: [
      {
        question: "Which of the following should you record DURING a seizure?",
        options: [
          "The person's medication history and next GP appointment",
          "The exact start time, what the seizure looked like, which body parts were affected, and duration",
          "Your personal assessment of why the seizure occurred",
          "The names of any bystanders who witnessed it",
        ],
        correctIndex: 1,
        explanation: "During a seizure you should record the start time, what you observed (movements, sounds, colour changes), which body parts were affected, and duration. This clinical information is what the care team and neurologist need to review treatment.",
      },
      {
        question: "Why is an epilepsy-specific section in the care plan important?",
        options: [
          "It is a legal requirement for all service users",
          "It ensures every care worker knows this person's specific seizure presentation, first aid instructions, rescue medication details, and who to contact",
          "It is required by CQC but does not affect day-to-day care",
          "It is only needed if the person has had a seizure in the last 6 months",
        ],
        correctIndex: 1,
        explanation: "An epilepsy care plan section ensures every care worker who visits knows exactly what this person's seizures look like, what to do, whether rescue medication is prescribed, and who to contact. Generic first aid knowledge is not enough without person-specific guidance.",
      },
      {
        question: "After any seizure, you should report to your manager:",
        options: [
          "At the end of your shift when you have time to write it up properly",
          "Only if 999 was called or the seizure lasted more than 5 minutes",
          "As soon as possible after the event, using a clear verbal summary such as SBAR",
          "Only if the service user asks you to",
        ],
        correctIndex: 2,
        explanation: "Every seizure should be reported to your manager promptly — not just emergency ones. A clear verbal SBAR summary followed by written documentation ensures the care team and clinical professionals can review the person's epilepsy management.",
      },
    ],
  },
};

export const epilepsyWorkbookOriginals = Object.entries(richContent).map(([lessonTitle, { workbook }]) => ({
  courseTitle: "Epilepsy Awareness in Home Care",
  lessonTitle,
  workbook,
}));

export async function seedEpilepsyCourse(): Promise<void> {
  try {
    const [course] = await db
      .select({ id: coursesTable.id })
      .from(coursesTable)
      .where(eq(coursesTable.title, "Epilepsy Awareness in Home Care"));

    if (!course) {
      logger.info("seedEpilepsyCourse: course not found yet — skipping");
      return;
    }

    const existingQuiz = await db
      .select({ id: quizzesTable.id })
      .from(quizzesTable)
      .where(eq(quizzesTable.courseId, course.id));

    if (existingQuiz.length > 0) {
      logger.info("seedEpilepsyCourse: already seeded — skipping");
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
          questionText: "Approximately how many people in the UK have epilepsy?",
          options: ["60,000", "200,000", "600,000", "1.2 million"],
          correctAnswer: 2,
        },
        {
          questionText: "A tonic-clonic seizure has two phases. What are they?",
          options: [
            "Absence phase and clonic phase",
            "Tonic (stiffening) phase and clonic (jerking) phase",
            "Focal phase and generalised phase",
            "Aura phase and postictal phase",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "What should you NEVER do during a tonic-clonic seizure?",
          options: [
            "Cushion the person's head",
            "Time the seizure",
            "Put something in the person's mouth",
            "Clear the area of hard objects",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "A seizure begins at 09:00 and is still ongoing at 09:06. You should:",
          options: [
            "Wait until 10 minutes before calling 999",
            "Call 999 immediately — this is status epilepticus",
            "Contact the manager and wait for their advice",
            "Administer rescue medication and monitor without calling 999",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "What is the most common and most preventable trigger for seizures?",
          options: [
            "Flickering lights",
            "Stress and anxiety",
            "Missed medication",
            "Overheating",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "After administering buccal midazolam rescue medication, you must:",
          options: [
            "Monitor the person and only call 999 if the seizure continues for another 5 minutes",
            "Call 999 immediately regardless of whether the seizure stops",
            "Contact the manager and wait for their instruction before calling 999",
            "Administer a second dose after 10 minutes if the seizure has not stopped",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "How long must a person with epilepsy be seizure-free before driving a car in the UK?",
          options: ["6 months", "12 months", "2 years", "5 years"],
          correctAnswer: 1,
        },
        {
          questionText: "Which side effect of lamotrigine requires IMMEDIATE reporting to a manager?",
          options: [
            "Mild drowsiness in the first week",
            "A new skin rash",
            "Slightly increased appetite",
            "Occasional mild headache",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "A service user has a blank staring episode lasting about 8 seconds, blinks several times, then carries on talking as if nothing happened. This is most likely:",
          options: [
            "A tonic-clonic seizure",
            "An absence seizure",
            "An atonic (drop attack) seizure",
            "A focal impaired awareness seizure",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "After a seizure, your written record should include which of the following?",
          options: [
            "Only the time the seizure started and ended",
            "Your personal opinion on why the seizure occurred",
            "Start time, duration, what the seizure looked like, body parts affected, recovery time, and actions taken",
            "Only information about rescue medication given",
          ],
          correctAnswer: 2,
        },
      ],
    });

    logger.info("seedEpilepsyCourse: complete");
  } catch (err) {
    logger.error({ err }, "seedEpilepsyCourse: failed");
  }
}

import { db } from "@workspace/db";
import { coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };

const richContent: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "What Is a Syringe Driver and Why Is It Used?": {
    content: `## What Is a Syringe Driver and Why Is It Used?

A syringe driver is a small, battery-powered pump that delivers medication continuously and at a controlled rate through a fine needle placed just under the skin (subcutaneous). This method of drug delivery is called a **Continuous Subcutaneous Infusion (CSCI)**.

---

## Why a Syringe Driver Is Used

A syringe driver is usually introduced when a person can no longer take medication by mouth — most commonly in the last days or weeks of life. Reasons include:

| Reason | Explanation |
|---|---|
| **Difficulty swallowing** | Dysphagia due to weakness, cancer, neurological conditions |
| **Persistent nausea and vomiting** | Oral medication cannot be absorbed |
| **Unconsciousness or semi-consciousness** | Person unable to take tablets safely |
| **Severe weakness or fatigue** | Effort of swallowing is too great |
| **Absorption problems** | GI tract not functioning adequately |

A syringe driver ensures that the person receives a steady, continuous level of medication in their bloodstream — preventing the peaks and troughs associated with intermittent oral dosing. This is particularly important in palliative care where consistent symptom control is essential.

---

## Where the Medication Goes

The medication is delivered **subcutaneously** — into the tissue just beneath the skin, not into a vein. Common sites include:

- Upper chest wall
- Upper arm (outer aspect)
- Thigh
- Abdomen

The site is chosen by the district nurse or prescriber and is documented in the care plan. The needle (often called a butterfly needle or cannula) is held in place with a transparent dressing.

---

## What Medications Are Delivered

Syringe drivers in palliative care typically deliver a combination of drugs to manage the person's symptoms. The prescriber (usually a GP or specialist palliative care team) decides what is given based on the individual's needs.

Common drug categories:

| Drug Category | Examples | Purpose |
|---|---|---|
| **Opioid analgesics** | Diamorphine, morphine, oxycodone, hydromorphone | Pain relief |
| **Anti-emetics** | Cyclizine, levomepromazine, metoclopramide, haloperidol | Nausea and vomiting |
| **Anxiolytics/sedatives** | Midazolam | Agitation, anxiety, seizures |
| **Antisecretory** | Hyoscine butylbromide (Buscopan), glycopyrronium | Respiratory secretions ("death rattle") |
| **Antipsychotics** | Levomepromazine, haloperidol | Agitation, delirium |

Many syringe drivers contain a combination of two or more drugs in the same syringe. Drug compatibility must be checked by the prescriber or pharmacist — **you must never add or remove medication from the syringe**.

---

## Duration of the Infusion

Most syringe drivers in UK palliative care are set to run over **24 hours**. The district nurse typically fills and sets up the syringe each day (or every 12 hours for some devices).

---

## Who Is Responsible for the Syringe Driver?

The syringe driver is set up, filled, and managed by a **registered nurse** — usually the district nurse or community palliative care nurse. The prescribing doctor determines what medication is in it and at what rate.

As a care worker, you are **not responsible for setting up, adjusting, or troubleshooting** the syringe driver itself. Your role is one of **observation, support, and communication** — and this lesson sets out exactly what that looks like.

---

## The Syringe Driver in Context

The introduction of a syringe driver often marks a significant transition in a person's illness. It is frequently a sign that someone is entering the last days of their life. For the person and their family, it can be emotionally significant — symbolising a shift from treatment to comfort.

As a care worker, your response to this moment matters. Acknowledge the syringe driver calmly and matter-of-factly. Do not alarm the family. Be guided by what the person and family want to talk about. If you have concerns about how they are coping, report to your manager or the district nurse.`,

    workbook: `## Learner Workbook — What Is a Syringe Driver and Why Is It Used?

### Activity 1 — Indications

**1.1** List FOUR reasons why a syringe driver might be introduced for a person in palliative care.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

---

### Activity 2 — Medications

**2.1** Match each drug category to its purpose in a syringe driver.

| Drug Category | Purpose |
|---|---|
| Opioid analgesic | |
| Anti-emetic | |
| Anxiolytic/sedative | |
| Antisecretory | |

*(Purposes: Pain relief / Nausea and vomiting / Agitation and anxiety / Respiratory secretions)*

---

### Activity 3 — Your Role

**3.1** Who is responsible for filling and setting up the syringe driver?

__________________________________________

**3.2** In your own words, what is your role in relation to a syringe driver?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 4 — Reflection

**3.3** A family member says to you: "Why do they need that machine? Does it mean they are dying?" How would you respond?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "What does CSCI stand for in the context of a syringe driver?",
        options: [
          "Controlled Subcutaneous Care Infusion",
          "Continuous Subcutaneous Infusion",
          "Continuous Subdermal Chemical Injection",
          "Care Support and Clinical Infusion",
        ],
        correctIndex: 1,
        explanation: "CSCI stands for Continuous Subcutaneous Infusion — medication delivered continuously at a controlled rate through a needle placed just under the skin.",
      },
      {
        question: "A syringe driver is most commonly introduced in palliative care because:",
        options: [
          "It delivers medication faster than tablets",
          "The person can no longer take medication by mouth due to swallowing difficulties, nausea, or reduced consciousness",
          "It is cheaper than oral medication for the NHS",
          "The person has requested it as a preference",
        ],
        correctIndex: 1,
        explanation: "The primary indication for a syringe driver in palliative care is the inability to take oral medication — due to dysphagia, persistent nausea and vomiting, unconsciousness, or severe weakness. It ensures continuous symptom control when oral dosing is no longer possible.",
      },
      {
        question: "Who is responsible for filling and setting up a syringe driver?",
        options: [
          "The care worker who visits most frequently",
          "The service user's family if they have been shown how",
          "A registered nurse — usually the district nurse or community palliative care nurse",
          "The care worker, following guidance from the manager",
        ],
        correctIndex: 2,
        explanation: "A syringe driver must be set up, filled, and managed by a registered nurse. Care workers observe and report — they do not set up, adjust, or troubleshoot the device.",
      },
    ],
  },

  "Types of Syringe Driver": {
    content: `## Types of Syringe Driver

In the UK, you may encounter different types of syringe driver — and it is critically important to know which device you are looking at. **Confusing one type for another has led to serious patient safety incidents, including deaths.** This is not a theoretical risk — it is why syringe driver training is so important.

---

## The McKinley T34 — Current NHS Standard

The **McKinley T34** is the current NHS standard syringe driver in most UK NHS trusts and community services. It is a **volume-based** pump.

### Key Features
- Blue/grey casing
- Digital display showing: infusion rate (mL/hour), volume to be infused, time remaining, total volume infused
- Rate is set in **millilitres per hour (mL/hr)**
- Battery-powered (AA batteries)
- Bright red flashing alarm light and audible alarm
- Lockable keypad — settings cannot be changed without a PIN code
- Disposable line with anti-siphon valve

### What the Display Shows
The T34 display cycles between several screens. You may see:
- **INFUSING** — the device is running normally
- **Rate** — the current infusion rate in mL/hr
- **VTBI** (Volume To Be Infused) — how much medication is left to deliver
- **Volume infused** — how much has been given so far
- **KVO** (Keep Vein Open) — a very slow rate used to keep the line patent when infusion is paused; not normally applicable in subcutaneous use

### Alarm Displays
- **OCCLUSION** — the line is blocked
- **AIR IN LINE** — air bubble detected
- **BATTERY LOW** — battery needs replacing (district nurse responsibility)
- **END OF INFUSION** — the syringe is empty

---

## Legacy Devices — Graseby MS16A and MS26

The **Graseby MS16A** (blue) and **MS26** (green) are older devices that are being phased out across the NHS — but you may still encounter them in some community settings.

These are **rate-based** pumps that deliver medication at a set rate measured in **millimetres per hour (mm/hr)** — referring to the physical distance the syringe plunger travels per hour. This is entirely different from the T34's mL/hr.

> ⚠️ **Critical safety point:** The units of measurement are DIFFERENT between Graseby and T34 devices. A rate entered in mm/hr on a Graseby is NOT the same as mL/hr on a T34. Mixing up the two types has caused fatal overdoses. If you are unsure what type of device you are looking at — do not touch it. Contact the district nurse.

### Distinguishing Features

| Feature | Graseby MS16A | Graseby MS26 | McKinley T34 |
|---|---|---|---|
| Colour | Blue | Green | Grey/blue |
| Rate unit | mm/hr | mm/hr | mL/hr |
| Display | Simple LED | Simple LED | Full digital display |
| Standard duration | 24-hour | 24-hour | Variable |
| Current NHS status | Being phased out | Being phased out | Current standard |

---

## Why It Matters That You Can Identify the Device

If you ever observe an alarm or a concern with a syringe driver, you will need to report it accurately to the district nurse. Being able to say "it's the grey McKinley T34 and the display shows OCCLUSION" is far more useful than "the machine is beeping."

You should know:
1. What type of device is in the service user's home
2. Where it is documented (care plan should specify)
3. What a normal, running device looks like so you can identify abnormality

---

## What a Normally Running Device Looks Like

When the syringe driver is working correctly:
- The display shows **INFUSING** (T34) or the indicator light flashes regularly (Graseby)
- The syringe is in place and secure in the barrel clamp
- The line runs from the syringe to the subcutaneous site without kinking or disconnection
- The site dressing is intact and the skin around it appears normal
- The cassette/syringe is at an appropriate level for the time of day (e.g. if started at 08:00 for 24 hours, at midday roughly one quarter should have been delivered)

---

## What You Should NEVER Do

- ❌ Never adjust the rate or settings on a syringe driver
- ❌ Never silence an alarm by pressing settings buttons
- ❌ Never disconnect the line from the device or from the subcutaneous site
- ❌ Never add medication to the syringe
- ❌ Never attempt to restart a stopped syringe driver
- ❌ Never leave an alarming syringe driver unattended — stay with the person and call the district nurse

These actions are outside the scope of a care worker's role. They require the skills and knowledge of a registered nurse.`,

    workbook: `## Learner Workbook — Types of Syringe Driver

### Activity 1 — Device Identification

**1.1** What is the current NHS standard syringe driver?

__________________________________________

**1.2** What colour casing does the McKinley T34 have?

__________________________________________

**1.3** What is the critical difference in units between the McKinley T34 and the Graseby devices?

T34: rate measured in ____________________

Graseby: rate measured in ____________________

---

### Activity 2 — Display Readings

**2.1** What does "VTBI" mean on a McKinley T34 display?

__________________________________________

**2.2** What does "OCCLUSION" mean on the T34 alarm display?

__________________________________________

---

### Activity 3 — What Not to Do

**3.1** List FOUR things you must NEVER do in relation to a syringe driver.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

---

### Activity 4 — Normal Operation

**3.2** A McKinley T34 was set up at 08:00 to run over 24 hours. You arrive at 14:00. Approximately what proportion of the syringe contents would you expect to have been delivered?

__________________________________________

**3.3** If the syringe driver looks different from how it usually looks — but you are not sure exactly what is wrong — what should you do?

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "The McKinley T34 measures infusion rate in which unit?",
        options: [
          "Millimetres per hour (mm/hr)",
          "Millilitres per hour (mL/hr)",
          "Milligrams per hour (mg/hr)",
          "Micrograms per hour (mcg/hr)",
        ],
        correctIndex: 1,
        explanation: "The McKinley T34 is a volume-based pump and measures rate in millilitres per hour (mL/hr). The legacy Graseby devices measure rate in millimetres per hour (mm/hr) — a physically different measurement. Confusing the two has caused fatal medication errors.",
      },
      {
        question: "The McKinley T34 display shows 'OCCLUSION'. This means:",
        options: [
          "The infusion has completed successfully",
          "The battery is running low",
          "The line is blocked and medication is not being delivered",
          "The device has detected air in the infusion line",
        ],
        correctIndex: 2,
        explanation: "OCCLUSION means the infusion line is blocked — medication cannot be delivered. This requires immediate contact with the district nurse. Do not attempt to clear the occlusion yourself.",
      },
      {
        question: "You notice the syringe driver is alarming but you are not sure what is wrong. You should:",
        options: [
          "Press buttons to silence the alarm and monitor for 10 minutes",
          "Disconnect the line to reset the device",
          "Stay with the person and immediately contact the district nurse",
          "Ask the service user's family to call the GP in the morning",
        ],
        correctIndex: 2,
        explanation: "If a syringe driver is alarming, stay with the person and contact the district nurse immediately. Do not attempt to silence, reset, or troubleshoot the device — this is outside the care worker's scope of practice.",
      },
    ],
  },

  "The Care Worker's Role — Observation and Boundaries": {
    content: `## The Care Worker's Role — Observation and Boundaries

Your role in relation to a syringe driver is clearly defined. Understanding the boundaries — what you are responsible for, and what you must never do — is essential for the safety of the person you are caring for.

---

## Your Role in One Sentence

> **Observe, document, and report — never adjust, disconnect, or intervene with the device.**

---

## What You ARE Responsible For

At every visit where a syringe driver is in use, you should carry out a structured visual check and record your observations. This check takes only a few minutes and may identify a problem before it causes harm.

### The Observation Checklist

Work through this at every visit:

**1. The device**
- Is it running? (Display shows INFUSING / indicator light flashing)
- Is there an alarm showing? (If yes — see reporting section)
- Is the battery indicator showing any warning?

**2. The syringe and line**
- Is the syringe securely in place in the barrel clamp?
- Is the line connected from the syringe to the butterfly needle/cannula without kinks, loops, or disconnections?
- Is there any visible cloudiness, discolouration, or precipitation (crystals) in the syringe or line?

**3. The infusion site**
- Is the dressing intact and adhered to the skin?
- Is the skin around the site free from redness, swelling, bruising, or hardness?
- Is the site dry — no leaking or oozing?

**4. The rate of infusion**
- Note the VTBI (volume to be infused) or the syringe level
- Does it look approximately correct for the time the infusion started? (e.g. if started at 08:00 for 24 hours, at 14:00 approximately 25% should remain)
- If the syringe appears much more full or more empty than expected — report

**5. The person**
- Are their symptoms being managed? Are they comfortable?
- Are they reporting any new pain, nausea, or distress?
- Any signs of sedation or reduced consciousness beyond what is expected?

---

## What You MUST NOT Do

The following are strictly outside the scope of a care worker's role. They require the skills, training, and accountability of a registered nurse.

| Action | Why It Is Prohibited |
|---|---|
| Adjusting the infusion rate | Incorrect rate changes can cause fatal over- or under-dosing |
| Silencing alarms by accessing device settings | Masks a problem that needs clinical attention |
| Disconnecting the line from the device | Interrupts medication delivery; re-connection requires sterile technique |
| Removing the needle/cannula from the site | Clinical procedure requiring assessment |
| Adding medication to the syringe | Drug compatibility, dose, and sterility must be assessed by a prescriber/pharmacist |
| Restarting a stopped syringe driver | Restart requires clinical assessment of why it stopped |
| Priming or setting up a new infusion | Nurse responsibility |

If you are ever asked to perform any of these actions — by a family member, another care worker, or anyone else — decline politely and contact your manager and the district nurse.

---

## Responding to a Distressed or Uncomfortable Person

If the person you are caring for appears to be in pain, distressed, agitated, or showing other uncontrolled symptoms while a syringe driver is in use:

1. **Do not assume the syringe driver is causing it** — the cause may be unrelated
2. **Do not assume the person needs more medication** — you cannot assess this
3. **Do not adjust the device**
4. **Provide comfort** — positioning, a calming presence, verbal reassurance
5. **Contact the district nurse or palliative care on-call team** immediately and describe what you are observing
6. **Document your observations** and the time you reported

---

## If the Person Asks You to Adjust or Remove the Syringe Driver

People at end of life may, at times, ask for the syringe driver to be removed or switched off. This is a significant and complex clinical and ethical situation.

- Acknowledge the request calmly: *"I hear you — let me contact the nurse so we can talk this through properly."*
- Do not remove or switch off the device
- Contact the district nurse or palliative care team immediately
- Document the conversation and your actions

---

## Involving the Family

Family members often have questions and concerns about the syringe driver. They may be anxious, distressed, or have misconceptions.

Common family questions and appropriate responses:

**"Is the machine giving them too much?"**
→ *"The medication has been prescribed very carefully by the doctor. The nurses check it regularly. If you have concerns about how [name] seems, please tell me and I'll contact the nurse."*

**"Can we turn it off?"**
→ *"That's something the nurse needs to be involved in — I'll let them know you want to talk about it."*

**"What happens when it runs out?"**
→ *"The nurse will come to refill it. If it runs out before they arrive, the alarm will sound and I'll contact them immediately."*

Do not give clinical explanations beyond your competence. Your role is to listen, reassure, and escalate.`,

    workbook: `## Learner Workbook — The Care Worker's Role

### Activity 1 — The Observation Checklist

**1.1** List FIVE things you should check at every visit when a syringe driver is in use.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

---

### Activity 2 — Boundaries

**2.1** Tick the actions that are within your role as a care worker.

☐ Observing the site for redness or swelling
☐ Adjusting the infusion rate if the person seems uncomfortable
☐ Recording that the device was running and the site looked normal
☐ Silencing an alarm by pressing the settings buttons
☐ Contacting the district nurse if you notice precipitation in the syringe
☐ Removing the needle from the site if the skin looks sore
☐ Checking whether the syringe level looks appropriate for the time of day

---

### Activity 3 — Scenarios

**3.1** Mr Harris is on a syringe driver. When you arrive he says he is in more pain than usual. The syringe driver is running normally and the site looks fine. What should you do?

__________________________________________
__________________________________________
__________________________________________

**3.2** Mrs Denton's daughter asks you to turn up the syringe driver because her mother seems uncomfortable. How do you respond?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "At each visit where a syringe driver is in use, your role includes:",
        options: [
          "Adjusting the rate if the person appears to be in pain",
          "Carrying out a structured visual check of the device, line, site, and the person, and documenting your findings",
          "Refilling the syringe when it runs low",
          "Silencing alarms and reporting them at the end of your shift",
        ],
        correctIndex: 1,
        explanation: "At every visit with a syringe driver in use, you should conduct a structured visual check covering the device (running/alarms), the syringe and line (connection, clarity, precipitation), the site (skin integrity, dressing), the infusion level, and the person's comfort — then document and report any concerns.",
      },
      {
        question: "A family member asks you to increase the infusion rate because the person appears to be in pain. You should:",
        options: [
          "Make a small adjustment if the person is clearly distressed",
          "Politely decline, provide comfort, contact the district nurse immediately, and document",
          "Ask the manager to authorise the adjustment by phone",
          "Turn the device up slightly and monitor for 30 minutes before calling anyone",
        ],
        correctIndex: 1,
        explanation: "Adjusting a syringe driver rate is strictly outside the care worker's scope — even when asked by family. The correct response is to decline, offer comfort, contact the district nurse or palliative care on-call team immediately, and document.",
      },
      {
        question: "You notice the syringe contains visible white particles that were not there yesterday. You should:",
        options: [
          "Shake the syringe gently to dissolve the particles",
          "Assume it is normal and document as usual",
          "Contact the district nurse immediately — this may indicate drug precipitation",
          "Replace the syringe line but leave the syringe in place",
        ],
        correctIndex: 2,
        explanation: "Cloudiness, discolouration, or visible particles (precipitation) in the syringe or line indicate that drugs may have crystallised or become incompatible — the infusion may not be delivering what is prescribed. Contact the district nurse immediately.",
      },
    ],
  },

  "Recognising and Reporting Problems": {
    content: `## Recognising and Reporting Problems

Being able to identify and accurately describe a problem with a syringe driver is one of the most valuable skills a care worker can bring to end-of-life care. Clear, prompt reporting means the district nurse can respond effectively — and the person gets help faster.

---

## Overview of Problems and Responses

| Problem | What You May See | Action |
|---|---|---|
| Site reaction | Redness, swelling, hardness, leaking | Contact district nurse |
| Occlusion | OCCLUSION alarm, device not running | Contact district nurse |
| Air in line | AIR IN LINE alarm | Contact district nurse |
| Infusion ahead of schedule | Syringe emptier than expected for the time | Contact district nurse |
| Infusion behind schedule | Syringe fuller than expected for the time | Contact district nurse |
| Precipitation | Cloudiness or crystals in syringe or line | Contact district nurse immediately |
| End of infusion | END OF INFUSION alarm, syringe empty | Contact district nurse |
| Battery low | BATTERY alarm | Contact district nurse |
| Device not running — no alarm | No display activity, no indicator light | Contact district nurse |
| Disconnected line | Line pulled away from device or site | Contact district nurse; do not reconnect |
| Uncontrolled symptoms | Person in pain, distressed, agitated, vomiting | Contact district nurse |

In every case, your response is the same: **contact the district nurse**. You do not fix — you report.

---

## Site Reactions in Detail

The subcutaneous site is the most common source of problems with a syringe driver. Each drug in the infusion can cause local tissue reactions, and the site is changed regularly by the nurse to prevent problems accumulating.

### Signs to Report

| Sign | Significance |
|---|---|
| **Redness (erythema)** around the site | Early inflammation — may be drug irritation or infection |
| **Swelling (oedema)** at or around the site | May indicate poor absorption or tissue reaction |
| **Hardness (induration)** | Repeated inflammation — may indicate site needs changing |
| **Bruising** around the site | Common, especially in frail patients — report if new or spreading |
| **Leaking** from around the needle | Medication is not being absorbed — significant |
| **Dressing lifted or peeling** | Site exposure — infection risk; district nurse needs to re-dress |
| **Pain at the site** when person is otherwise comfortable | May indicate needle displacement or local reaction |

If you observe any of these signs, do not attempt to re-dress the site or adjust the needle. Document what you see accurately — including size, colour, and location — and contact the district nurse.

---

## Infusion Rate Problems

### Running Ahead of Schedule

If the syringe appears significantly emptier than expected for the time since it was set up, this may indicate:
- A free-flow event (rare — anti-siphon valves reduce this risk)
- An incorrectly set rate
- A clock/timer fault

**This is a clinical emergency** — the person may have received excess medication. Contact the district nurse immediately and stay with the person. Observe for signs of over-sedation, respiratory depression, or loss of consciousness.

### Running Behind Schedule

If the syringe appears significantly fuller than expected:
- The infusion may be partially obstructed
- The person may have received less medication than prescribed
- This can result in breakthrough symptoms (pain, nausea, agitation)

Contact the district nurse.

---

## Precipitation (Drug Crystallisation)

Some drug combinations can become incompatible and crystallise in the syringe or line. You will see:
- White or coloured particles floating in the syringe
- Cloudiness where the solution should be clear
- Crystals in the tubing

Precipitation means the drugs are no longer in solution and may not be delivered in the correct form. **Contact the district nurse immediately.** Do not attempt to warm or shake the syringe to dissolve the crystals.

---

## Uncontrolled Symptoms

If the person appears to have inadequately controlled symptoms while a syringe driver is in use:

**Possible signs:**
- Moaning, restlessness, grimacing — uncontrolled pain
- Retching or vomiting — uncontrolled nausea
- Agitation, picking at bedclothes, trying to climb out of bed — terminal restlessness
- Gurgling, noisy breathing from secretions

These symptoms need clinical assessment and possibly a prescription change. Your role is to:
1. Provide comfort and a calm, reassuring presence
2. Contact the district nurse or palliative care on-call with a clear description
3. Stay with the person until help arrives or you have clear guidance
4. Document everything

---

## Using SBAR for Syringe Driver Reports

When contacting the district nurse, use the SBAR framework to give a structured, clear report:

**Example:**

> **S** — "I'm calling about Mr Davies at 14 Park Road. The syringe driver alarm is showing OCCLUSION."
> **B** — "He's had a T34 running since yesterday morning with diamorphine and midazolam. It was running normally at my last visit two hours ago."
> **A** — "The alarm started about 10 minutes ago. The syringe is in place, the line looks intact and unkinked, but the device has stopped infusing. He's starting to look uncomfortable."
> **R** — "I need you to come and assess — I haven't touched the device."

---

## When to Call 999

Contact 999 in addition to the district nurse if:
- The person has become unconscious unexpectedly and rapidly
- The person is showing signs of respiratory depression (very slow or stopped breathing — fewer than 8 breaths per minute)
- You believe the person has received a significant overdose (infusion ran hours ahead of schedule)
- The person is in acute distress that is not resolving`,

    workbook: `## Learner Workbook — Recognising and Reporting Problems

### Activity 1 — Site Signs

**1.1** List FOUR site signs that should be reported to the district nurse.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**1.2** If you notice leaking around the needle at the subcutaneous site, what does this indicate?

__________________________________________
__________________________________________

---

### Activity 2 — Infusion Rate

**2.1** Mrs Cole's T34 was set up at 08:00 to run over 24 hours. You visit at 20:00 and notice the syringe looks almost empty. What concern does this raise, and what should you do?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 3 — Precipitation

**3.1** What does precipitation in a syringe look like, and why is it significant?

__________________________________________
__________________________________________

**3.2** What should you NOT do if you see crystals in the syringe?

__________________________________________

---

### Activity 4 — SBAR Report

**3.3** Write an SBAR report to the district nurse based on this scenario:

*You arrive to visit Mr Obi at 11:00. His McKinley T34 was set up at 09:00 this morning. The device is showing an OCCLUSION alarm and has stopped infusing. Mr Obi is starting to look uncomfortable. The site dressing is intact and the line is not kinked.*

S: __________________________________________
B: __________________________________________
A: __________________________________________
R: __________________________________________`,

    lessonQuestions: [
      {
        question: "You notice visible white crystals in the syringe of a running syringe driver. You should:",
        options: [
          "Gently warm and shake the syringe to dissolve the crystals",
          "Contact the district nurse immediately — precipitation means the drugs may not be delivering correctly",
          "Monitor for 30 minutes and report only if the crystals increase",
          "Replace the line and continue the infusion",
        ],
        correctIndex: 1,
        explanation: "Precipitation (crystals or cloudiness in the syringe/line) indicates drug incompatibility — the medication is no longer in solution and may not be delivered correctly. Contact the district nurse immediately. Never shake, warm, or attempt to resolve precipitation yourself.",
      },
      {
        question: "Mrs Ahmed's syringe driver was set up at 08:00 to run for 24 hours. You visit at 11:00 and the syringe appears almost empty. You should:",
        options: [
          "Assume the nurse has already changed it and document as normal",
          "This is expected — the infusion always empties quickly at the start",
          "Contact the district nurse immediately — the infusion may be running significantly ahead of schedule",
          "Disconnect the empty syringe and wait for the nurse to replace it",
        ],
        correctIndex: 2,
        explanation: "If a 24-hour infusion appears nearly empty after just 3 hours, the person may have received a large excess of medication. This is potentially dangerous and requires immediate contact with the district nurse. Stay with the person and observe for signs of over-sedation or respiratory depression.",
      },
      {
        question: "The person you are caring for is moaning, restless, and appears to be in pain while the syringe driver is running. You should:",
        options: [
          "Increase the rate slightly to address the pain",
          "Assume the syringe driver is failing and disconnect it",
          "Provide comfort, contact the district nurse with a clear description of what you observe, and stay with the person",
          "Wait until the next scheduled visit before reporting",
        ],
        correctIndex: 2,
        explanation: "Uncontrolled symptoms suggest the current medication may be insufficient and require a clinical review and possible prescription change. Your role is to provide comfort, report clearly to the district nurse, and stay with the person until help arrives.",
      },
    ],
  },

  "Communication, Documentation and Dignity": {
    content: `## Communication, Documentation and Dignity

A syringe driver is nearly always in use at one of the most sensitive and significant moments in a person's life — their final days. How you communicate, what you record, and how you are present with the person and their family can make a profound difference.

---

## Documentation — What to Record

At every visit where a syringe driver is in use, your care record should include:

### Standard Syringe Driver Observation Note

**Date and time of visit:** _______________

**Device type:** McKinley T34 / Other *(specify)*

**Device status:** Running / Alarming *(specify alarm)* / Not running

**Syringe level:** Approximate level appropriate for time / Ahead of schedule / Behind schedule

**Line:** Intact, no kinks / Issue *(describe)*

**Site:** Dressing intact / Redness / Swelling / Leaking / Other *(describe and record location)*

**Person's comfort:** Appears comfortable / Signs of pain, distress, or uncontrolled symptoms *(describe)*

**Action taken:** No concerns, documented only / Reported to district nurse at *(time)* / Called 999 at *(time)*

---

### Example Observation Entry

*14:30 — McKinley T34 running, INFUSING displayed. Syringe level appears appropriate for 24-hour infusion started at 08:00. Line intact, no kinks, connected at left upper chest site. Site dressing intact. No redness, swelling, or leaking observed. Mrs Patel appears settled and comfortable. No concerns. Documented.*

---

### Example Entry With a Concern

*09:15 — McKinley T34 alarming — OCCLUSION displayed. Syringe level appropriate. Line appears intact with no visible kinks. Site dressing lifted at one edge — small area of redness around the needle entry point noted. Mr Walker becoming restless. District nurse contacted at 09:18. Awaiting attendance. Provided reassurance and remained with Mr Walker.*

---

## Communicating With the District Nurse

The district nurse is your clinical partner in this situation. Build a positive, professional relationship with them. When reporting:

- Use SBAR (Situation, Background, Assessment, Recommendation)
- Be factual and specific — describe what you see, not what you think it means
- Give the time of your observation and any changes since your last visit
- Have the care plan and your observation notes in front of you when you call
- Note the time of the call, who you spoke to, and what was agreed

---

## Communicating With the Family

Families of people who are dying often have high anxiety about the syringe driver. They may:
- Check the device repeatedly
- Become alarmed by normal alarms
- Ask whether the medication is hastening death
- Be distressed by changes in the person's consciousness

### Guiding Principles

**Be honest but compassionate.** You do not have to pretend everything is fine. You also do not have to speculate about prognosis.

**Stay within your competence.** Answer what you can. Escalate what you cannot.

**Acknowledge emotion first.** Before giving information, acknowledge what the family are feeling: *"I can see this is really hard. You're doing so well for them."*

**The question about hastening death:**
This is the question families most commonly have about syringe drivers. You should know that the legal and ethical position in the UK is clear: syringe drivers in palliative care are prescribed to control symptoms — not to hasten death. The principle of **double effect** recognises that correctly prescribed palliative medication given to relieve suffering is ethical and lawful even if it has a secondary effect on consciousness. You do not need to explain this in full — refer to the district nurse or palliative care team.

---

## Supporting the Person

The person in your care may:
- Be sleeping more than before
- Be less communicative or responsive
- Appear peaceful or, in some cases, restless

Your presence still matters. Even when a person is not fully conscious, there is evidence that hearing remains one of the last senses to fade. Speak gently and normally. Explain what you are doing. Acknowledge them.

Do not assume the person cannot hear you because they do not respond. Speak to them with the same warmth and respect as always.

---

## Dignity at End of Life

End-of-life care is one of the most important things we do. Dignity means:

- Keeping the person clean and comfortable — skin care, mouth care, positioning
- Ensuring privacy — close doors, use screens if family wish
- Respecting cultural and religious practices — check the care plan and ask the family
- Not rushing — give time and space
- Recording clearly so the handover communicates the whole picture
- Not abandoning — staying until care is complete, and ensuring handover is solid

---

## After a Death

If a person dies during your visit, or you arrive and believe the person has died:

1. **Do not attempt resuscitation** unless the care plan directs otherwise and no DNACPR is in place
2. **Do not remove the syringe driver or any tubes/devices** — these must be left in place for the GP or nurse to certify the death
3. **Contact your manager immediately**
4. **Contact the district nurse** — they will attend to certify or arrange certification
5. **Support the family** — be calm, compassionate, and present
6. **Document the time, what you observed, and all actions taken**

You may be the person present when someone dies. This is a profound and sometimes difficult experience. Please use supervision to discuss how you are feeling — your emotional wellbeing matters.`,

    workbook: `## Learner Workbook — Communication, Documentation and Dignity

### Activity 1 — Documentation

**1.1** Write a syringe driver observation entry for the following scenario:

*You visit Mrs Khan at 16:00. Her McKinley T34 was started at 08:00 for 24 hours. The display shows INFUSING. The syringe looks about two-thirds empty, which seems right for 8 hours in. The line is intact and not kinked. The site on her left upper arm has a clean, intact dressing and the skin around it looks normal. Mrs Khan is sleeping peacefully.*

__________________________________________
__________________________________________
__________________________________________
__________________________________________
__________________________________________

---

### Activity 2 — Family Communication

**2.1** A family member says: "Is that machine killing my dad?" How do you respond?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 3 — Supporting the Person

**3.1** Mr Patel is no longer responding verbally. Why should you still speak to him during your visit?

__________________________________________
__________________________________________

---

### Activity 4 — After a Death

**3.2** You arrive at a visit and believe the person has died. Write the steps you should take.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________`,

    lessonQuestions: [
      {
        question: "When completing a syringe driver observation note, which of the following should be included?",
        options: [
          "Your assessment of whether the medication dose is appropriate",
          "Device status, syringe level, line condition, site appearance, the person's comfort, and any actions taken",
          "Only the device type and whether it is running",
          "Your personal opinion on the prognosis",
        ],
        correctIndex: 1,
        explanation: "A complete syringe driver observation note should cover: device type and status, syringe level relative to time, line integrity, site appearance, the person's comfort, and any actions taken (e.g. reporting to district nurse with time).",
      },
      {
        question: "A person who is not responding verbally has a syringe driver running. You should:",
        options: [
          "Complete care tasks quickly and quietly without talking — they cannot hear you",
          "Speak to the person normally and with warmth — hearing may remain even when other responses have faded",
          "Ask the family to leave the room while you work",
          "Only speak if the person opens their eyes",
        ],
        correctIndex: 1,
        explanation: "Hearing is thought to be one of the last senses to fade. Speaking to a person gently and normally — even when they are not responding — is an expression of dignity and respect. Many families and care workers find this meaningful.",
      },
      {
        question: "You arrive at a visit and the person has died. You should:",
        options: [
          "Remove the syringe driver and tidy the room before calling anyone",
          "Attempt resuscitation until the ambulance arrives",
          "Leave all devices in place, contact your manager and district nurse, support the family, and document",
          "Call the funeral director first so arrangements can begin",
        ],
        correctIndex: 2,
        explanation: "After a death, leave all devices — including the syringe driver — in place for professional certification. Contact your manager and district nurse immediately. Support the family with calm compassion, and document the time, what you observed, and all actions taken.",
      },
    ],
  },
};

export const syringeDriverWorkbookOriginals = Object.entries(richContent).map(([lessonTitle, { workbook }]) => ({
  courseTitle: "Syringe Driver Awareness",
  lessonTitle,
  workbook,
}));

export async function seedSyringeDriverCourse(): Promise<void> {
  try {
    const [course] = await db
      .select({ id: coursesTable.id })
      .from(coursesTable)
      .where(eq(coursesTable.title, "Syringe Driver Awareness"));

    if (!course) {
      logger.info("seedSyringeDriverCourse: course not found yet — skipping");
      return;
    }

    const existingQuiz = await db
      .select({ id: quizzesTable.id })
      .from(quizzesTable)
      .where(eq(quizzesTable.courseId, course.id));

    if (existingQuiz.length > 0) {
      logger.info("seedSyringeDriverCourse: already seeded — skipping");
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
          questionText: "What does CSCI stand for?",
          options: [
            "Controlled Subcutaneous Care Infusion",
            "Continuous Subcutaneous Infusion",
            "Continuous Subdermal Chemical Injection",
            "Care Support and Clinical Infusion",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "Which of the following is the current NHS standard syringe driver?",
          options: [
            "Graseby MS16A (blue)",
            "Graseby MS26 (green)",
            "McKinley T34",
            "Abbott LifeCare",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "The McKinley T34 measures infusion rate in which unit?",
          options: [
            "Millimetres per hour (mm/hr)",
            "Milligrams per hour (mg/hr)",
            "Millilitres per hour (mL/hr)",
            "Micrograms per hour (mcg/hr)",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "The T34 display shows 'OCCLUSION'. This means:",
          options: [
            "The infusion has completed",
            "The battery is low",
            "The line is blocked and medication is not being delivered",
            "Air has been detected in the line",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "Which of the following is within a care worker's role when a syringe driver is in use?",
          options: [
            "Adjusting the rate if the person appears uncomfortable",
            "Carrying out a structured visual check of device, line, site and person at each visit",
            "Refilling the syringe when it runs low",
            "Silencing alarms to avoid distressing the family",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "You notice visible white crystals in the syringe. You should:",
          options: [
            "Gently shake the syringe to dissolve them",
            "Warm the syringe under running water",
            "Contact the district nurse immediately",
            "Document it and check again at the next visit",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "A 24-hour syringe driver started at 08:00 appears almost empty at 11:00. You should:",
          options: [
            "Assume the nurse has already changed it",
            "Contact the district nurse immediately — the infusion may be running dangerously ahead of schedule",
            "Wait until the device alarms before reporting",
            "Disconnect it until the nurse arrives",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "A family member asks you to turn up the syringe driver because the person seems uncomfortable. You should:",
          options: [
            "Make a small adjustment if you think it is safe",
            "Ask the manager to authorise it by phone",
            "Politely decline, provide comfort, contact the district nurse immediately, and document",
            "Tell the family to call the GP themselves",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "When a person with a syringe driver is unresponsive, you should:",
          options: [
            "Complete your tasks silently so as not to disturb them",
            "Speak to the person normally — hearing may persist even when other responses have faded",
            "Skip non-essential care tasks to minimise disturbance",
            "Only communicate with the family from this point",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "You arrive at a visit and believe the person has died. You should:",
          options: [
            "Remove the syringe driver immediately",
            "Attempt resuscitation regardless of any DNACPR documentation",
            "Leave all devices in place, contact your manager and district nurse, and support the family",
            "Call the funeral director first",
          ],
          correctAnswer: 2,
        },
      ],
    });

    logger.info("seedSyringeDriverCourse: complete");
  } catch (err) {
    logger.error({ err }, "seedSyringeDriverCourse: failed");
  }
}

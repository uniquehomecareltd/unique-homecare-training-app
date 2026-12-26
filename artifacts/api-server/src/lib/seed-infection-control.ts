import { db } from "@workspace/db";
import { coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };

const richContent: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "The Chain of Infection": {
    content: `## The Chain of Infection

Every infection that spreads from one person to another follows the same pathway. Understanding this pathway — called the **chain of infection** — allows care workers to identify exactly where they can intervene to stop transmission.

---

## The Six Links

The chain has six links. All six must be present for an infection to spread. Break any single link and transmission stops.

---

### Link 1 — Infectious Agent

The microorganism causing the infection. There are four main types:

| Type | Examples Relevant to Care |
|---|---|
| **Bacteria** | MRSA, C.diff, E.coli, Salmonella, group A Streptococcus |
| **Viruses** | Norovirus, influenza, COVID-19, RSV, Hepatitis B and C |
| **Fungi** | Candida (thrush), ringworm, aspergillus |
| **Parasites** | Scabies, threadworm, head lice |

Each type requires different precautions and responds differently to cleaning products.

**Break this link:** Use the correct cleaning agent for the pathogen type (e.g. bleach-based products for norovirus and C.diff, which are resistant to alcohol gel).

---

### Link 2 — Reservoir

Where the infectious agent lives and multiplies. In care settings, reservoirs include:
- The human body (skin, gut, respiratory tract)
- Body fluids (blood, urine, faeces, vomit, wound exudate)
- Contaminated surfaces and equipment
- Water systems (Legionella)
- Food

**Break this link:** Source control — treat infections promptly, maintain environmental cleanliness, manage waste correctly.

---

### Link 3 — Portal of Exit

How the infectious agent leaves the reservoir:
- Respiratory tract (coughing, sneezing, breathing)
- Gastrointestinal tract (vomiting, diarrhoea)
- Skin (open wounds, sores)
- Blood and body fluids
- Urinary tract

**Break this link:** Cover wounds, respiratory hygiene (catch it — bin it — kill it), manage body fluids safely.

---

### Link 4 — Route of Transmission

How the infectious agent travels from reservoir to new host. There are five main routes:

| Route | Description | Examples |
|---|---|---|
| **Contact (direct)** | Physical touch between infected and susceptible host | MRSA, scabies |
| **Contact (indirect)** | Via contaminated surfaces, equipment, or hands | Norovirus on door handles, MRSA on equipment |
| **Droplet** | Large respiratory droplets that fall within ~1 metre | Influenza, COVID-19 |
| **Airborne** | Tiny droplet nuclei that remain suspended in the air | TB, measles, chickenpox |
| **Common vehicle** | Contaminated food, water, or medication | E.coli, Salmonella, Hepatitis A |

In home care, **indirect contact via hands** is the most significant route of transmission. Care workers' hands are the primary vector for carrying pathogens between service users.

**Break this link:** Hand hygiene, PPE, respiratory hygiene, safe food handling, correct waste management.

---

### Link 5 — Portal of Entry

How the infectious agent enters the new host:
- Respiratory tract (breathing in)
- Gastrointestinal tract (swallowing contaminated food or water)
- Mucous membranes (eyes, nose, mouth)
- Broken skin (cuts, wounds, IV sites)
- Urinary or genital tract

**Break this link:** PPE (gloves for hand barriers, masks for respiratory), wound care, catheter care.

---

### Link 6 — Susceptible Host

A person who can be infected — someone without immunity to the pathogen. Susceptibility is increased by:
- Advanced age
- Immunosuppressive medication (steroids, chemotherapy)
- Chronic conditions (diabetes, COPD, renal failure, HIV)
- Malnutrition
- Invasive devices (catheters, feeding tubes, PICC lines)
- Recent surgery or hospitalisation

Most people you care for have multiple susceptibility factors. This makes infection control in home care critically important.

**Break this link:** Vaccination (flu, COVID), good nutrition, managing chronic conditions, maintaining skin integrity.

---

## Standard Precautions

**Standard precautions** are a baseline set of infection control measures applied to **every service user at every visit** — regardless of whether they have a known infection. They exist because:
- You cannot always know what infection a person is carrying
- Many infections are transmissible before symptoms develop (pre-symptomatic) or in people with no symptoms (asymptomatic)
- Applying precautions only to "known" cases leaves significant gaps

Standard precautions include:
1. Hand hygiene
2. Appropriate use of PPE
3. Safe sharps handling
4. Safe management of waste
5. Safe management of blood and body fluid spillages
6. Safe handling and disposal of linen
7. Respiratory hygiene

---

## Transmission-Based Precautions

When a service user has a known or suspected infection, additional **transmission-based precautions** may be required — specified in the care plan. These may include:
- **Contact precautions** (e.g. MRSA, C.diff): gown/apron and gloves for all contact
- **Droplet precautions** (e.g. influenza): surgical face mask within 1 metre
- **Airborne precautions** (e.g. TB): FFP2/FFP3 respirator — rarely required in home care

Your manager will advise and the care plan will specify. Never improvise enhanced precautions without guidance.`,

    workbook: `## Learner Workbook — The Chain of Infection

### Activity 1 — The Six Links

**1.1** Draw and label the six links of the chain of infection from memory.

*(Use the space below)*

---

**1.2** A care worker visits a service user with norovirus, does not wash their hands, and then visits the next service user. Identify which links of the chain are present in this scenario.

Infectious agent: __________________________________________
Reservoir: __________________________________________
Portal of exit: __________________________________________
Route of transmission: __________________________________________
Portal of entry: __________________________________________
Susceptible host: __________________________________________

---

### Activity 2 — Routes of Transmission

**2.1** Which route of transmission is most significant in home care, and why?

__________________________________________
__________________________________________
__________________________________________

**2.2** Why is alcohol gel NOT sufficient after caring for a service user with norovirus or C.diff?

__________________________________________
__________________________________________

---

### Activity 3 — Susceptibility

**3.1** List FOUR factors that increase a service user's susceptibility to infection.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

---

### Activity 4 — Standard Precautions

**3.2** Why are standard precautions applied to every service user — not just those with known infections?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "How many links are in the chain of infection?",
        options: ["4", "5", "6", "7"],
        correctIndex: 2,
        explanation: "The chain of infection has six links: infectious agent, reservoir, portal of exit, route of transmission, portal of entry, and susceptible host. All six must be present for transmission to occur — breaking any one link stops it.",
      },
      {
        question: "In home care, which route of transmission is most significant?",
        options: [
          "Airborne — tiny particles suspended in the air",
          "Common vehicle — contaminated food and water",
          "Indirect contact — via care workers' hands carrying pathogens between service users",
          "Droplet — large respiratory droplets falling within 1 metre",
        ],
        correctIndex: 2,
        explanation: "Care workers' hands are the primary vector for carrying pathogens between service users. Indirect contact transmission via contaminated hands is the most significant route in home care, which is why hand hygiene is the single most important infection control measure.",
      },
      {
        question: "Why are standard precautions applied to every service user, not just those with known infections?",
        options: [
          "Because it is a legal requirement for all care visits",
          "Because many infections are transmissible before or without symptoms — you cannot know who is carrying what",
          "Because service users should not be told if they have an infection",
          "Because PPE takes the same time to use regardless of infection risk",
        ],
        correctIndex: 1,
        explanation: "Standard precautions are universal because many infections are pre-symptomatic or asymptomatic — people carry and transmit pathogens without knowing. Applying precautions only to known cases leaves gaps that allow transmission.",
      },
    ],
  },

  "Hand Hygiene in Depth": {
    content: `## Hand Hygiene in Depth

Hand hygiene is the single most effective infection control measure available to a care worker. The World Health Organisation (WHO) states that correct hand hygiene at the right moments can prevent up to **70% of healthcare-associated infections**.

This lesson goes beyond the basics — covering the science of when and how to clean your hands, and the common mistakes that undermine even well-intentioned practice.

---

## Why Hands Are the Problem

Hands pick up microorganisms through every surface they touch. In care work, this includes:
- Service users' skin and clothing
- Body fluids and wound sites
- Care equipment (commodes, hoists, medication dispensers)
- Door handles, taps, and surfaces in service users' homes
- Your own uniform, phone, and car interior

Within minutes of contact, transient microorganisms from these surfaces can be transferred to the next person you touch — unless hand hygiene breaks the chain.

---

## Two Methods: Soap and Water vs. Alcohol-Based Gel

### Soap and Water (Handwashing)

**Duration:** Minimum 40–60 seconds  
**Required when:**
- Hands are visibly dirty or contaminated
- Before and after handling food
- After using the toilet
- After contact with vomiting, diarrhoea, or body fluids
- After caring for a service user with **norovirus or C.diff** — alcohol gel does NOT kill these organisms
- After removing gloves if hands are soiled
- At the start and end of a shift

**Why it works:** Mechanical removal of microorganisms — the friction and rinsing physically removes pathogens from the skin surface.

---

### Alcohol-Based Hand Rub (ABHR/Gel)

**Duration:** Minimum 20–30 seconds until hands are dry  
**Suitable when:**
- Hands are not visibly contaminated
- Between many clinical tasks where soap and water is not immediately accessible
- Before and after direct care where hands are not soiled

**NOT effective against:**
- **Norovirus** — highly resistant to alcohol; soap and water required
- **Clostridioides difficile (C.diff)** — spores are not destroyed by alcohol; soap and water required
- **Cryptosporidium** — resistant to alcohol

> **The golden rule:** If in doubt — soap and water. Alcohol gel is convenient but has limitations. It is never a substitute when the above organisms are known or suspected.

---

## The WHO Five Moments for Hand Hygiene

The WHO framework identifies the five critical moments when hand hygiene must happen:

| Moment | When | Why |
|---|---|---|
| **1. Before touching a patient/service user** | Any time you approach to provide care | Protects the service user from organisms on your hands |
| **2. Before a clean/aseptic procedure** | Before wound care, catheter care, medication administration | Prevents introducing organisms into vulnerable sites |
| **3. After body fluid exposure risk** | After handling body fluids, removing gloves, touching secretions | Protects you and the next person |
| **4. After touching a patient/service user** | After any direct care contact | Prevents carrying organisms to other surfaces |
| **5. After touching service user's surroundings** | After touching furniture, equipment, call bells in the care environment | Prevents environmental contamination being carried out |

In home care you will move between **all five moments** within a single visit. Apply them all.

---

## The Correct Handwashing Technique (WHO 6-Step Method)

The six steps ensure every surface of both hands is cleaned:

1. **Palm to palm** — rub palms together
2. **Right palm over left dorsum, fingers interlaced** — then swap
3. **Palm to palm, fingers interlaced** — clean between all fingers
4. **Backs of fingers to opposing palms, fingers interlocked** — the knuckle area
5. **Rotational rubbing of right thumb clasped in left palm** — then swap
6. **Rotational rubbing, backwards and forwards with clasped fingers of right hand in left palm** — then swap, and clean the wrists

The same six steps apply when using alcohol gel — but gel must be applied to dry hands and rubbed until hands are completely dry.

---

## Common Mistakes That Undermine Hand Hygiene

| Mistake | Why It Matters |
|---|---|
| **Rushing** | The mechanical friction of handwashing needs at least 40 seconds to be effective |
| **Missing the thumbs** | The thumb and fingertips are the most frequently missed areas |
| **Missing the wrists** | Organisms on the wrist can transfer back to clean hands during care |
| **Using gel when soap is needed** | Alcohol does not kill norovirus or C.diff spores |
| **Not drying hands fully** | Wet hands transfer more microorganisms than dry hands |
| **Removing gloves incorrectly then touching face** | Defeats the purpose of PPE entirely |
| **Wearing rings and watches** | Organisms accumulate under jewellery and are not removed by gel |
| **Long or artificial nails** | Harbour organisms that cannot be adequately removed |

---

## Hand Hygiene and Skin Care

Frequent handwashing can dry and crack skin — and cracked skin harbours pathogens and increases the risk of needlestick and blood-borne infection.

- Use the provided hand cream after washing — it maintains the skin barrier
- Report any skin reactions to your manager (possible latex or product allergy)
- Do not use personal moisturisers that may compromise PPE glove integrity
- Keep nails short, clean, and unvarnished`,

    workbook: `## Learner Workbook — Hand Hygiene in Depth

### Activity 1 — The Five Moments

**1.1** Write the WHO Five Moments for Hand Hygiene.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

**1.2** For each of the following situations during a home care visit, write which Moment applies.

| Situation | WHO Moment |
|---|---|
| You arrive at Mrs Hall's home and are about to help her with breakfast | |
| You have just helped Mr Wilson onto the commode | |
| You are about to change a wound dressing | |
| You have just wiped a spillage from the kitchen worktop | |
| You have just handled a used incontinence pad | |

---

### Activity 2 — Soap vs Gel

**2.1** Give TWO organisms for which alcohol gel is NOT effective and soap and water must be used.

1. __________________________________________
2. __________________________________________

**2.2** Mrs Brooks has diarrhoea. You have just helped her to the toilet. Should you use soap and water or alcohol gel, and why?

__________________________________________
__________________________________________

---

### Activity 3 — Technique

**3.1** Describe the most commonly missed areas when washing hands, and explain why missing them matters.

__________________________________________
__________________________________________
__________________________________________

---

### Activity 4 — Skin Care

**3.2** Why is it important to use hand cream provided by the organisation after handwashing?

__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Which of the following organisms requires soap and water rather than alcohol gel?",
        options: [
          "MRSA",
          "Norovirus",
          "Influenza",
          "E.coli",
        ],
        correctIndex: 1,
        explanation: "Norovirus is highly resistant to alcohol — it cannot be killed by alcohol-based hand rub. Soap and water (minimum 40–60 seconds of handwashing) is required after any contact with a service user with vomiting or diarrhoea. C.diff is the other key organism that requires soap and water.",
      },
      {
        question: "According to the WHO 6-step technique, which area of the hand is most frequently missed during handwashing?",
        options: [
          "The centre of the palm",
          "The wrist",
          "The thumbs and fingertips",
          "The back of the hand",
        ],
        correctIndex: 2,
        explanation: "The thumbs and fingertips are the most frequently missed areas in hand hygiene. These are also the areas most likely to be in direct contact with service users and surfaces. Steps 5 and 6 of the WHO technique specifically target these areas.",
      },
      {
        question: "WHO Moment 2 — 'Before a clean/aseptic procedure' — applies in which of the following situations?",
        options: [
          "Before you knock on the service user's front door",
          "Before changing a wound dressing or performing catheter care",
          "Before putting on your uniform at the start of the shift",
          "Before writing in the care records",
        ],
        correctIndex: 1,
        explanation: "Moment 2 applies immediately before any procedure that involves contact with a wound, mucous membrane, or invasive device — such as wound dressings or catheter care. It prevents introducing organisms from your hands into a vulnerable site.",
      },
    ],
  },

  "PPE — Selection, Donning and Doffing": {
    content: `## PPE — Selection, Donning and Doffing

Personal Protective Equipment (PPE) protects both you and the people you care for. Wearing it correctly matters — but removing it correctly matters even more. The doffing sequence is where most contamination errors happen.

---

## What PPE Is and What It Is Not

PPE is **a barrier** — it is the last line of defence in infection control, not the first. Hand hygiene, environmental cleanliness, and safe waste management all come before PPE in the hierarchy of infection control.

PPE does not replace hand hygiene. It complements it.

---

## PPE Available in Home Care

| Item | Purpose |
|---|---|
| **Disposable gloves (nitrile or vinyl)** | Barrier against blood, body fluids, contaminated surfaces |
| **Disposable plastic aprons** | Protects uniform from contamination during personal care and food handling |
| **Fluid-resistant surgical masks (Type IIR)** | Droplet protection — worn when caring for service users with respiratory infections |
| **Eye protection (visor/goggles)** | Worn when splashing risk — wound irrigation, suction, vomiting |
| **FFP2/FFP3 respirators** | Airborne precautions (TB) — rarely required in home care; manager will specify |

---

## Selecting the Right PPE

The selection is task-specific and risk-based:

| Task | Minimum PPE |
|---|---|
| Personal care (washing, dressing, continence care) | Gloves + apron |
| Food preparation | Gloves + apron |
| Wound care | Gloves + apron; eye protection if splash risk |
| Catheter care | Gloves + apron |
| Handling soiled linen | Gloves + apron |
| Service user with known respiratory infection | Gloves + apron + surgical mask |
| Service user with norovirus/C.diff | Gloves + apron (long-sleeved gown if available); soap and water handwash |
| Service user with TB (confirmed) | Gloves + apron + FFP2/FFP3 — contact manager |

---

## Donning (Putting On) PPE

The donning sequence prevents contaminating the clean PPE before you start:

1. **Perform hand hygiene** (wash or gel)
2. **Put on the apron** — loop over neck, tie behind back
3. **Put on gloves** — ensure they cover the wrist; check for tears

If a mask is needed:
- Put on mask before gloves
- Ensure it moulds to the nose bridge — a poor seal defeats the purpose
- Do not touch the front of the mask once in position

---

## Doffing (Removing) PPE

Doffing is the highest-risk moment — the outside of PPE is contaminated. The sequence is designed to prevent contaminating your hands, face, and uniform.

### Standard doffing order (gloves + apron):

**Step 1 — Remove gloves first:**
- Pinch the outside of one glove near the wrist — do not touch your skin
- Peel it off, turning it inside out
- Hold the removed glove in the gloved hand
- Slide two fingers of the ungloved hand inside the remaining glove at the wrist
- Peel off the second glove, turning it inside out over the first
- Dispose of both gloves together as clinical waste

**Step 2 — Remove apron:**
- Break the neck loop (or lift over head without touching the outside)
- Unfasten the waist ties
- Roll the apron inward from the front, touching only the inside
- Dispose of as clinical waste

**Step 3 — Hand hygiene immediately**

If wearing a mask:
- Remove mask last — handle by the ear loops/ties only, never touch the front
- Dispose immediately — do not place around your neck or reuse

---

## Common Doffing Errors

| Error | Risk |
|---|---|
| Removing apron before gloves | Contaminated gloves then touch the uniform area where the apron was |
| Snapping off gloves and touching the outside | Transfers contamination to the hands |
| Touching the front of the mask when removing | Transfers respiratory contamination to hands |
| Disposing of PPE in the kitchen bin | Spreads contamination in the service user's home |
| Reusing single-use PPE between tasks or service users | Single-use means exactly that |

---

## Glove Use — Important Nuances

- Gloves are **not a substitute for hand hygiene** — pathogens can penetrate microscopic tears, and hands become contaminated when gloves are removed
- Wearing gloves continuously throughout a visit is incorrect — they should be removed and replaced when the task changes
- Prolonged glove use increases skin problems and contamination risk
- Do not wear gloves to write in care records, use your phone, or drive — cross-contamination risk

---

## PPE Shortages or Problems

- If PPE is not available, do not proceed with tasks that require it — contact your manager
- Report any concerns about PPE quality, fit, or availability immediately
- Never substitute inappropriate items (e.g. food preparation gloves for clinical use)`,

    workbook: `## Learner Workbook — PPE: Selection, Donning and Doffing

### Activity 1 — Selection

**1.1** For each task, write the minimum PPE required.

| Task | Minimum PPE |
|---|---|
| Helping a service user with a shower | |
| Changing a wound dressing on a leg ulcer | |
| Visiting a service user known to have norovirus | |
| Preparing a service user's lunch | |
| Assisting a service user with a surgical face mask who has a cough | |

---

### Activity 2 — Donning Sequence

**2.1** Write the correct order for donning (putting on) gloves, apron, and mask.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

---

### Activity 3 — Doffing Sequence

**3.1** Write the correct order for removing gloves and apron.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

**3.2** Why must gloves be removed before the apron?

__________________________________________
__________________________________________

---

### Activity 4 — Common Errors

**3.3** A colleague removes their gloves and then writes in the care record, then removes their apron and puts it in the kitchen bin. Identify TWO errors they made.

1. __________________________________________
2. __________________________________________`,

    lessonQuestions: [
      {
        question: "In the correct doffing sequence, which item of PPE should be removed FIRST?",
        options: [
          "Apron — it covers the largest surface area",
          "Mask — it is closest to your face",
          "Gloves — they are the most contaminated item",
          "It does not matter as long as all PPE is removed",
        ],
        correctIndex: 2,
        explanation: "Gloves must be removed first because they are the most contaminated item. Removing the apron first with gloves still on would drag the contaminated gloves across your uniform. After gloves are removed, the apron is removed touching only the inside, and then hand hygiene is performed.",
      },
      {
        question: "You are caring for a service user with confirmed norovirus. After completing personal care, what must you do for hand hygiene?",
        options: [
          "Use alcohol gel — it is quicker and equally effective",
          "Use soap and water — norovirus is resistant to alcohol-based hand rub",
          "Use both — gel first then soap and water",
          "Any hand hygiene product is equally effective for norovirus",
        ],
        correctIndex: 1,
        explanation: "Norovirus is resistant to alcohol-based hand rub. Soap and water handwashing (minimum 40–60 seconds) is required after contact with a service user with norovirus or C.diff. This is a critical distinction that is frequently tested in inspection.",
      },
      {
        question: "When should gloves NOT be worn during a home care visit?",
        options: [
          "When a service user has no known infection",
          "When writing in care records, using a mobile phone, or driving — to prevent cross-contamination",
          "When preparing food",
          "When helping with personal care for a service user you know well",
        ],
        correctIndex: 1,
        explanation: "Gloves should not be worn for non-clinical tasks such as writing records, using a phone, or driving. Wearing contaminated gloves on these surfaces spreads pathogens widely. Change or remove gloves when the clinical task ends.",
      },
    ],
  },

  "Sharps and Clinical Waste": {
    content: `## Sharps and Clinical Waste

Safe management of sharps and clinical waste is a legal requirement and a significant infection control risk in home care. Blood-borne viruses including Hepatitis B, Hepatitis C, and HIV can all be transmitted via needlestick injury.

---

## Blood-Borne Viruses in Context

| Virus | Transmission | Risk from Needlestick |
|---|---|---|
| **Hepatitis B (HBV)** | Blood and body fluids | Up to 30% without vaccination |
| **Hepatitis C (HCV)** | Blood and body fluids | 1.8% on average |
| **HIV** | Blood and body fluids | 0.3% on average |

These figures illustrate that needlestick injury carries real risk — particularly for Hepatitis B. Vaccination against HBV is available and strongly recommended for care workers.

---

## When You May Encounter Sharps in Home Care

Care workers in home settings may encounter:
- Used insulin needles and pen devices
- Used lancets (blood glucose testing)
- Used syringes (e.g. from self-administering medication)
- Needles from syringe drivers
- Razors and other sharps in bathrooms
- Unexpected sharps in bedding, bins, or furniture

You should **never assume** a sharps container in a service user's home has been used safely. Treat all sharps as potentially contaminated.

---

## Safe Handling of Sharps

The golden rule: **Never re-sheath a used needle by hand.**

Other key rules:
- Never pass a sharp directly hand to hand
- Never place sharps in household waste
- Never overfill a sharps container — seal when three-quarters full (at the fill line)
- Never attempt to retrieve a sharp from a container once deposited
- Carry sharps in a kidney dish or tray if transporting — never in a pocket

### Sharps Containers

Sharps must be disposed of in a **UN-approved yellow sharps container** (BS 7320 / UN 3291 compliant). In home care, the service user's sharps container is usually provided by the GP or district nurse. If it is full, missing, or damaged, contact your manager — do not improvise.

---

## Needlestick Injury — Immediate Response

If you sustain a needlestick injury or splash of blood/body fluid to mucous membranes:

### Immediate First Aid (within seconds):
1. **Do not suck the wound** — this increases risk
2. **Encourage bleeding** by gently squeezing the site under running water
3. **Wash thoroughly** with soap and water for several minutes
4. **Apply a waterproof dressing**
5. For a splash to eyes: irrigate immediately with clean running water or sterile saline

### Report immediately:
6. Contact your manager **within 1 hour** (time matters — post-exposure prophylaxis (PEP) for HIV must start within 72 hours; sooner is better)
7. Complete an incident report
8. Attend an occupational health service, GP, or emergency department for risk assessment and blood testing

### Information to provide:
- What happened and when
- The source (service user's needle, unknown sharp, etc.)
- Whether the source person is known to have a blood-borne virus
- Your vaccination status (particularly Hepatitis B)

---

## Categories of Clinical Waste

Not all waste from care visits is the same. Correct segregation is a legal requirement under the **Hazardous Waste Regulations 2005** and the **Environmental Protection Act 1990**.

| Waste Category | Colour Code | Examples |
|---|---|---|
| **Infectious clinical waste** | Yellow bag with black stripe | Used gloves, aprons, wound dressings, soiled PPE |
| **Sharps** | Yellow rigid container | Needles, lancets, blades |
| **Offensive/hygiene waste** | Yellow and black striped bag | Incontinence pads (without blood), nappies — non-infectious |
| **Medicinal waste** | Blue-lidded yellow container | Unused or part-used medication |
| **Household waste** | Black bag | General domestic waste — NOT clinical items |

**Never place clinical waste in a service user's household bin.** It must be collected by an approved clinical waste contractor.

---

## Clinical Waste in Service Users' Homes

In home care, arrangements for clinical waste collection should be specified in the care plan. If:
- No collection is in place and waste is accumulating — report to your manager
- A service user's family are placing clinical waste in household bins — explain the risk and report
- You are unsure whether an item is clinical waste — treat it as clinical and report

---

## Medication Disposal

Unused or expired medication must **not** be placed in household bins or flushed down the toilet. Return it to a community pharmacy or contact your manager. This includes patches, liquids, capsules, and controlled drugs.`,

    workbook: `## Learner Workbook — Sharps and Clinical Waste

### Activity 1 — Blood-Borne Viruses

**1.1** Name the three blood-borne viruses that present the greatest risk from needlestick injury.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**1.2** Which of the three carries the highest per-exposure transmission risk without vaccination?

__________________________________________

---

### Activity 2 — Needlestick Injury

**2.1** Write the immediate first-aid steps you should take if you sustain a needlestick injury. Number them in order.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________

**2.2** Within what timeframe should you report a needlestick injury to your manager, and why is timing important?

__________________________________________
__________________________________________

---

### Activity 3 — Waste Segregation

**3.1** Place each item in the correct waste category.

| Item | Waste Category |
|---|---|
| Used disposable gloves | |
| Service user's empty tablet blister pack | |
| Used insulin needle | |
| Incontinence pad (no visible blood) | |
| Out-of-date liquid medication | |

---

### Activity 4 — Sharps Safety

**3.2** You notice a sharps container in a service user's home is filled to the top, with a needle protruding from the opening. What should you do?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "You sustain a needlestick injury during a visit. What is the FIRST thing you should do?",
        options: [
          "Suck the wound to remove contamination",
          "Call 999 immediately",
          "Encourage bleeding under running water and wash with soap and water for several minutes",
          "Apply a plaster and report at the end of the shift",
        ],
        correctIndex: 2,
        explanation: "The immediate first aid response to a needlestick injury is to encourage gentle bleeding, then wash thoroughly with soap and water for several minutes. Never suck the wound. Then contact your manager within 1 hour and seek occupational health assessment — post-exposure prophylaxis for HIV must start within 72 hours.",
      },
      {
        question: "Used gloves, aprons, and wound dressings from a care visit should be disposed of in:",
        options: [
          "The service user's household black bin bag",
          "A yellow bag with black stripe — infectious clinical waste",
          "A blue-lidded yellow container",
          "A yellow rigid sharps container",
        ],
        correctIndex: 1,
        explanation: "Soiled PPE and wound dressings are infectious clinical waste and must be placed in a yellow bag with a black stripe (or a tiger-stripe bag). They must not go into household waste or the sharps container.",
      },
      {
        question: "A sharps container in a service user's home is filled to the maximum fill line. You should:",
        options: [
          "Continue to add sharps carefully until the lid no longer closes",
          "Stop adding sharps, seal the container at the fill line, and report to the manager so it can be replaced",
          "Transfer the sharps to a household bin as an interim measure",
          "Push the sharps down to create more space",
        ],
        correctIndex: 1,
        explanation: "A sharps container must be sealed when it reaches the fill line — never overfilled. Once sealed it should be collected by the clinical waste contractor. Contact your manager to arrange a replacement. Never attempt to compress contents or transfer sharps to another container.",
      },
    ],
  },

  "Outbreak Management": {
    content: `## Outbreak Management

An outbreak is defined as **two or more linked cases of the same infection** within a defined setting or time period. In home care, outbreaks typically involve gastrointestinal illness (norovirus, C.diff) or respiratory illness (influenza, COVID-19). Responding quickly and correctly limits spread.

---

## Common Outbreak Pathogens in Home Care

### Norovirus

The most common cause of acute gastroenteritis in the UK.

| Feature | Detail |
|---|---|
| **Symptoms** | Sudden-onset vomiting and/or diarrhoea, nausea, cramping |
| **Incubation** | 12–48 hours |
| **Infectious period** | From symptom onset until 48 hours after last symptoms |
| **Transmission** | Person-to-person (contact), contaminated surfaces, aerosolised vomit |
| **Alcohol gel** | ❌ Ineffective — use soap and water |
| **Key control measure** | Strict hand hygiene, isolation, cleaning with bleach-based products (1,000 ppm available chlorine) |

**Care workers with norovirus must not work** until 48 hours after the last episode of vomiting or diarrhoea.

---

### Clostridioides difficile (C.diff)

A bacterial infection affecting the gut, often linked to antibiotic use.

| Feature | Detail |
|---|---|
| **Symptoms** | Watery diarrhoea (sometimes with blood/mucus), abdominal pain, fever |
| **Transmission** | Faecal-oral route — spores survive on surfaces for months |
| **Alcohol gel** | ❌ Ineffective against spores — soap and water essential |
| **Key control measure** | Soap and water handwashing, bleach-based cleaning (1,000–10,000 ppm), careful antibiotic stewardship |

---

### Influenza

| Feature | Detail |
|---|---|
| **Symptoms** | Sudden fever, headache, myalgia, cough, sore throat — more severe than a cold |
| **Transmission** | Droplet (within ~1 metre) and indirect contact |
| **Infectious period** | 1 day before to 5–7 days after symptom onset |
| **PPE** | Surgical mask for droplet protection when within 1 metre |
| **Key control measure** | Annual vaccination for care workers (strongly recommended), mask use, hand hygiene |

---

### COVID-19

| Feature | Detail |
|---|---|
| **Transmission** | Droplet, airborne (in poorly ventilated spaces), and contact |
| **Pre-symptomatic/asymptomatic transmission** | Significant — standard precautions always apply |
| **PPE** | Surgical mask minimum; FFP2 respirator for aerosol-generating procedures |
| **Key control measure** | Vaccination, ventilation, hand hygiene, PPE, isolation of confirmed cases |

---

## Recognising and Declaring an Outbreak

You should alert your manager **immediately** if you notice:
- More than one service user in your caseload with similar gastrointestinal or respiratory symptoms
- You yourself develop symptoms after a visit
- A service user reports that family members or other carers have been unwell

**Your manager will:**
- Assess whether outbreak criteria are met
- Notify the local Health Protection Team (HPT) if required
- Implement outbreak control measures
- Report to CQC if the outbreak is significant

---

## Isolation Principles in Home Care

Unlike a care home where residents can be cohorted, home care presents different challenges — but the principles remain the same:

- **Visit confirmed/suspected cases last** in your rota where possible — discuss rescheduling with the manager
- **Use enhanced PPE** for every visit to an infected or symptomatic service user
- **Dedicate equipment** if possible — do not carry equipment used in an infected home to the next visit without decontamination
- **Hand hygiene is critical** between every service user

---

## Cleaning During an Outbreak

Norovirus and C.diff require **chlorine-based disinfectants** — standard household products and alcohol-based cleaners are not sufficient.

| Area | Product | Dilution |
|---|---|---|
| Surfaces and commodes | Sodium hypochlorite (bleach) | 1,000 ppm available chlorine (1:10 dilution of standard bleach) |
| Heavily contaminated (blood/C.diff) | Sodium hypochlorite | 10,000 ppm (1:1 dilution) |
| Vomit/faeces spillage | Chlorine granules or 10,000 ppm bleach solution | — |

**Always wear gloves and apron when using chlorine products.** Ensure adequate ventilation. Bleach can damage some surfaces — use as directed.

---

## Exclusion Periods for Care Workers

| Illness | Exclusion Period |
|---|---|
| **Norovirus** | 48 hours after last episode of vomiting or diarrhoea |
| **Diarrhoea and vomiting (unknown cause)** | 48 hours after last episode |
| **Influenza** | Until afebrile (without fever) for 24 hours and symptom-free |
| **COVID-19** | Follow current UKHSA guidance |
| **MRSA (colonised but no symptoms)** | No exclusion — standard precautions and manager guidance |

**Never attend work if you have diarrhoea and/or vomiting.** This is one of the most common causes of outbreaks in care settings and is entirely preventable.

---

## Notifiable Diseases

Some infections must be reported to the local authority's Proper Officer (usually the HPT) by law. This is primarily your manager's responsibility, but you should be aware of the concept.

Notifiable diseases relevant to care include: cholera, typhoid, dysentery, food poisoning, Hepatitis A, Legionella, meningococcal disease, TB, and others listed under the Health Protection (Notification) Regulations 2010.`,

    workbook: `## Learner Workbook — Outbreak Management

### Activity 1 — Outbreak Pathogens

**1.1** For each pathogen, state whether alcohol gel IS or IS NOT effective.

| Pathogen | Alcohol gel effective? |
|---|---|
| Norovirus | |
| Influenza | |
| Clostridioides difficile (C.diff) | |
| MRSA | |

**1.2** Why are both norovirus and C.diff resistant to alcohol gel?

__________________________________________
__________________________________________

---

### Activity 2 — Recognising an Outbreak

**2.1** You visit two service users on the same street. Both have sudden-onset diarrhoea and vomiting that started this morning. What should you do?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 3 — Exclusion

**3.1** You begin to feel unwell with diarrhoea and vomiting during a visit. When can you return to work?

__________________________________________
__________________________________________

**3.2** Why is it critical that care workers do not work while symptomatic with gastroenteritis?

__________________________________________
__________________________________________

---

### Activity 4 — Cleaning

**3.3** A service user has confirmed norovirus. What type of cleaning product must be used on surfaces and commodes, and why?

__________________________________________
__________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "A care worker develops diarrhoea and vomiting. When can they return to work?",
        options: [
          "As soon as they feel better",
          "After 24 hours without symptoms",
          "48 hours after the last episode of vomiting or diarrhoea",
          "After a negative stool test",
        ],
        correctIndex: 2,
        explanation: "Care workers with diarrhoea and/or vomiting must remain off work until 48 hours after the last episode. Norovirus remains highly contagious during this period, and returning to work earlier is one of the most common causes of outbreaks spreading to service users.",
      },
      {
        question: "During a norovirus outbreak, surfaces and commodes should be cleaned with:",
        options: [
          "Standard alcohol-based surface wipes",
          "Chlorine-based disinfectant (bleach solution) at 1,000 ppm",
          "Standard antibacterial spray",
          "Hot water and washing-up liquid",
        ],
        correctIndex: 1,
        explanation: "Norovirus is resistant to alcohol and most standard cleaning products. A chlorine-based disinfectant (sodium hypochlorite at 1,000 ppm available chlorine) is required to effectively decontaminate surfaces during a norovirus outbreak.",
      },
      {
        question: "You notice two service users on your caseload have developed similar vomiting symptoms. You should:",
        options: [
          "Monitor and report at the end of the week if more cases develop",
          "Contact your manager immediately — this may meet outbreak criteria",
          "Complete an incident report after both visits and submit at end of shift",
          "Assume it is a coincidence and apply standard precautions",
        ],
        correctIndex: 1,
        explanation: "Two or more linked cases meeting the definition of an outbreak requires immediate reporting to the manager. Early notification allows the manager to assess whether outbreak control measures and Health Protection Team notification are needed.",
      },
    ],
  },

  "Cleaning and Decontamination": {
    content: `## Cleaning and Decontamination

A clean environment reduces the reservoir of infection and breaks the chain of transmission. As a care worker, you have specific responsibilities for cleaning in service users' homes and for the equipment you use.

---

## The Three Levels of Decontamination

Decontamination is not one-size-fits-all. The level required depends on the risk associated with the item:

| Level | What It Achieves | When Used | Examples |
|---|---|---|---|
| **Cleaning** | Removes visible dirt, dust, and most microorganisms by mechanical action | All items before disinfection; low-risk surfaces | General surfaces, floors, toilets |
| **Disinfection** | Kills most microorganisms (not bacterial spores) | Medium-risk items in contact with intact skin | Commodes, bedpans, blood pressure cuffs |
| **Sterilisation** | Destroys all microorganisms including spores | High-risk items entering sterile body sites | Surgical instruments — not applicable in home care |

> **Important:** Cleaning must always come before disinfection. Disinfectants cannot work effectively in the presence of organic matter (dirt, body fluids). Clean first — then disinfect.

---

## Cleaning Products in Home Care

Different products have different actions:

| Product | Active Agent | Effective Against | Limitations |
|---|---|---|---|
| **Detergent (washing-up liquid, cleaning sprays)** | Surfactants | Physical removal of dirt and most bacteria | Does not disinfect |
| **Alcohol wipes/spray** | 70% isopropyl alcohol | Most bacteria and enveloped viruses (influenza, COVID-19) | Not C.diff, norovirus |
| **Sodium hypochlorite (bleach)** | Chlorine | Broad spectrum including norovirus, C.diff, MRSA | Can damage surfaces; pungent |
| **Chlorine-releasing granules** | Chlorine | Body fluid spillages | Single use |
| **Hydrogen peroxide wipes** | Hydrogen peroxide | Broad spectrum, including some resistant organisms | More expensive |

---

## Your Cleaning Responsibilities

In service users' homes, your responsibilities typically include:

- **Equipment you bring** — blood pressure cuffs, SATs probes, reusable bags — must be cleaned between service users
- **Equipment in the service user's home used during your visit** — commodes, shower chairs, hoists — wipe down after use
- **Kitchen areas after food preparation** — surfaces, utensils, spills
- **Bathroom areas after personal care** — remove any visible contamination
- **Any blood, body fluid, or vomit spillage** — immediate action required (see below)

You are **not** responsible for general domestic cleaning of the service user's home unless it is specified in the care plan. However, you should report if the home environment poses an infection control or safety risk.

---

## Managing Blood and Body Fluid Spillages

Blood and body fluid spillages must be managed promptly and safely.

### Procedure:

1. **Put on PPE** — gloves and apron, eye protection if splash risk
2. **Apply chlorine granules** to the spillage (or pour 10,000 ppm bleach solution around the edge and work inward)
3. **Leave for 2 minutes** to disinfect
4. **Scoop up** using paper towels or a disposable scoop — work from the outside inward
5. **Place all waste** in a clinical waste bag
6. **Clean the area** again with detergent and water
7. **Remove PPE** in the correct doffing sequence
8. **Perform hand hygiene**
9. **Document and report** — spillages involving blood should be recorded

### If you do not have chlorine granules:
- Use 10,000 ppm bleach solution (1:1 dilution of standard bleach)
- Cover the spillage with paper towels, pour solution over
- Leave for 2 minutes then clean up as above

---

## Equipment Cleaning Between Service Users

Equipment you carry between service users (blood pressure monitors, pulse oximeters, glucose meters, reusable bags) must be decontaminated between each use.

General principle:
1. Clean with detergent wipe to remove organic matter
2. Follow with disinfectant wipe (alcohol or approved product)
3. Allow to air dry — do not wipe dry

Manufacturer guidance takes precedence. Some equipment (e.g. electronic devices) requires specific cleaning products — check before using bleach or alcohol near electrical components.

---

## Laundry and Linen

Soiled linen should be:
- Handled minimally — do not shake linen or carry it against your uniform
- Placed in a waterproof bag if soiled with body fluids before laundering
- Washed at the highest temperature the fabric allows — minimum **60°C kills most pathogens**
- Not mixed with unsoiled items until washed

In some cases (highly infectious illness), disposable linen or a separate laundry process may be required — the care plan will specify.

---

## The COSHH Regulations

The **Control of Substances Hazardous to Health (COSHH) Regulations 2002** require your employer to assess the risk from hazardous substances used at work — including cleaning chemicals. As an employee, you must:
- Use cleaning products as instructed
- Wear appropriate PPE when handling cleaning chemicals
- Never mix cleaning products (produces toxic gases)
- Report any adverse reactions (skin rashes, respiratory symptoms) to your manager
- Store chemicals safely and away from service users`,

    workbook: `## Learner Workbook — Cleaning and Decontamination

### Activity 1 — Three Levels

**1.1** Describe the difference between cleaning and disinfection.

Cleaning: __________________________________________
__________________________________________

Disinfection: __________________________________________
__________________________________________

**1.2** Why must cleaning always happen before disinfection?

__________________________________________
__________________________________________

---

### Activity 2 — Products

**2.1** Match each cleaning product to the situation where it is the correct choice.

| Situation | Product |
|---|---|
| Decontaminating a commode after use | |
| A blood spillage on a bathroom floor | |
| Wiping down a blood pressure cuff between service users | |
| Cleaning surfaces in a home with confirmed C.diff | |

*(Products: Alcohol wipe / Sodium hypochlorite bleach solution 1,000 ppm / Sodium hypochlorite 10,000 ppm or chlorine granules / Bleach-based disinfectant 1,000 ppm)*

---

### Activity 3 — Spillage

**3.1** Write the steps for managing a vomit spillage. Number them in order.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________
5. __________________________________________
6. __________________________________________

---

### Activity 4 — Laundry

**3.2** What is the minimum temperature at which soiled linen should be washed, and why?

Temperature: __________________________________________

Why: __________________________________________
__________________________________________`,

    lessonQuestions: [
      {
        question: "Which must always happen BEFORE disinfection?",
        options: [
          "Sterilisation of the area",
          "Cleaning to remove visible dirt and organic matter",
          "Application of alcohol gel to the surface",
          "Ventilating the room for 5 minutes",
        ],
        correctIndex: 1,
        explanation: "Disinfectants cannot penetrate organic matter such as dirt, blood, or faeces — they are inactivated by it. Cleaning (physical removal of organic matter with detergent) must always precede disinfection for the disinfectant to be effective.",
      },
      {
        question: "Which product must be used to clean a commode when a service user has C.diff?",
        options: [
          "Standard alcohol surface wipes",
          "Washing-up liquid and hot water",
          "Chlorine-based disinfectant (bleach solution)",
          "Any antibacterial spray",
        ],
        correctIndex: 2,
        explanation: "C.diff produces spores that are resistant to alcohol and most standard disinfectants. A chlorine-based disinfectant (sodium hypochlorite solution at 1,000–10,000 ppm) is required to effectively destroy C.diff spores on surfaces.",
      },
      {
        question: "Under COSHH regulations, you must NEVER:",
        options: [
          "Use bleach in a service user's bathroom",
          "Mix cleaning products together",
          "Clean equipment between service users",
          "Report a skin reaction to cleaning products",
        ],
        correctIndex: 1,
        explanation: "Mixing cleaning products — for example, bleach with ammonia-based cleaners — can produce toxic gases including chloramine. This is prohibited under COSHH. Always use products as directed and store them separately.",
      },
    ],
  },
};

export const infectionControlWorkbookOriginals = Object.entries(richContent).map(([lessonTitle, { workbook }]) => ({
  courseTitle: "Infection Control in Practice",
  lessonTitle,
  workbook,
}));

export async function seedInfectionControlCourse(): Promise<void> {
  try {
    const [course] = await db
      .select({ id: coursesTable.id })
      .from(coursesTable)
      .where(eq(coursesTable.title, "Infection Control in Practice"));

    if (!course) {
      logger.info("seedInfectionControlCourse: course not found yet — skipping");
      return;
    }

    const existingQuiz = await db
      .select({ id: quizzesTable.id })
      .from(quizzesTable)
      .where(eq(quizzesTable.courseId, course.id));

    if (existingQuiz.length > 0) {
      logger.info("seedInfectionControlCourse: already seeded — skipping");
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
          questionText: "How many links are in the chain of infection?",
          options: ["4", "5", "6", "7"],
          correctAnswer: 2,
        },
        {
          questionText: "In home care, which route of infection transmission is most significant?",
          options: [
            "Airborne — tiny particles suspended in the air",
            "Common vehicle — contaminated food or water",
            "Indirect contact — via care workers' hands carrying pathogens between service users",
            "Droplet — large respiratory particles falling within 1 metre",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "For which organism is alcohol-based hand rub NOT effective?",
          options: ["MRSA", "Influenza", "Norovirus", "E.coli"],
          correctAnswer: 2,
        },
        {
          questionText: "In the correct doffing sequence, which item of PPE should be removed FIRST?",
          options: [
            "Apron — it covers the largest surface area",
            "Mask — it is closest to your face",
            "Gloves — they are the most contaminated item",
            "The order does not matter",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "You sustain a needlestick injury. The FIRST immediate action is:",
          options: [
            "Suck the wound to remove contamination",
            "Apply a plaster and report at the end of the shift",
            "Encourage gentle bleeding under running water then wash with soap and water",
            "Call 999 immediately",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "A care worker has diarrhoea and vomiting. When may they return to work?",
          options: [
            "As soon as symptoms resolve",
            "After 24 hours symptom-free",
            "48 hours after the last episode of vomiting or diarrhoea",
            "After a negative stool sample",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "Which cleaning product is required during a norovirus outbreak to decontaminate surfaces?",
          options: [
            "Alcohol-based surface wipes",
            "Standard antibacterial spray",
            "Sodium hypochlorite (bleach) solution",
            "Hot soapy water",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "Cleaning must always be done before disinfection because:",
          options: [
            "It is a legal requirement under COSHH",
            "Organic matter (dirt, body fluids) inactivates disinfectants, preventing them from working",
            "Disinfectants take too long to work without pre-cleaning",
            "Cleaning is more expensive and must be done first to justify the cost",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "Used gloves, aprons, and wound dressings should be disposed of in:",
          options: [
            "The service user's household black bin",
            "A yellow rigid sharps container",
            "A yellow bag with black stripe — infectious clinical waste",
            "A blue-lidded yellow container",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "Which WHO Moment for hand hygiene applies immediately before changing a wound dressing?",
          options: [
            "Moment 1 — before touching a service user",
            "Moment 2 — before a clean/aseptic procedure",
            "Moment 3 — after body fluid exposure risk",
            "Moment 4 — after touching a service user",
          ],
          correctAnswer: 1,
        },
      ],
    });

    logger.info("seedInfectionControlCourse: complete");
  } catch (err) {
    logger.error({ err }, "seedInfectionControlCourse: failed");
  }
}

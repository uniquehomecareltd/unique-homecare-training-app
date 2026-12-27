import { db } from "@workspace/db";
import { lessonsTable, quizzesTable, coursesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };
type QQ = { questionText: string; options: string[]; correctAnswer: number };

const COURSE_TITLE = "Food Hygiene Level 2 — Homecare";

const LESSONS: Array<{ title: string; orderIndex: number; durationMinutes: number; contentType: string }> = [
  { title: "Food Safety Law & CQC Regulations",                   orderIndex: 1, durationMinutes: 15, contentType: "text" },
  { title: "Your Clients' Dietary & Health Needs",                orderIndex: 2, durationMinutes: 15, contentType: "text" },
  { title: "Food Poisoning Bacteria & High-Risk Foods",           orderIndex: 3, durationMinutes: 15, contentType: "text" },
  { title: "Personal Hygiene & Preventing Cross-Contamination",   orderIndex: 4, durationMinutes: 15, contentType: "text" },
  { title: "Safe Storage, Temperature Control & the Fridge",      orderIndex: 5, durationMinutes: 15, contentType: "text" },
  { title: "Safe Cooking & Reheating in a Client's Home",         orderIndex: 6, durationMinutes: 15, contentType: "text" },
  { title: "Cleaning & Kitchen Hygiene",                          orderIndex: 7, durationMinutes: 15, contentType: "text" },
  { title: "Special Diets, Allergies & Cultural Considerations",  orderIndex: 8, durationMinutes: 15, contentType: "text" },
];

const RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Food Safety Law & CQC Regulations": {
    content: `## Food Safety Law & CQC Regulations

When you prepare or handle food in a client's home, you are operating within a framework of law and regulation. Understanding that framework protects your clients, protects you, and keeps Unique Homecare compliant.

**CQC KLOE:** S2 — Are lessons learned when things go wrong? E3 — How does the service ensure it has the skills, knowledge, and experience to deliver effective care? **Regulation 14** — Meeting nutritional and hydration needs. **Regulation 12** — Safe care and treatment.

---

## The Key Legislation

| Legislation | What It Requires |
|---|---|
| **Food Safety Act 1990** | Food must not be rendered injurious to health, unfit for human consumption, or falsely presented. Applies to anyone involved in food handling. |
| **Food Hygiene (England) Regulations 2006** | Implements EU Regulation 852/2004. Requires food businesses — and individuals handling food for vulnerable people — to follow hazard-based hygiene practices. |
| **Food Standards Act 1999** | Established the Food Standards Agency (FSA); sets policy framework for food safety across the UK. |
| **Health & Safety at Work Act 1974** | Employers must ensure food handling is carried out safely. You have a duty to follow safe food procedures. |

---

## CQC Regulation 14 — Nutritional & Hydration Needs

CQC inspectors will look for evidence that:
- Clients receive adequate nutrition and hydration as required by their care plan
- Food is prepared in a safe and hygienic way
- Clients' preferences, cultural needs, and special diets are respected
- Staff know how to support clients who are at risk of malnutrition or dehydration

If a care worker handles food unsafely — causing food poisoning to a vulnerable client — this is a **Regulation 12 (Safe Care and Treatment)** breach and a potential **Regulation 14** failure. Both can result in enforcement action, warning notices, or suspension of the service.

---

## Why Vulnerable Clients Are at Higher Risk

Food poisoning that causes mild discomfort in a healthy adult can be **life-threatening** for older or frail people. This is because:
- **Weakened immune systems** — less able to fight bacteria
- **Reduced stomach acid** — less protection against ingested pathogens
- **Polypharmacy** — some medications suppress immunity or alter gut function
- **Swallowing difficulties** — increase risk of choking and aspiration
- **Dehydration risk** — vomiting and diarrhoea can rapidly cause dangerous dehydration in frail adults

The most at-risk groups include: adults over 65, people with diabetes, cancer, kidney disease, or who are immunosuppressed.

---

## Hazard Analysis & Critical Control Points (HACCP)

Professional food businesses use HACCP — a systematic approach to identifying and controlling food safety hazards. In homecare you apply the same principles informally every visit:

1. **Identify hazards** — what could make this food unsafe? (bacteria, cross-contamination, temperature abuse)
2. **Control points** — where can I prevent the hazard? (handwashing, cooking temperature, correct storage)
3. **Monitor** — check temperatures, check use-by dates, observe fridge contents
4. **Corrective action** — if something is wrong (food out of date, fridge too warm), act and report

---

## Your Legal Duty as a Food Handler

You are personally responsible for:
- Not handling food when you have symptoms of illness (diarrhoea, vomiting, skin infections)
- Following the food safety procedures in the client's care plan
- Reporting unsafe conditions to your manager
- Keeping food preparation areas clean

Failure to follow food safety procedures is not just a professional issue — it can constitute a criminal offence under the Food Safety Act 1990.`,

    workbook: `## Learner Workbook — Food Safety Law & CQC Regulations

**Learning outcome:** You can identify the key legislation that applies to food handling in homecare and explain why vulnerable clients face greater risk.

---

### Activity 1 — Legislation matching

Match each piece of legislation to its key requirement:

| Legislation | Key Requirement |
|---|---|
| Food Safety Act 1990 | A. Requires a hazard-based approach to food hygiene |
| Food Hygiene (England) Regulations 2006 | B. Food must not be rendered injurious to health |
| CQC Regulation 14 | C. Clients must receive adequate nutrition and hydration |

Write your answers:
1. Food Safety Act 1990 = ___
2. Food Hygiene Regulations 2006 = ___
3. CQC Regulation 14 = ___

---

### Activity 2 — Scenario reflection

Mr P is 81, has type 2 diabetes, and takes immunosuppressant medication. You are preparing his lunch. Explain in 2–3 sentences why extra care with food hygiene is particularly important for him:

*Your answer:*

---

### Activity 3 — Your responsibilities

List three things you are personally responsible for under food safety law:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "Which CQC Regulation specifically covers meeting clients' nutritional and hydration needs?",
        options: ["Regulation 9 — Person-centred care", "Regulation 12 — Safe care and treatment", "Regulation 14 — Meeting nutritional and hydration needs", "Regulation 17 — Good governance"],
        correctIndex: 2,
        explanation: "CQC Regulation 14 directly addresses nutritional and hydration needs. Inspectors will check that food is prepared safely and that clients' dietary requirements are met. A failure here can result in enforcement action.",
      },
      {
        question: "Why are older clients at higher risk from food poisoning than healthy younger adults?",
        options: ["They eat more frequently", "They have weakened immune systems, reduced stomach acid, and are more vulnerable to dehydration", "They are more likely to eat raw food", "They have more allergies"],
        correctIndex: 1,
        explanation: "Older and frail clients have weakened immune systems and less gastric acid to neutralise bacteria. Vomiting and diarrhoea can also cause rapid, dangerous dehydration in someone who is already frail.",
      },
      {
        question: "Under the Food Safety Act 1990, a care worker who handles food unsafely could face:",
        options: ["Only a disciplinary from their employer", "No consequences if no one becomes ill", "A criminal offence, in addition to any professional disciplinary action", "A warning from CQC but no personal liability"],
        correctIndex: 2,
        explanation: "The Food Safety Act 1990 creates personal legal responsibility for food handlers. Handling food unsafely is a criminal offence regardless of whether anyone becomes ill — though illness would make the situation significantly more serious.",
      },
    ],
  },

  "Your Clients' Dietary & Health Needs": {
    content: `## Your Clients' Dietary & Health Needs

Every client you support has a unique relationship with food — shaped by their health conditions, medications, culture, personal history, and preferences. Good food hygiene is not just about temperature and bacteria. It is about understanding the whole picture.

**CQC KLOE:** E1 — Effective care and support; C1 — Compassionate, kind and dignified care. **Regulation 14** — Meeting nutritional and hydration needs. **Care Certificate Standard 8** — Fluids and Nutrition.

---

## Common Conditions That Affect Dietary Needs

### Diabetes
- Clients with type 1 or type 2 diabetes need consistent carbohydrate intake at regular times
- Sugary foods and drinks can cause dangerous blood glucose spikes
- Skipping meals or delaying them can cause hypoglycaemia — a medical emergency
- **Your role:** serve meals at the scheduled time; never substitute high-sugar snacks unless directed; report any change in appetite immediately

### Dysphagia (Swallowing Difficulty)
- Common after stroke, in Parkinson's disease, and in advanced dementia
- Clients may have specific texture requirements (IDDSI framework — Levels 1–7)
- Giving the wrong texture can cause choking or silent aspiration (food entering the lungs without coughing)
- **Your role:** always check the care plan for texture requirements; never modify food texture without instruction; refer any new swallowing concerns to your manager immediately

### Coeliac Disease & Gluten Intolerance
- Coeliac disease is an autoimmune condition — even trace amounts of gluten cause intestinal damage
- "Gluten-free" products must be stored separately and prepared on clean surfaces with clean utensils
- **Your role:** strict separation; read all labels; never assume a food is gluten-free

### Heart Disease & Reduced Sodium Diet
- Many clients have been advised to limit salt and saturated fat
- Hidden salt in ready meals, tinned food, and sauces can be significant
- **Your role:** follow the care plan; check food labels when shopping or preparing meals

### Chronic Kidney Disease (CKD)
- Clients on dialysis or with advanced CKD may need to restrict potassium, phosphorus, and fluid intake
- Many "healthy" foods (bananas, tomatoes, potatoes, dairy) are high-risk for these clients
- **Your role:** follow the dietitian-approved care plan precisely; never deviate without instruction

### Parkinson's Disease
- Parkinson's can cause tremor, rigidity, and swallowing difficulties
- Food timing may need to coordinate with medication (levodopa is best absorbed away from high-protein meals)
- Constipation is common — fibre and fluid intake are important
- **Your role:** check medication timing with care plan; cut food appropriately; allow plenty of time for mealtimes

---

## Malnutrition & Dehydration — Warning Signs

### Signs of Malnutrition
- Unintentional weight loss
- Loose-fitting clothes or jewellery
- Reduced portion sizes eaten over time
- Fatigue, loss of interest in food, confusion
- Poor wound healing

### Signs of Dehydration
- Concentrated (dark amber) urine
- Dry mouth or tongue
- Confusion or dizziness (particularly in older people)
- Reduced urine output
- Sunken eyes

Both are **reportable** — document and inform your manager. Malnutrition screening tools such as MUST (Malnutrition Universal Screening Tool) may be used by the clinical team.

---

## The MUST Score — What You Need to Know

MUST is a five-step screening tool used to identify adults at risk of malnutrition. As a care worker you may not complete MUST assessments, but you should:
- Know that a client with a MUST score of 2 or above is at **high risk** and should be on a nutritional care plan
- Monitor and document food and fluid intake accurately
- Report any change in appetite, weight, or eating behaviour promptly

---

## Person-Centred Food Care

Food is tied to memory, culture, identity, and pleasure. A client with dementia may not remember your name but may light up at the smell of a favourite dish. Respecting food preferences is not a luxury — it is a fundamental part of dignified, person-centred care.

- Always check the care plan and ask the client what they would like
- Never assume a client cannot make food choices because of cognitive impairment
- Document food intake, preferences, and any concerns at every visit`,

    workbook: `## Learner Workbook — Your Clients' Dietary & Health Needs

**Learning outcome:** You can identify how specific health conditions affect dietary needs and recognise the signs of malnutrition and dehydration.

---

### Activity 1 — Condition and dietary impact

For each condition, describe one specific dietary consideration:

| Condition | Dietary Consideration |
|---|---|
| Type 2 diabetes | |
| Dysphagia | |
| Coeliac disease | |
| Chronic kidney disease | |

---

### Activity 2 — Spot the warning signs

You visit Mrs A, 78. She used to eat most of her meals but recently you've noticed she's only eating about a third of each meal, her cardigan seems very loose, and she seems more confused than usual. What might these signs indicate, and what should you do?

*What these signs may indicate:*

*Actions you should take:*

---

### Activity 3 — Person-centred practice

Mr T has advanced dementia and rarely speaks. He has always loved fish and chips according to his family. Describe two ways you can use this information to make mealtimes more meaningful for him:

1.
2.`,

    lessonQuestions: [
      {
        question: "A client with coeliac disease needs gluten-free meals. What is the most important food safety step when preparing their food?",
        options: ["Use the same utensils as long as you rinse them", "Prepare their food on a clean surface with clean utensils, stored separately from gluten-containing foods", "Only avoid bread — other foods are safe", "Ask the client if they mind cross-contamination"],
        correctIndex: 1,
        explanation: "Coeliac disease is an autoimmune condition. Even tiny traces of gluten from shared surfaces or utensils can cause intestinal damage. Strict separation is essential, not optional.",
      },
      {
        question: "A client with dysphagia has a IDDSI Level 4 (Pureed) texture prescription. You only have minced food available. What should you do?",
        options: ["Serve the minced food — it is close enough", "Blend it yourself without checking with your manager", "Do not serve it; contact your manager before giving the client anything that doesn't match their texture prescription", "Give liquids only until you can get the correct texture"],
        correctIndex: 2,
        explanation: "Texture prescriptions are clinical decisions. Giving the wrong texture can cause choking or silent aspiration. You must contact your manager — never guess or improvise with texture-modified diets.",
      },
      {
        question: "Which of the following is a warning sign of dehydration in an older client?",
        options: ["Pink, moist lips", "Bright yellow urine", "Dark amber urine and confusion", "Increased appetite"],
        correctIndex: 2,
        explanation: "Dark amber urine and confusion are classic signs of dehydration in older people. Confusion caused by dehydration is often mistaken for a cognitive deterioration. Report and document this immediately.",
      },
    ],
  },

  "Food Poisoning Bacteria & High-Risk Foods": {
    content: `## Food Poisoning Bacteria & High-Risk Foods

Food poisoning is caused by eating food contaminated with bacteria, viruses, or toxins. In homecare, the most important pathogens to know are those commonly linked to kitchen environments and the foods most likely to be prepared during client visits.

**Legal basis:** Food Safety Act 1990. **CQC:** Regulation 12 — Safe Care and Treatment; Regulation 14.

---

## How Food Poisoning Develops

Bacteria multiply by dividing — one bacterium can become millions within hours if conditions are right. The conditions bacteria need to grow are known as **FAT TOM**:

| Factor | Detail |
|---|---|
| **F**ood | High-protein foods — meat, fish, dairy, eggs |
| **A**cidity | Bacteria prefer a neutral pH (6–7); very acidic or alkaline foods inhibit growth |
| **T**emperature | The **danger zone** is 8°C–63°C. Between 20°C–40°C growth is fastest |
| **T**ime | Bacteria can double every 20 minutes. After 2 hours in the danger zone, food becomes risky |
| **O**xygen | Most bacteria need oxygen; some (Clostridium) thrive without it |
| **M**oisture | Bacteria need water to grow — dried foods are lower risk |

---

## The Key Bacteria You Must Know

### Salmonella
- **Source:** Raw poultry, eggs, reptiles (pet tortoises)
- **Symptoms:** Diarrhoea, vomiting, stomach cramps, fever — onset 12–72 hours after eating
- **Prevention:** Cook poultry and eggs thoroughly; never use cracked eggs; wash hands after handling raw meat

### Campylobacter
- **Source:** The most common cause of food poisoning in the UK. Raw and undercooked poultry, unpasteurised milk, contaminated water
- **Symptoms:** Severe diarrhoea (often bloody), stomach cramps, fever — onset 2–5 days
- **Prevention:** Cook poultry thoroughly; never wash raw chicken (splashing spreads bacteria); use separate boards and utensils for raw meat

### E. coli O157 (STEC)
- **Source:** Undercooked beef (especially mince), unpasteurised dairy, contaminated salads and vegetables
- **Symptoms:** Bloody diarrhoea, severe cramps — can cause life-threatening kidney failure (HUS) in vulnerable people
- **Prevention:** Cook mince until no pink remains; wash salad leaves; rigorous hand hygiene after handling raw meat

### Staphylococcus aureus
- **Source:** Humans — skin, nose, throat, infected wounds. Transferred to food by hands
- **Symptoms:** Rapid onset vomiting 1–6 hours after eating; caused by a heat-stable toxin (toxin survives cooking)
- **Prevention:** Thorough handwashing; do not handle food with cuts or skin infections; refrigerate food promptly

### Clostridium botulinum
- **Source:** Improperly preserved/canned food, garlic in oil stored at room temperature
- **Symptoms:** Rare but potentially fatal — muscle paralysis, difficulty breathing
- **Prevention:** Never use bulging or damaged tins; store garlic in oil in the fridge for no more than 1 week

### Listeria monocytogenes
- **Source:** Soft cheeses, pâté, smoked salmon, pre-prepared salads, cold cooked meats
- **Symptoms:** Flu-like illness; particularly dangerous in pregnancy and for immunosuppressed people
- **Prevention:** Keep refrigerator at or below 5°C; observe use-by dates; use within 2 days of opening

---

## High-Risk Foods

High-risk foods are those that support rapid bacterial growth:
- **Cooked meat and poultry** (especially reheated)
- **Dairy products** — milk, cream, soft cheese
- **Eggs and egg dishes** — scrambled eggs, quiche
- **Cooked rice** (Bacillus cereus risk)
- **Shellfish and cooked fish**
- **Cooked potato dishes**
- **Prepared salads and raw sprouted seeds**

Low-risk foods: dried goods, sugar, bread, tinned food (if undamaged and unopened).

---

## Cooked Rice — A Specific Risk

Cooked rice is a common food poisoning cause in homecare because Bacillus cereus spores survive cooking. If cooked rice is left at room temperature:
- Spores germinate and multiply rapidly
- A toxin is produced that causes vomiting within 1–5 hours of eating
- The toxin is heat-stable — reheating the rice will not remove it

**Rule:** Cool cooked rice rapidly, refrigerate within 1 hour, use within 24 hours, and reheat only once to above 75°C throughout.`,

    workbook: `## Learner Workbook — Food Poisoning Bacteria & High-Risk Foods

**Learning outcome:** You can identify the main food poisoning bacteria, their sources, and the foods that carry the highest risk.

---

### Activity 1 — FAT TOM

The danger zone for bacterial growth is a specific temperature range. Write in the correct temperatures:

The danger zone is between _____°C and _____°C.

Between what temperatures does growth occur fastest? _____°C to _____°C.

After how long in the danger zone does food become risky? _____ hours.

---

### Activity 2 — Bacteria and their sources

Match each bacterium to its most common source:

| Bacterium | Source |
|---|---|
| Campylobacter | A. Humans — skin, nose, infected wounds |
| Salmonella | B. Raw and undercooked poultry |
| Staphylococcus aureus | C. Raw poultry and eggs |
| Listeria | D. Soft cheese, pâté, cold cooked meats |

Your answers: Campylobacter = ___ / Salmonella = ___ / Staph aureus = ___ / Listeria = ___

---

### Activity 3 — Scenario

You have cooked rice for a client's lunch but they don't feel hungry. There is leftover rice in the pan. It is 12:00. What should you do with the rice, and what must you NOT do? Explain why.

*What to do:*

*What NOT to do, and why:*`,

    lessonQuestions: [
      {
        question: "You are preparing chicken for a client's lunch. Which action is INCORRECT and should never be done?",
        options: ["Cook the chicken until juices run clear and no pink remains", "Wash the raw chicken under the tap before cooking", "Use a separate chopping board for raw chicken", "Wash hands thoroughly after handling raw chicken"],
        correctIndex: 1,
        explanation: "Washing raw chicken spreads Campylobacter bacteria via water droplets across the sink, worktops, and nearby utensils. Campylobacter is the most common cause of food poisoning in the UK. Never wash raw poultry.",
      },
      {
        question: "What is the temperature danger zone in which bacteria multiply most rapidly?",
        options: ["0°C to 8°C", "8°C to 63°C", "63°C to 80°C", "Above 80°C"],
        correctIndex: 1,
        explanation: "The temperature danger zone is 8°C–63°C. Within this range, bacteria can double every 20 minutes. Food should be kept below 8°C (refrigerated) or above 63°C (hot-held) to prevent bacterial growth.",
      },
      {
        question: "Leftover cooked rice should be refrigerated within how long of cooking?",
        options: ["4 hours", "2 hours", "1 hour", "It can be left at room temperature until the next day"],
        correctIndex: 2,
        explanation: "Cooked rice should be cooled and refrigerated within 1 hour. Bacillus cereus spores survive cooking, germinate at room temperature, and produce a heat-stable toxin. Reheating the rice will not destroy the toxin.",
      },
    ],
  },

  "Personal Hygiene & Preventing Cross-Contamination": {
    content: `## Personal Hygiene & Preventing Cross-Contamination

The most common source of food contamination in homecare is the care worker's own hands. Personal hygiene and preventing cross-contamination are the two most powerful tools you have for keeping clients safe.

**Legal basis:** Food Hygiene (England) Regulations 2006 — Regulation 852/2004, Annex II, Chapter VIII — Personal Hygiene. **CQC Regulation 12** — Safe Care and Treatment.

---

## Handwashing — The Single Most Effective Control

Hands must be washed:
- **Before** handling food
- **After** handling raw meat, fish, or poultry
- **After** touching your face, hair, or nose
- **After** handling waste or cleaning
- **After** using the toilet
- **After** any personal care task (even if gloves were worn)
- **After** handling animals or pet food
- **After** handling money

### The Correct Method (WHO 6-Step Technique)
1. Wet hands with running water
2. Apply soap; rub palms together
3. Rub the back of each hand
4. Interlock fingers — clean between all fingers
5. Rub the backs of fingers against palms (interlocked)
6. Rub each thumb in a rotating motion
7. Rub fingertips against palms (circular motion)
8. Rinse thoroughly under running water
9. Dry with a clean disposable towel

Minimum 20 seconds of actual rubbing. Hand sanitiser gel is **not** a substitute for handwashing when hands are visibly dirty or when handling food.

---

## When Not to Handle Food

**You must NOT handle food for clients if you have:**
- Diarrhoea and/or vomiting — stay away from food work until **48 hours symptom-free**
- A skin infection, wound, or weeping sore on your hands (if unavoidable, cover with a coloured waterproof plaster AND wear gloves)
- Norovirus or confirmed gastrointestinal illness — same 48-hour rule
- Any condition affecting your gut — report to your manager

---

## Cross-Contamination

Cross-contamination is the transfer of bacteria from one surface, food, or piece of equipment to another. It is the cause of the majority of food poisoning incidents.

### Types of Cross-Contamination

| Type | Example |
|---|---|
| **Food to food** | Raw chicken dripping onto cooked ham in the fridge |
| **Equipment to food** | Using the same chopping board for raw chicken and then salad |
| **People to food** | Touching your face, then handling a sandwich without washing hands |
| **Surface to food** | Placing unwrapped bread on a contaminated worktop |

### Controls in a Client's Home

**Colour-coded boards:** Use separate chopping boards for raw meat and ready-to-eat food. If the client only has one board, wash and disinfect it between uses.

**Separate utensils:** Never use the same knife for raw and cooked food without washing in between.

**Fridge storage:** Raw meat must always be stored on the bottom shelf, below and away from ready-to-eat food. This prevents raw juices dripping onto cooked food.

**Handwashing between tasks:** After handling raw meat, always wash hands before touching anything else.

---

## Personal Presentation

In a client's home, your appearance matters:
- **Hair** — tie long hair back or cover with a net when preparing food; hair in food is a physical contaminant
- **Jewellery** — remove rings, bracelets, and watches before food handling; bacteria harbour under jewellery and rings can fall into food
- **Nail varnish and false nails** — not permitted when handling food; chips of varnish and fragments of false nails are physical contaminants
- **Clothing** — wear a clean apron when preparing food; never use tea towels as aprons

---

## Gloves in Food Handling

Gloves are useful but not magic:
- They must be changed between tasks (especially between raw and ready-to-eat food)
- Gloves do not replace handwashing — hands must be washed before putting gloves on
- A care worker wearing gloves who touches their phone, hair, or face and then returns to food handling has contaminated that food exactly as if they weren't wearing gloves
- Disposable gloves must never be washed and reused`,

    workbook: `## Learner Workbook — Personal Hygiene & Preventing Cross-Contamination

**Learning outcome:** You can describe correct handwashing technique, identify situations requiring handwashing, and explain how to prevent cross-contamination in a client's kitchen.

---

### Activity 1 — Handwashing trigger points

List five situations during a care visit when you must wash your hands:

1.
2.
3.
4.
5.

---

### Activity 2 — Cross-contamination scenario

You are preparing Mr K's lunch. You cut raw chicken on the chopping board. You then rinse the board under the cold tap and use it to slice bread for his sandwich.

What has gone wrong here? What should you have done instead?

*What went wrong:*

*What should have happened:*

---

### Activity 3 — True or False

Mark each statement T (true) or F (false):

1. Hand sanitiser gel is an acceptable substitute for handwashing when hands are visibly soiled. ___
2. Wearing gloves means you do not need to wash your hands before putting them on. ___
3. Raw meat should always be stored on the bottom shelf of the fridge. ___
4. A care worker with diarrhoea can handle food as long as they wear gloves. ___
5. Rings and jewellery should be removed before preparing food. ___`,

    lessonQuestions: [
      {
        question: "A care worker has diarrhoea and vomiting. When may they return to preparing food for clients?",
        options: ["As soon as symptoms have resolved", "After 24 hours symptom-free", "48 hours after their last episode of vomiting or diarrhoea", "As long as they wear gloves, they can return immediately"],
        correctIndex: 2,
        explanation: "The 48-hour symptom-free rule exists because people can shed infectious organisms for 48 hours after symptoms stop. Returning early — even with gloves — risks transferring illness to highly vulnerable clients.",
      },
      {
        question: "You have just cut raw chicken. Before preparing a salad for the same client, you must:",
        options: ["Rinse the knife under cold water", "Wipe the board with a tea towel", "Wash hands thoroughly, and use a clean board and knife", "Change your gloves without washing hands"],
        correctIndex: 2,
        explanation: "Raw chicken carries Campylobacter. Rinsing or wiping does not remove bacteria. You must wash your hands for at least 20 seconds and use clean equipment before handling any ready-to-eat food.",
      },
      {
        question: "In a client's fridge, where should raw meat be stored?",
        options: ["On the top shelf, above all other food", "On the middle shelf alongside dairy products", "On the bottom shelf, below and separate from ready-to-eat food", "It does not matter as long as the fridge is cold enough"],
        correctIndex: 2,
        explanation: "Raw meat must be on the bottom shelf so that raw juices cannot drip onto ready-to-eat food below. This prevents cross-contamination from raw to cooked food — one of the most common causes of food poisoning.",
      },
    ],
  },

  "Safe Storage, Temperature Control & the Fridge": {
    content: `## Safe Storage, Temperature Control & the Fridge

Temperature is the single most powerful control you have over bacterial growth. Keeping food at the right temperature — whether storing, chilling, or keeping food warm — is a legal requirement and a critical safety practice.

**Legal basis:** Food Hygiene (England) Regulations 2006, Schedule 4 — Temperature control requirements. **CQC Regulation 14** — Nutritional needs.

---

## Refrigerator Temperature

A fridge must operate at **5°C or below** (ideally 1°C–4°C). At or below 5°C, most bacteria multiply very slowly. Above 8°C, bacterial growth accelerates rapidly.

### Checking the Fridge in a Client's Home

During every food preparation visit, you should:
- **Check the fridge temperature** — if there is no thermometer, observe the fridge's setting and whether food feels cold
- **Look for spoiled or out-of-date food** — check use-by dates on high-risk foods (meat, dairy, ready meals)
- **Check fridge organisation** — raw meat bottom shelf, ready-to-eat food above, dairy separate
- **Report problems** — a fridge that is too warm, broken, or contains heavily mouldy food must be reported to your manager

If you find a client's fridge is clearly not cold enough (above 8°C), do not use high-risk foods stored in it. Report immediately.

---

## Use-By vs Best Before

| Label | Meaning | Safety Rule |
|---|---|---|
| **Use by** | Date after which it is unsafe to eat — regardless of appearance or smell | Never use food past its use-by date, even if it looks fine |
| **Best before** | Quality and taste are best before this date — safe after (if stored correctly) | Can use past best-before with common sense (check appearance and smell) |
| **Display until / Sell by** | Retailer stock management — not a safety date | Ignore for safety purposes; rely on use-by |

**The most important rule:** Never serve a client food past its **use-by date**.

---

## Freezer Storage

- Domestic freezers should operate at **-18°C or below**
- Freezing stops bacterial growth but does not kill bacteria; when thawed, bacteria multiply again
- Food must be thoroughly defrosted before cooking (unless packaging states "cook from frozen")
- Never refreeze food that has been defrosted unless it has been cooked through first

### Safe Defrosting Methods
1. **Fridge** — overnight (best; controlled temperature)
2. **Cold water** — submerge sealed food in cold water; change water every 30 minutes
3. **Microwave** — using the defrost function; must be cooked immediately afterwards
4. Never defrost on the worktop at room temperature

---

## The Chill Chain

The chill chain means keeping food cold throughout — from purchase through storage to serving. Breaks in the chill chain give bacteria the chance to multiply:

- Groceries bought for a client should be refrigerated within 1–2 hours
- Cooked food should be cooled as rapidly as possible before refrigerating — divide into smaller portions and place in a cool area (not a sealed container on the worktop for hours)
- Do not put very large volumes of hot food directly into the fridge — this raises the fridge temperature and compromises other food

---

## Hot Holding & Serving Temperature

If you are keeping food warm (e.g. a meal plated up while a client finishes getting ready), it must be kept above **63°C** to prevent bacterial growth.

In practice:
- Plate up and serve immediately; do not leave food standing
- If you must keep food warm, use a covered dish over a very low heat or a warming plate
- Never leave food out at room temperature "to cool down" for more than 2 hours

---

## The Two-Hour Rule

Food should not be left in the temperature danger zone (8°C–63°C) for more than **2 hours** in total. After 2 hours:
- Discard the food — do not reheat it and do not serve it
- If in doubt, throw it out

---

## Checking Fridge Contents for Clients Who Shop Independently

Some clients manage their own shopping but may have cognitive impairment or poor eyesight that leads to unsafe food being kept. As part of your visit, it is good practice to:
- Tactfully check and sort the fridge with the client's permission
- Dispose of clearly unsafe food with the client's agreement
- Document any food safety concerns and report to your manager`,

    workbook: `## Learner Workbook — Safe Storage, Temperature Control & the Fridge

**Learning outcome:** You can apply correct temperature controls for storing and serving food, and take appropriate action when food safety standards are not met in a client's home.

---

### Activity 1 — Temperature facts

Fill in the blanks:

1. A fridge should operate at ___°C or below.
2. Food should not be left in the danger zone (8°C–63°C) for more than ___ hours.
3. A freezer should operate at ___°C or below.
4. Hot food must be kept above ___°C to be safe.

---

### Activity 2 — Use-by or best before?

For each food label, decide whether you can safely use the item:

1. A pot of yoghurt with a use-by date of yesterday. Safe to serve? ___. Why?
2. A bag of pasta with a best-before date of last week. Safe to use? ___. Why?
3. A packet of cooked ham with a use-by date of today. Safe to use? ___. Why?

---

### Activity 3 — Fridge check scenario

You arrive for Mr B's morning call and open his fridge. You notice:
- A package of raw mince on the top shelf above some cooked leftovers
- A pot of yoghurt with a use-by date 3 days ago
- The fridge feels slightly warm inside

List three food safety actions you should take and explain what you would report:

Actions:
1.
2.
3.

What you would report and to whom:`,

    lessonQuestions: [
      {
        question: "You find food in a client's fridge with a use-by date of yesterday. What should you do?",
        options: ["Smell it — if it smells fine, use it", "Heat it thoroughly to kill any bacteria, then serve it", "Do not use it. Dispose of it with the client's agreement and document it", "Freeze it to extend its life"],
        correctIndex: 2,
        explanation: "Use-by dates are safety dates. Food past its use-by date must not be consumed, regardless of appearance or smell. Bacteria can multiply to dangerous levels without any change in taste, smell, or appearance.",
      },
      {
        question: "What is the maximum time food should be left in the temperature danger zone (8°C–63°C)?",
        options: ["30 minutes", "1 hour", "2 hours", "4 hours"],
        correctIndex: 2,
        explanation: "After 2 hours in the danger zone, bacteria may have multiplied to unsafe levels. Food left out longer than 2 hours should be discarded. In practice, serve immediately and refrigerate leftovers promptly.",
      },
      {
        question: "A client's fridge is clearly not cold enough. High-risk food (cooked chicken) has been stored in it overnight. What should you do?",
        options: ["Reheat the chicken to above 75°C and serve it", "Serve it cold — if it looks fine it is probably safe", "Do not use the chicken; report the fridge fault to your manager immediately", "Add ice to the fridge and monitor for an hour"],
        correctIndex: 2,
        explanation: "If a fridge is not cold enough, high-risk food stored in it should not be used — reheating does not make food safe if bacteria have already multiplied significantly. Report the fridge fault and the food safety concern to your manager.",
      },
    ],
  },

  "Safe Cooking & Reheating in a Client's Home": {
    content: `## Safe Cooking & Reheating in a Client's Home

Cooking is both a care task and a food safety critical control point. In a client's home you are working in a private domestic kitchen — often without commercial equipment, thermometers, or a standardised layout. You must apply professional food safety standards in that environment.

**Legal basis:** Food Hygiene (England) Regulations 2006. **CQC Regulation 12** — Safe Care and Treatment; **Regulation 14** — Nutritional needs.

---

## The Core Cooking Temperature

Food must reach **75°C at its thickest point** for at least 2 minutes to kill the vast majority of harmful bacteria (70°C for 2 minutes is also accepted as an equivalent). This applies to:
- Cooked meat and poultry
- Reheated leftovers and ready meals
- Egg dishes that must be fully cooked (scrambled eggs, quiche)

**How to check:**
- A food probe thermometer is the only reliable method
- Visual checks (juices running clear, no pink meat) are useful but not sufficient on their own
- Insert the probe into the thickest part, away from bone

---

## Cooking Poultry

Poultry is the highest-risk meat in homecare due to Campylobacter:
- Cook whole chicken until juices run clear and the thigh joint (thickest part) reaches 75°C+
- Frozen poultry must be fully defrosted before cooking unless the packaging states "cook from frozen"
- A partially defrosted bird will not reach safe internal temperatures throughout
- Never cook poultry in a slow cooker from frozen

---

## Cooking Eggs

- Eggs should be purchased with the British Lion mark (produced to Salmonella-controlled standards)
- For vulnerable clients — including elderly people, immunosuppressed individuals, and those with diabetes — **cook eggs until both yolk and white are fully set**
- Runny fried eggs, soft-boiled eggs, and lightly scrambled eggs carry a Salmonella risk for these clients
- Check the care plan for any specific guidance on egg preparation for the client

---

## Safe Reheating

Reheating is one of the most common food safety failures in homecare. Rules:

- **Reheat once only** — never reheat the same food more than once
- **Reach 75°C throughout** — stir during reheating to distribute heat; check the centre
- **Microwave hot spots** — microwave ovens create uneven heat distribution; always stir and allow a standing time of 2 minutes after heating, then check temperature
- **Ready meals** — follow the packaging instructions exactly; if the packaging says "stir halfway through", this is a safety instruction, not a suggestion
- **Soups and casseroles** — heat until visibly boiling (bubbling throughout); boiling indicates above 90°C

---

## Cooking Rice

Rice carries a specific risk from Bacillus cereus (see Lesson 3). For safe cooking:
- Cook rice and serve immediately where possible
- If cooked rice is to be stored, cool within 1 hour and refrigerate
- Reheat only once, to above 75°C, and consume immediately
- Never leave cooked rice at room temperature for more than 1 hour

---

## Cooking for Clients with Special Texture Requirements

Clients with dysphagia may require food to be cooked to a specific texture:
- **IDDSI Level 4 (Pureed)** — food blended to a smooth lump-free consistency
- **IDDSI Level 5 (Minced and moist)** — food in small, moist pieces (no more than 4mm)
- **IDDSI Level 6 (Soft and bite-sized)** — soft food in pieces no larger than 1.5cm

Check the care plan before cooking. If you are unsure of the texture requirement, contact your manager before serving. Errors in texture can cause choking and aspiration.

---

## Using Equipment Safely

- **Blenders** — must be cleaned thoroughly after use; food residue in a blender is a bacterial growth site
- **Microwaves** — wipe out after every use; built-up food is a hygiene and pest risk
- **Oven gloves** — check for heat damage; worn oven gloves cause burns
- **Kitchen knives** — always cut away from the body; use a stable chopping board; never leave knives in soapy water (cannot be seen, causes cuts)
- **Hobs and ovens** — if a client's appliance appears unsafe (gas smell, damaged wiring), do not use it; report to your manager immediately

---

## Reporting Unsafe Kitchen Conditions

You may encounter kitchens that present food safety or safety risks:
- No refrigeration or a broken fridge
- Visible pest activity (mouse droppings, cockroach evidence)
- Structural damage (mould, damp, broken fixtures)
- Hoarding that prevents safe food preparation
- A client storing unsafe or expired food

None of these situations are for you to manage alone. Document what you observe and report to your manager at the end of the visit — or immediately if there is an urgent risk.`,

    workbook: `## Learner Workbook — Safe Cooking & Reheating in a Client's Home

**Learning outcome:** You can apply correct cooking and reheating temperatures, identify risks specific to poultry, eggs, and rice, and know when to report unsafe kitchen conditions.

---

### Activity 1 — Temperature check

Fill in the blanks:

1. Food must reach ___°C at its thickest point to be safe.
2. When reheating in a microwave, you should stir the food and allow a standing time of ___ minutes before checking the temperature.
3. Rice should be cooled and refrigerated within ___ hour(s) of cooking.
4. Food should be reheated a maximum of ___ time(s).

---

### Activity 2 — Egg safety

Mrs G is 84, has type 2 diabetes, and has a weakened immune system. She asks for a lightly poached egg with a runny yolk. What do you do? Explain your reasoning:

*Your answer:*

---

### Activity 3 — Unsafe kitchen report

You arrive at a client's home and notice mouse droppings near the toaster, and there is a strong smell of gas from the hob. What are your immediate actions and what do you report?

*Immediate actions:*

*What you report and to whom:*`,

    lessonQuestions: [
      {
        question: "What internal temperature must food reach at its thickest point to be considered safely cooked?",
        options: ["63°C", "70°C", "75°C", "82°C"],
        correctIndex: 2,
        explanation: "75°C at the thickest point for at least 2 minutes kills the vast majority of food poisoning bacteria. Using a food probe thermometer is the only reliable way to confirm this — visual checks alone are not sufficient.",
      },
      {
        question: "You have reheated a ready meal for a client in the microwave. The outside is hot but the centre feels cool. What should you do?",
        options: ["Serve it — the outside temperature is what matters", "Stir it, return it to the microwave, heat further, and check the centre reaches 75°C", "Allow it to stand for 5 minutes and then serve", "Add boiling water to bring the temperature up"],
        correctIndex: 1,
        explanation: "Microwaves create hot and cold spots. Food must be stirred during and after reheating, allowed a 2-minute standing time, and the centre must reach 75°C before serving. Cold spots allow bacteria to survive.",
      },
      {
        question: "A client with a pureed (IDDSI Level 4) texture prescription is hungry and you only have minced food available. What is the correct action?",
        options: ["Serve the minced food — it is the closest available option", "Blend the minced food yourself without seeking advice", "Do not serve it; contact your manager before giving anything that does not match the texture prescription", "Mash it further with a fork and assess visually"],
        correctIndex: 2,
        explanation: "Texture prescriptions are clinical decisions based on swallowing assessments. Serving the wrong texture can cause choking or silent aspiration. Always contact your manager — never guess.",
      },
    ],
  },

  "Cleaning & Kitchen Hygiene": {
    content: `## Cleaning & Kitchen Hygiene

A clean kitchen is not just tidy — it is a controlled environment where bacteria cannot find a surface to colonise, a food source to grow in, or a route to spread. In a client's home, maintaining kitchen hygiene is part of the care role and a food safety legal requirement.

**Legal basis:** Food Hygiene (England) Regulations 2006, Regulation 852/2004 Annex II — Requirements for Food Premises. **CQC Regulation 12** — Safe Care and Treatment.

---

## Cleaning vs Disinfection vs Sanitising

These terms have distinct meanings:

| Term | What It Does | What It Does Not Do |
|---|---|---|
| **Cleaning** | Removes dirt, grease, and food debris physically | Does not kill bacteria |
| **Disinfection** | Kills bacteria and most other microorganisms | Does not remove visible dirt |
| **Sanitising** | Combines cleaning and disinfection in one step | Requires contact time to be effective |

**The critical rule:** You must clean before you disinfect. Organic matter (food residue, grease) inactivates disinfectants, rendering them ineffective. Clean first — then disinfect.

---

## Products Used in a Client's Kitchen

Many clients will have standard domestic cleaning products. As a care worker you should:
- Use the products already available in the home (unless the care plan specifies otherwise)
- Never mix cleaning chemicals — mixing bleach with other products can release toxic gases
- Ensure products are stored safely, away from food
- Check that products are within their use-by date and have not been diluted incorrectly
- Follow the product's contact time (the time the product must remain wet on the surface to kill bacteria)

**Commonly used products:**
- **Antibacterial spray** — use for general worktop sanitising before food preparation
- **Bleach-based spray** — required for norovirus decontamination and for heavily soiled areas
- **Washing up liquid** — for cleaning dishes, utensils, and equipment; always rinse thoroughly

---

## Cleaning Sequence in the Kitchen

Work from **clean to dirty** and from **high to low** (surfaces first, floors last):

1. Remove all food debris from surfaces
2. Wash with warm soapy water (cleaning step)
3. Rinse to remove detergent residue
4. Apply disinfectant or sanitiser and allow the required contact time
5. Leave to air dry or dry with a clean paper towel (never a tea towel — these harbour bacteria)

---

## Equipment Hygiene

### Chopping Boards
- Wash with hot soapy water after each use
- Disinfect with antibacterial spray and rinse
- Replace when heavily scored — bacteria hide in knife cuts and cannot be removed
- If colour-coded boards are available, use them consistently

### Dishcloths and Tea Towels
Cloths are the most contaminated item in a domestic kitchen:
- Never use the same cloth to clean raw meat surfaces and then food preparation surfaces
- Rinse cloths in hot water and ring out after use; replace frequently
- Tea towels must not be used to dry dishes used for ready-to-eat food — use paper towels or air dry
- Report visibly dirty, soiled, or mouldy cloths to your manager; raise in the next review

### Sponges and Scourers
- Sponges harbour more bacteria than almost any other kitchen item — they are warm, moist, and porous
- Replace or microwave (wet, 60 seconds) to reduce bacteria levels if the client only has a sponge
- Disposable cloths are preferred

---

## Waste Management

In a client's home, food waste should be:
- Placed in the kitchen bin, which should be lined and lidded
- Not allowed to overflow (overflow bins attract pests)
- Kitchen bins emptied into the outdoor bin when full
- Bins cleaned regularly — a dirty bin is a pest attractant and bacterial reservoir

If a client's home has a pest problem (evidence of mice, cockroaches, or other pests):
- Do not attempt to manage it yourself
- Report to your manager who will arrange appropriate action
- Document your observation in the care records

---

## Washing Up Safely

- Wash in **hot** soapy water (as hot as is safe to handle)
- Wash cleanest items first (glasses and cups before plates, plates before pots, heavily soiled items last)
- Rinse thoroughly to remove detergent residue
- Allow to air dry if possible; if drying by hand, use a clean paper towel, not a fabric tea towel
- Dishwashers operate at temperatures that kill bacteria effectively — if a client has one in working order, use it

---

## The Kitchen as a Hazard Area

Beyond food hygiene, kitchens contain significant hazards for vulnerable clients:
- **Burns and scalds** — from hob, oven, kettle; always supervise client involvement in cooking
- **Sharp objects** — ensure knives are stored safely after use
- **Falls** — wet floors, poor lighting, cluttered walkways
- **Fire** — never leave cooking unattended; ensure smoke detectors are working

Report any kitchen hazards you observe to your manager.`,

    workbook: `## Learner Workbook — Cleaning & Kitchen Hygiene

**Learning outcome:** You can describe the correct cleaning sequence, the difference between cleaning and disinfection, and how to manage equipment and waste hygiene in a client's home.

---

### Activity 1 — Cleaning vs disinfection

Explain in your own words why you must clean a surface before you disinfect it:

*Your answer:*

---

### Activity 2 — The cleaning sequence

Put these steps in the correct order (number 1–5):

___ Apply disinfectant and allow contact time
___ Remove food debris
___ Air dry or use a clean paper towel
___ Apply warm soapy water and clean
___ Rinse to remove detergent

---

### Activity 3 — Dishcloth hygiene scenario

During a visit you notice that the client's only dishcloth is grey, smells sour, and has been used to wipe both the raw meat packaging and then the dining table. What do you do?

*Immediate action:*

*What you communicate to the client (in a dignified way):*

*What you document and report:*`,

    lessonQuestions: [
      {
        question: "Why must you always clean a surface before applying a disinfectant?",
        options: ["Cleaning is a legal requirement; disinfection is optional", "Organic matter and grease inactivate disinfectants, making them ineffective", "Disinfectants are too expensive to use on dirty surfaces", "Cleaning is only needed if you can see visible dirt"],
        correctIndex: 1,
        explanation: "Organic matter — food residue, grease, and body fluids — chemically inactivates disinfectants. If you apply disinfectant to a dirty surface, the bacteria are protected by the organic layer and the disinfectant cannot reach them.",
      },
      {
        question: "When drying crockery and utensils after washing up, which is the safest method?",
        options: ["Use the same tea towel for the whole session", "Air dry — or use a clean paper towel", "Use the client's apron to dry quickly", "Share a cloth between one worker and the client"],
        correctIndex: 1,
        explanation: "Fabric tea towels harbour bacteria, especially when damp and reused. Air drying is best. A clean paper towel is the next safest option. Never use damp fabric cloths to dry items that will be used for food.",
      },
      {
        question: "You notice mouse droppings in a client's kitchen cupboard. What is the correct action?",
        options: ["Clean the droppings up yourself and lay traps from the supermarket", "Do not mention it to avoid distressing the client", "Report it to your manager, document it in the care records, and do not store food in the affected area", "Assume it is an old problem and continue preparing food as normal"],
        correctIndex: 2,
        explanation: "Pest activity is a significant food safety and health risk. It is not within a care worker's remit to manage a pest infestation. Report to your manager who can arrange professional pest control, and document your observation.",
      },
    ],
  },

  "Special Diets, Allergies & Cultural Considerations": {
    content: `## Special Diets, Allergies & Cultural Considerations

Providing food support that genuinely meets each client's needs means understanding far more than calories and temperatures. It means understanding who each person is — their health, their beliefs, their history, and their choices.

**CQC KLOE:** C1 — Caring with compassion; C2 — Respecting dignity; E1 — Effective assessment and care planning. **Regulation 14** — Nutritional and hydration needs. **Care Certificate Standard 8** — Fluids and Nutrition.

---

## The 14 Major Allergens

UK food law (Food Information for Consumers Regulation 2014) requires that the following 14 allergens are declared on all pre-packaged food and communicated in food businesses:

1. **Cereals containing gluten** (wheat, rye, barley, oats)
2. **Crustaceans** (prawns, crabs, lobster)
3. **Eggs**
4. **Fish**
5. **Peanuts**
6. **Soybeans**
7. **Milk** (including lactose)
8. **Nuts** (almonds, hazelnuts, walnuts, cashews, pecans, pistachios, macadamia)
9. **Celery and celeriac**
10. **Mustard**
11. **Sesame**
12. **Sulphur dioxide and sulphites** (in dried fruit, wine, some meats)
13. **Lupin** (some flour mixes, pasta)
14. **Molluscs** (mussels, oysters, squid)

---

## Allergies vs Intolerances

| | Food Allergy | Food Intolerance |
|---|---|---|
| **Immune response** | Yes — immune system reacts | No |
| **Onset** | Usually rapid (minutes to 2 hours) | Often delayed (hours) |
| **Severity** | Can be life-threatening (anaphylaxis) | Usually uncomfortable but not life-threatening |
| **Trigger amount** | Trace amounts can trigger a reaction | Usually requires a larger amount |

**Anaphylaxis** is a severe, rapid-onset allergic reaction affecting the whole body. Symptoms include:
- Swelling of the lips, face, throat, or tongue
- Difficulty breathing or swallowing
- Collapse and loss of consciousness
- Skin rash or hives

**Action if anaphylaxis is suspected:**
1. Call 999 immediately — this is a medical emergency
2. If the client has a prescribed auto-injector (EpiPen), use it as trained
3. Lay the client flat with legs elevated (unless they have breathing difficulty)
4. Stay with the client until emergency services arrive
5. Document and report the incident fully

---

## Allergen Management in a Client's Home

As a care worker, your responsibilities are:
- **Check the care plan** — every client's known allergies and intolerances must be documented; never assume
- **Read food labels** — always read ingredient lists even if you have used a product before (manufacturers change recipes)
- **Prevent cross-contact** — use separate equipment and surfaces; clean thoroughly between preparing allergen-containing and allergen-free food
- **Never assume "a little bit won't hurt"** — for people with true allergies, trace contamination can trigger anaphylaxis
- **Report any new reactions** — if a client develops a new reaction after eating, document it and report to your manager immediately

---

## Religious and Cultural Dietary Requirements

| Tradition | Key Dietary Requirements |
|---|---|
| **Islam (Halal)** | No pork or pork products; no alcohol; meat must be halal-slaughtered; check labels carefully for hidden pork derivatives (gelatin, lard) |
| **Judaism (Kosher)** | No pork or shellfish; meat and dairy not mixed in the same meal; must be kosher-certified; separate utensils for meat and dairy |
| **Hinduism** | Many are vegetarian or vegan; beef is forbidden; some avoid all meat, fish, and eggs |
| **Sikhism** | Many avoid beef and pork; some are vegetarian; langar food must be suitable for all |
| **Buddhism** | Many are vegetarian or vegan; some avoid all animal products |
| **Seventh-Day Adventist** | Many are vegetarian; clean and unclean foods as per Leviticus |
| **Jainism** | Strict vegetarianism; no root vegetables (potatoes, onions, garlic) |
| **Rastafarianism** | Many follow I-tal (natural food); often vegetarian; no alcohol, no processed food |

---

## Therapeutic & Medical Diets

These must be prescribed in the care plan and followed precisely:

| Diet | When Required | Your Role |
|---|---|---|
| **Low sodium** | Heart failure, hypertension, kidney disease | Read labels; avoid adding salt; avoid high-salt ready meals |
| **Low potassium** | Chronic kidney disease, dialysis | Avoid bananas, tomatoes, potatoes, oranges; follow the list in the care plan |
| **High fibre** | Constipation, diverticular disease | Ensure adequate fluid intake alongside fibre |
| **Fortified diet** | Malnutrition risk | Add prescribed fortifiers, cream, butter, or full-fat dairy as directed |
| **FODMAP** | IBS | Complex; follow dietitian instructions in the care plan |

---

## Person-Centred Food Choices

Even within clinical or religious constraints, clients have personal preferences that deserve respect:
- A client who is a lifelong vegetarian has the right to remain so — don't pressure them to eat meat "for protein"
- A client who doesn't like the taste of nutritional supplements has the right to say so — explore alternatives and report to the clinical team
- A client who wants to cook their own meals (with support) should be enabled to do so safely, not have that independence removed for convenience

Document food preferences in the care plan and advocate for the client's wishes during reviews.`,

    workbook: `## Learner Workbook — Special Diets, Allergies & Cultural Considerations

**Learning outcome:** You can identify the 14 major allergens, describe the difference between allergy and intolerance, respond correctly to an allergic reaction, and respect cultural and religious dietary requirements.

---

### Activity 1 — The 14 allergens

From memory, list as many of the 14 major allergens as you can:

1.          8.
2.          9.
3.          10.
4.          11.
5.          12.
6.          13.
7.          14.

---

### Activity 2 — Allergy or intolerance?

For each scenario, identify whether this is likely an allergy or intolerance and what you should do:

1. Mr K eats a prawn sandwich and within 10 minutes his lips are swelling and he is struggling to breathe.
   Allergy / Intolerance (circle one). Your immediate action:

2. Mrs J says she gets bloating and stomach cramps a few hours after eating wheat bread, but it passes by the next day.
   Allergy / Intolerance (circle one). Your action:

---

### Activity 3 — Cultural care planning

You have a new client, Mrs F, who is a practising Muslim. She needs support with food preparation. List three things you need to check or consider when planning her meals:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "A client tells you they have a nut allergy. You are preparing a meal from a packet sauce you have used before without incident. What should you do?",
        options: ["Proceed — you have used it before and know it is safe", "Check the ingredient list on the packaging before using it, even if you have used it before", "Remove any visible nuts from the sauce and serve", "Ask the client if they would like to take the risk"],
        correctIndex: 1,
        explanation: "Manufacturers change recipes without always updating the front of pack. The only safe practice is to read the ingredient list every single time for a client with a known allergy. Never assume a product is safe based on previous use.",
      },
      {
        question: "A client develops swelling around the mouth and difficulty breathing shortly after eating. What is your FIRST action?",
        options: ["Give them an antihistamine tablet and monitor", "Encourage them to drink water to soothe the throat", "Call 999 immediately — this is a suspected anaphylaxis", "Contact your manager to ask for advice before calling 999"],
        correctIndex: 2,
        explanation: "Swelling around the mouth and difficulty breathing are signs of anaphylaxis — a life-threatening emergency. Call 999 immediately. Do not delay by calling your manager first. If an EpiPen is prescribed, use it.",
      },
      {
        question: "A client who is Muslim asks you to prepare a meal. You find a tin of soup in the cupboard. What should you check before using it?",
        options: ["That it is within its use-by date", "That it does not contain pork, pork derivatives, or alcohol, and is halal-suitable", "That it does not contain nuts", "Nothing — tinned food is always acceptable"],
        correctIndex: 1,
        explanation: "Halal dietary requirements prohibit pork, pork derivatives (including gelatin and lard), and alcohol. These can be present in soups, sauces, and processed foods. Always check the ingredient list for a client who follows a halal diet.",
      },
    ],
  },

};

// ── Final quiz questions ────────────────────────────────────────────────────

const FINAL_QUIZ: QQ[] = [
  {
    questionText: "Which CQC Regulation specifically requires care providers to meet clients' nutritional and hydration needs?",
    options: ["Regulation 9", "Regulation 12", "Regulation 14", "Regulation 17"],
    correctAnswer: 2,
  },
  {
    questionText: "The temperature danger zone — in which bacteria multiply most rapidly — is:",
    options: ["0°C to 5°C", "5°C to 63°C", "8°C to 63°C", "20°C to 75°C"],
    correctAnswer: 2,
  },
  {
    questionText: "A care worker has diarrhoea and vomiting. They feel better the following morning. When may they return to food handling tasks?",
    options: ["As soon as symptoms resolve", "After a negative stool sample", "48 hours after their last episode of vomiting or diarrhoea", "After 24 hours symptom-free"],
    correctAnswer: 2,
  },
  {
    questionText: "You are preparing raw chicken and then need to make a salad for the same client. Which sequence is correct?",
    options: [
      "Rinse the board under the tap, then prepare the salad",
      "Wipe the board with a tea towel and change gloves",
      "Wash hands thoroughly and use a separate clean board and knife",
      "Prepare the salad first, then cook the chicken",
    ],
    correctAnswer: 2,
  },
  {
    questionText: "You find food in a client's fridge labelled with a use-by date of two days ago. It looks and smells fine. You should:",
    options: [
      "Use it — appearance and smell are reliable safety indicators",
      "Reheat it to 75°C to make it safe",
      "Dispose of it — use-by dates are safety dates regardless of appearance or smell",
      "Freeze it to extend its life",
    ],
    correctAnswer: 2,
  },
  {
    questionText: "A client has a known peanut allergy. You are about to use a sauce you have used at this property before without any problem. What should you do?",
    options: [
      "Use it — you have used it before and it was fine",
      "Remove any visible peanuts and proceed",
      "Read the full ingredient list before using it, every time",
      "Ask the client if they are willing to take the risk",
    ],
    correctAnswer: 2,
  },
  {
    questionText: "Cooked rice should be cooled and refrigerated within how long of cooking?",
    options: ["4 hours", "2 hours", "1 hour", "30 minutes"],
    correctAnswer: 2,
  },
  {
    questionText: "You arrive at a client's home and notice their fridge appears too warm. The client has cooked chicken stored in it from yesterday. What is the correct action?",
    options: [
      "Reheat the chicken thoroughly to 75°C and serve it",
      "Do not use the chicken; report the fridge fault to your manager immediately",
      "Move the chicken to the freezer and defrost it later",
      "Smell and inspect the chicken — if it seems fine, serve it cold"],
    correctAnswer: 1,
  },
  {
    questionText: "A client develops swelling of the lips and difficulty breathing shortly after eating. What is your FIRST action?",
    options: [
      "Call your manager to ask for advice",
      "Give an antihistamine tablet and monitor",
      "Encourage the client to drink water",
      "Call 999 immediately — this is a suspected anaphylaxis",
    ],
    correctAnswer: 3,
  },
  {
    questionText: "Why must you always clean a surface before applying a disinfectant?",
    options: [
      "It is a legal requirement under COSHH",
      "Organic matter inactivates disinfectants, preventing them from working",
      "Disinfectants damage surfaces if applied to dirty areas",
      "Cleaning and disinfection are the same process",
    ],
    correctAnswer: 1,
  },
];

export const foodHygieneOriginalWorkbooks = Object.entries(RICH).map(([lessonTitle, lesson]) => ({
  courseTitle: COURSE_TITLE,
  lessonTitle,
  workbook: lesson.workbook,
}));

// ── Seed function ───────────────────────────────────────────────────────────

export async function seedFoodHygieneCourse(): Promise<void> {
  try {
    // Check if already seeded
    const existing = await db
      .select({ id: coursesTable.id })
      .from(coursesTable)
      .where(eq(coursesTable.title, COURSE_TITLE));

    if (existing.length > 0) {
      logger.info(`seed: "${COURSE_TITLE}" already seeded — skipping`);
      return;
    }

    // Create course
    const [course] = await db
      .insert(coursesTable)
      .values({
        title: COURSE_TITLE,
        description:
          "Level 2 food hygiene training tailored to homecare. Covers food safety law, CQC requirements, understanding clients' dietary and health needs, bacteria and high-risk foods, personal hygiene, temperature control, safe cooking and reheating, kitchen cleaning, and special diets and allergies.",
        category: "Health & Safety",
        status: "published",
        durationMinutes: 120,
        thumbnailUrl: null,
        clientId: null,
      })
      .returning();

    // Create lessons with rich content
    for (const lessonDef of LESSONS) {
      const rich = RICH[lessonDef.title];
      await db.insert(lessonsTable).values({
        courseId: course.id,
        title: lessonDef.title,
        orderIndex: lessonDef.orderIndex,
        durationMinutes: lessonDef.durationMinutes,
        contentType: lessonDef.contentType,
        content: rich?.content ?? "",
        workbook: rich?.workbook ?? "",
        lessonQuestions: rich?.lessonQuestions ?? [],
      });
    }

    // Create final quiz
    await db.insert(quizzesTable).values({
      courseId: course.id,
      passingScore: 70,
      questions: FINAL_QUIZ,
    });

    logger.info(`seed: "${COURSE_TITLE}" complete`);
  } catch (err) {
    logger.error({ err }, `seed: "${COURSE_TITLE}" failed`);
  }
}

import { db } from "@workspace/db";
import { lessonsTable, quizzesTable, coursesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";
import { bathingWorkbookChoices } from "./bathing-workbook-choices";
import { personalCareWorkbook } from "./personal-care-workbook-choices";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };
type QQ = { questionText: string; options: string[]; correctAnswer: number };

// ══ PERSONAL CARE & DAILY LIVING SUPPORT ═══════════════════════════════════

const PC_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Bathing, washing, grooming": {
    content: `## Bathing, Washing and Grooming

Bathing and grooming are deeply personal activities. How a care worker supports these tasks directly affects a service user's dignity, comfort, self-esteem, and health. Getting it right means planning carefully, communicating throughout, and always putting the person's wishes first.

**CQC KLOE:** C1 (Caring — treating people with kindness, respect and compassion), C2 (Respecting and promoting people's dignity). **Care Certificate Standard 7** — Privacy and Dignity.

## Preparing the Environment

Before any personal care task:
- **Check the care plan** — note preferred temperature, routine, products, and any clinical needs (e.g. pressure areas, skin conditions, catheters)
- **Gather equipment first** — towels, clothes, toiletries, clean pads/continence aids, so you never leave someone undressed and waiting
- **Warm the room** — cold bathrooms are a falls risk and deeply uncomfortable
- **Test the water temperature** — always test with your elbow (not your hand) before the person enters; aim for 37–38°C
- **Ensure privacy** — close the door, draw curtains; ask other staff to knock before entering

## Technique and Dignity

Work from clean to dirty areas (face and upper body before lower body and perineal area). Keep the person covered with towels or a bath robe except the area being washed — this retains warmth and preserves dignity.

**Communication throughout:**
- Explain each step before you do it: *"I'm going to wash your back now."*
- Ask for preferences: hair parted which way? Which aftershave/perfume?
- Watch for non-verbal cues of discomfort — facial expression, muscle tension, withdrawal
- Give choice at every stage: stand-up shower or strip wash? Morning or evening?

## Promoting Independence

Always offer the person the opportunity to do as much as they can themselves. Hand them a flannel to wash their own face. Let them choose their outfit. Even small acts of self-care support identity, autonomy, and psychological wellbeing.

A person with limited mobility may still be able to wash their own face or brush their hair if you position equipment within reach. Document what the person did themselves — this supports the care plan review.

## Skin Observation

Bathing is the ideal time to observe skin condition. Look for:
- **Redness or pressure damage** — note category and location; report immediately
- **Rashes, bruising, or breaks in skin** — could indicate infection, a fall, or safeguarding concern
- **Oedema (swelling)** — especially legs and ankles
- **Fungal infections** — particularly in skin folds, under breasts, between toes

Document any new or changed findings in the care records and report verbally to the supervisor.

## Grooming and Personal Identity

Hair care, shaving, nail care, and make-up are not cosmetic extras — they are central to a person's identity and sense of self. Follow the care plan and the person's instructions. Some people want nails cut short; others keep them long. Some men shave daily; others prefer a beard. Cultural and religious practices must be respected (e.g. uncut hair in Sikhism, certain hair products for different hair textures).

Never cut fingernails without care-plan authority and never cut toenails (this requires a qualified practitioner or podiatrist referral).

## Common Mistakes to Avoid

- Rushing — never hurry personal care to suit the rota
- Using water that is too hot or too cold without testing
- Exposing the person unnecessarily
- Ignoring their preferences in favour of your routine
- Missing skin observations and failing to document them`,

    workbook: bathingWorkbookChoices,

    lessonQuestions: [
      {
        question: "Before drawing a bath, what is the correct way to test the water temperature?",
        options: ["Dip your fingers in briefly", "Ask the service user to test it themselves", "Use your elbow and aim for 37–38°C", "Trust the thermostat setting on the boiler"],
        correctIndex: 2,
        explanation: "Elbow testing is the standard method because the elbow is more sensitive to heat than the fingers. The target is 37–38°C — hot enough for comfort but not scalding.",
      },
      {
        question: "A service user refuses their bath today even though it is scheduled. What is the correct response?",
        options: ["Proceed anyway as it is in the care plan", "Respect their choice, offer an alternative (e.g. strip wash), and document the refusal", "Call the manager before doing anything", "Skip personal care entirely and note it was not needed"],
        correctIndex: 1,
        explanation: "Consent must be gained at each visit. Refusing today does not mean refusing forever. Offer an alternative, document the refusal and your response, and notify the office if it is a pattern.",
      },
      {
        question: "During bathing you notice a new bruise on a service user's upper arm. What should you do?",
        options: ["Assume it is from a bump and say nothing", "Document the location and appearance and report to your manager", "Ask the service user how they got it and leave it at that", "Wait and see if it fades before reporting"],
        correctIndex: 1,
        explanation: "Any unexplained bruising must be documented accurately (site, size, colour, shape) and reported promptly. It may indicate a fall, medication side effect, or a safeguarding concern.",
      },
    ],
  },

  "Oral care": {
    content: `## Oral Care

Good oral health is directly linked to overall health. Poor oral hygiene causes pain, infection, difficulty eating, and contributes to aspiration pneumonia — one of the leading causes of death in older people. As a care worker you play a critical role in supporting oral health.

**CQC KLOE:** S2 (Safe care and treatment). **Care Certificate Standard 14** — Medication and Health Monitoring (links to nutrition).

## Why Oral Health Matters

- **Aspiration pneumonia**: oral bacteria aspirated into the lungs is a leading cause of serious illness and death in older adults
- **Pain**: dental decay and gum disease cause significant pain that the person may not be able to communicate clearly
- **Nutrition**: tooth pain and ill-fitting dentures make eating difficult, leading to malnutrition
- **Wellbeing**: clean teeth, fresh breath, and a healthy mouth directly affect self-esteem and social engagement

## Daily Oral Care Routine

**Twice daily** is the minimum. After breakfast and before bed is ideal.

1. Help the person to an upright position — sitting is safer than lying to prevent aspiration
2. Use a **small-headed, soft-bristled toothbrush** — hard bristles and large heads cause trauma
3. Apply a **pea-sized amount of fluoride toothpaste** (≥1,000ppm fluoride for adults)
4. Brush all surfaces — outer, inner, and chewing surfaces — for at least **two minutes**
5. Encourage spitting, not swallowing, and rinse with water
6. Do **not** rinse with water after brushing if a fluoride mouthwash has been used
7. Clean the tongue gently to remove bacteria

## Denture Care

- Remove dentures after meals and before sleep
- Clean with a **denture brush and denture cleaner** — not toothpaste (abrasive)
- Soak overnight in water or denture-cleaning solution
- Label denture pots with the person's name
- Check that dentures fit — loose dentures increase choking risk and cause ulcers
- Refer to the GP or dentist if dentures are ill-fitting

## Recognising Problems

Report any of the following to your manager or the GP/dentist:
- Broken or missing teeth
- Red, swollen, or bleeding gums
- Mouth ulcers lasting more than two weeks
- White patches in the mouth (possible oral thrush or leukoplakia)
- Signs of pain during eating — grimacing, refusing food, turning away
- Dry mouth (xerostomia) — common in people on multiple medications

## People Who May Need Additional Support

- **People with dementia** may resist oral care — use distraction, mirrors, or a small flavoured mouthwash; never force
- **People with stroke** may have one-sided weakness — position the toothbrush on the stronger side first
- **People at end of life** — comfort mouth care (moistened foam swabs) even when someone can no longer swallow
- **People using oxygen** — dry mouth is common; use water-based moisturisers

## Documentation

Record oral care in the daily notes. If the person refused, document what you offered and their response. Note any oral health concerns observed and who you reported to.`,

    workbook: `## Learner Workbook — Oral Care

**Learning outcome:** You can carry out or support effective oral care routines and recognise signs that require referral.

---

### Activity 1 — Fill in the blanks

Complete the following sentences using the words provided:
*(words: aspiration, fluoride, two minutes, denture cleaner, soft-bristled, overnight)*

1. Oral bacteria inhaled into the lungs can cause __________ pneumonia.
2. Use a small-headed, __________ toothbrush.
3. Brushing should last at least __________.
4. Toothpaste should contain __________.
5. Dentures should be cleaned with a denture brush and __________, not toothpaste.
6. Dentures should be soaked __________ in water or solution.

---

### Activity 2 — Scenario

Mr A has dementia and refuses to open his mouth when you try to clean his teeth. He becomes agitated when you persist. List three strategies you could use:

1.
2.
3.

---

### Activity 3 — What would you report?

For each observation, decide if you would report it and to whom:

| Observation | Report? (Y/N) | To whom? |
|---|---|---|
| Gums bleeding slightly during brushing | | |
| White patches on the inside of the cheek for 3 weeks | | |
| Dentures are loose and slipping at mealtimes | | |
| Service user spits out toothpaste | | |`,

    lessonQuestions: [
      {
        question: "Which toothpaste should be used for an adult service user?",
        options: ["Any toothpaste available in the home", "A fluoride toothpaste containing at least 1,000ppm fluoride", "Denture cream", "Whitening toothpaste for a brighter smile"],
        correctIndex: 1,
        explanation: "Fluoride toothpaste (minimum 1,000ppm) is the standard recommendation for adults. It protects against decay. Whitening toothpastes may be abrasive; denture cream is not suitable for natural teeth.",
      },
      {
        question: "How should dentures be cleaned?",
        options: ["With regular fluoride toothpaste and a toothbrush", "With a denture brush and denture cleaner, then soaked overnight", "Rinsed with mouthwash only", "With boiling water to sterilise them"],
        correctIndex: 1,
        explanation: "Fluoride toothpaste is abrasive and damages the denture surface. Denture cleaner and a dedicated brush, followed by overnight soaking, is the correct approach.",
      },
      {
        question: "A service user has had a mouth ulcer for three weeks. What should you do?",
        options: ["Apply Bonjela and monitor for another week", "Note it as normal and continue as usual", "Document it and report to your manager so a GP or dentist can assess it", "Advise the service user to eat more fruit"],
        correctIndex: 2,
        explanation: "Mouth ulcers lasting more than two weeks should be assessed by a healthcare professional as they can occasionally indicate serious conditions such as oral cancer.",
      },
    ],
  },

  "Continence care": {
    content: `## Continence Care

Incontinence affects millions of people in the UK and is one of the most common reasons for home care. Handled well, it need not impact a person's dignity or quality of life. Handled poorly, it causes skin damage, infection, social isolation, depression, and loss of self-worth.

**CQC KLOE:** C2 (Dignity and respect). **Care Certificate Standard 7** — Privacy and Dignity. **Regulation 10** — Dignity in Care.

## Types of Incontinence

| Type | Cause | Support approach |
|---|---|---|
| **Stress** | Leaks on coughing, sneezing, laughing | Pelvic floor exercises; appropriate pad |
| **Urge** | Sudden, overwhelming need to go | Bladder training; prompted voiding |
| **Overflow** | Bladder never fully empties | GP referral; check for constipation |
| **Functional** | Can't reach the toilet in time (mobility) | Environmental adaptations; commode |
| **Mixed** | Combination | Individualised plan |

## Person-Centred Continence Care

Always start with the **care plan** — it will specify the type of continence aid, the changing schedule, and any clinical notes.

**Communication:** Never use demeaning language — terms like "nappy", "wet yourself again", or sighing are deeply harmful. Use neutral, clinical language: "I'll just help you change your pad now."

**Offer choices:**
- Toilet, commode, or urinal?
- Which pad/product do they prefer?
- Do they want to do any steps themselves?

**Promote continence:** Where possible, support the person to use the toilet at regular intervals (a toileting programme) rather than defaulting to pads. Using pads when a person could toilet undermines independence and increases skin damage risk.

## Changing Continence Aids Safely

1. Gather all supplies before you start
2. Ensure privacy — closed doors, curtains drawn
3. Put on gloves and apron
4. Help the person to a safe position (lying or standing as per the care plan)
5. Remove the used pad, fold it inward (soiled side in), and place in a clinical waste bag — **never in the household bin if it contains faeces or blood**
6. Clean the skin with **warm water and pH-neutral wipes** — always wipe front to back for women
7. Apply a **barrier cream** if prescribed — do not apply routinely unless care-planned
8. Apply the new pad according to the manufacturer's instructions and the care plan
9. Remove gloves, apron, wash hands
10. Document the change, including any skin observations

## Skin Observations

Incontinence-associated dermatitis (IAD) is painful skin damage caused by prolonged contact with urine and faeces. Signs include:
- Redness and inflammation
- Skin breakdown or erosion
- Maceration (soggy, white skin)

IAD looks similar to pressure ulcers but occurs across a surface area, not at a bony prominence. Report any skin changes to your manager.

## Catheter Awareness

Some service users have urinary catheters. As a care worker you do not insert or remove catheters, but you should:
- Check the drainage bag is not kinked or blocked
- Check urine colour — normal is pale yellow; dark, cloudy, or smelly urine may indicate infection
- Report leakage, pain, or bypassing to your manager
- Empty bags before they become full — document amount and appearance
- Keep the bag below the bladder level at all times

## Dignity in Documentation

Record continence care accurately. Include: time, product used, any skin changes, any refusals. Avoid embarrassing or judgemental language in care notes.`,

    workbook: `## Learner Workbook — Continence Care

**Learning outcome:** You can support continence care with dignity, observe skin health, and recognise signs requiring escalation.

---

### Activity 1 — Ordering the steps

Put the following steps for changing a continence pad in the correct order (number 1–8):

- [ ] Apply new pad correctly
- [ ] Put on gloves and apron
- [ ] Dispose of soiled pad in clinical waste bag
- [ ] Gather all equipment before starting
- [ ] Clean skin with warm water/wipes, front to back
- [ ] Ensure privacy — close doors/curtains
- [ ] Remove gloves and wash hands
- [ ] Document the change and any observations

---

### Activity 2 — Language check

Rewrite each statement using appropriate, dignified language:

1. "You've wet yourself again, let's get you sorted."
   → 

2. "I need to change your nappy."
   →

3. "Stop fidgeting, I'm trying to put your pad on."
   →

---

### Activity 3 — Catheter awareness

List three things you should check or report when supporting a service user with a urinary catheter:

1.
2.
3.`,

    lessonQuestions: [
      {
        question: "When cleaning a female service user after a continence pad change, which direction should you wipe?",
        options: ["Back to front", "In circular motions", "Front to back", "Direction does not matter if you use clean wipes"],
        correctIndex: 2,
        explanation: "Always wipe front to back for women to prevent faecal bacteria from entering the urethra, which can cause urinary tract infections (UTIs).",
      },
      {
        question: "A catheter drainage bag is nearly full. What should you do?",
        options: ["Wait until the next scheduled visit", "Empty it, document the amount and colour of urine, and ensure the bag remains below bladder level", "Remove the bag and replace it yourself", "Turn the bag so it hangs higher"],
        correctIndex: 1,
        explanation: "Full drainage bags can cause backflow and increase infection risk. Empty, document, and maintain correct positioning. Never remove or reinsert a catheter — this requires a qualified nurse.",
      },
      {
        question: "You notice redness and skin breakdown around a service user's perineal area. This is most likely to be:",
        options: ["A pressure ulcer requiring an emergency referral", "Incontinence-associated dermatitis (IAD) — report to your manager and document accurately", "Normal ageing skin that does not need reporting", "A fungal infection that can be treated with barrier cream"],
        correctIndex: 1,
        explanation: "IAD is common in people with incontinence and must be documented and reported. It differs from pressure ulcers in distribution. A manager or nurse should review and advise on appropriate treatment.",
      },
    ],
  },

  "Dressing and undressing": {
    content: `## Dressing and Undressing

Choosing and wearing clothes is a deeply personal expression of identity. Helping someone to dress or undress must be done with skill, patience, and respect for who they are — not just as an efficient task on the rota.

**CQC KLOE:** C1, C2. **Care Certificate Standard 7** — Privacy and Dignity.

## Principles

**Choice:** Always offer a choice of what to wear. Lay out two or three options if the person struggles to choose. Even if they have dementia or limited communication, show them items and observe their response.

**Independence:** Encourage the person to do as much as they can — fasten buttons, pull up a zip, choose accessories. Never take over a task the person can manage, even if it takes longer.

**Comfort:** Check for seams, labels, or tight waistbands that cause pressure or discomfort, especially for people with fragile skin or oedema.

**Timing:** Follow the person's preferred routine. Some want to dress immediately after personal care; others rest first. The rota must adapt to the person, not the other way around.

## Safe Dressing Technique

### Limb considerations

- **Affected limb first, off last**: when someone has a weaker arm or leg (e.g. after stroke), dress the affected side first and undress it last — this reduces joint strain and discomfort
- Support the limb throughout — do not pull on hands or feet
- For people with painful joints (arthritis) — move slowly, communicate before each movement, stop if they express pain

### Sequence

1. Help the person into a safe position — sitting on the edge of the bed or on a chair
2. Gather all clothing before starting to avoid leaving them half-dressed
3. Underwear before outer clothing
4. Footwear last — ensure socks are smooth (no wrinkles) to prevent pressure points
5. Check the finished result — clothing straight, not twisted under the person

## Compression Hosiery

Some service users wear compression stockings prescribed for venous insufficiency. These require specific technique:
- Ensure legs are dry and skin is intact before applying
- Use a stocking applicator if supplied
- Do not fold or roll the top down — this creates a tourniquet effect
- Report any new redness, broken skin, or swelling above or below the stocking

## Adaptive Clothing

Many people benefit from clothing designed for easier dressing: velcro fasteners, front-opening tops, elasticated waistbands. Mention options to the manager if a service user is struggling with standard clothing.

## Dignity Throughout

- Maintain privacy — closed doors, curtains drawn
- Never comment negatively about clothing choices
- Respect cultural and religious dress requirements (e.g. head covering, specific garments)
- If a person seems embarrassed or distressed during dressing, stop and reassure them

## Documentation

Note if the person dressed any part themselves (important for care plan reviews). Document any concerns — skin changes under clothing, unexplained bruising, signs of pain.`,

    workbook: `## Learner Workbook — Dressing and Undressing

---

### Activity 1 — Affected limb rule

Mrs S had a stroke six months ago and has weakness on her right side. You are helping her dress.

Answer the following:
- Which arm do you put through the sleeve first? ___
- Which arm do you remove last when undressing? ___
- Why does this rule exist? ___

---

### Activity 2 — Scenario

Mr P has arthritis in both hands and takes a long time to fasten buttons. He keeps trying but is struggling. He has not asked for help.

What would you do? Explain your reasoning with reference to independence and dignity:

---

### Activity 3 — Compression hosiery

List two things you must check before applying compression stockings, and one action that is never acceptable when applying them:

Before applying:
1.
2.

Never acceptable:`,

    lessonQuestions: [
      {
        question: "When helping someone with a weak right arm to get dressed, which arm goes into the sleeve first?",
        options: ["The stronger (left) arm, to maintain control", "The weaker (right) arm, to reduce joint strain and pain", "Either arm — it does not matter", "Ask the person to manage their own arms"],
        correctIndex: 1,
        explanation: "The affected limb goes in first and comes out last. This reduces strain on a painful or restricted joint and is the standard safe practice for dressing assistance.",
      },
      {
        question: "A service user has been prescribed compression stockings. You notice the stocking top has rolled down and is cutting into the leg. What should you do?",
        options: ["Leave it as they are wearing them", "Smooth the stocking but do not roll it — report the fit problem to your manager", "Remove the stockings entirely and do not reapply", "Add a bandage over the rolled section"],
        correctIndex: 1,
        explanation: "A rolled or folded stocking top acts like a tourniquet and can cause serious circulatory damage. Smooth it carefully and report that the stocking may not fit correctly so a nurse can review.",
      },
      {
        question: "A service user always wants to wear the same dress every day and her family think she should wear something else. Whose preference should guide you?",
        options: ["The family's, as they know what is best", "The service user's, as it is their choice", "Split the decision — alternate days", "Refer it to the manager to decide"],
        correctIndex: 1,
        explanation: "The service user has the right to make choices about their own clothing. Unless there is a capacity concern requiring a best-interest decision, their preference always takes precedence over the family's wishes.",
      },
    ],
  },

  "Supporting sexuality, dignity and privacy": {
    content: `## Supporting Sexuality, Dignity and Privacy

Sexuality is part of human identity at every age and in every circumstance. People receiving care have the same rights to intimate relationships, sexual expression, and privacy as anyone else. This is a subject care workers often find difficult — but getting it right is central to person-centred care.

**CQC KLOE:** C2 (Dignity and respect). **Human Rights Act 1998** — Article 8 (right to private and family life). **Care Certificate Standard 7**.

## What Do We Mean by Sexuality?

Sexuality encompasses:
- Sexual orientation and identity
- Intimate relationships (including with a partner who visits)
- Personal grooming and presentation choices
- Feeling attractive and desirable
- The right to privacy

None of these are diminished by age, disability, dementia, or the need for care.

## Your Professional Role

You are not expected to provide sexual services — that is outside any care role. You are expected to:
- **Respect privacy** — always knock and wait before entering any room
- **Support intimate relationships** — if a service user's partner visits, ensure they have private time together if the person wishes
- **Not assume** heterosexuality — use inclusive language; do not make assumptions about relationships
- **Maintain boundaries** — if a service user makes an unwanted advance, respond calmly and professionally: *"That's not appropriate between us, but I'm here to support you in other ways."* Report to your manager
- **Support grooming choices** that relate to gender identity or sexual identity without judgement

## People with Dementia

People with dementia retain sexuality and may express it in ways that others find challenging — touching their own genitals, making sexual comments, or attempting intimate contact with staff or other residents.

This is not a deliberate choice — it is a symptom of the condition. Your response should be calm, non-judgemental, and distraction-based. Document these incidents and discuss with your manager to develop a consistent response.

## Privacy in Practical Care

Privacy is non-negotiable during all personal care:
- **Always knock** before entering — even if the door is unlocked
- Close and if possible lock the bathroom or bedroom door during personal care
- **Never expose more of the person's body than necessary**
- If staff need to call you during personal care, respond when you have ensured the person is covered and safe
- Personal care conversations should not be repeated to others (including family) without the person's consent

## LGBTQ+ Inclusive Care

Some service users may be LGBTQ+ and may have experienced discrimination. Create a safe and welcoming environment:
- Use the person's preferred name and pronouns
- Do not make assumptions about family relationships
- Be aware that some older LGBTQ+ people may have hidden their identity all their lives and may feel unsafe disclosing it

## Documentation and Safeguarding

If a service user discloses concerns about unwanted contact or sexual abuse, treat it as a **safeguarding concern** — record the exact words used, report to your manager immediately, and do not promise confidentiality.`,

    workbook: `## Learner Workbook — Supporting Sexuality, Dignity and Privacy

---

### Activity 1 — True or false

| Statement | T/F |
|---|---|
| Older people in care no longer have sexual feelings or needs | |
| You should always knock before entering a service user's room | |
| If a service user makes an unwanted advance, you should be embarrassed and leave immediately | |
| You must use a service user's preferred pronouns | |
| Privacy during personal care is a legal right | |

---

### Activity 2 — Response practice

Write a calm, professional response to each scenario:

1. A male service user with dementia touches your arm in a way that feels inappropriate:

2. A service user's same-sex partner asks if they can have some private time together:

3. A service user tells you they identify as transgender and asks you to use a different name:

---

### Reflection

Reflect on how you would want to be treated in these situations if you were a service user. What does dignity mean to you personally?`,

    lessonQuestions: [
      {
        question: "A person with dementia makes a sexual comment to you during personal care. What is the most appropriate response?",
        options: ["Scold them firmly so they understand it is wrong", "Respond calmly and without judgement, redirect to the care task, and report to your manager", "Refuse to continue the care task and leave", "Laugh it off and ignore it completely"],
        correctIndex: 1,
        explanation: "Sexual disinhibition is a known symptom of dementia, not a deliberate act. A calm, non-judgemental response that de-escalates and redirects is correct. Reporting ensures the team has a consistent approach.",
      },
      {
        question: "A service user's partner is visiting and the service user would like some private time. What should you do?",
        options: ["Stay in the room to supervise for safety", "Check the care plan for any guidance, ensure the person is safe, provide privacy, and knock before re-entering", "Ask the partner to leave as it is your visit time", "Call your manager for permission"],
        correctIndex: 1,
        explanation: "Service users have a right to private time with partners. Unless the care plan identifies a specific risk, you should support this and ensure privacy. Return at an agreed time.",
      },
      {
        question: "You are helping a service user with a bath. Another staff member opens the door without knocking. What does this represent?",
        options: ["A minor inconvenience with no real impact", "A breach of dignity and privacy that should be raised with the manager", "Normal practice if staff are busy", "Acceptable as long as it does not happen again"],
        correctIndex: 1,
        explanation: "Privacy during personal care is a fundamental right. Unannounced entry during intimate care breaches dignity. This should be addressed through supervision or team briefing.",
      },
    ],
  },

  "Supporting people with cultural or religious personal-care needs": {
    content: `## Supporting People with Cultural or Religious Personal-Care Needs

The UK's home care workforce supports people from an enormous range of cultural, religious, and ethnic backgrounds. Understanding and respecting these needs is not optional — it is a legal duty and a core part of person-centred care.

**Legal framework:** Equality Act 2010 (protected characteristics include religion, belief, race, and sex). **Care Act 2014** — wellbeing includes cultural and spiritual needs. **CQC KLOE:** C2, R1.

## Why This Matters

Cultural and religious identity is central to a person's sense of self. Ignoring it causes distress, damages trust, and is discriminatory. Examples of failure include:
- Serving food that breaks a religious dietary law
- Cutting hair that has spiritual significance
- Using products that contain animal derivatives prohibited in the person's religion
- Scheduling care during a prayer time without discussion

## Common Areas to Be Aware Of

### Hair and grooming

- **Sikh service users**: uncut hair (kesh) is a religious observance for baptised Sikhs. Never cut or trim without explicit consent; treat the hair with great care; use a kanga (comb) that the person provides
- **Muslim service users**: some may prefer same-sex care workers for personal care — check the care plan and respect this preference
- **Afro-textured hair**: requires specific products and techniques; ask the person what they use and follow their instructions
- **Orthodox Jewish women**: may wear a sheitel (wig); handle with respect

### Bathing and washing

- **Muslims**: ritual washing (wudu) before prayer five times a day — factor this into your visit schedule where possible; shower/running water is preferred over baths for some
- **Hindus**: some may prefer a shower to a bath; may not want to bathe on certain days
- **Jehovah's Witnesses**: no specific bathing restrictions but respect the person's individual beliefs

### Clothing and modesty

- Many Muslim, Orthodox Jewish, and Hindu women observe modesty requirements (covering hair, arms, legs). Always ensure full coverage and appropriate clothing is available
- Be aware that exposing the body unnecessarily during personal care may be deeply distressing for some service users

### Nail care

- **Sikhs**: no restriction
- **Muslims**: some may have beliefs about the frequency of nail cutting (within 40 days)
- Follow the care plan and ask the person

### Prayer and religious practice

- Note prayer times and religious observances in the care plan
- Do not schedule personal care that interrupts prayer if it can be avoided
- Be respectful of religious items (rosary beads, prayer mats, statues, scripture) — do not move without asking

## How to Find Out What Someone Needs

The **care plan** should document cultural and religious needs. If it does not:
- Ask the person respectfully and openly: *"I want to support your preferences — can you tell me about any cultural or religious practices that are important for your personal care?"*
- Involve family members if the person consents
- Report any gaps in the care plan to your manager so it can be updated

## Professional Attitude

- Never express surprise, judgement, or reluctance about cultural or religious needs
- You do not need to share the person's beliefs to respect them fully
- If you feel you cannot provide a particular aspect of care due to genuine conflict with your own beliefs, speak to your manager privately — never refuse care to a service user without an agreed alternative in place`,

    workbook: `## Learner Workbook — Cultural and Religious Personal-Care Needs

---

### Activity 1 — Care planning

A new service user is a baptised Sikh man. List three things you would check in his care plan or ask him about before starting personal care:

1.
2.
3.

---

### Activity 2 — Scenario

Mrs F is a Muslim service user. She tells you she prefers a female care worker for personal care but today only a male worker is available. What steps should be taken?

Write your response, referencing the care plan, the person's rights, and your manager's role:

---

### Activity 3 — Reflection

Think of a service user whose cultural or religious needs differ from your own. Write two things you have done (or would do) to make sure their care is truly person-centred:

1.
2.`,

    lessonQuestions: [
      {
        question: "A baptised Sikh service user's hair has grown very long and is becoming tangled. Your manager suggests trimming it to make care easier. What should you do?",
        options: ["Trim it — hygiene must come first", "Discuss the care plan with your manager and clarify that uncut hair is a religious observance; explore alternatives like specialist combs or products", "Refuse and say nothing further", "Ask the family if it's ok"],
        correctIndex: 1,
        explanation: "Kesh (uncut hair) is a central religious observance for baptised Sikhs. Cutting it without explicit informed consent would be a serious rights violation. Raise this clearly with your manager and find an alternative approach.",
      },
      {
        question: "A service user tells you she prefers to bathe after her morning prayers, but your scheduled visit is during prayer time. What should you do?",
        options: ["Proceed with the care task — the rota cannot change", "Discuss with your manager to adjust the visit time or adapt the care plan to respect her preference", "Ask her to pray earlier", "Skip the visit and note it as a refusal"],
        correctIndex: 1,
        explanation: "Scheduling care around religious practice is a reasonable and legally-supported adjustment. Raise it with your manager to update the rota or care plan.",
      },
      {
        question: "Which legislation protects service users from discrimination based on their religion or cultural background?",
        options: ["The Mental Capacity Act 2005", "The Equality Act 2010", "The Health and Social Care Act 2008", "The Human Rights Act 1998 only"],
        correctIndex: 1,
        explanation: "The Equality Act 2010 identifies religion and belief as protected characteristics. Discrimination on these grounds is unlawful. The Human Rights Act also provides protection (Article 9 — freedom of religion), but the Equality Act is the primary legislation here.",
      },
    ],
  },
};

export const PC_QUIZ: QQ[] = [
  { questionText: "What temperature should bath water be for a safe, comfortable bath?", options: ["35°C", "37–38°C", "40–42°C", "Any comfortable temperature"], correctAnswer: 1 },
  { questionText: "How should you test bath water temperature?", options: ["Dip fingers in briefly", "Use a bath thermometer only", "Test with your elbow", "Ask the service user to test it"], correctAnswer: 2 },
  { questionText: "When helping a service user with a weak left arm to dress, which arm goes into the sleeve first?", options: ["Right (stronger) arm", "Left (weaker) arm", "Either — it doesn't matter", "Avoid dressing that arm"], correctAnswer: 1 },
  { questionText: "Which of the following is correct when changing a continence pad for a female service user?", options: ["Wipe back to front to be thorough", "Wipe front to back to prevent UTIs", "Use a circular motion", "Direction does not matter with disposable wipes"], correctAnswer: 1 },
  { questionText: "A service user refuses their bath today. What is the correct response?", options: ["Proceed anyway as it is care-planned", "Respect the refusal, offer an alternative, and document it", "Leave and return in an hour", "Call the manager before doing anything"], correctAnswer: 1 },
  { questionText: "During bathing you notice a non-blanching red area on a service user's heel. This is:", options: ["Normal redness from the shoe", "A sign of moisture-associated skin damage only", "A possible pressure ulcer that must be documented and reported immediately", "Nothing to worry about unless there is broken skin"], correctAnswer: 2 },
  { questionText: "A service user's compression stocking has rolled down and is cutting into the leg. You should:", options: ["Leave it in place as removing it will cause more damage", "Smooth it carefully and report the fit concern to your manager", "Roll it down further to release pressure", "Apply a bandage over it"], correctAnswer: 1 },
  { questionText: "Which is the correct minimum frequency for oral care?", options: ["Once a week", "Once a day", "Twice a day — after breakfast and before bed", "Only when the person requests it"], correctAnswer: 2 },
  { questionText: "A baptised Sikh male service user's hair is uncut for religious reasons. Your manager suggests trimming it. You should:", options: ["Trim it — hygiene overrides religious practice", "Refuse and say nothing further", "Raise this with your manager explaining kesh is a religious observance and explore alternatives", "Ask the family to decide"], correctAnswer: 2 },
  { questionText: "A service user with dementia makes a sexual comment during personal care. The correct response is:", options: ["Scold them firmly", "Respond calmly, redirect to the care task, and report to your manager", "Laugh it off and ignore it", "Refuse to continue and leave"], correctAnswer: 1 },
];

// ══ NUTRITION & HYDRATION ═══════════════════════════════════════════════════

const NH_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Safe eating and drinking": {
    content: `## Safe Eating and Drinking

Mealtimes are one of the most important moments in a care worker's visit. Poor mealtime support leads to malnutrition, dehydration, aspiration, and choking — all of which can be fatal. Getting it right means more than just placing food in front of someone.

**CQC KLOE:** S2, W1 (people's health and wellbeing). **Care Certificate Standard 8** — Fluids and Nutrition.

## Setting Up for a Safe Mealtime

**Positioning:** The person should sit upright (ideally at 90 degrees) or at the highest angle possible. Eating lying down dramatically increases the risk of aspiration. If someone is in bed, raise the head of the bed as high as the care plan allows.

**Environment:**
- Remove clutter from the table
- Ensure adequate lighting
- Minimise distractions (TV off if the person needs to concentrate on eating)
- Place the plate and cutlery where the person can reach comfortably

**Equipment:** Check the care plan for prescribed adaptive equipment — plate guards, non-slip mats, built-up handle cutlery, two-handed cups. Ensure these are available and used.

## Supporting People to Eat

- Wash the person's hands before the meal
- Check the meal matches the care plan — correct texture, any dietary requirements, temperature
- Sit at the same level as the person — not standing over them
- Offer a napkin or clothing protector without making it demeaning — *"Would you like to pop this on to keep your clothes clean?"*
- Offer each spoonful at a comfortable pace — **never rush**
- Alternate food and drink throughout the meal
- Offer the person time to chew and swallow before offering the next spoonful
- Watch for signs of difficulty — see below

## Recognising Swallowing Difficulties (Dysphagia)

Dysphagia is very common in older people, after stroke, in dementia, and in Parkinson's disease. Signs include:
- Coughing or choking during or after eating/drinking
- A wet, gurgly voice after eating
- Drooling
- Food or liquid escaping from the mouth
- Saying food is "sticking"
- Taking a very long time to finish a meal
- Avoiding certain textures

If you observe these signs, **stop the meal, ensure the person is upright, and report to your manager immediately.** A speech and language therapist (SALT) assessment may be needed.

## Hydration

Adults need approximately **1.5–2 litres of fluid per day**. People who are unwell, taking certain medications, or in hot weather need more.

Offer fluids throughout your visit — not just at mealtimes. Ask about preferences — tea, juice, squash, water. Keep a cup within reach.

Signs of dehydration: dark urine, dry mouth, headache, confusion, constipation, dizziness.

## Documentation

Record what the person ate and drank at each visit — type of food, estimated percentage consumed, fluid intake. Flag any significant reduction to your manager.`,

    workbook: `## Learner Workbook — Safe Eating and Drinking

---

### Activity 1 — Positioning check

Draw a simple stick figure showing the correct sitting position for eating. Label:
- The recommended angle of the body
- Head position
- Arm position

*(Or describe it in words if drawing is not possible)*

---

### Activity 2 — Swallowing difficulty signs

List five signs that might indicate dysphagia during a mealtime:

1.
2.
3.
4.
5.

If you observe these signs, what two immediate actions should you take?

1.
2.

---

### Activity 3 — Documentation

Write a care note entry for a mealtime where the service user ate approximately half their meal, drank one cup of tea, and coughed twice during the meal:`,

    lessonQuestions: [
      {
        question: "What angle should a service user be positioned at for eating?",
        options: ["30 degrees (semi-reclined)", "45 degrees (angled back)", "90 degrees (upright) or as near to it as possible", "Lying flat is acceptable if the person is tired"],
        correctIndex: 2,
        explanation: "Upright sitting at 90 degrees minimises aspiration risk. Even a small recline increases the chance of food or drink entering the airway rather than the oesophagus.",
      },
      {
        question: "You notice a service user coughing repeatedly during lunch and their voice sounds wet and gurgling. You should:",
        options: ["Encourage them to drink water to clear it", "Continue the meal slowly", "Stop the meal, ensure they are upright, and report to your manager immediately", "Tap them on the back"],
        correctIndex: 2,
        explanation: "These are signs of dysphagia (swallowing difficulty). Continuing could lead to aspiration. Stop, position safely, and escalate for SALT assessment.",
      },
      {
        question: "How much fluid should an adult aim to drink per day?",
        options: ["0.5–1 litre", "1.5–2 litres", "3–4 litres", "Only when thirsty"],
        correctIndex: 1,
        explanation: "1.5–2 litres per day is the standard recommendation for adults. This varies with health conditions, medication, and weather. Offering fluids regularly throughout the visit is part of the care role.",
      },
    ],
  },

  "Choking awareness": {
    content: `## Choking Awareness

Choking is a life-threatening emergency. In home care, care workers are often the only person present. You must be able to recognise choking immediately and act confidently.

**Legal basis:** Regulation 12 — Safe Care and Treatment. **Care Certificate Standard 12** — Basic Life Support.

## What Is Choking?

Choking occurs when the airway is partially or fully blocked by a foreign object — usually food. It is more common in:
- Older adults (slower swallowing reflex)
- People with dysphagia
- People with Parkinson's, dementia, or stroke
- People who eat too quickly or are distracted

## Recognising Choking

| Mild obstruction | Severe obstruction |
|---|---|
| Coughing forcefully | Cannot cough effectively |
| Can speak | Cannot speak or breathe |
| Distressed but conscious | Clutching throat, blue lips, losing consciousness |

**If mild:** Encourage the person to keep coughing. Do not slap their back — it may dislodge the object further down. Stay with them.

**If severe:** Act immediately.

## Responding to Severe Choking in a Conscious Adult

1. **Call 999** — or ask someone else to call while you act
2. **Give up to 5 back blows** — lean the person forward, support their chest, and give firm blows between the shoulder blades with the heel of your hand
3. **Check mouth** — if the object is visible and accessible, remove it; do not do a blind finger sweep
4. **Give up to 5 abdominal thrusts (Heimlich manoeuvre)** — stand behind the person, place a fist (thumb side in) just above the navel, grasp with the other hand, pull sharply inward and upward
5. **Alternate back blows and abdominal thrusts** until the object is dislodged or emergency services arrive

## If the Person Becomes Unconscious

- Lower them to the floor carefully
- Call 999 if not already done
- Begin CPR — 30 chest compressions, 2 rescue breaths (if trained and willing)
- Each time you open the airway to give rescue breaths, check for a visible object in the mouth

## After a Choking Incident

- Even if fully recovered, the person must be seen by a paramedic or GP (abdominal thrusts can cause internal injury)
- Document the incident fully
- Complete an incident report
- Review the care plan — a texture modification or SALT review may be needed

## Prevention

- Never rush mealtimes
- Ensure correct food texture as per the care plan
- Serve small portions; cut food into small pieces
- Ensure dentures fit correctly
- Position correctly — upright
- Do not allow eating while lying down or distracted`,

    workbook: `## Learner Workbook — Choking Awareness

---

### Activity 1 — Sequencing

Put the response to severe choking in a conscious adult in the correct order:

- [ ] Alternate back blows and abdominal thrusts
- [ ] Give up to 5 back blows
- [ ] Call 999
- [ ] Check the mouth for a visible object
- [ ] Give up to 5 abdominal thrusts

---

### Activity 2 — Mild vs severe

For each description, write M (mild) or S (severe):

| Description | M or S |
|---|---|
| Person is coughing loudly and can speak | |
| Person is clutching their throat and cannot cough | |
| Person is turning blue and losing consciousness | |
| Person is distressed but air is moving | |

---

### Activity 3 — Prevention strategies

You support a service user who has had two choking incidents in the last month. List four preventative actions you could implement or recommend:

1.
2.
3.
4.`,

    lessonQuestions: [
      {
        question: "A service user is coughing very forcefully but can speak. What should you do?",
        options: ["Give 5 back blows immediately", "Call 999 straight away", "Encourage them to keep coughing and stay with them", "Give them water to drink"],
        correctIndex: 2,
        explanation: "Forceful coughing is the most effective way to dislodge a mild obstruction. Encourage it and monitor. Intervening with back blows when the person can cough effectively is not required at this stage.",
      },
      {
        question: "You give 5 back blows to a choking service user but the obstruction has not cleared. What do you do next?",
        options: ["Give 5 more back blows", "Give 5 abdominal thrusts", "Try a finger sweep of the mouth immediately", "Stop and call 999 before doing anything else"],
        correctIndex: 1,
        explanation: "The correct sequence is up to 5 back blows, then up to 5 abdominal thrusts (Heimlich manoeuvre), alternating until the obstruction clears. 999 should already have been called.",
      },
      {
        question: "After a choking incident the service user seems fully recovered. Do they need to see a healthcare professional?",
        options: ["No — if they have recovered there is no need", "Yes — abdominal thrusts can cause internal injury and they must be assessed", "Only if they have chest pain", "Only if they choked again"],
        correctIndex: 1,
        explanation: "Abdominal thrusts apply significant force and can damage internal organs. All people who have received abdominal thrusts must be assessed by a paramedic or GP even if they appear well.",
      },
    ],
  },

  "Fortified diets": {
    content: `## Fortified Diets

A fortified diet adds calories, protein, and nutrients to ordinary foods to prevent or treat malnutrition. In home care this is a common care-plan requirement — especially for older people who eat small amounts.

**CQC KLOE:** S2, W1. **NICE guidance:** Nutrition support for adults (CG32).

## Who Needs a Fortified Diet?

People who are at risk of or have malnutrition, including:
- Those who eat small portions due to reduced appetite
- People with dental problems or dysphagia
- People with cancer, COPD, or other conditions with high energy demands
- People in the final stages of life
- People with dementia who forget to eat or lose interest in food

The care plan will specify whether fortification is required and may include a SALT or dietitian referral.

## Principles of Food Fortification

Fortification adds calories and nutrients without increasing portion size. This is important because many people in this situation cannot manage large portions.

### Practical fortification methods

| Method | How to add it |
|---|---|
| Full-fat milk | Use instead of semi-skimmed in all drinks and cooking |
| Butter/margarine | Add an extra teaspoon to vegetables, toast, mashed potato |
| Cheese | Grate into soups, sauces, mashed potato, scrambled eggs |
| Double cream | Add to soups, puddings, porridge |
| Eggs | Add to mashed potato, soups, custards |
| Nut butters | Stir into porridge, yoghurt |
| Dried milk powder | Add 2–4 tablespoons to milk for drinks and cereal |

### Prescribed oral nutritional supplements (ONS)

Some people are prescribed supplement drinks (e.g. Fortisip, Ensure). These are prescribed by a dietitian and should be:
- Served at the prescribed time and temperature (some people prefer them chilled)
- Not used as a meal replacement unless specified
- Documented — whether taken and how much

## What You Should and Should Not Do

**Do:**
- Follow the care plan exactly — only fortify if instructed
- Offer small, frequent portions
- Make food look and smell appealing — presentation matters
- Serve hot food hot and cold food cold
- Respect food preferences and cultural/religious dietary needs

**Do not:**
- Add fortification to a service user's food without a care plan instruction — some conditions (e.g. kidney disease, diabetes) require specific dietary restriction
- Assume the person does not need help eating because they once managed alone

## Documentation

Record what was eaten, the percentage consumed, and whether any supplements were taken. Any consistent reduction should be flagged to the manager and may trigger a dietitian or GP referral.`,

    workbook: `## Learner Workbook — Fortified Diets

---

### Activity 1 — Fortification methods

Match each food item to its most appropriate use in fortification:

| Food item | Best added to |
|---|---|
| Grated cheese | |
| Double cream | |
| Dried milk powder | |
| Extra butter | |

Options: porridge/cereal/drinks; soups/puddings; mashed potato/vegetables; mashed potato/soups/sauces

---

### Activity 2 — Care plan review

You are supporting Mr B who has a care plan that says "fortified diet required — add full-fat milk and butter to meals." When you arrive, he tells you he wants to go on a diet and asks you to use skimmed milk and no butter.

How do you respond? Who do you involve and why?

---

### Activity 3 — Documentation

Write a brief care note entry for a mealtime where Mr B had fortified porridge with added dried milk powder, drank half a prescribed supplement drink, and left most of his toast:`,

    lessonQuestions: [
      {
        question: "A service user's care plan specifies a fortified diet. They have kidney disease. Can you add high-protein fortifiers to their food without checking with the manager?",
        options: ["Yes — fortification is always safe", "No — some conditions like kidney disease require specific dietary restriction; always follow the care plan and check with your manager", "Yes if it is prescribed by anyone", "Only for one meal"],
        correctIndex: 1,
        explanation: "Dietary needs vary significantly with health conditions. High-protein or high-potassium fortifiers can be harmful in kidney disease. Always follow the specific care plan and escalate any concerns.",
      },
      {
        question: "A prescribed oral nutritional supplement drink is in the fridge for a service user. How should it be served?",
        options: ["At room temperature always", "According to the care plan — many people prefer them chilled; document intake", "Warmed up to improve taste", "Mixed with the service user's meal"],
        correctIndex: 1,
        explanation: "Oral nutritional supplements should be served according to the care plan and the person's preference. Temperature affects palatability. Document whether taken and how much.",
      },
      {
        question: "Which of the following is a simple way to add calories to a small portion of mashed potato?",
        options: ["Add water to make it go further", "Reduce the portion size further", "Add full-fat butter, cream, or grated cheese", "Serve it cold"],
        correctIndex: 2,
        explanation: "Adding butter, cream, or cheese to mashed potato significantly increases its calorie and protein content without increasing the volume that needs to be eaten.",
      },
    ],
  },

  "Thickened fluids": {
    content: `## Thickened Fluids

For people with dysphagia (swallowing difficulty), thin fluids like water flow too quickly and can enter the airway before the swallowing reflex triggers. Thickened fluids slow the flow and reduce aspiration risk.

**Framework:** The **IDDSI Framework** (International Dysphagia Diet Standardisation Initiative) provides a universal system for classifying fluid and food consistency.

## The IDDSI Framework — Fluid Levels

| IDDSI Level | Name | Description |
|---|---|---|
| 0 | Thin | Normal water, juice, tea |
| 1 | Slightly thick | Slightly slower than water; can use through standard straw |
| 2 | Mildly thick | Flows through straw with effort; slower than thin |
| 3 | Moderately thick | Drops off spoon but flows; cannot be drunk through a straw |
| 4 | Extremely thick | Does not flow; needs to be eaten with a spoon |

The care plan — following a SALT assessment — will specify which level is required for each service user.

## Preparing Thickened Fluids

**Use only prescribed thickening agents** (e.g. Nutilis, Thick & Easy). Never substitute with cornflour, custard powder, or other home remedies — these can be unsafe.

### Preparation steps

1. Read the packaging for the manufacturer's instructions and the ratio for the prescribed level
2. Measure the fluid accurately
3. Add the thickening powder — stir vigorously for the specified time (usually 60 seconds)
4. Wait for the fluid to reach the correct consistency (usually 1–2 minutes — it thickens further on standing)
5. Test consistency using the IDDSI flow test (if trained) or assess visually
6. Serve promptly — fluids continue to thicken over time

### Key points

- **Same thickener, same measurements every time** — consistency matters for safety
- Carbonated drinks and hot drinks thicken differently — follow specific instructions in the care plan
- Some medications cannot be crushed and thickened — always check
- Alcohol thickens unpredictably — seek advice

## Why Consistency Matters

If the fluid is too thin: aspiration risk
If the fluid is too thick: increased risk of dehydration (people drink less) and medication non-adherence

Both errors are dangerous. Follow the prescribed level precisely.

## Your Role and Limits

As a care worker you prepare and serve thickened fluids following the care plan. You do **not** make decisions about what consistency level is needed — that is the role of the speech and language therapist (SALT).

If the person consistently refuses thickened fluids, or if you have concerns that the consistency is wrong, report to your manager so a SALT review can be arranged.

## Documentation

Record what fluids were offered and consumed. Note any concerns about swallowing at mealtimes.`,

    workbook: `## Learner Workbook — Thickened Fluids

---

### Activity 1 — IDDSI levels

Complete the table:

| IDDSI Level | Name | One characteristic |
|---|---|---|
| 0 | | |
| 2 | | |
| 4 | | |

---

### Activity 2 — Preparation sequence

Number these steps for preparing a thickened drink in the correct order:

- [ ] Wait 1–2 minutes for it to thicken further
- [ ] Measure the fluid accurately
- [ ] Stir vigorously for the specified time
- [ ] Add the correct amount of thickening powder
- [ ] Serve promptly

---

### Activity 3 — Scenario

Mr D is prescribed Level 3 (moderately thick) fluids following a SALT assessment. He tells you he hates the texture and wants you to just give him normal water. What do you do?`,

    lessonQuestions: [
      {
        question: "A service user is prescribed IDDSI Level 2 (mildly thick) fluids. You run out of their thickening agent. Can you use cornflour as a substitute?",
        options: ["Yes, cornflour thickens to a similar level", "No — only prescribed thickening agents should be used; report to your manager", "Yes if you get the ratio right", "Only for one meal in an emergency"],
        correctIndex: 1,
        explanation: "Home remedies like cornflour do not provide consistent or safe thickening for dysphagia. Only prescribed thickeners should be used. Report the shortage immediately so a supply can be obtained.",
      },
      {
        question: "You prepare a Level 3 thickened drink and it looks a bit thin after stirring. What should you do?",
        options: ["Serve it anyway — close enough", "Wait 1–2 minutes — thickening agents continue to thicken on standing", "Add more thickener immediately", "Throw it away and start again"],
        correctIndex: 1,
        explanation: "Thickening agents continue working for 1–2 minutes after mixing. Allowing it to stand before serving gives the correct consistency. Adding more immediately risks over-thickening.",
      },
      {
        question: "Who determines which IDDSI level a service user requires?",
        options: ["The care worker based on observation", "The family after discussion", "The speech and language therapist (SALT) following assessment", "The GP who prescribes the thickener"],
        correctIndex: 2,
        explanation: "Determining the correct IDDSI level requires a specialist swallowing assessment carried out by a qualified SALT. Care workers implement the prescribed level — they do not make this clinical decision.",
      },
    ],
  },

  "Malnutrition and dehydration signs": {
    content: `## Malnutrition and Dehydration Signs

Malnutrition and dehydration are serious, preventable conditions that disproportionately affect older people receiving home care. Both are often invisible until they are severe — your observations at every visit are the early warning system.

**CQC KLOE:** S2, W1. **NICE CG32** — Nutrition support in adults.

## Malnutrition

Malnutrition occurs when the body does not receive enough nutrients to maintain health. It is not just about eating less — it can affect people who eat but have poor absorption or high nutritional demands.

### Risk factors

- Age over 70
- Poor appetite (medication side effects, depression, taste changes)
- Difficulty chewing or swallowing
- Physical difficulty preparing food
- Poverty or social isolation
- Dementia (forgetting to eat)
- Chronic illness (cancer, COPD, heart failure)

### Signs of malnutrition

- **Weight loss** — clothes or dentures becoming loose; rings slipping off fingers
- **Muscle wasting** — thin arms and legs, difficulty standing from a chair
- **Fatigue and weakness** — tiring more easily than before
- **Slow wound healing**
- **Frequent infections**
- **Oedema (swelling)** — particularly in legs and ankles — can indicate low protein levels
- **Pale, dry skin**

### The MUST Tool (Malnutrition Universal Screening Tool)

MUST is a five-step assessment used to screen for malnutrition risk. As a care worker you may not complete it formally, but knowing what it looks at helps you spot concerns:
1. BMI score
2. Unplanned weight loss score
3. Acute disease effect
4. Overall risk score
5. Management guidelines

If you notice signs of malnutrition, document and report — your manager may arrange for a GP or dietitian referral and a formal MUST assessment.

## Dehydration

Older people are at higher risk of dehydration because:
- Thirst sensation diminishes with age
- Kidney function declines
- Many take diuretic medications
- Fear of incontinence leads to deliberate fluid restriction

### Signs of dehydration

| Mild–moderate | Severe |
|---|---|
| Dark yellow urine | No urine output |
| Dry mouth and lips | Sunken eyes |
| Headache | Rapid weak pulse |
| Reduced skin turgor (skin stays tented when pinched) | Confusion / drowsiness |
| Constipation | — |
| Dizziness on standing | — |

**A normal urine colour is pale straw yellow.** Dark amber or brown urine is a concerning sign.

### Simple skin turgor test

Gently pinch the skin on the back of the hand or forearm. In a well-hydrated person, it springs back immediately. In a dehydrated person, it remains tented for several seconds. Note: this test is less reliable in older people with naturally less elastic skin.

## Your Role

- Offer fluids regularly throughout every visit — at least every 30 minutes
- Encourage a variety of fluids — many older people dislike plain water
- Monitor and document food and fluid intake
- Note and report any new signs of malnutrition or dehydration immediately
- Do not wait until a GP review — call your manager

## When to Escalate Urgently

Call your manager immediately if:
- The person has not eaten or drunk anything for 24 hours
- They are confused or drowsy and you cannot rouse them fully
- They are showing signs of severe dehydration (no urine, sunken eyes, rapid pulse)`,

    workbook: `## Learner Workbook — Malnutrition and Dehydration Signs

---

### Activity 1 — Recognition

List four physical signs of malnutrition you might observe during a care visit:

1.
2.
3.
4.

---

### Activity 2 — Urine chart

Draw or describe a urine colour scale from pale straw (well-hydrated) to dark amber (dehydrated). At what colour would you report a concern?

---

### Activity 3 — Scenario

Mrs W is 84 years old. Over the past three visits you have noticed she has eaten very little, her clothes appear looser than before, and she says she feels "too tired to eat." She drank only half a cup of tea in your last two visits.

Write a brief report note as you would document it, and list who you would contact and why:`,

    lessonQuestions: [
      {
        question: "A service user's urine appears dark amber. This is most likely a sign of:",
        options: ["Normal variation in older adults", "Dehydration requiring increased fluid intake and reporting", "A urinary tract infection only", "An effect of their medication — no action needed"],
        correctIndex: 1,
        explanation: "Dark amber urine indicates significant dehydration. Offer fluids immediately, document, and report to your manager. It may also indicate a UTI — the manager can arrange assessment.",
      },
      {
        question: "You notice a service user's rings are loose and their trousers are bagging where they used to fit. This suggests:",
        options: ["They have chosen looser clothing", "Possible unplanned weight loss — a sign of malnutrition risk that must be documented and reported", "Normal fluctuation", "Their laundry has stretched their clothes"],
        correctIndex: 1,
        explanation: "Loose rings and clothing indicate unplanned weight loss. This is a key early indicator of malnutrition. Document the observation and report to your manager for follow-up.",
      },
      {
        question: "When should you escalate to your manager as urgent rather than waiting for the next scheduled review?",
        options: ["Only if the service user asks you to", "If the person has not eaten or drunk anything for 24 hours, or shows signs of severe dehydration", "At the end of the week when you write up your notes", "Only if they lose consciousness"],
        correctIndex: 1,
        explanation: "Refusing all food and fluids for 24 hours, or showing signs of severe dehydration (confusion, no urine output), requires immediate escalation — not waiting. Early intervention prevents hospital admission.",
      },
    ],
  },
};

export const NH_QUIZ: QQ[] = [
  { questionText: "What IDDSI level describes a fluid that flows through a straw with effort?", options: ["Level 0 — Thin", "Level 1 — Slightly thick", "Level 2 — Mildly thick", "Level 4 — Extremely thick"], correctAnswer: 2 },
  { questionText: "Who determines which IDDSI level a service user needs?", options: ["The care worker", "The GP", "The speech and language therapist (SALT)", "The family"], correctAnswer: 2 },
  { questionText: "What is the correct position for eating to minimise aspiration risk?", options: ["30 degrees reclined", "Lying flat with pillow support", "Upright at 90 degrees or as close to it as possible", "Any position comfortable for the person"], correctAnswer: 2 },
  { questionText: "A service user begins to choke and cannot cough, speak, or breathe. What is your first action?", options: ["Give 5 abdominal thrusts immediately", "Call 999 or ask someone else to call while you act", "Give them water to drink", "Perform a finger sweep of the mouth"], correctAnswer: 1 },
  { questionText: "What does a normal, healthy urine colour look like?", options: ["Dark amber", "Orange", "Pale straw yellow", "Colourless"], correctAnswer: 2 },
  { questionText: "A service user's care plan says 'fortified diet required.' Their family member tells you not to add butter as they want them to lose weight. What do you do?", options: ["Follow the family's instructions", "Follow the care plan and report the family's request to your manager", "Compromise and add half the usual butter", "Stop fortifying until you get further guidance from the family"], correctAnswer: 1 },
  { questionText: "Which is a common risk factor for malnutrition in older people receiving home care?", options: ["Eating three large meals a day", "Living with family", "Poor appetite due to medication side effects, depression or taste changes", "Being physically active"], correctAnswer: 2 },
  { questionText: "After giving abdominal thrusts to a choking service user who fully recovers, what must happen?", options: ["No further action — they have recovered", "They must be assessed by a paramedic or GP as abdominal thrusts can cause internal injury", "Monitor them for 24 hours and call if they worsen", "Complete the incident form and review at the next team meeting"], correctAnswer: 1 },
  { questionText: "A service user with dysphagia repeatedly refuses their thickened drinks. What should you do?", options: ["Give them normal water instead as they prefer it", "Force them to drink the thickened fluid", "Document the refusal and report to your manager for a SALT review", "Add more thickener to make it more acceptable"], correctAnswer: 2 },
  { questionText: "You pinch the skin on the back of a service user's hand and it remains tented for several seconds. This suggests:", options: ["Normal elastic skin", "Dehydration — offer fluids and report", "A sign of pressure damage", "Allergic reaction to washing products"], correctAnswer: 1 },
];

export const personalNutritionOriginalWorkbooks = [
  ...Object.entries(PC_RICH).map(([lessonTitle, lesson]) => ({
    courseTitle: "Personal Care & Daily Living Support",
    lessonTitle,
    workbook: lesson.workbook,
  })),
  ...Object.entries(NH_RICH).map(([lessonTitle, lesson]) => ({
    courseTitle: "Nutrition & Hydration",
    lessonTitle,
    workbook: lesson.workbook,
  })),
];

export const personalCareRichOriginalWorkbooks = Object.entries(PC_RICH)
  .filter(([title]) => title !== "Bathing, washing, grooming")
  .map(([title, lesson]) => ({ title, workbook: lesson.workbook }));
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
      .set({ content: r.content, workbook: title === "Personal Care & Daily Living Support"
        ? personalCareWorkbook(lesson.title, r.workbook) : r.workbook,
        lessonQuestions: r.lessonQuestions as unknown as Record<string, unknown>[] })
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

  logger.info(`seed: "${title}" — lessons and quiz complete`);
}

export async function seedPersonalNutritionCourses() {
  await seedOneCourse(
    "Personal Care & Daily Living Support",
    PC_RICH,
    PC_QUIZ,
    "Personal Care & Daily Living Support — Final Assessment",
  );
  await seedOneCourse(
    "Nutrition & Hydration",
    NH_RICH,
    NH_QUIZ,
    "Nutrition & Hydration — Final Assessment",
  );
}

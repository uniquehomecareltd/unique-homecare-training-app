import { db } from "@workspace/db";
import { lessonsTable, quizzesTable, coursesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

type LQ = { question: string; options: string[]; correctIndex: number; explanation: string };
type QQ = { questionText: string; options: string[]; correctAnswer: number };

// ══ COMMUNICATION & PERSON-CENTRED CARE ════════════════════════════════════

const COMM_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Effective communication skills": {
    content: `## Effective Communication Skills

Communication is at the heart of everything a care worker does. Every interaction — a greeting at the door, a question about breakfast, a discussion about a care decision — is an opportunity to make someone feel heard, respected, and safe.

**CQC KLOE:** C1, C2, R2 (responsive to people's needs). **Care Certificate Standard 6** — Communication.

## Types of Communication

### Verbal communication
- **Tone of voice** — warm, calm, and consistent; avoid talking loudly across the room
- **Pace** — speak slowly and clearly; many service users have hearing loss or processing difficulties
- **Language** — use plain language; avoid jargon or infantilising language (no "sweetie" or "dear" unless invited)
- **Questions** — use open questions to encourage sharing ("How are you feeling today?") not just closed yes/no questions

### Non-verbal communication
Non-verbal signals make up the majority of the message received. They include:
- **Facial expression** — a warm, genuine smile communicates safety; a distracted frown communicates the opposite
- **Eye contact** — maintain natural, comfortable eye contact; this shows you are listening and present
- **Body language** — open posture (uncrossed arms); lean slightly forward to show engagement; sit at the same level rather than standing over the person
- **Touch** — a gentle touch on the arm can communicate warmth; always ask or gauge consent; be culturally aware
- **Personal space** — be mindful of proximity; too close can be threatening, too distant feels cold

### Written communication
Care notes and handovers are communication. They must be factual, objective, legible, and timely.

## Barriers to Effective Communication

| Barrier | Strategy |
|---|---|
| Noisy environment | Reduce background noise (turn TV down) |
| Hearing loss | Face the person; speak clearly; consider a hearing loop |
| Visual impairment | Announce yourself clearly; describe what you are doing |
| Cognitive impairment | Use simple sentences; one instruction at a time |
| Language difference | Use interpreters where available; learn key words; visual cues |
| Pain or fatigue | Offer to communicate later; keep interactions brief |
| Your distraction | Put down equipment; give your full attention |

## Person-Centred Communication

Person-centred communication means adapting your style to the individual, not expecting the person to adapt to you.

Ask yourself:
- Does this person communicate differently (through behaviour, gestures, eyes)?
- What does their care plan say about communication needs?
- Am I giving enough time for them to respond?
- Am I listening actively, or waiting for my turn to speak?

## Professional Boundaries in Communication

- Do not share your personal problems with service users
- Do not discuss other service users or staff
- Do not make promises you cannot keep ("I'll be back tomorrow")
- Report significant disclosures — if someone says something that raises a safeguarding concern, you must act`,

    workbook: `## Learner Workbook — Effective Communication Skills

---

### Activity 1 — Non-verbal audit

During your next visit, notice your own non-verbal communication. Reflect on:

1. What was your facial expression when you arrived at the door?
2. Did you sit or stand during conversation?
3. Did you maintain eye contact?

What would you change next time and why?

---

### Activity 2 — Barrier matching

Match each barrier to the most appropriate strategy:

| Barrier | Strategy |
|---|---|
| Service user has hearing loss | |
| Noisy TV in the background | |
| Service user speaks limited English | |
| Service user has dementia | |

*(Strategies: use an interpreter/visual cues; turn off TV; speak clearly and face the person; use simple short sentences)*

---

### Activity 3 — Open vs closed questions

Rewrite each closed question as an open question:

1. "Did you sleep well?" → 
2. "Are you in pain?" → 
3. "Did you eat your lunch?" → `,

    lessonQuestions: [
      {
        question: "You arrive at a service user's door and the TV is very loud. What should you do to support effective communication?",
        options: ["Speak louder to be heard over the TV", "Ask if you can turn the TV down before you start talking", "Wait until your visit is over before attempting conversation", "Write notes to communicate instead"],
        correctIndex: 1,
        explanation: "Background noise is a major barrier to communication. Asking to reduce it is respectful and directly improves the quality of your interaction.",
      },
      {
        question: "Which of the following is an example of person-centred communication?",
        options: ["Using the same approach with every service user", "Adapting your pace, language, and style to the individual's needs and preferences", "Keeping conversations brief and task-focused", "Using medical terminology to explain care tasks"],
        correctIndex: 1,
        explanation: "Person-centred communication means tailoring your approach to each person. It recognises that every individual communicates differently and has different needs.",
      },
      {
        question: "A service user tells you during a visit that their son hit them last week. What should you do?",
        options: ["Reassure them it was probably an accident and move on", "Ask them to tell the manager themselves", "Listen carefully, document the exact words used, and report to your manager immediately as a safeguarding concern", "Promise to keep it confidential"],
        correctIndex: 2,
        explanation: "Any disclosure suggesting harm must be treated as a safeguarding concern. Document the person's exact words. Never promise confidentiality — you have a duty to report.",
      },
    ],
  },

  "Active listening": {
    content: `## Active Listening

There is a significant difference between hearing and listening. Active listening is a conscious skill that makes the person feel genuinely heard and understood. It is one of the most powerful things a care worker can offer.

**CQC KLOE:** C1, C2. **Care Certificate Standard 6**.

## What Is Active Listening?

Active listening means:
- Giving your **full, undivided attention** — no phone, no clock-watching, no thinking about your next task
- **Showing you are listening** through body language — nodding, maintaining eye contact, leaning forward slightly
- **Reflecting back** what you have heard: *"It sounds like you're finding the mornings really difficult at the moment."*
- **Not interrupting** — allowing the person to finish their thought
- **Asking clarifying questions** — *"Can you tell me more about that?"*
- **Pausing** — leaving a silence to allow the person to continue
- **Avoiding premature problem-solving** — sometimes people need to be heard before they need an answer

## Active Listening Techniques

### SOLER framework

A useful guide for body language in active listening:

| Letter | Meaning |
|---|---|
| S | **S**it squarely — face the person directly |
| O | **O**pen posture — do not cross arms or legs |
| L | **L**ean slightly forward to show interest |
| E | **E**ye contact — warm and natural, not staring |
| R | **R**elax — be at ease; tension transfers to the other person |

### Reflecting and paraphrasing

Reflecting means repeating back the emotional content of what was said. Paraphrasing means summarising in your own words.

Example:
- **Service user:** "I just feel like no one ever really listens to me anymore."
- **Care worker (reflecting):** "It sounds like you're feeling quite lonely and overlooked."

This tells the person they have been heard, and often opens up further conversation.

### Silence

Silence is uncomfortable for many people and we rush to fill it. In care, a pause after a difficult disclosure allows the person to continue, to compose themselves, or to feel that you have taken what they said seriously.

## Barriers to Active Listening

- Being rushed for time
- Thinking about what to say next instead of listening
- Making assumptions before the person has finished
- Physical discomfort (standing in a difficult position)
- Distraction from noise or from your phone

## Active Listening and Mental Health

For service users experiencing depression, anxiety, or loneliness, being listened to actively can have significant therapeutic value. You do not need to have answers — your presence and genuine attention are the support.

If what a person shares causes you concern — they seem at risk of self-harm, or they are experiencing a mental health crisis — do not try to manage this alone. Report to your manager and, if there is immediate risk, call 999.`,

    workbook: `## Learner Workbook — Active Listening

---

### Activity 1 — SOLER reflection

Using the SOLER framework, rate your own body language during a recent conversation with a service user (1 = poor, 5 = excellent):

| SOLER element | Your rating | What you could improve |
|---|---|---|
| Sitting squarely | | |
| Open posture | | |
| Leaning forward | | |
| Eye contact | | |
| Relaxed | | |

---

### Activity 2 — Reflecting practice

Write a reflection or paraphrase for each service user statement:

1. "I just feel like I'm a burden to everyone."
   → Your reflection:

2. "I don't know why you all bother — I'm not going to get better."
   → Your reflection:

---

### Activity 3 — Barriers

List three barriers to active listening you personally find most challenging in your role, and one strategy to overcome each:

| Barrier | Strategy |
|---|---|
| | |
| | |
| | |`,

    lessonQuestions: [
      {
        question: "A service user is mid-sentence and you realise your visit time is nearly up. What should you do?",
        options: ["Interrupt politely to say you need to go", "Let them finish, summarise what they have said, and explain you need to go but will pass on anything important", "Check your phone for the time and continue preparing to leave", "Tell them to save it for the next visit"],
        correctIndex: 1,
        explanation: "Active listening means not interrupting, even when time is short. Letting someone finish, reflecting back, and then explaining the time boundary respectfully is person-centred and maintains trust.",
      },
      {
        question: "A service user starts crying when talking about their late spouse. What is the most active-listening response?",
        options: ["Change the subject to something positive to cheer them up", "Say 'It's all right' and continue the care task", "Sit quietly, offer a tissue, and allow a pause before gently reflecting back what they have shared", "Call your manager as this may be a mental health crisis"],
        correctIndex: 2,
        explanation: "Allowing someone to grieve without rushing to fix it is powerful care. Sitting with someone's emotion — rather than deflecting it — validates their experience. Only escalate if there are signs of a mental health crisis.",
      },
      {
        question: "What does 'reflecting back' mean in active listening?",
        options: ["Repeating the person's words back to them word for word", "Summarising the emotional content of what was said to show you have understood", "Giving advice based on what you heard", "Asking a factual question about what they said"],
        correctIndex: 1,
        explanation: "Reflecting means capturing the emotional meaning of what was shared — not a word-for-word repeat (which can feel robotic). It demonstrates genuine understanding and encourages the person to continue.",
      },
    ],
  },

  "Validation and reassurance techniques": {
    content: `## Validation and Reassurance Techniques

Validation is a communication approach developed by Naomi Feil that acknowledges the feelings and emotional reality of a person — especially someone with dementia — rather than correcting or challenging their perceptions. It is compassionate, effective, and dignified.

**CQC KLOE:** C1, C2. **Care Certificate Standard 6, Standard 9** (Awareness of Mental Health, Dementia and Learning Disability).

## What Is Validation?

Validation means accepting the person's feelings and emotional experience as real and meaningful, even if the specific facts they describe are not accurate.

A person with dementia who says *"I need to pick up my children from school"* is experiencing a real feeling — perhaps anxiety, responsibility, or a sense of purpose. Validation does not mean agreeing that the children need collecting — it means responding to the underlying emotion.

**Wrong approach (reality orientation):** "Your children are grown up. You don't need to collect anyone."
→ This causes distress and argument.

**Validation approach:** "You're thinking about your children. You've always been such a caring mum. Tell me about them."
→ This connects to the underlying emotion and redirects positively.

## Core Validation Principles

1. **All behaviour has meaning** — distress, agitation, or an unusual statement is communicating something about how the person feels
2. **Emotions are always valid** — the feeling is real even if the situation is not
3. **Listen with empathy** — your tone and expression matter more than your words
4. **Do not argue, correct, or challenge** — it leads to increased distress and damages trust
5. **Enter their reality** — try to understand the world from inside their experience

## Reassurance Techniques

Reassurance is the verbal and non-verbal communication that helps someone feel safe and calm.

### Practical reassurance strategies

- **Use the person's preferred name** — many older people prefer their formal name initially
- **Maintain a calm, warm tone** — anxiety is contagious; calmness is too
- **Acknowledge the feeling before addressing the situation:** *"I can see you're worried. I'm here with you."*
- **Give simple, clear information** — avoid long explanations that overwhelm
- **Offer physical comfort** — a hand hold or gentle touch on the arm (with consent) communicates safety
- **Reduce environmental triggers** — if agitation is increasing, reduce noise and stimulation
- **Use repetition calmly** — if someone asks the same question repeatedly, answer calmly each time as if for the first time

### Reassurance for specific situations

**After a fall:** *"You're safe now. I'm right here. Can you tell me if you're in pain?"*
**After a bereavement:** *"It's normal to feel very sad. I'm here with you."*
**Mistaken identity:** If a person mistakes you for a family member — do not correct harshly. You can gently introduce yourself while remaining warm.

## When Distress Escalates

If validation and reassurance do not reduce distress:
- Try a change of environment (move rooms, go outside)
- Offer a familiar activity (music, a photo album)
- Contact your manager — medication review or clinical input may be needed
- Document the episode including triggers, interventions, and outcome`,

    workbook: `## Learner Workbook — Validation and Reassurance Techniques

---

### Activity 1 — Validation practice

Rewrite each response using a validation approach:

1. Service user: "I need to go home — my mother will be worried."
   Current response: "Your mother passed away 20 years ago."
   Validation response:

2. Service user: "Someone has stolen my purse!"
   Current response: "No one has taken it — it's in your drawer."
   Validation response:

---

### Activity 2 — Identifying the emotion

For each statement, identify the underlying emotion:

| Statement | Underlying emotion |
|---|---|
| "I need to go home" (said by someone in their own home with dementia) | |
| "Nobody loves me" | |
| "I'm scared something bad is going to happen" | |

---

### Activity 3 — Reassurance scenario

Mr K woke up confused and is calling out for his wife (who died 5 years ago). Write the exact words you would use to reassure him — using validation techniques:`,

    lessonQuestions: [
      {
        question: "A service user with dementia says she needs to go to work. Using validation, the best response is:",
        options: ["Tell her she retired 20 years ago and cannot go to work", "Acknowledge her feelings and engage with the meaning behind the statement: 'You've always worked hard. What kind of work did you do?'", "Ignore the statement and change the subject immediately", "Contact her family to come and reassure her"],
        correctIndex: 1,
        explanation: "Validation acknowledges the underlying emotion (purpose, identity) without correcting. Engaging with the meaning — her working life — connects to something real and positive.",
      },
      {
        question: "A service user asks where their cat is for the tenth time this visit, becoming more anxious each time. The correct approach is:",
        options: ["Tell them they have asked before and it becomes tiring", "Answer calmly as if for the first time on each occasion", "Distract immediately without answering", "Contact the family to deal with the anxiety"],
        correctIndex: 1,
        explanation: "Repetitive questioning reflects anxiety or memory impairment. Answering calmly each time validates the person's reality and reduces anxiety. Responding with frustration escalates distress.",
      },
      {
        question: "What does the validation approach have as its core principle?",
        options: ["Correcting factual errors to keep the person grounded in reality", "Acknowledging the person's emotions as valid and real, even if the facts differ from reality", "Distracting the person from distressing thoughts as quickly as possible", "Involving medical staff whenever a person expresses a distressing belief"],
        correctIndex: 1,
        explanation: "Validation prioritises the emotional reality of the person over factual accuracy. The feeling is always valid, even when the specific belief is not accurate.",
      },
    ],
  },

  "Life history and meaningful engagement": {
    content: `## Life History and Meaningful Engagement

Every person you care for has lived a full life — with relationships, achievements, passions, and stories. Using that life history is one of the most powerful tools in person-centred care. It turns a task-focused visit into a genuinely connecting human encounter.

**CQC KLOE:** C1, C2, W1. **Care Certificate Standard 5** — Person-centred care.

## What Is a Life History?

A life history document (sometimes called a 'This is Me' or 'All About Me' document) captures key facts about a person's life:
- Where they grew up and worked
- Family and relationships
- Hobbies and interests (past and present)
- Important life events — achievements, travel, significant memories
- Music, food, and cultural preferences
- What matters most to them now

It is **not** a medical record. It is a tool for knowing the person.

## Why Life History Matters

**For people with dementia:** Long-term memories are often preserved even when short-term memory fails. Connecting through familiar music, photographs, or life stories engages a part of the brain that remains accessible. This reduces agitation, improves wellbeing, and maintains identity.

**For all service users:** Knowing someone's past gives context to their current preferences and behaviours. It allows you to see the full person, not just the care needs.

**Example:** Mr B appears irritable every Monday morning. His life history reveals he was a lifelong football manager who watched his team every Saturday — and they lost again. Knowing this allows you to connect meaningfully rather than seeing irritability as a care problem.

## Meaningful Activity

Meaningful activity is anything that gives purpose, pleasure, or engagement — it does not have to be a formal activity. It can be:
- Listening to preferred music during personal care
- A conversation about a favourite memory
- Looking at a photo album together
- A gardening task suited to the person's abilities
- Reminiscence (see next lesson)
- Helping with a simple domestic task (sorting, folding) that connects to the person's former role

The key word is **meaningful** — it must connect to the person's identity and preferences, not just fill time.

## Your Role

As a care worker you have a unique opportunity to engage meaningfully with service users because you are in their home, in their everyday life.

- **Read the life history document** before every visit (or when you first meet a new service user)
- **Add to it** — if you learn something new, pass it to your manager for the care plan
- **Use it actively** — not just as background information, but in conversation
- **Never assume what someone will enjoy** — use the document and ask

## Respecting Sensitive Areas

Some people have significant painful events in their past — bereavement, trauma, difficult relationships. Do not push into these areas. Follow the person's lead and stop if they show distress.`,

    workbook: `## Learner Workbook — Life History and Meaningful Engagement

---

### Activity 1 — Life history in practice

Choose a service user you support regularly. List three things you know about their life history and explain how you use each one to engage with them:

| Life history fact | How you use it |
|---|---|
| | |
| | |
| | |

---

### Activity 2 — Meaningful activity planning

Mrs P used to be a baker and loves music from the 1960s. She has moderate dementia and limited mobility. Suggest three meaningful activities suited to her:

1.
2.
3.

---

### Activity 3 — Reflection

Think of a service user who seems withdrawn or disengaged. What do you know about their life history that might help you connect with them? What would you try next visit?`,

    lessonQuestions: [
      {
        question: "Why is life history particularly important for people with dementia?",
        options: ["It helps correct their confused memories", "Long-term memories are often preserved and can be accessed through familiar stories, music, and objects even when short-term memory is impaired", "It provides staff with useful medical information", "It helps the person remember recent events"],
        correctIndex: 1,
        explanation: "Long-term memory is often more preserved than short-term memory in dementia. Engaging through life history connects to accessible memories, reduces agitation, and supports identity.",
      },
      {
        question: "A service user tells you they used to be a nurse. How could you use this information?",
        options: ["Note it down and never mention it again", "Use it as a conversation topic that connects to their professional identity and sense of purpose and worth", "Ask them to help with care tasks since they have medical knowledge", "Report it to the manager as unexpected information"],
        correctIndex: 1,
        explanation: "A person's former professional identity is central to their sense of self. Acknowledging and valuing it through conversation maintains dignity and meaningful connection.",
      },
      {
        question: "You notice a service user's life history document mentions they love classical music. During your visit they seem anxious. What could you try?",
        options: ["Ask them to calm down", "Put on some classical music as it may comfort and engage them", "Call the manager as anxiety always needs clinical review", "Focus on completing care tasks as quickly as possible"],
        correctIndex: 1,
        explanation: "Using life history actively — playing preferred music — is a validated, non-pharmacological approach to reducing anxiety and improving wellbeing. It directly applies the information in the care plan.",
      },
    ],
  },

  "Supporting people with sensory loss": {
    content: `## Supporting People with Sensory Loss

Sensory loss — impairment of sight, hearing, or both — affects a significant proportion of people receiving home care. Unaddressed sensory loss leads to isolation, depression, increased falls risk, and reduced ability to participate in decisions about care.

**CQC KLOE:** C1, R2. **Care Certificate Standard 6** — Communication. **Equality Act 2010** — disability as a protected characteristic.

## Hearing Loss

Hearing loss is the most common sensory disability in older adults. There are two main types:
- **Conductive hearing loss** — sound cannot reach the inner ear (earwax, infection, perforated eardrum); often reversible
- **Sensorineural hearing loss** — damage to the inner ear or auditory nerve; usually permanent

### Signs of undiagnosed or worsening hearing loss

- Asking for repetition frequently
- Turning the TV to very high volume
- Missing words in conversation, especially in background noise
- Social withdrawal
- Responding inappropriately (if they cannot hear the question)

### Communicating with someone who has hearing loss

- **Face them** — most people with hearing loss lip-read to some degree
- **Speak clearly at a normal or slightly slower pace** — shouting distorts lip patterns
- **Reduce background noise** before speaking
- **Use your face and hands** to support communication
- **Check hearing aids**: are they in? Are the batteries working? Is the volume correct?
- **Write things down** for complex information if needed
- **Do not speak from another room** — always be in the person's line of vision

## Visual Impairment

Visual impairment ranges from partial sight to total blindness. Common causes include: macular degeneration, glaucoma, diabetic retinopathy, cataracts.

### Communicating with someone who has visual impairment

- **Always announce yourself by name** when you arrive — do not assume they know who you are
- **Describe what you are going to do** before you do it — do not touch without speaking first
- **Describe the environment** — *"Your tea is at 12 o'clock on the table"*
- **Do not move objects** without telling the person — familiar layouts are their navigation system
- **Use the person's preferred walking support** if mobilising together — check the care plan
- **Ensure adequate lighting** — many people with partial sight need brighter, glare-free light

## Dual Sensory Loss (Deafblindness)

People with both significant vision and hearing impairment face unique communication challenges. They may use:
- Deafblind manual alphabet (hand-on-hand communication)
- Tactile communication
- Specialist support workers

If you support someone with dual sensory loss, ensure you have training and that the care plan contains detailed communication guidance. Contact your manager if guidance is absent.

## Assistive Technology and Equipment

Check the care plan for:
- Hearing aids — ensure they are worn, clean, and have working batteries
- Amplified telephones
- Flashing doorbells and alarms
- Magnifiers, large-print documents
- Screen-reading technology

Report to your manager if equipment is broken, lost, or not being used but should be.

## Sensory Loss and Safeguarding

People with sensory loss are at increased vulnerability to abuse and exploitation — limited ability to perceive what is happening around them. Any safeguarding concerns must be escalated in the normal way.`,

    workbook: `## Learner Workbook — Supporting People with Sensory Loss

---

### Activity 1 — Communication checklist

For a service user you know has hearing loss, tick which strategies you already use and add one you will start using:

| Strategy | Already use? | Will start? |
|---|---|---|
| Facing them when speaking | | |
| Reducing background noise | | |
| Checking hearing aids are in and working | | |
| Not shouting | | |
| Writing things down for complex information | | |

---

### Activity 2 — Visual impairment scenario

You arrive at Mrs P's home for the first time. She has significant visual impairment. You walk in and begin talking to her while moving around the kitchen.

What have you done wrong? List three things you should do differently:

1.
2.
3.

---

### Activity 3 — Reflection

Think about the equipment used by a service user you support with sensory loss. Is it in good working order? What would you do if you found a hearing aid with a dead battery?`,

    lessonQuestions: [
      {
        question: "A service user's hearing aid is in but the battery appears dead. What should you do?",
        options: ["Leave it — the person should manage their own hearing aid", "Replace the battery if you have a spare and know how, and report to your manager so a replacement can be sourced", "Remove the hearing aid as it is not working anyway", "Shout loudly so they can hear you without it"],
        correctIndex: 1,
        explanation: "A non-functioning hearing aid severely impairs communication and safety. Replacing the battery (if you have the correct one) and reporting ensures the issue is addressed. Shouting distorts speech patterns.",
      },
      {
        question: "You are visiting a service user with significant visual impairment for the first time. What should you do when you enter the room?",
        options: ["Begin talking about the care tasks straight away", "Announce yourself by name before anything else, and describe what you are going to do", "Touch their shoulder to let them know you are there", "Move the furniture so the route is clear"],
        correctIndex: 1,
        explanation: "People with visual impairment cannot see who has entered the room. Always announce yourself by name first. Touch without speaking first, or moving furniture, can cause distress and falls risk.",
      },
      {
        question: "When speaking to someone with hearing loss, which of the following is most helpful?",
        options: ["Speak as loudly as possible so they can definitely hear", "Face them, speak clearly at a normal or slightly slower pace, and reduce background noise", "Speak quickly to get the information across before they lose focus", "Stand behind them and speak into their ear"],
        correctIndex: 1,
        explanation: "Shouting distorts the lip patterns used in lip-reading. Facing the person, speaking clearly at a natural pace, and reducing background noise supports communication most effectively.",
      },
    ],
  },
};

export const COMM_QUIZ: QQ[] = [
  { questionText: "Which of the following is an example of active listening?", options: ["Interrupting to offer a solution when you know the answer", "Nodding, maintaining eye contact, and reflecting back what was said", "Waiting for the person to finish so you can tell them your own story", "Checking your phone while listening"], correctAnswer: 1 },
  { questionText: "A service user with hearing loss is struggling to understand you. What is the most helpful action?", options: ["Speak louder and repeat the same words", "Face them, speak clearly at a moderate pace, reduce background noise, and check their hearing aid", "Write everything down", "Call their family to interpret"], correctAnswer: 1 },
  { questionText: "What does validation mean in the context of dementia care?", options: ["Confirming that the person's beliefs are factually correct", "Acknowledging the emotional reality behind what the person is experiencing without correcting them", "Completing a formal assessment of their memory", "Agreeing with everything the person says"], correctAnswer: 1 },
  { questionText: "A service user with visual impairment says their walking aid has been moved. What should you do?", options: ["Move it back without saying anything", "Explain you are moving it, return it to its usual place, and in future always tell them before moving objects", "Reassure them it is nearby and move on", "Leave it where it is now as it may be safer"], correctAnswer: 1 },
  { questionText: "Why is life history particularly useful when caring for someone with dementia?", options: ["It helps correct their confused beliefs", "Long-term memories are often preserved and accessible even when short-term memory is impaired", "It gives nurses important medical background", "It helps the person remember what happened yesterday"], correctAnswer: 1 },
  { questionText: "A service user is speaking but you need to leave in 2 minutes. What is the most person-centred approach?", options: ["Interrupt immediately and explain you must go", "Let them finish, reflect back what they said, then explain you need to go", "Start packing up your bag as they talk to signal you are leaving", "Ask them to save the conversation for next time"], correctAnswer: 1 },
  { questionText: "Which SOLER element refers to your body angle in relation to the service user?", options: ["O — Open posture", "S — Sit squarely facing the person", "L — Lean forward", "R — Relax"], correctAnswer: 1 },
  { questionText: "A service user asks repeatedly where their cat is. The validation approach is to:", options: ["Remind them they have asked before and it is tiring for staff", "Answer calmly each time as if for the first time", "Explain firmly that the cat is fine", "Distract immediately without answering"], correctAnswer: 1 },
  { questionText: "Which is an example of using life history for meaningful engagement?", options: ["Telling the service user about your own hobbies", "Playing music from the 1950s to a service user who was a dance teacher then", "Suggesting they try a new activity they have never done before", "Reading to them from a book on a random topic"], correctAnswer: 1 },
  { questionText: "A service user discloses during conversation that a family member has been hitting them. You should:", options: ["Promise to keep it confidential so they trust you", "Thank them for telling you, document the exact words, and report to your manager immediately", "Ask them if they want you to report it first", "Approach the family member directly"], correctAnswer: 1 },
];

// ══ DEMENTIA & COGNITIVE SUPPORT ══════════════════════════════════════════

const DEM_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "Dementia awareness": {
    content: `## Dementia Awareness

Dementia is not a single disease — it is an umbrella term for a group of conditions characterised by progressive cognitive decline severe enough to affect daily life. Understanding what dementia is, and what it is not, is the foundation of excellent dementia care.

**CQC KLOE:** S2, C1, C2. **Care Certificate Standard 9** — Awareness of Mental Health, Dementia and Learning Disability.

## Types of Dementia

| Type | Characteristics |
|---|---|
| **Alzheimer's disease** (most common — 60–70%) | Gradual memory loss, especially short-term; later affects language, judgement, and behaviour |
| **Vascular dementia** | Caused by reduced blood flow to the brain; may progress in steps after strokes or TIAs |
| **Lewy body dementia** | Fluctuating cognition, visual hallucinations, Parkinson-like movement symptoms |
| **Frontotemporal dementia** | Personality and behaviour change; may be younger onset (50s–60s) |
| **Mixed dementia** | Most common in very old age — usually Alzheimer's plus vascular |

## What Dementia Is Not

- Dementia is **not a normal part of ageing** — though risk increases with age
- Dementia is **not the same as depression or delirium** — though all three can occur together
- People with dementia **retain feelings, personality, and individuality** throughout
- People with dementia **can make decisions** — capacity is decision and time specific

## Progression and Stages

Dementia is progressive. The rate varies greatly between individuals.

**Early stage:** Mild memory lapses, getting lost in familiar places, word-finding difficulty, mood changes. Person is largely independent.

**Middle stage:** Significant memory loss, confusion about time and place, need for help with daily activities, behavioural changes, wandering.

**Late stage:** High dependency, little verbal communication, difficulty swallowing, immobility, vulnerability to infection.

Understanding stage helps you set realistic expectations and tailor your support.

## Impact on Daily Living

Dementia affects:
- **Memory** — especially short-term; long-term often preserved longer
- **Language** — word-finding difficulties; eventually communication becomes non-verbal
- **Orientation** — confusion about time, place, and person
- **Visuospatial ability** — difficulty judging distances, navigating space (affects falls risk)
- **Executive function** — planning, sequencing tasks, decision-making
- **Behaviour and personality** — changes are caused by the disease, not wilful behaviour

## Delirium vs Dementia vs Depression

These three conditions are frequently confused.

| Feature | Dementia | Delirium | Depression |
|---|---|---|---|
| Onset | Gradual, over months/years | Sudden, hours or days | Usually gradual |
| Consciousness | Alert | Often fluctuating | Alert |
| Cause | Neurodegeneration | Acute illness, infection, medication | Psychological |
| Reversible? | No | Yes (if cause treated) | Often yes |

A person with dementia who becomes suddenly much more confused may have **delirium** caused by a UTI, chest infection, or medication change. This requires urgent medical assessment — report to your manager immediately.`,

    workbook: `## Learner Workbook — Dementia Awareness

---

### Activity 1 — Types of dementia

Without looking at your notes, name three types of dementia and one key characteristic of each:

| Type | Key characteristic |
|---|---|
| | |
| | |
| | |

---

### Activity 2 — Delirium vs dementia

Mrs G has Alzheimer's disease. Today she is much more confused than usual, seems to be seeing things, and is very agitated. This is sudden — she was her usual self yesterday.

Is this most likely dementia progression or delirium? What action should you take?

---

### Activity 3 — Reflection

Think about a service user with dementia you support. In which stage would you say they are? How does understanding the stage help you adapt your care?`,

    lessonQuestions: [
      {
        question: "A service user with dementia is suddenly much more confused, agitated, and has a high temperature. This most likely indicates:",
        options: ["Normal dementia progression", "Delirium caused by an acute illness such as a UTI or infection — report to your manager urgently", "A mental health crisis requiring a psychiatric referral", "They need more stimulation from activities"],
        correctIndex: 1,
        explanation: "Sudden deterioration in a person with dementia is a red flag for delirium caused by an acute condition. Delirium is a medical emergency that requires urgent assessment. Always report sudden changes.",
      },
      {
        question: "Which type of dementia is characterised by visual hallucinations and Parkinson-like movement symptoms?",
        options: ["Alzheimer's disease", "Vascular dementia", "Lewy body dementia", "Frontotemporal dementia"],
        correctIndex: 2,
        explanation: "Lewy body dementia is associated with fluctuating cognition, visual hallucinations, and Parkinson-like features (tremor, rigidity). It is important because some antipsychotic medications used in other dementias can be fatal in people with Lewy body dementia.",
      },
      {
        question: "Dementia is best described as:",
        options: ["A normal part of ageing affecting everyone eventually", "A single disease causing memory loss", "An umbrella term for a group of progressive conditions that affect cognition, behaviour, and daily living", "A mental health condition that can be treated with therapy"],
        correctIndex: 2,
        explanation: "Dementia encompasses many conditions with different causes and presentations. It is not normal ageing and not a single disease. This distinction matters for person-centred care planning.",
      },
    ],
  },

  "Sundowning": {
    content: `## Sundowning

Sundowning — also called late-day confusion or sundown syndrome — describes a pattern of increased confusion, agitation, or distress that occurs in the late afternoon and evening in people with dementia. It is one of the most challenging aspects of dementia care for families and care workers.

**CQC KLOE:** C1, S2. **Care Certificate Standard 9**.

## What Is Sundowning?

Sundowning is not a separate diagnosis but a pattern of behaviour. It typically involves:
- Increased confusion and disorientation as daylight fades
- Agitation, restlessness, and pacing
- Calling out or shouting
- Attempts to leave the home
- Increased suspicion or anxiety
- Mood changes — tearfulness, anger, or fear

It is most common in the middle and later stages of Alzheimer's disease, but can occur in other dementias.

## Why Does It Happen?

The exact cause is not fully understood, but contributing factors include:

- **Disrupted circadian rhythm** — dementia affects the brain's internal clock
- **Fatigue** — cognitive effort throughout the day becomes exhausting; reserves are lowest in the evening
- **Reduced light** — fading natural light creates disorientation (shadows become threatening)
- **Increased background activity** — shift changes, family activity, cooking smells, noise
- **Hunger and thirst** — low blood sugar can worsen confusion
- **Pain or infection** — always consider these as aggravating factors

## Recognising Sundowning

Know the person's usual pattern. If sundowning is documented in the care plan, you will know to anticipate it at early-evening visits. Watch for early signs — restlessness, repeated questions, seeking exits — before full agitation develops.

## Management Strategies

### Environmental adjustments
- **Increase lighting** in the late afternoon — full-spectrum or daylight bulbs can reduce disorientation
- **Draw curtains before dusk** — eliminating dark windows reduces shadow distortion
- **Reduce noise and activity** — minimise visitors and TV volume in the early evening
- **Create a familiar, consistent environment** — familiar objects and photos

### Routines and activities
- **Maintain a regular daily routine** — predictability reduces anxiety
- **Plan calming activities for late afternoon** — folding, listening to familiar music, looking at photo albums
- **Avoid stimulating or demanding activities** in the evening
- **Ensure the person has eaten and drunk** in the late afternoon

### Communication
- **Speak calmly and slowly**
- **Validate feelings** rather than correcting or reasoning
- **Offer reassurance** without disputing their reality
- **Try reminiscence** — familiar stories from long-term memory are often accessible

### Physical comfort
- Check for pain, hunger, thirst, full bladder, or the need to use the toilet
- A light snack and a warm, familiar drink in the early evening can help

## What Not To Do

- Do not argue or reason against the person's reality
- Do not restrain — this significantly increases agitation and raises safeguarding concerns
- Do not expose them to more stimulation as a distraction (loud TV, many people)

## Documenting and Reporting

Document every episode — time, duration, triggers you identified, interventions used, and outcome. This information helps build an effective care plan. If sundowning is worsening or becoming more dangerous, report to your manager.`,

    workbook: `## Learner Workbook — Sundowning

---

### Activity 1 — Trigger identification

For each trigger, suggest one environmental or care-based response:

| Trigger | Suggested response |
|---|---|
| Room getting dark in the evening | |
| Hunger and low blood sugar | |
| Loud TV and busy household | |
| Fatigue after a long day | |

---

### Activity 2 — Scenario

Mrs A has Alzheimer's and her care plan notes sundowning from 4pm. You arrive at 4:30pm and she is pacing, anxious, and saying she needs to "get home." Describe your approach step by step:

Step 1:
Step 2:
Step 3:
Step 4:

---

### Activity 3 — Documentation

Write a care note for the above scenario that would be useful for the next care worker who visits:`,

    lessonQuestions: [
      {
        question: "It is 5pm and a service user with dementia is becoming increasingly agitated and is trying to leave the house. Which action is most appropriate?",
        options: ["Physically block the doorway to keep them safe", "Turn on more lights, offer a familiar snack and drink, speak calmly, and validate their feelings", "Call 999 as this is a behavioural emergency", "Increase TV volume to provide stimulation and distraction"],
        correctIndex: 1,
        explanation: "Physical blocking raises safeguarding concerns and escalates agitation. Increasing lighting, providing comfort, using validation, and reducing stimulation are the correct evidence-based responses to sundowning.",
      },
      {
        question: "Which of the following is a known contributing factor to sundowning?",
        options: ["Too much physical activity", "Disrupted circadian rhythm and the effect of fading light on orientation", "Being given too many choices during the day", "Visiting from family members in the morning"],
        correctIndex: 1,
        explanation: "Dementia disrupts the brain's internal clock, and fading light increases disorientation. This combination — alongside fatigue accumulated through the day — underlies the sundowning pattern.",
      },
      {
        question: "What is the most useful thing to document after a sundowning episode?",
        options: ["How distressed you were managing it", "The time, duration, triggers identified, interventions tried, and outcome", "Only the worst moments to flag it as a safeguarding concern", "A request for the person to be moved to residential care"],
        correctIndex: 1,
        explanation: "Detailed documentation of patterns, triggers, and what worked helps build an effective care plan and informs all workers supporting the person. It is also essential if a clinical review is needed.",
      },
    ],
  },

  "Distressed behaviours": {
    content: `## Distressed Behaviours in Dementia

What is often called "challenging behaviour" in dementia is better understood as **distress expressed through behaviour**. The behaviour is a communication — it tells you something is wrong, uncomfortable, or unmet. Your job is to be a detective.

**CQC KLOE:** C1, S2. **Care Certificate Standard 9**. **NICE NG97** — Dementia care.

## Reframing "Challenging Behaviour"

The term "challenging behaviour" implies the problem is with the person. Modern dementia care uses the term **distressed behaviour** or **behaviour that challenges** to remind us that:
- The behaviour has a cause
- The cause is usually unmet need, pain, or environmental trigger
- The response lies with the care environment and the team — not with the person

## Common Forms of Distressed Behaviour

| Behaviour | Possible unmet need or cause |
|---|---|
| Shouting or calling out | Pain, loneliness, fear, wanting attention |
| Repetitive questioning | Anxiety, fear, memory impairment |
| Pacing and wandering | Restlessness, former habit (e.g. walking to work), looking for something/someone |
| Resisting personal care | Fear, pain, feeling exposed or violated, not understanding what is happening |
| Physical aggression | Fear, pain, feeling threatened or cornered |
| Sexual disinhibition | Effect of dementia on social inhibition |
| Hoarding or rummaging | Looking for something important (keys, purse), former habit |

## The ABC Approach

When trying to understand a distressed behaviour, use the **ABC framework**:

- **A — Antecedent:** What happened *before* the behaviour? (What was the trigger?)
- **B — Behaviour:** What exactly did the person do? (Describe specifically, not judgementally)
- **C — Consequence:** What happened *after*? (Did it escalate? Was it resolved? How?)

Completing an ABC record gives the care team the information to identify patterns and address the underlying cause.

## Common Triggers

- **Pain** — often unrecognised and undercommunicated in dementia; consider any invasive or uncomfortable care task
- **Fear** — misidentifying the care worker, unfamiliar faces or environments
- **Sensory triggers** — noise, temperature, uncomfortable clothing
- **Unmet physical needs** — hunger, thirst, full bladder
- **Environmental change** — different worker, rearranged room, different routine
- **Previous trauma** — events from the person's past may be re-experienced

## De-escalation Strategies

1. **Stay calm** — your own anxiety will transfer to the person
2. **Give space** — do not crowd or corner; approach from the front, slowly
3. **Use a low, soft tone** — match your calm to theirs, not their agitation
4. **Use their preferred name**
5. **Validate the feeling** — *"I can see you're frightened. I'm here to help you."*
6. **Offer a choice** — *"Would you like to sit down or stay standing?"* — small choices restore a sense of control
7. **Distract with a familiar activity** or stimulus (music, photo album)
8. **Stop the task** if it is triggering distress — personal care can wait if it is causing escalating distress
9. **Withdraw and return later** — sometimes presence itself is the trigger

## What You Must Never Do

- Restrain physically — this is unlawful unless it is the only way to prevent imminent serious harm, and must be reported as a use of restraint
- Raise your voice
- Mock, threaten, or ignore the person
- Give in to distress in a way that rewards it (this is a clinical decision, not a care worker decision)

## Safety and Reporting

If a person becomes physically aggressive, prioritise your own safety and theirs. Do not put yourself at serious risk. Remove yourself if necessary and call your manager. Document every incident.`,

    workbook: `## Learner Workbook — Distressed Behaviours

---

### Activity 1 — ABC record

Think of a recent incident where a service user showed a distressed behaviour. Complete the ABC record:

- **Antecedent** (what happened before):
- **Behaviour** (describe specifically and objectively):
- **Consequence** (what happened after):

What do you think the underlying need or trigger was?

---

### Activity 2 — Behaviour to need

Match each behaviour to its most likely unmet need:

| Behaviour | Most likely unmet need |
|---|---|
| Resisting personal care, shouting "get off me" | |
| Repeatedly asking for mum | |
| Pacing and trying to open the front door | |
| Refusing food at every meal | |

*(Options: loneliness/anxiety; fear of being touched/pain; restlessness/looking for something; difficulty swallowing/dental pain)*

---

### Activity 3 — De-escalation script

Write out exactly what you would say and do if a service user became very distressed and aggressive during a morning wash. Use the de-escalation steps from this lesson:`,

    lessonQuestions: [
      {
        question: "A service user becomes very agitated every time you try to help them brush their teeth. Using the ABC approach, the most important first step is:",
        options: ["Document the behaviour and accept it as inevitable", "Identify what happens immediately before the agitation (the antecedent) to find the trigger", "Stop offering oral care as it distresses them", "Refer to the GP for medication to reduce agitation"],
        correctIndex: 1,
        explanation: "The ABC approach starts with identifying the antecedent (trigger). Understanding what specifically causes the distress — pain, fear of the toothbrush, water temperature, not understanding the task — allows you to address the root cause.",
      },
      {
        question: "A service user is becoming increasingly agitated during a personal care task and raises a hand towards you. You should:",
        options: ["Firmly tell them this behaviour is not acceptable", "Restrain their hand gently", "Step back, give space, use a calm tone, offer to pause the task, and report the incident", "Call 999 immediately"],
        correctIndex: 2,
        explanation: "De-escalation means creating safety and space, not confrontation. Stepping back, pausing the task, using calm communication, and reporting to your manager (with an ABC record) is the correct response.",
      },
      {
        question: "Distressed behaviour in dementia is best understood as:",
        options: ["Deliberate manipulation by the person", "A communication of an unmet need, pain, or environmental trigger that requires investigation", "A sign of worsening dementia that requires medication", "Behaviour that is unavoidable and cannot be addressed"],
        correctIndex: 1,
        explanation: "All behaviour communicates something. Distressed behaviour in dementia is always a response to something — an unmet need, pain, fear, or environment. The professional response is investigation, not just management.",
      },
    ],
  },

  "Reminiscence and orientation": {
    content: `## Reminiscence and Orientation

Two of the most effective non-pharmacological approaches to supporting people with dementia are reminiscence therapy and reality orientation. Understanding both — and when each is appropriate — is an important tool in person-centred dementia care.

**CQC KLOE:** C1, W1. **Care Certificate Standard 9**.

## Reminiscence

Reminiscence involves encouraging people to recall and share memories from their past. It draws on the relative preservation of long-term memory in many forms of dementia.

### Benefits of reminiscence

- Stimulates cognitive engagement
- Improves mood and reduces depression
- Reinforces identity and self-worth
- Reduces agitation and distress
- Creates meaningful social connection

### Reminiscence in practice

You do not need formal resources to use reminiscence — everyday conversation can be reminiscence-based:
- *"I know you used to be a great gardener. What did you grow?"*
- *"You have a beautiful photo here — tell me about it."*
- *"What was Christmas like when your children were small?"*

**Reminiscence prompts:**
- Photographs and photo albums
- Music from the person's era (1940s, 1950s, 1960s)
- Familiar objects (a tool, a piece of fabric, a recipe card)
- Scents (lavender, baking smells)
- News from significant periods

### Sensitive areas

Some memories are painful — bereavement, trauma, difficult relationships. Follow the person's lead. If a subject causes distress, change direction gently. Do not force exploration of painful memories.

### Formal reminiscence

Formal reminiscence groups or reminiscence boxes (curated collections of objects from a particular era) are sometimes used in structured care settings. You may have access to these through your manager.

## Reality Orientation (RO)

Reality orientation provides repeated information about time, place, and person to reduce confusion. It is most effective for people in the early stages of dementia.

### Gentle reality orientation

- Boards displaying the day, date, weather, and coming events
- Clocks and calendars in the person's view
- Consistent labelling of rooms and objects
- Calm, repeated reminders: *"Today is Tuesday — I'll be coming tomorrow as well."*

### When not to use reality orientation

For people in moderate or advanced dementia who are distressed, forceful reality orientation — insisting on the correct date or correcting a firmly held belief — causes distress without benefit. In these situations, **validation is preferable to reality orientation** (see Validation lesson).

The key question is: will correcting this help the person? If the answer is no, validation or reminiscence is more appropriate.

## Cognitive Stimulation

Both reminiscence and reality orientation are forms of **cognitive stimulation** — engaging the brain in activities that promote thinking and social engagement. This has been shown to slow cognitive decline and improve quality of life.

Other cognitive stimulation activities:
- Word games appropriate to the person's ability
- Sorting tasks (matching pairs, arranging objects)
- Music — singing known songs
- Gentle craft activities

Always adapt the activity to the person's current ability — activities that are too easy are patronising; activities that are too hard cause frustration.`,

    workbook: `## Learner Workbook — Reminiscence and Orientation

---

### Activity 1 — Reminiscence prompts

For a service user you support, identify:

1. Three topics from their life history you could use for reminiscence:
   -
   -
   -

2. One music artist or era that might connect to their memories:

3. One physical object in their home that could prompt a memory:

---

### Activity 2 — RO vs validation

For each situation, decide whether reality orientation or validation is more appropriate and explain why:

1. A person in early dementia keeps forgetting the day of the week and asks every morning.
   → Approach:
   → Why:

2. A person in moderate dementia is distressed and believes she needs to collect her children from school.
   → Approach:
   → Why:

---

### Activity 3 — Activity planning

Plan a 15-minute reminiscence activity for a service user who used to be a cook. Include what you would use as prompts, what questions you would ask, and how you would adapt if they became tired:`,

    lessonQuestions: [
      {
        question: "Which type of memory is most often preserved in the early and middle stages of dementia?",
        options: ["Short-term memory for recent events", "Long-term memory for events from earlier in life", "Procedural memory for new tasks", "Working memory for current tasks"],
        correctIndex: 1,
        explanation: "Long-term memory — particularly for events from early and middle life — is often better preserved than short-term memory in Alzheimer's and many other dementias. This is the basis for reminiscence therapy.",
      },
      {
        question: "A service user in the early stage of dementia frequently forgets what day it is. Which approach is most appropriate?",
        options: ["Validate their confusion and do not correct it", "Reality orientation — gently remind them of the day and use a visible calendar or board", "Ignore the confusion as it is not important", "Discuss it with the family rather than engaging directly"],
        correctIndex: 1,
        explanation: "In early dementia, gentle reality orientation can be helpful and is not distressing. A visible calendar, clock, and daily reminders support orientation. In moderate-advanced dementia, validation becomes more appropriate than correction.",
      },
      {
        question: "You are doing reminiscence with a service user and they become upset when you mention their late husband. What should you do?",
        options: ["Continue — working through emotions is therapeutic", "Change direction gently and follow the person's lead away from the distressing topic", "Stop all reminiscence as it has caused harm", "Document it as a safeguarding concern"],
        correctIndex: 1,
        explanation: "Reminiscence should follow the person's emotional response. Distressing topics should be gently redirected. Reminiscence is beneficial but must always be sensitive to the individual's reactions.",
      },
    ],
  },

  "Supporting independence": {
    content: `## Supporting Independence in Dementia

A diagnosis of dementia does not mean a person loses all their abilities overnight. One of the most important principles of dementia care is enabling people to maintain their skills, independence, and sense of purpose for as long as possible.

**CQC KLOE:** C2, R2, W1. **Care Act 2014** — wellbeing principle. **Care Certificate Standard 5** — Person-centred care.

## Why Independence Matters

- **Maintains skills** — abilities that are not used are lost more quickly
- **Supports identity and self-worth** — doing things for yourself affirms who you are
- **Improves mood and reduces depression** — helplessness is a major driver of depression in dementia
- **Reduces behavioural distress** — people with a sense of purpose and agency are less likely to become agitated
- **Legal and ethical** — the Mental Capacity Act requires that capacity is assumed and maximised; care must be least restrictive

## The Enabling Approach

An enabling approach asks: *"What can this person do? How can I support them to do it?"* — rather than *"What needs doing? I'll do it."*

**Doing with, not doing for.**

In practice:
- **Identify retained abilities** — read the care plan and observe; abilities fluctuate
- **Break tasks into smaller steps** — a person may not be able to make a full meal but can peel a potato or stir the soup
- **Give verbal prompts rather than physical assistance** where possible — *"Can you lift your arm for me?"* rather than lifting it yourself
- **Allow extra time** — rushing causes anxiety and increases error; time pressure is the enemy of independence
- **Praise effort, not outcome** — *"That was brilliant, thank you"* reinforces participation

## Practical Examples

| Activity | Enabling approach |
|---|---|
| Dressing | Lay out clothes in order; hand them one item at a time; offer the garment and wait |
| Making tea | Support the steps they can manage (pressing the button, stirring); you handle the boiling water |
| Eating | Encourage self-feeding with adaptive cutlery; only assist when the person stops or asks |
| Oral care | Give them the toothbrush and guide hand if needed; don't do it for them |
| Conversation | Allow processing time; finish sentences only if invited |

## Risk and Independence

There is a tension between safety and independence that must be navigated carefully.

The law (Mental Capacity Act 2005) is clear: a person with capacity has the right to make decisions that others consider unwise or risky. A person without full capacity is entitled to the least restrictive option.

**Positive risk-taking** means enabling a person to take manageable risks to maintain quality of life, rather than restricting all activity in the name of safety.

Example: A person with mild dementia who is at moderate falls risk still has the right to continue gardening if they want to. The team may add a garden mat, a seat, and a check-in system — but cannot simply ban the activity.

If you have concerns about safety, raise them with your manager to review the care plan. Do not unilaterally restrict independence.

## Fluctuation

Abilities fluctuate in dementia — they may be worse in the morning, when fatigued, or when unwell. Plan care for the person's best time of day where possible. What someone cannot do today they may manage next week — keep checking.

## Documentation

Document what the person did themselves at each visit. This informs care plan reviews and ensures the team consistently enables rather than assumes dependency.`,

    workbook: `## Learner Workbook — Supporting Independence

---

### Activity 1 — Enabling audit

Choose one service user you support with dementia. For each area, write what they can currently do themselves versus what you assist with:

| Area | Can do themselves | I assist with |
|---|---|---|
| Dressing | | |
| Eating | | |
| Oral care | | |
| Making a drink | | |

---

### Activity 2 — Positive risk-taking scenario

Mrs H has mild dementia and uses a walking frame. She loves to water her houseplants each morning. Her daughter has asked you to stop her doing this because "she might fall."

How do you respond to the daughter's request? What does the law say? What enabling approach might you suggest?

---

### Activity 3 — Reflection

Think of a task you currently do for a service user that they might be able to do with support. What would change if you adopted an enabling approach?`,

    lessonQuestions: [
      {
        question: "What does 'doing with, not doing for' mean in dementia care?",
        options: ["Completing all tasks alongside the person for efficiency", "Supporting the person to do as much as they can themselves rather than taking over", "Asking the person's family to help with all care tasks", "Sharing care tasks equally between staff"],
        correctIndex: 1,
        explanation: "An enabling approach means identifying what the person can do and supporting them to do it — not assuming dependence and taking over. This maintains skills, dignity, and wellbeing.",
      },
      {
        question: "A person with dementia wants to continue making their own breakfast even though they sometimes forget steps. According to the Mental Capacity Act, you should:",
        options: ["Stop them for safety — they may hurt themselves", "Support them to manage as much as possible using a least-restrictive approach, addressing specific risks through the care plan", "Refer to the GP for a capacity assessment before they do anything independently", "Inform their family and let them decide"],
        correctIndex: 1,
        explanation: "The MCA requires the least restrictive option. The person's wish to make breakfast should be enabled with appropriate support. Wholesale restriction without capacity assessment is unlawful.",
      },
      {
        question: "A service user with dementia managed to dress herself last week but today cannot. This is most likely because:",
        options: ["She is pretending to need help", "Abilities fluctuate in dementia — today is a worse day; this is normal", "Her dementia has suddenly progressed significantly", "She needs more staff time permanently now"],
        correctIndex: 1,
        explanation: "Fluctuation is characteristic of dementia. Abilities vary with fatigue, time of day, health, and mood. Never assume a bad day is permanent — always reassess and enable based on current capacity.",
      },
    ],
  },
};

export const DEM_QUIZ: QQ[] = [
  { questionText: "What is the most common type of dementia?", options: ["Vascular dementia", "Lewy body dementia", "Alzheimer's disease", "Frontotemporal dementia"], correctAnswer: 2 },
  { questionText: "A person with dementia becomes suddenly and significantly more confused within hours. This most likely indicates:", options: ["Rapid dementia progression", "Delirium caused by an acute condition such as a UTI — report urgently", "Sundowning", "A normal bad day"], correctAnswer: 1 },
  { questionText: "What does validation mean when applied to dementia care?", options: ["Confirming the person's beliefs are factually correct", "Acknowledging the emotional reality and feelings behind what the person expresses", "Agreeing with everything the person says", "Checking their capacity formally"], correctAnswer: 1 },
  { questionText: "A person with dementia says they need to go to work. Using the enabling approach, you should:", options: ["Correct them firmly — they have retired", "Engage with the underlying feeling of purpose and redirect to a meaningful activity", "Agree that they do need to go and then distract", "Call their family to manage the situation"], correctAnswer: 1 },
  { questionText: "Which type of memory is often best preserved in early dementia?", options: ["Short-term memory", "Working memory", "Long-term memory for events from earlier in life", "Memory for yesterday's events"], correctAnswer: 2 },
  { questionText: "Sundowning is best managed by:", options: ["Increasing stimulation with visitors and loud TV in the evening", "Increasing lighting, reducing noise, offering comfort, and using validation", "Restricting the person to their room after 4pm", "Giving them medication to sedate them until morning"], correctAnswer: 1 },
  { questionText: "The ABC approach in dementia care stands for:", options: ["Ability, Behaviour, Care", "Antecedent, Behaviour, Consequence", "Assessment, Behaviour, Communication", "Awareness, Boundaries, Communication"], correctAnswer: 1 },
  { questionText: "Reality orientation is most appropriate for:", options: ["People in moderate-advanced dementia who are distressed", "People in the early stages of dementia who are still able to process and benefit from orienting information", "All stages of dementia equally", "People who have never had dementia but are confused"], correctAnswer: 1 },
  { questionText: "What does 'doing with, not doing for' mean in practice?", options: ["Completing tasks at the same time as another staff member", "Supporting the person to do as much as they can themselves rather than taking over", "Doing tasks quickly together to save time", "Sharing tasks equally with the service user"], correctAnswer: 1 },
  { questionText: "A service user in moderate dementia is distressed and believes her late mother is waiting for her. Using best practice, you should:", options: ["Firmly remind her that her mother died many years ago", "Use validation — acknowledge her feeling and engage with the emotional content without correcting the belief", "Call a psychiatrist as this is a hallucination", "Agree her mother is waiting and that she will see her soon"], correctAnswer: 1 },
];

// ══ MENTAL CAPACITY & CONSENT ══════════════════════════════════════════════

const MCA_RICH: Record<string, { content: string; workbook: string; lessonQuestions: LQ[] }> = {

  "MCA principles": {
    content: `## The Mental Capacity Act 2005 — Core Principles

The Mental Capacity Act 2005 (MCA) is the legal framework that governs decision-making for adults in England and Wales who may lack capacity. Every care worker in the UK must understand its five principles — they apply every day to countless care decisions.

**Care Certificate Standard 7** (Privacy and Dignity), **Standard 9** (Dementia and Mental Health). **CQC KLOE:** S1, S2.

## The Five Principles

### Principle 1: Assume capacity

Every adult must be assumed to have capacity to make decisions **unless it is established that they lack capacity**. You cannot assume a person lacks capacity because of their diagnosis, age, or how they communicate.

Example: A person with dementia can still have capacity to decide what they want for breakfast, whether they want a bath, and who they want to talk to — even if they lack capacity for a complex financial decision.

### Principle 2: Support decision-making

A person must be given all practicable help to make their own decision before it is concluded that they lack capacity.

This means:
- Using accessible language or pictures
- Choosing the right environment and time of day
- Involving a trusted person
- Providing information in stages
- Using communication aids

### Principle 3: The right to make unwise decisions

A person with capacity has the right to make a decision others consider unwise or risky. You cannot override someone's choice just because you think it is wrong.

Example: A person with capacity who chooses to eat cake every day despite diabetes has the right to make that choice. You can inform them, offer alternatives, and document it — but not override it.

### Principle 4: Best interests

Any decision made on behalf of a person who lacks capacity must be in that person's **best interests** — not in the interests of staff, the family, or the organisation.

Best interests considers the person's:
- Known wishes and feelings
- Values and beliefs
- What they would have wanted when they had capacity
- The least restrictive option

### Principle 5: Least restrictive option

Where it is necessary to act for someone who lacks capacity, the action taken must be the least restrictive of their rights and freedoms.

Example: If a person with dementia needs to be supported to take medication, the least restrictive option is verbal prompting first, then physical support — not immediately crushing medication into food without consent.

## Capacity Is Decision-Specific

Capacity is **not global** — a person can have capacity for one decision but lack it for another. It is also **not permanent** — capacity can fluctuate (better in the morning, worse when unwell).

The test for capacity (two-stage):
1. **Diagnostic threshold:** Is there an impairment of, or disturbance in, the functioning of the mind or brain?
2. **Functional test:** As a result, is the person unable to: understand the information? Retain it long enough to decide? Use and weigh it? Communicate the decision?

A care worker does not formally assess capacity — that is a clinical role. But you must recognise when capacity may be an issue and raise it with your manager.`,

    workbook: `## Learner Workbook — MCA Principles

---

### Activity 1 — Principles matching

Match each scenario to the MCA principle it most directly applies to:

| Scenario | Principle |
|---|---|
| A service user with dementia is assumed to be unable to decide anything | |
| You want to move a service user to a care home "for their own good" without involving them | |
| A service user with capacity refuses to take prescribed medication | |
| A service user who struggles to communicate is given information using pictures before a decision is made | |

*(Principles: 1-Assume capacity; 2-Support decision-making; 3-Right to unwise decisions; 4-Best interests; 5-Least restrictive)*

---

### Activity 2 — True or false

| Statement | T/F |
|---|---|
| Once a person has dementia they lose all decision-making rights | |
| Capacity must be established as lacking before removing a person's right to decide | |
| A person with capacity can choose to refuse medication | |
| The best interests of the family take priority in an MCA decision | |
| Capacity can fluctuate from day to day | |

---

### Activity 3 — Reflection

Think of a situation in your work where the MCA applied. Which principle was most relevant and how was it (or should it have been) applied?`,

    lessonQuestions: [
      {
        question: "A person has a diagnosis of dementia. Under the MCA you should:",
        options: ["Assume they lack capacity for all decisions", "Assume they have capacity unless specifically established otherwise for a particular decision", "Ask their family to make all decisions on their behalf", "Wait for a formal capacity assessment before any decision is made"],
        correctIndex: 1,
        explanation: "Principle 1 of the MCA requires that capacity is assumed unless established otherwise. Dementia does not automatically mean lack of capacity — it is decision-specific and must be assessed for each decision.",
      },
      {
        question: "A person with capacity insists on eating a diet their GP has warned against. According to the MCA you should:",
        options: ["Override their choice as the GP's advice must be followed", "Respect their choice — adults with capacity have the right to make decisions others consider unwise", "Report this to the safeguarding team", "Contact their next of kin to persuade them"],
        correctIndex: 1,
        explanation: "Principle 3 — the right to make unwise decisions — is clear. A person with capacity can refuse or choose against medical advice. Document the discussion, inform the manager, but do not override the choice.",
      },
      {
        question: "What does 'least restrictive option' mean in practice?",
        options: ["The option that takes the least time", "The action that limits the person's rights and freedoms as little as possible while achieving the aim", "The cheapest option for the organisation", "The option the family prefers"],
        correctIndex: 1,
        explanation: "Principle 5 requires that any intervention on behalf of someone who lacks capacity restricts their freedom as little as necessary. This guides decisions about care, restriction of movement, and medication approaches.",
      },
    ],
  },

  "Best-interest decisions": {
    content: `## Best-Interest Decisions

When a person lacks capacity to make a specific decision, someone else must make it for them. The MCA requires that this decision is made in the person's **best interests** — a carefully defined legal test, not just a well-meaning guess.

**MCA 2005, Section 4.** CQC KLOE: S1, S2.

## The Best-Interest Checklist (Section 4 MCA)

When making a best-interest decision, you must consider:

1. **The likelihood that the person will regain capacity** — if so, can the decision wait?
2. **The person's past and present wishes and feelings** — particularly any written statement made when they had capacity (advance statement)
3. **The person's values and beliefs** — religious, cultural, lifestyle values
4. **Any other relevant factors** the person would have considered
5. **The views of anyone named by the person** as someone to be consulted, including:
   - Court-appointed deputy
   - Attorney under a Lasting Power of Attorney (LPA)
   - Family members and close friends
   - Independent Mental Capacity Advocate (IMCA) in serious decisions without family

**The decision-maker must not be motivated by a desire to bring about the person's death** (this provision applies to decisions about life-sustaining treatment).

## Least Restrictive

Within best interests, the least restrictive option principle still applies. Even when acting in someone's best interests, the intervention must restrict their freedom as little as possible.

## Who Makes Best-Interest Decisions?

The decision-maker depends on the nature of the decision:
- **Everyday care decisions** (what to eat, what to wear, daily hygiene) — the care worker or care team
- **Financial decisions** — an attorney under a Property and Affairs LPA, or a Court of Protection deputy
- **Healthcare decisions** — the responsible clinician, involving family/LPA as appropriate
- **Serious medical treatment** — the senior clinician; an IMCA must be involved if there is no one to consult

**As a care worker** you make best-interest decisions for everyday care matters. You are not making complex medical decisions.

## Lasting Power of Attorney

An LPA is a legal document allowing a person to appoint someone to make decisions on their behalf if they lose capacity.

- **Property and Financial Affairs LPA** — covers financial decisions; can be used before capacity is lost if the donor chooses
- **Health and Welfare LPA** — covers health and personal welfare decisions; can only be used once the person lacks capacity

A Health and Welfare LPA holder must be consulted before healthcare decisions are made. **Always check the care plan for LPA details.**

## Advance Statements and Advance Decisions

- **Advance statement** — a written record of the person's wishes and preferences; not legally binding but must be taken seriously in best-interest decisions
- **Advance decision to refuse treatment (ADRT)** — legally binding refusal of specific treatment; must be in writing, signed, and witnessed; overrides clinical judgement if valid and applicable

If you see an advance statement or ADRT in a home, report it to your manager immediately so it can be incorporated into the care plan.

## Documentation

All best-interest decisions should be documented:
- What the decision was
- Why the person lacked capacity for this decision
- Who was consulted
- What the person's wishes were
- What decision was made and why it is in their best interests`,

    workbook: `## Learner Workbook — Best-Interest Decisions

---

### Activity 1 — Checklist application

Mrs K has moderate dementia and needs a new mattress. She cannot communicate her preference. Using the best-interest checklist, list what you would consider:

1. Past/present wishes:
2. Values and beliefs:
3. People to consult:
4. Least restrictive option:

---

### Activity 2 — LPA awareness

While supporting a service user you find a folder on their bookshelf labelled "My LPA." What should you do and why?

---

### Activity 3 — Scenario

A service user without capacity refuses their morning medication, pulling away from the care worker. The care worker decides it is "in their best interests" to crush it into their breakfast without telling them.

Identify what is wrong with this approach and what should happen instead:`,

    lessonQuestions: [
      {
        question: "What is the primary purpose of a best-interest decision under the MCA?",
        options: ["To do what the family wants for the person", "To do what is in the interest of the person who lacks capacity, based on their known wishes, values, and the least restrictive option", "To do what the care team thinks is most efficient", "To follow the GP's instructions exactly"],
        correctIndex: 1,
        explanation: "Best interests are determined by the person's own wishes, values, and what they would have wanted — not the preferences of family, staff, or the organisation. The least restrictive option within that framework applies.",
      },
      {
        question: "A Health and Welfare LPA document is found at a service user's home. What should you do?",
        options: ["File it away safely and do not mention it", "Take it home to read", "Report it immediately to your manager so it can be incorporated into care planning", "Ask the attorney named in the LPA to come and make all care decisions immediately"],
        correctIndex: 2,
        explanation: "An LPA must be incorporated into the care plan. The person named as attorney has a legal right to be consulted about health and welfare decisions. Your manager needs to know it exists.",
      },
      {
        question: "An advance decision to refuse treatment (ADRT) that is valid and applicable is:",
        options: ["Advisory only — the clinical team can override it", "Legally binding and must be respected even if it results in the person's death", "Only valid if the family agrees with it", "Only applicable in hospital settings"],
        correctIndex: 1,
        explanation: "A valid and applicable ADRT is as legally binding as a contemporaneous refusal by a person with capacity. It must be respected even if it means withholding treatment. Report any ADRT you find in a home immediately.",
      },
    ],
  },

  "Covert medication awareness": {
    content: `## Covert Medication Awareness

Covert medication means giving medication to a person without their knowledge — typically by hiding it in food or drink. This is an area of significant legal, ethical, and clinical complexity. Care workers must understand the framework that governs it.

**Legal basis:** Mental Capacity Act 2005 (best interests). **NICE NG97**. Medicines Act 1968.

## What Is Covert Medication?

Covert medication occurs when a medication is disguised — for example, crushed into food or dissolved in a drink — without the person being told they are receiving it.

It is fundamentally different from a care worker deciding on their own initiative to hide medication. Covert administration must always follow a formal, documented process.

## When Can Covert Medication Be Used?

Covert medication is only lawful when ALL of the following conditions are met:

1. **The person lacks capacity** to consent to taking the medication for that specific decision (capacity has been formally assessed)
2. **The medication is necessary** and a refusal is causing significant harm
3. **It is in the person's best interests** following a proper best-interest process (MCA Section 4)
4. **A prescribing clinician** (doctor, nurse prescriber) has authorised it
5. **A pharmacist** has confirmed the medication can safely be administered covertly (crushing some medications is dangerous)
6. **It is documented** in the care plan — including what is given, how, and why

## Your Role as a Care Worker

You do NOT decide to give medication covertly. This is a clinical decision made by a prescribing professional.

**Your role is:**
- To follow the documented covert medication plan in the care plan exactly
- To report if the person appears to be taking medication they are told they are not having (e.g. they notice it)
- To raise concerns if covert medication is being discussed but you do not see a documented plan
- To never administer covert medication outside a documented plan — this would be unlawful administration and an assault

## Signs of an Improper Process

Raise concerns with your manager immediately if:
- A family member or another care worker suggests crushing medication into food without any documented plan
- You are told to crush medication without seeing the prescriber's authorisation
- The care plan does not document the specific medication, method, or review date

## Ethical Dimension

Covert medication is ethically controversial even when lawful. It represents a significant restriction on a person's autonomy and dignity. The process must be:
- **Reviewed regularly** — has the person regained capacity? Is the medication still necessary?
- **Challenged if circumstances change** — raising concerns through supervision
- **Subject to the least restrictive principle** — has every effort been made to support the person to accept the medication openly?`,

    workbook: `## Learner Workbook — Covert Medication Awareness

---

### Activity 1 — True or false

| Statement | T/F |
|---|---|
| A care worker can decide to crush medication into food if a service user refuses it | |
| Covert medication requires a formal best-interest decision and prescriber authorisation | |
| A pharmacist must confirm the medication can be safely crushed | |
| Covert medication can be used whenever a service user is difficult about taking medication | |
| Covert medication must be documented in the care plan | |

---

### Activity 2 — Scenario

You arrive for a visit and a family member tells you the service user "refuses everything" and asks you to put their medication in their porridge without telling them. There is no care plan instruction about covert medication.

What do you do? Write your response step by step:

---

### Activity 3 — Reflection

Why do you think pharmacist involvement is required in a covert medication decision? What risk does it address?`,

    lessonQuestions: [
      {
        question: "A service user with dementia is refusing their medication. A family member asks you to crush it into their food. What should you do?",
        options: ["Comply — the family know what is best", "Refuse, and report to your manager — covert medication requires a formal documented plan from a prescribing clinician", "Ask the service user again three times and then comply", "Crush only the medication you think is most important"],
        correctIndex: 1,
        explanation: "Covert medication without a documented clinical authorisation is unlawful. A family member cannot authorise it. Report to your manager immediately so the correct process can be followed.",
      },
      {
        question: "Why must a pharmacist be involved before medication is administered covertly?",
        options: ["Pharmacists handle all medication decisions in home care", "Some medications cannot safely be crushed — doing so can destroy their effectiveness or cause harm", "Pharmacists provide the covert medication kit", "Pharmacists replace GPs for covert medication decisions"],
        correctIndex: 1,
        explanation: "Many medications are modified-release or enteric-coated and must not be crushed. Crushing can alter the dose delivery, cause mucosal damage, or render the drug inactive. Pharmacist confirmation is a clinical safety requirement.",
      },
      {
        question: "Who is responsible for authorising a covert medication plan?",
        options: ["The care worker who administers it", "A prescribing clinician (doctor or nurse prescriber), following a formal MCA best-interest process", "The service user's family", "The care manager alone"],
        correctIndex: 1,
        explanation: "Covert medication is a clinical decision requiring formal capacity assessment, best-interest process, and prescriber authorisation. The care worker implements an existing documented plan — they do not create one.",
      },
    ],
  },

  "Supporting decision-making": {
    content: `## Supporting Decision-Making

The MCA's second principle — that all practicable steps must be taken to support a person to make their own decision before concluding they lack capacity — is an active duty, not a passive observation. Supporting decision-making is a skill.

**MCA 2005, Section 1(3). Care Certificate Standard 7.** CQC KLOE: R2.

## Why Supporting Decision-Making Matters

If a person is assessed as lacking capacity without first receiving adequate support to make the decision, their autonomy has been unlawfully removed. This has serious legal and ethical consequences.

Supporting decision-making is also good practice for all service users — even those with full capacity benefit from clear information, good timing, and a supportive environment.

## Practical Strategies for Supporting Decision-Making

### Environment and timing
- Choose a **quiet, calm environment** — distractions (TV, other people talking) impair concentration
- Choose the **right time of day** — some people are sharper in the morning; fatigue impairs decision-making
- Ensure the person is **comfortable and not in pain** — pain significantly reduces cognitive capacity
- Allow **adequate time** — never rush a decision

### Information and communication
- **Use plain language** — avoid jargon; explain the decision and its consequences in simple terms
- **Use visual aids** — photographs, pictures, diagrams, written summaries
- **Break complex decisions into smaller steps** — *"First, let's talk about option one..."*
- **Repeat information** as many times as needed without frustration
- **Check understanding** — *"Can you tell me back what you understand about this?"*
- **Use a professional interpreter** if there is a language barrier (not family who may have their own agenda)

### Involving others
- The person may nominate someone they trust to be present
- An Independent Mental Capacity Advocate (IMCA) can be appointed in serious decisions where there is no family or friend to consult — this is arranged through your manager or the commissioning organisation

### Accommodation and adjustments
- Some people with learning disabilities, autism, or communication difficulties require **communication passports** or **easy read** documents
- **Augmentative and alternative communication (AAC)** tools (symbol boards, speech-generating devices) may be available
- Involve a speech and language therapist (SALT) if communication is a barrier to decision-making

## The Limits of Support

If, despite all practicable support, a person genuinely cannot understand, retain, use and weigh the information, or communicate a decision — then the capacity test is failed for that decision. A best-interest process then applies.

But the effort to support must be genuine and documented. If your records show no evidence of support being offered, it is difficult to demonstrate the process was followed.

## Documentation

Document:
- What information was given and how (e.g. written summary, picture cards)
- What support was offered (interpreter, familiar person present, etc.)
- How the person responded
- The outcome — did they make a decision? What was it?`,

    workbook: `## Learner Workbook — Supporting Decision-Making

---

### Activity 1 — Adjustments for a person with dementia

List five practical adjustments you would make to support a person with moderate dementia to decide whether they want a shower or a strip wash:

1.
2.
3.
4.
5.

---

### Activity 2 — Scenario

A service user who speaks limited English needs to make a decision about attending a day centre. Her daughter offers to translate for you.

What are the risks of using the daughter as interpreter? What should you do instead?

---

### Activity 3 — Documentation

Write a brief record documenting your attempt to support a service user with dementia to decide what they want to eat for lunch. The person was unable to decide even after support. Include what support you offered:`,

    lessonQuestions: [
      {
        question: "Which of the following is the most important first step when a service user appears to struggle with a decision?",
        options: ["Conclude they lack capacity and make a best-interest decision", "Take all practicable steps to support them to make the decision themselves", "Ask a family member to decide for them", "Refer to the GP for a capacity assessment"],
        correctIndex: 1,
        explanation: "MCA Principle 2 requires all practicable steps to support decision-making before concluding someone lacks capacity. Support must be genuine, adapted to the individual, and documented.",
      },
      {
        question: "Why is it problematic to use a family member as an interpreter when a service user needs to make a significant care decision?",
        options: ["It is always fine to use family as interpreters", "Family members may have their own agenda or may filter information based on their own views, compromising the person's autonomous decision", "Family members usually do not speak the same language", "It takes too long to involve family"],
        correctIndex: 1,
        explanation: "Family interpreters can, intentionally or not, influence the decision by selective translation or expressing their own preferences. A professional interpreter is required for significant decisions to ensure accurate, impartial communication.",
      },
      {
        question: "You have supported a service user to make a decision using all available aids and they are still unable to communicate a choice. The next step is:",
        options: ["Wait indefinitely until they can decide", "Document the support provided and that capacity was not established for this decision, and make a best-interest decision following MCA guidelines", "Ask the family to make the decision", "Make the decision yourself based on your own judgement"],
        correctIndex: 1,
        explanation: "Once all practicable support has been offered and capacity for the specific decision has not been established, a documented best-interest process follows. The care worker does not decide unilaterally.",
      },
    ],
  },
};

export const MCA_QUIZ: QQ[] = [
  { questionText: "What is MCA Principle 1?", options: ["Every person must prove capacity before making decisions", "Every adult must be assumed to have capacity unless established otherwise", "Capacity is determined by diagnosis", "A GP must assess capacity before every care decision"], correctAnswer: 1 },
  { questionText: "A person with capacity refuses their prescribed blood pressure medication. You should:", options: ["Crush it into their food", "Inform the GP and document — respect their choice", "Contact the family to persuade them", "Withhold all care until they comply"], correctAnswer: 1 },
  { questionText: "Capacity under the MCA is:", options: ["Global — if you lack it for one decision, you lack it for all", "Decision-specific and time-specific — it must be assessed for each individual decision", "Determined permanently by a court", "Assessed only by a GP or psychiatrist"], correctAnswer: 1 },
  { questionText: "A best-interest decision must be guided primarily by:", options: ["What the family wants", "What the care team thinks is most practical", "The person's known wishes, values, and feelings, and the least restrictive option", "What is most cost-effective for the organisation"], correctAnswer: 2 },
  { questionText: "A family member asks you to crush a service user's medication into their food without a documented plan. You should:", options: ["Comply — the family know best", "Refuse and report to your manager", "Ask the GP's permission by phone first then comply", "Do it just this once and document it"], correctAnswer: 1 },
  { questionText: "What must always happen before concluding a person lacks capacity?", options: ["A formal assessment by a psychiatrist", "All practicable steps to support them to make the decision themselves must have been taken", "The GP must be consulted", "The family must agree"], correctAnswer: 1 },
  { questionText: "A Health and Welfare LPA can be used:", options: ["At any time the donor chooses, including when they have capacity", "Only once the donor has been formally assessed as lacking capacity for the relevant decision", "Only by a doctor", "At any time the attorney wants"], correctAnswer: 1 },
  { questionText: "An advance decision to refuse treatment (ADRT) that is valid and applicable is:", options: ["Advisory and can be overridden by a doctor", "Legally binding and must be respected", "Only binding if the family agrees", "Only applicable in hospital"], correctAnswer: 1 },
  { questionText: "Why is pharmacist approval required before giving covert medication?", options: ["Pharmacists provide and fund covert medication", "Some medications cannot be safely crushed — doing so may destroy effectiveness or cause harm", "Pharmacists replace GPs in medication decisions", "It is a legal requirement under the Medicines Act only"], correctAnswer: 1 },
  { questionText: "The least restrictive option principle means:", options: ["The quickest option should always be chosen", "Any action on behalf of a person lacking capacity must restrict their rights as little as possible while achieving the aim", "The cheapest care option should be used", "Restrictions are never acceptable under the MCA"], correctAnswer: 1 },
];

// ════════════════════════════════════════════════════════════════════════════
// SHARED SEEDER
// ════════════════════════════════════════════════════════════════════════════

export async function seedOneCourse(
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
  // The workbook is admin-editable, including clearing it. Rich lesson questions
  // are installed by this seeder and are not affected by workbook edits.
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

export async function seedCommunicationDementiaCourses() {
  await seedOneCourse(
    "Communication & Person-Centred Care",
    COMM_RICH,
    COMM_QUIZ,
    "Communication & Person-Centred Care — Final Assessment",
  );
  await seedOneCourse(
    "Dementia & Cognitive Support",
    DEM_RICH,
    DEM_QUIZ,
    "Dementia & Cognitive Support — Final Assessment",
  );
  await seedOneCourse(
    "Mental Capacity & Consent",
    MCA_RICH,
    MCA_QUIZ,
    "Mental Capacity & Consent — Final Assessment",
  );
}

export const originalCommunicationDementiaWorkbooks = [
  ...Object.entries(COMM_RICH).map(([lessonTitle, { workbook }]) => ({
    courseTitle: "Communication & Person-Centred Care",
    lessonTitle,
    workbook,
  })),
  ...Object.entries(DEM_RICH).map(([lessonTitle, { workbook }]) => ({
    courseTitle: "Dementia & Cognitive Support",
    lessonTitle,
    workbook,
  })),
  ...Object.entries(MCA_RICH).map(([lessonTitle, { workbook }]) => ({
    courseTitle: "Mental Capacity & Consent",
    lessonTitle,
    workbook,
  })),
];

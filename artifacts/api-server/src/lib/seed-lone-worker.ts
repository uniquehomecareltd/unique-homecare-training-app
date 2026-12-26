import { db } from "@workspace/db";
import { coursesTable, lessonsTable, quizzesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "./logger";

const richContent: Record<string, { content: string; workbook: string; lessonQuestions: { question: string; options: string[]; correctIndex: number; explanation: string }[] }> = {
      "What is lone working and why does it matter?": {
        content: `## What is Lone Working and Why Does It Matter?

A lone worker is anyone who carries out their job without close supervision or in a location separated from other colleagues. In home care, **every visit to a service user's home is a lone working situation**.

**CQC KLOE:** W2 (Are staff treated with kindness, dignity and respect?); S3 (How are risks to people assessed and their safety monitored?). **Regulation 12** — Safe Care and Treatment. **Regulation 18** — Staffing.

---

## The Legal Framework

| Legislation | Key Requirement |
|---|---|
| Health & Safety at Work Act 1974 | Employers must ensure the health, safety and welfare of all employees so far as is reasonably practicable |
| Management of Health & Safety at Work Regulations 1999 | Employers must assess risks to lone workers and put controls in place |
| HSE Lone Worker Guidance | Employers must identify lone worker hazards, assess risks, and implement safe systems of work |

You also have a duty under the Health & Safety at Work Act **to take reasonable care of your own health and safety** and to follow the systems your employer puts in place.

---

## Why Lone Workers Face Specific Risks

Working alone in someone else's home creates challenges that do not exist in a supervised workplace:

- **No immediate help** — if you are injured, threatened, or unwell, colleagues are not present
- **Unfamiliar environments** — each home is different; hazards may not be known in advance
- **Unpredictable situations** — service users' conditions, behaviour, and home circumstances can change
- **No witness** — allegations can be made and there is no colleague to corroborate what happened
- **Delayed detection** — if something goes wrong, it may not be noticed until a check-in is missed

---

## Your Employer's Responsibilities

Your employer must:
- Carry out a risk assessment for lone working activities
- Put a lone worker policy and check-in system in place
- Provide training on personal safety
- Supply lone worker devices or apps where appropriate
- Have a clear escalation procedure if a worker cannot be contacted

---

## Your Responsibilities

You must:
- Read and follow the lone worker policy
- Complete your check-ins on time, every visit
- Read the care plan and risk assessment before each visit
- Report concerns about your safety to your manager immediately
- Never enter a situation you believe poses a serious risk to you`,

        workbook: `## Learner Workbook — What is Lone Working and Why Does It Matter?

### Activity 1 — Definition

**1.1** In your own words, explain what a lone worker is and give TWO examples from your role at Unique Homecare.

Definition: __________________________________________
__________________________________________

Example 1: __________________________________________

Example 2: __________________________________________

---

### Activity 2 — Legal Framework

**2.1** Name the TWO main pieces of legislation that apply to lone working and state ONE key requirement from each.

Legislation 1: __________________________________________
Requirement: __________________________________________

Legislation 2: __________________________________________
Requirement: __________________________________________

---

### Activity 3 — Responsibilities

**3.1** List THREE responsibilities your employer has towards you as a lone worker.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**3.2** List TWO responsibilities YOU have as a lone worker under the Health & Safety at Work Act 1974.

1. __________________________________________
2. __________________________________________

---

### Reflection

**3.3** Think about a recent lone visit. What was one risk you were aware of, and how did you manage it?

__________________________________________
__________________________________________
__________________________________________`,

        lessonQuestions: [
          {
            question: "Which legislation requires employers to assess and manage risks to lone workers?",
            options: [
              "Care Act 2014",
              "Management of Health & Safety at Work Regulations 1999",
              "Mental Capacity Act 2005",
              "Equality Act 2010",
            ],
            correctIndex: 1,
            explanation: "The Management of Health & Safety at Work Regulations 1999 specifically require employers to carry out suitable and sufficient risk assessments, including for lone workers.",
          },
          {
            question: "Under the Health & Safety at Work Act 1974, employees have a duty to:",
            options: [
              "Only follow instructions given by their manager on the day",
              "Take reasonable care of their own health and safety and follow employer systems",
              "Report safety concerns only if they feel confident to do so",
              "Carry out their own risk assessments independently of the employer",
            ],
            correctIndex: 1,
            explanation: "The Health & Safety at Work Act 1974 places a duty on employees to take reasonable care of their own health and safety and to co-operate with their employer's safety systems.",
          },
          {
            question: "Why is the absence of immediate help a specific risk in lone working?",
            options: [
              "It means care workers are paid less",
              "It means that if you are injured, threatened, or unwell, no colleague is present to assist or raise the alarm",
              "It means care workers have more independence",
              "It is only a risk during night shifts",
            ],
            correctIndex: 1,
            explanation: "Without a colleague present, any injury, threat, or medical emergency means help is not immediately available — making prompt check-in systems essential.",
          },
        ],
      },

      "Risk assessment before the visit": {
        content: `## Risk Assessment Before the Visit

A risk assessment is not just a form — it is active thinking about what could go wrong **before** you arrive. In lone working, risk assessment happens before every visit.

**CQC KLOE:** S3 (How are risks to people assessed?). **Regulation 12** — Safe Care and Treatment.

---

## Step 1: Read the Care Plan and Risk Assessment

Before each visit you must know:
- The service user's current condition and any changes since your last visit
- Known risks: history of aggression, falls risk, challenging behaviour, substance use, hoarding, pets
- Any special entry instructions (key safe codes, access arrangements)
- Who else is likely to be present (family members, other professionals)

If you do not have access to an up-to-date care plan or risk assessment, **contact your manager before attending**.

---

## Environmental Risk Factors

| Risk | Examples |
|---|---|
| Poor access | Obstructed paths, dark stairwells, no lighting |
| Property condition | Structural hazards, extreme hoarding, unsanitary conditions |
| Location | Isolated rural property, poor mobile signal |
| Pets | Unrestrained aggressive animals |
| Other occupants | Family members with substance use issues or hostile behaviour |

---

## Service User Risk Factors

Some service users may present additional risks. This does not mean they should not receive care — it means risks must be managed:

- History of verbal or physical aggression — known from records or handover
- Mental health conditions that may affect insight or behaviour
- Substance use (alcohol or drugs) that may increase unpredictability
- Confusion or dementia leading to misidentification of the care worker

These risks should already be documented. **If you discover a new risk, record it immediately and inform your manager.**

---

## Before You Leave the Office or Your Previous Visit

✅ Check your schedule and the details of each visit  
✅ Read care plan updates or handover notes  
✅ Ensure your phone is charged  
✅ Confirm your check-in system is active  
✅ Tell someone where you are going and when you expect to finish  
✅ If a risk concerns you, speak to your manager — do not attend alone if unsafe

---

## Dynamic Risk Assessment

Risk assessment does not stop when you arrive. You must continuously assess:
- How does the service user seem today compared to normal?
- Is there anyone else present who was not expected?
- Does the property feel safe to enter?

**Trust your instincts. If something does not feel right, it probably is not.**`,

        workbook: `## Learner Workbook — Risk Assessment Before the Visit

### Activity 1 — Before the Visit Checklist

**1.1** List FOUR things you should check or do before leaving for a lone visit.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

---

### Activity 2 — Environmental Risks

**2.1** Give THREE examples of environmental risk factors you might encounter at a service user's home.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**2.2** A service user lives in a rural property with known poor mobile signal. What steps should you take before this visit?

__________________________________________
__________________________________________
__________________________________________

---

### Activity 3 — Service User Risk Factors

**3.1** A care plan notes a service user has a history of verbal aggression when in pain. What TWO actions should you take before attending the visit?

1. __________________________________________
2. __________________________________________

---

### Activity 4 — Dynamic Risk Assessment

**Scenario:** You arrive at a service user's home. A man you do not recognise answers the door and appears agitated. The service user is not visible.

**4.1** What is your immediate priority?

__________________________________________
__________________________________________

**4.2** What would you do next?

__________________________________________
__________________________________________`,

        lessonQuestions: [
          {
            question: "What should you do if you do not have access to an up-to-date risk assessment before a visit?",
            options: [
              "Attend the visit and assess risks when you arrive",
              "Contact your manager before attending",
              "Ask a colleague what the service user is usually like",
              "Skip the visit and move to the next one",
            ],
            correctIndex: 1,
            explanation: "If you do not have an up-to-date care plan or risk assessment, you must contact your manager before attending. Attending without adequate information puts you and the service user at risk.",
          },
          {
            question: "Dynamic risk assessment in lone working means:",
            options: [
              "Completing a risk assessment form once a month",
              "Continuously assessing the situation as it unfolds — before, during, and throughout the visit",
              "Asking the service user if they feel safe at the start of each visit",
              "Relying on the written risk assessment at all times",
            ],
            correctIndex: 1,
            explanation: "Dynamic risk assessment is continuous — situations can change rapidly. You must assess risks at every stage of the visit, not just before you arrive.",
          },
          {
            question: "A service user's care plan documents a history of aggression when confused. This information should:",
            options: [
              "Be ignored if the service user seems calm when you arrive",
              "Inform how you approach and manage the visit, and be shared in handover",
              "Only be relevant to nurses, not care workers",
              "Be kept confidential and not discussed with colleagues",
            ],
            correctIndex: 1,
            explanation: "Documented risks must always inform your approach, even if the service user seems calm. Risk information must also be passed on in handover to protect colleagues.",
          },
        ],
      },

      "Personal safety during visits": {
        content: `## Personal Safety During Visits

Your personal safety is the priority. You cannot provide safe care if you are harmed. This lesson covers practical strategies to keep yourself safe during lone visits.

**CQC KLOE:** W2 (Staff are treated with dignity and respect); S3 (Risks are assessed and monitored). **HSE Lone Worker Guidance.**

---

## Situational Awareness

Situational awareness means knowing what is happening around you at all times. In home care:

- **Before entering:** Look and listen at the door. Is there shouting, broken glass, signs of disturbance?
- **On entry:** Note exits. Where are the doors? Are they clear?
- **During the visit:** Monitor the mood and behaviour of the service user and anyone else present
- **Position yourself:** Stay between the service user and the nearest exit — never let anyone get between you and the door

---

## When Not to Enter

You should **not enter** a property if:
- You hear or see signs of violence or serious disturbance
- You feel an immediate threat to your personal safety
- A person at the door appears intoxicated and aggressive
- Your instincts tell you something is seriously wrong

If you decide not to enter:
1. Move to a safe distance
2. Call your manager or the emergency services if required
3. Do not return without further assessment and support
4. Document your decision and reasoning immediately

**You will never be penalised for deciding not to enter an unsafe situation.**

---

## De-escalation Techniques

If a service user or other person becomes agitated or aggressive:

| Technique | How to Apply |
|---|---|
| Stay calm | Lower your own voice; slow your speech |
| Give space | Step back; avoid crowding the person |
| Non-threatening posture | Turn slightly sideways; keep hands visible and open |
| Acknowledge feelings | "I can see you're frustrated — let's talk about this" |
| Offer choices | Give the person a sense of control over small decisions |
| Avoid arguing | Do not debate or challenge their views in the moment |
| Know when to leave | If de-escalation fails and you feel at risk, prioritise your exit |

---

## Professional Presentation

- Wear your ID badge visibly at all times
- Introduce yourself clearly at the door
- Do not share personal information (address, phone number, social media)
- Do not accept gifts of significant value
- Do not consume alcohol or food beyond a cup of tea if offered during a visit

---

## Your Right to Leave

If at any point during a visit you feel your safety is at serious risk, you have the **right to leave**. Inform your manager immediately, document what happened, and do not return to that visit without a risk assessment review.`,

        workbook: `## Learner Workbook — Personal Safety During Visits

### Activity 1 — Situational Awareness

**1.1** List THREE things you should observe or consider before entering a service user's property.

1. __________________________________________
2. __________________________________________
3. __________________________________________

**1.2** Why is it important to position yourself near the exit during a visit?

__________________________________________
__________________________________________

---

### Activity 2 — When Not to Enter

**Scenario:** You arrive at a service user's home. You can hear shouting from inside and someone banging on a wall.

**2.1** What should you do?

__________________________________________
__________________________________________
__________________________________________

**2.2** After making your decision, what are your next THREE steps?

1. __________________________________________
2. __________________________________________
3. __________________________________________

---

### Activity 3 — De-escalation

**3.1** A service user becomes very angry and starts raising their voice at you. Using the de-escalation techniques from this lesson, describe what you would say and do.

Body language: __________________________________________

What you would say: __________________________________________
__________________________________________

What you would do if de-escalation is not working: __________________________________________

---

### Reflection

**3.2** Have you ever felt uncomfortable or unsafe during a visit? What did you do, and what would you do differently now?

__________________________________________
__________________________________________
__________________________________________`,

        lessonQuestions: [
          {
            question: "When positioning yourself during a lone visit, you should aim to:",
            options: [
              "Stay as close to the service user as possible at all times",
              "Position yourself between the service user and the nearest exit",
              "Stand in the centre of the room at all times",
              "Always sit down to appear less threatening",
            ],
            correctIndex: 1,
            explanation: "Positioning yourself between the service user and the nearest exit ensures you can leave quickly if the situation becomes unsafe — this is a key personal safety strategy.",
          },
          {
            question: "During de-escalation, which approach is most effective when someone becomes agitated?",
            options: [
              "Raise your voice firmly to show authority",
              "Step closer to show you are engaged with the situation",
              "Stay calm, lower your voice, step back, and acknowledge their feelings",
              "Tell them their behaviour is unacceptable and they must stop",
            ],
            correctIndex: 2,
            explanation: "Staying calm, lowering your voice, creating space, and acknowledging feelings reduces threat perception and gives the person a sense of control — the foundation of effective de-escalation.",
          },
          {
            question: "If you decide not to enter a property because you feel unsafe, you should:",
            options: [
              "Wait outside until you feel ready, then enter alone",
              "Move to a safe distance, contact your manager, document your decision, and not return without a risk review",
              "Call the service user's family to resolve the situation before entering",
              "Enter quickly and complete the visit as fast as possible",
            ],
            correctIndex: 1,
            explanation: "Not entering an unsafe situation is the correct decision. You must then move to safety, contact your manager, document your reasoning, and not return without a proper risk assessment review.",
          },
        ],
      },

      "Check-in and communication protocols": {
        content: `## Check-in and Communication Protocols

A check-in system is the safety net that protects lone workers. It ensures that if something goes wrong, someone will notice and raise the alarm — quickly.

**CQC KLOE:** S3 (Risks to people are monitored and managed). **HSE Lone Worker Guidance** requires employers to have systems that can raise the alarm quickly if a lone worker is in difficulty.

---

## Why Check-in Systems Matter

Without a check-in system, a care worker who is injured, threatened, or unwell inside a service user's home could remain undetected for hours. A functioning check-in system:

- Provides a time-limited safety window
- Creates a record of your movements
- Ensures escalation happens automatically if you fail to check in
- Acts as a deterrent — knowing a check-in is expected increases confidence

---

## Types of Lone Worker Systems

| System | How It Works |
|---|---|
| Phone check-in | Call or text the office before and after each visit |
| Lone worker app | App-based check-in with GPS location; may include an alarm button |
| Lone worker device | Dedicated personal safety device with a panic button and two-way communication |
| Buddy system | A colleague monitors your schedule and alerts management if a check-in is missed |

---

## The Check-in Procedure

**Before each visit:**
- Confirm your location and expected duration with your check-in contact

**During the visit (if delayed or concerned):**
- Contact your manager or the office as soon as possible

**After each visit:**
- Check out within the agreed timeframe (typically within 10–15 minutes of expected finish)

**If you cannot check in:**
- Contact the office to explain and provide a revised expected time

---

## What Happens if You Miss a Check-in?

Your employer's escalation procedure should kick in:

1. Attempt to contact you by phone
2. Attempt to contact the service user's property
3. Contact emergency services if contact cannot be established within the agreed time

**You must know your organisation's escalation procedure. Not knowing is not an excuse.**

---

## Your Responsibilities

- Always check in on time — the system only works if everyone uses it consistently
- Keep your phone charged and with you at all times
- Know the emergency contact number for your organisation
- If your phone runs out of charge during a visit, find a way to make contact before leaving`,

        workbook: `## Learner Workbook — Check-in and Communication Protocols

### Activity 1 — Why Check-in Systems Matter

**1.1** Explain in your own words why a check-in system is important for lone workers.

__________________________________________
__________________________________________
__________________________________________

---

### Activity 2 — Types of Systems

**2.1** Name TWO types of lone worker system and explain how each works.

System 1: __________________________________________
How it works: __________________________________________

System 2: __________________________________________
How it works: __________________________________________

---

### Activity 3 — Procedure

**3.1** What should you do at the END of each visit as part of the check-in system?

__________________________________________
__________________________________________

**3.2** Your visit runs over by 20 minutes and you know you will miss your check-out time. What should you do?

__________________________________________
__________________________________________

---

### Activity 4 — Escalation

**4.1** Describe the steps your employer should follow if you miss a check-in and cannot be reached.

Step 1: __________________________________________
Step 2: __________________________________________
Step 3: __________________________________________

**4.2** Write down Unique Homecare's emergency contact number that you would use during a visit if you had a safety concern.

Emergency contact: __________________________________________

---

### Reflection

**4.3** Do you currently use the check-in system consistently? If not, what would help you to do so?

__________________________________________
__________________________________________`,

        lessonQuestions: [
          {
            question: "The primary purpose of a lone worker check-in system is to:",
            options: [
              "Monitor care worker performance and punctuality",
              "Ensure that if something goes wrong, someone will notice and raise the alarm quickly",
              "Replace the need for a risk assessment",
              "Log the number of visits completed each day",
            ],
            correctIndex: 1,
            explanation: "Check-in systems exist to detect when a lone worker is in difficulty and trigger an escalation response — protecting workers who cannot raise the alarm themselves.",
          },
          {
            question: "If your visit is running over time and you will miss your check-out, you should:",
            options: [
              "Check out at the original time anyway and explain later",
              "Contact the office or your manager to explain and provide a revised expected time",
              "Wait until the visit is complete before making contact",
              "Ask the service user to call the office on your behalf",
            ],
            correctIndex: 1,
            explanation: "You must contact the office whenever you will miss a check-in or check-out time. The system only protects you if it is kept accurate and up to date.",
          },
          {
            question: "What should you do if your phone runs out of charge during a visit?",
            options: [
              "Complete the visit and check in at the next available opportunity",
              "Find a way to make contact before leaving the property",
              "Leave a note for the service user and report on your return to the office",
              "Continue the schedule as normal — one missed check-in will not matter",
            ],
            correctIndex: 1,
            explanation: "You must make contact before leaving. Borrowing the service user's phone, a neighbour's phone, or any means of contact is acceptable. The office must know you are safe.",
          },
        ],
      },

      "Responding to emergencies": {
        content: `## Responding to Emergencies

Emergencies during lone visits can involve medical crises, aggression, accidents, or situations where you yourself need help. Knowing what to do — and doing it quickly — can save lives, including your own.

**CQC KLOE:** S1 (Are people protected from abuse and harm?); S3 (How are risks assessed and monitored?). **Regulation 12** — Safe Care and Treatment.

---

## Medical Emergencies Involving a Service User

If a service user collapses, becomes unresponsive, or shows signs of a serious medical emergency:

1. **Check for danger** — ensure the scene is safe before approaching
2. **Call 999** — do not delay calling the ambulance
3. **Follow your training** — CPR if the person is unresponsive and not breathing normally
4. **Contact your manager** — as soon as the emergency services are with the person
5. **Stay until handover** — do not leave until emergency services take over or a responsible person arrives
6. **Document** — record everything as soon as possible after the incident

---

## Aggressive Situations

If a service user or other person becomes physically threatening:

| Priority | Action |
|---|---|
| 1. Your safety | Move towards the exit — do not stay to de-escalate if physical violence is imminent |
| 2. Leave | Get out of the property |
| 3. Call 999 | If you or anyone else is in immediate danger |
| 4. Call manager | Report immediately |
| 5. Do not return | Await a formal risk assessment review before any further visits |

**Physical intervention is not part of your role. Do not attempt to restrain anyone.**

---

## Accidents During Visits

If you have an accident (fall, injury) during a lone visit:

- Call for help — service user, emergency services, manager — in whatever order is most appropriate
- Do not attempt to continue the visit if you are injured
- Ensure the service user is safe before you leave
- Report the accident to your manager and complete an incident form

---

## Raising a Personal Safety Alarm

If you have a lone worker device or app with an alarm function:
- Activate it if you feel seriously threatened
- Try to speak clearly if the system allows two-way communication
- The alarm triggers an escalation call to your monitoring contact

---

## Reporting and Reviewing Incidents

**All incidents must be reported** — not just physical injuries. Near-misses, threatening behaviour, and situations that caused you concern are all reportable.

Reporting:
- Complete an incident report form as soon as possible
- Be factual and specific about times, words, and actions
- Your manager should carry out a risk assessment review before you return to that service user

Reviewing:
- Incidents help organisations identify patterns and improve safety
- You should expect a debrief with your manager after any significant incident
- If you are affected emotionally, access your organisation's support (EAP, supervision)`,

        workbook: `## Learner Workbook — Responding to Emergencies

### Activity 1 — Medical Emergency

**Scenario:** You arrive at a service user's home and find them unconscious on the floor. They are not responding to you.

**1.1** List the steps you should take in order.

Step 1: __________________________________________
Step 2: __________________________________________
Step 3: __________________________________________
Step 4: __________________________________________
Step 5: __________________________________________

---

### Activity 2 — Aggressive Situations

**2.1** A family member becomes physically threatening during your visit. You cannot de-escalate the situation. What are your priorities?

Priority 1: __________________________________________
Priority 2: __________________________________________
Priority 3: __________________________________________

**2.2** Why is physical intervention not part of your role?

__________________________________________
__________________________________________

---

### Activity 3 — Reporting

**3.1** Which of the following should be reported as an incident? (Circle all that apply)

a) A service user falls during a transfer  
b) A family member shouts at you but does not threaten you physically  
c) You feel uncomfortable but nothing specific happens  
d) You activate your lone worker alarm by mistake  
e) A near-miss — you almost slipped on a wet floor  

**3.2** Explain why near-misses are important to report even when no one is hurt.

__________________________________________
__________________________________________
__________________________________________

---

### Reflection

**3.3** After a difficult incident, what support is available to you as a care worker at Unique Homecare?

__________________________________________
__________________________________________`,

        lessonQuestions: [
          {
            question: "You find a service user unresponsive during a lone visit. What is your FIRST action?",
            options: [
              "Call your manager to report the situation",
              "Check for danger, then call 999 immediately",
              "Try to wake the service user by shaking them",
              "Complete your care tasks and then call 999",
            ],
            correctIndex: 1,
            explanation: "Scene safety is always first — then call 999 without delay. Emergency services must be called before your manager in a life-threatening situation.",
          },
          {
            question: "If a person in a service user's home becomes physically threatening during your visit, your priority is:",
            options: [
              "Attempt to restrain the person to protect the service user",
              "Stay and try to de-escalate regardless of the risk level",
              "Leave the property and call 999 if anyone is in immediate danger",
              "Contact the service user's family first",
            ],
            correctIndex: 2,
            explanation: "Your safety is the priority. Physical intervention is not part of your role. Leave the property, get to safety, and call 999 if there is immediate danger.",
          },
          {
            question: "Which of the following MUST be reported as an incident?",
            options: [
              "Only incidents where someone is physically injured",
              "Only incidents involving service users",
              "All incidents including near-misses, threatening behaviour, and situations that caused concern",
              "Only incidents witnessed by two or more people",
            ],
            correctIndex: 2,
            explanation: "All incidents must be reported — including near-misses and threatening behaviour that caused concern but did not result in injury. Near-miss reporting helps prevent future harm.",
          },
        ],
      },
    };

export const loneWorkerOriginalWorkbooks = Object.entries(richContent).map(([lessonTitle, lesson]) => ({
  courseTitle: "Lone Worker Safety",
  lessonTitle,
  workbook: lesson.workbook,
}));

export async function seedLoneWorkerCourse(): Promise<void> {
  try {
    const [course] = await db.select({ id: coursesTable.id })
      .from(coursesTable).where(eq(coursesTable.title, "Lone Worker Safety"));
    if (!course) {
      logger.info("seedLoneWorkerCourse: course not found yet — skipping");
      return;
    }
    const existingQuiz = await db.select({ id: quizzesTable.id })
      .from(quizzesTable).where(eq(quizzesTable.courseId, course.id));
    const lessons = await db.select({ id: lessonsTable.id, title: lessonsTable.title })
      .from(lessonsTable).where(eq(lessonsTable.courseId, course.id));

    if (existingQuiz.length > 0) {
      logger.info("seedLoneWorkerCourse: already seeded — skipping");
      return;
    }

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
          questionText: "Which legislation places a specific duty on employers to assess risks to lone workers?",
          options: [
            "Care Act 2014",
            "Management of Health & Safety at Work Regulations 1999",
            "Mental Capacity Act 2005",
            "Health and Social Care Act 2008",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "Before a lone visit, if you do not have an up-to-date risk assessment, you should:",
          options: [
            "Attend and assess risks when you arrive",
            "Ask a colleague what the service user is usually like",
            "Contact your manager before attending",
            "Complete a generic risk assessment yourself",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "When positioning yourself during a visit, the safest approach is to:",
          options: [
            "Sit down immediately to appear non-threatening",
            "Stay as close to the service user as possible",
            "Position yourself between the service user and the nearest exit",
            "Stand in the centre of the room at all times",
          ],
          correctAnswer: 2,
        },
        {
          questionText: "The primary purpose of a lone worker check-in system is to:",
          options: [
            "Monitor punctuality and visit durations",
            "Ensure that if something goes wrong, someone will notice and raise the alarm quickly",
            "Reduce the number of visits a care worker completes each day",
            "Replace the written care plan",
          ],
          correctAnswer: 1,
        },
        {
          questionText: "You find a service user unresponsive during a lone visit. After checking for danger, your next action is to:",
          options: [
            "Call your manager to report the situation before calling 999",
            "Wait to see if the service user regains consciousness",
            "Call 999 immediately",
            "Complete your care tasks and then call 999",
          ],
          correctAnswer: 2,
        },
      ],
    });

    logger.info("seedLoneWorkerCourse: complete");
  } catch (err) {
    logger.error({ err }, "seedLoneWorkerCourse: failed");
  }
}

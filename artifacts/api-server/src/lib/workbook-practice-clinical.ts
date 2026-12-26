export type WorkbookPracticeReplacement = {
  courseTitle: string;
  lessonTitle: string;
  workbook: string;
};

function practice(
  title: string,
  instruction: string,
  question: string,
  choices: [string, string, string],
): string {
  return `## ${title}

${instruction}

**1.1** ${question}

◯ ${choices[0]}

◯ ${choices[1]}

◯ ${choices[2]}`;
}

export const workbookPracticeReplacements: WorkbookPracticeReplacement[] = [
  {
    courseTitle: "Medication & Health Monitoring",
    lessonTitle: "Medication prompts vs administration",
    workbook: practice(
      "Medication support: stay within your role",
      "Choose the safest action using the person's care plan and your authorisation.",
      "A person asks you to put prescribed cream on their skin, but your plan only authorises reminders. What is the best response?",
      [
        "Apply it because it is prescribed and the person requested it",
        "Explain your role limit and contact your manager to arrange authorised support",
        "Ask a family member to apply it while you watch",
      ],
    ),
  },
  {
    courseTitle: "Medication & Health Monitoring",
    lessonTitle: "MAR chart accuracy",
    workbook: practice(
      "MAR records: make each entry reliable",
      "Choose the action that leaves a clear, accurate medication record.",
      "A person declines a dose and says it has made them feel sick. What should you do?",
      [
        "Leave the chart blank and mention it at the next visit",
        "Record the refusal and reason using the chart's code, then report it promptly",
        "Mark the dose as given so the chart remains complete",
      ],
    ),
  },
  {
    courseTitle: "Medication & Health Monitoring",
    lessonTitle: "Side-effect awareness",
    workbook: practice(
      "Medication changes: observe and report",
      "Choose a response that recognises your role is to notice and report, not diagnose or alter treatment.",
      "A person taking a new medicine is unusually drowsy and less steady than their usual baseline. What is the best next step?",
      [
        "Record the observations and promptly report the change to your manager",
        "Suggest they skip the next dose until they feel better",
        "Assume this is expected and wait for the next scheduled review",
      ],
    ),
  },
  {
    courseTitle: "Medication & Health Monitoring",
    lessonTitle: "Pain recognition",
    workbook: practice(
      "Recognising pain without words",
      "Choose how to respond when a person's behaviour may be communicating discomfort.",
      "During dressing, a person who cannot describe pain winces and guards one shoulder. What should you do?",
      [
        "Pause, note the specific signs and when they occur, and report the concern",
        "Continue quickly so the person does not focus on it",
        "Move the shoulder repeatedly to check how painful it is",
      ],
    ),
  },
  {
    courseTitle: "Medication & Health Monitoring",
    lessonTitle: "Recognising deterioration (soft signs)",
    workbook: practice(
      "A change from baseline",
      "Select the response that communicates observations clearly and obtains timely support.",
      "A usually chatty person has become withdrawn, is drinking little, and says they feel unlike themselves. What is the best response?",
      [
        "Compare with their usual baseline, document the changes, and report them promptly",
        "Wait several days to see whether all the changes continue",
        "Tell them they are probably just tired and continue the routine",
      ],
    ),
  },
  {
    courseTitle: "Medication & Health Monitoring",
    lessonTitle: "Vital signs awareness (non-clinical)",
    workbook: practice(
      "Vital signs: recognise and escalate",
      "Choose the safe response for a reading outside the expected range.",
      "You are trained and authorised to take a reading, and it is markedly different from the person's usual result. What should you do?",
      [
        "Repeat or check it as your procedure directs, record the result, and promptly escalate",
        "Change the person's medication according to the number",
        "Delete the reading because it may be inaccurate",
      ],
    ),
  },
  {
    courseTitle: "Skin Integrity & Pressure Care",
    lessonTitle: "Pressure sore prevention",
    workbook: practice(
      "Protecting skin at pressure points",
      "Choose the action that supports prevention and early reporting.",
      "You notice a persistent red area over a person's heel during routine care. What is the best response?",
      [
        "Massage the area firmly to restore circulation",
        "Relieve pressure as directed, document what you see, and report it",
        "Cover it with a dressing from the household cupboard",
      ],
    ),
  },
  {
    courseTitle: "Skin Integrity & Pressure Care",
    lessonTitle: "Repositioning",
    workbook: practice(
      "Repositioning with dignity and safety",
      "Choose the approach that follows the person's plan and supports safe movement.",
      "A person due for repositioning says they are comfortable and asks to wait. What should you do?",
      [
        "Respectfully explain the plan, check their comfort and preferences, and seek guidance if the position is declined",
        "Reposition them without discussion because the schedule takes priority",
        "Leave them in place for the rest of the day without recording it",
      ],
    ),
  },
  {
    courseTitle: "Skin Integrity & Pressure Care",
    lessonTitle: "Moisture-associated skin damage",
    workbook: practice(
      "Responding to moisture-related skin changes",
      "Select the person-centred action that protects comfort and skin integrity.",
      "After continence care, you see sore, damp skin in a fold. What should you do?",
      [
        "Clean and dry gently as planned, protect privacy, and report and document the skin change",
        "Apply any available perfumed cream to mask the smell",
        "Rub the area vigorously until it looks dry",
      ],
    ),
  },
  {
    courseTitle: "Skin Integrity & Pressure Care",
    lessonTitle: "Equipment use (cushions, mattresses)",
    workbook: practice(
      "Pressure-relieving equipment checks",
      "Choose the action that avoids unsafe substitutions and keeps equipment effective.",
      "A pressure-relieving cushion is missing from the chair where the care plan says it should be used. What is the best response?",
      [
        "Use folded towels as a replacement without asking",
        "Check the plan and equipment, report the problem, and follow the agreed interim guidance",
        "Continue without it and make no record unless skin breaks down",
      ],
    ),
  },
  {
    courseTitle: "Mobility & Manual Handling",
    lessonTitle: "Safe transfers",
    workbook: practice(
      "Transfer preparation",
      "Choose the safest action before helping someone move between surfaces.",
      "Before a planned transfer, you find the person's usual footwear is not available and the floor is cluttered. What should you do?",
      [
        "Clear the immediate route, obtain safe footwear, and follow the transfer plan before proceeding",
        "Complete the transfer quickly while holding the person more tightly",
        "Ask the person to step over the clutter in their socks",
      ],
    ),
  },
  {
    courseTitle: "Mobility & Manual Handling",
    lessonTitle: "Hoist training",
    workbook: practice(
      "Hoist use: pause when something does not fit",
      "Select the response that keeps a planned hoist transfer within your training and the person's plan.",
      "The sling available does not match the type specified in the person's moving-and-handling plan. What should you do?",
      [
        "Use it if the hoist can lift the person",
        "Stop and seek guidance or the specified equipment before transferring",
        "Ask the person to choose whichever sling looks comfortable",
      ],
    ),
  },
  {
    courseTitle: "Mobility & Manual Handling",
    lessonTitle: "Slide sheets",
    workbook: practice(
      "Slide sheets: set up before moving",
      "Choose the safe preparation for a bed repositioning task.",
      "A slide sheet is torn and bunching under the person. What is the best action?",
      [
        "Stop, remove it safely as trained, and obtain suitable equipment before continuing",
        "Pull harder so it moves past the tear",
        "Add a second torn sheet to make the surface thicker",
      ],
    ),
  },
  {
    courseTitle: "Mobility & Manual Handling",
    lessonTitle: "Falls prevention",
    workbook: practice(
      "Reducing everyday falls risks",
      "Choose a practical response that reduces hazards while respecting the person's routines.",
      "A frequently used walking route is partly blocked by a charging cable. What should you do?",
      [
        "Move or secure the cable safely with the person's agreement and report any unresolved hazard",
        "Tell the person not to walk through that part of their home",
        "Leave it because the person knows where it is",
      ],
    ),
  },
  {
    courseTitle: "Mobility & Manual Handling",
    lessonTitle: "Posture and body mechanics",
    workbook: practice(
      "Protecting your body during care",
      "Choose the action that avoids twisting and unsafe manual handling.",
      "You need to place frequently used items for a person in a low cupboard. What is the safest approach?",
      [
        "Keep a stable stance, bring the item close, and avoid twisting; ask for help if the task is unsafe",
        "Reach and twist quickly to reduce the time spent bending",
        "Lift the cupboard contents all at once to save repeated movement",
      ],
    ),
  },
  {
    courseTitle: "Infection Prevention & Control",
    lessonTitle: "PPE use",
    workbook: practice(
      "PPE: match protection to the task",
      "Select the action that follows infection-control guidance and avoids cross-contamination.",
      "You finish personal care using disposable gloves and need to prepare food. What should you do first?",
      [
        "Remove and dispose of the gloves safely, perform hand hygiene, and use clean PPE if indicated",
        "Keep the same gloves on if they look clean",
        "Wash the gloves and use them again for food preparation",
      ],
    ),
  },
  {
    courseTitle: "Infection Prevention & Control",
    lessonTitle: "Hand hygiene",
    workbook: practice(
      "Hand hygiene at the point of care",
      "Choose the best moment and method for reducing infection transmission.",
      "After removing gloves and before helping a person with a meal, what should you do?",
      [
        "Perform hand hygiene using the appropriate method for the situation",
        "Put on a fresh pair of gloves without cleaning your hands",
        "Use hand cream instead of hand hygiene",
      ],
    ),
  },
  {
    courseTitle: "Infection Prevention & Control",
    lessonTitle: "Managing outbreaks",
    workbook: practice(
      "Responding to possible infection spread",
      "Choose a response that follows local procedures and communicates a possible cluster promptly.",
      "Two people in the same household develop vomiting within a short period. What should you do?",
      [
        "Report the pattern promptly and follow your organisation's infection-control instructions",
        "Treat each visit as unrelated and continue as normal",
        "Recommend that both people share any medicines they have at home",
      ],
    ),
  },
  {
    courseTitle: "Infection Prevention & Control",
    lessonTitle: "Environmental cleanliness",
    workbook: practice(
      "Cleaning safely in a person's home",
      "Select the action that prevents contamination between cleaning tasks.",
      "You have cleaned a visibly soiled surface and are moving to a food-preparation surface. What should you do?",
      [
        "Use the correct cleaning method and fresh materials for the next surface, following local procedure",
        "Use the same cloth because both surfaces are in one kitchen",
        "Spray air freshener and leave the surfaces untouched",
      ],
    ),
  },
  {
    courseTitle: "Communication & Person-Centred Care",
    lessonTitle: "Effective communication skills",
    workbook: practice(
      "Making space for a clear conversation",
      "Choose an adjustment that supports the individual to understand and respond.",
      "A person seems to miss parts of your explanation while the television is on. What could you do?",
      [
        "Ask whether they would like the television turned down and speak face to face",
        "Raise your voice from the other side of the room",
        "Repeat the explanation more quickly so the visit stays on schedule",
      ],
    ),
  },
  {
    courseTitle: "Communication & Person-Centred Care",
    lessonTitle: "Active listening",
    workbook: practice(
      "Listening before responding",
      "Choose the response that gives the person time and shows you have understood.",
      "A person pauses while explaining why they feel anxious about tomorrow's appointment. What is a helpful response?",
      [
        "Allow a pause, stay attentive, and gently ask what is worrying them most",
        "Finish their sentence so they do not have to think",
        "Immediately list reasons they should not feel anxious",
      ],
    ),
  },
  {
    courseTitle: "Communication & Person-Centred Care",
    lessonTitle: "Validation and reassurance techniques",
    workbook: practice(
      "Responding to the feeling behind the words",
      "Choose a calm response that acknowledges emotion without arguing about facts.",
      "A person with dementia says they are worried about being late to collect their children. What could you say?",
      [
        "You sound worried about them. Tell me what you used to enjoy doing together",
        "Your children are adults, so you must stop worrying",
        "There is no reason to talk about your children now",
      ],
    ),
  },
  {
    courseTitle: "Communication & Person-Centred Care",
    lessonTitle: "Life history and meaningful engagement",
    workbook: practice(
      "Building engagement around identity",
      "Choose an activity connected to the person's interests and current preferences.",
      "A person's life history says they enjoyed gardening, but they now tire easily. What is a suitable way to engage?",
      [
        "Ask whether they would enjoy choosing seeds or tending a small plant together",
        "Insist they complete a full gardening task because it used to be their hobby",
        "Avoid mentioning their interests because their abilities have changed",
      ],
    ),
  },
  {
    courseTitle: "Communication & Person-Centred Care",
    lessonTitle: "Supporting people with sensory loss",
    workbook: practice(
      "Communicating with a person with sight loss",
      "Choose how to orient the person and support their control of the environment.",
      "You are about to place a drink on the table for someone with limited vision. What should you do?",
      [
        "Tell them where you placed it using a clear reference point and keep the familiar layout",
        "Move several objects to make room without mentioning it",
        "Leave the drink silently and expect them to locate it",
      ],
    ),
  },
  {
    courseTitle: "Dementia & Cognitive Support",
    lessonTitle: "Dementia awareness",
    workbook: practice(
      "Dementia and the person",
      "Choose support that recognises the person’s abilities, identity, and individual experience.",
      "A person with dementia can explain what they would like for lunch today. What is the best approach?",
      [
        "Support them to make this decision and communicate in a way they can follow",
        "Assume the diagnosis means they cannot make any choices",
        "Ask a relative to choose without involving the person",
      ],
    ),
  },
  {
    courseTitle: "Dementia & Cognitive Support",
    lessonTitle: "Sundowning",
    workbook: practice(
      "Supporting a difficult late afternoon",
      "Choose a low-stimulation, reassuring response and follow the person's plan.",
      "At dusk, a person becomes unsettled as the room grows noisy and busy. What could help?",
      [
        "Reduce noise and demands, offer calm reassurance, and try a familiar activity",
        "Turn on more lights and television to distract them",
        "Tell them their behaviour is disrupting everyone",
      ],
    ),
  },
  {
    courseTitle: "Dementia & Cognitive Support",
    lessonTitle: "Distressed behaviours",
    workbook: practice(
      "Understanding distress as communication",
      "Choose a response that first considers possible needs, triggers, and safety.",
      "A person repeatedly walks toward the door and appears upset. What is a helpful first response?",
      [
        "Approach calmly, check for an unmet need or trigger, and use their support plan",
        "Block the exit and firmly tell them to stay where they are",
        "Assume they are being difficult and ignore them",
      ],
    ),
  },
  {
    courseTitle: "Dementia & Cognitive Support",
    lessonTitle: "Reminiscence and orientation",
    workbook: practice(
      "Using reminiscence with care",
      "Choose an invitation that follows the person's interest and emotional response.",
      "A familiar song prompts a person to share a happy memory, then they become tearful. What should you do?",
      [
        "Pause, acknowledge how they seem to be feeling, and ask whether they want to continue",
        "Insist they finish telling the story because reminiscence is beneficial",
        "Correct details they remember differently from the documented history",
      ],
    ),
  },
  {
    courseTitle: "Dementia & Cognitive Support",
    lessonTitle: "Supporting independence",
    workbook: practice(
      "Offer just enough support",
      "Choose the least intrusive help that lets the person do what they can safely manage.",
      "A person can button their cardigan but needs extra time. What should you do?",
      [
        "Allow time and offer help only with the part they ask you to support",
        "Dress them yourself to finish the visit faster",
        "Leave them without support even if they ask for assistance",
      ],
    ),
  },
  {
    courseTitle: "Mental Capacity & Consent",
    lessonTitle: "MCA principles",
    workbook: practice(
      "Supporting a specific decision",
      "Choose an action that helps the person make their own decision wherever possible.",
      "A person needs to decide whether to attend an appointment and finds written information hard to use. What should you do?",
      [
        "Offer information in a more accessible way and allow time before judging their ability to decide",
        "Decide for them because the appointment is important",
        "Assume they lack capacity because they need information adapted",
      ],
    ),
  },
  {
    courseTitle: "Mental Capacity & Consent",
    lessonTitle: "Best-interest decisions",
    workbook: practice(
      "Keeping the person's wishes central",
      "Select an approach that informs a best-interest process when the person cannot make this decision.",
      "A person cannot make a particular treatment decision at this time. What should the team consider?",
      [
        "Their known wishes, values, views of relevant people, and the least restrictive option",
        "Only the option that is simplest for the service",
        "The family’s preference as an automatic substitute for the person's views",
      ],
    ),
  },
  {
    courseTitle: "Mental Capacity & Consent",
    lessonTitle: "Covert medication awareness",
    workbook: practice(
      "A request to hide medicine",
      "Read and consider; no personal disclosure is required. Choose the safe professional response.",
      "A relative suggests mixing medicine into food because the person refuses it. There is no agreed covert-medication plan. What should you do?",
      [
        "Do not conceal it; report the request and follow the formal decision-making process",
        "Mix it into a strongly flavoured meal so the person will not notice",
        "Ask another worker to administer it without telling the person",
      ],
    ),
  },
  {
    courseTitle: "Mental Capacity & Consent",
    lessonTitle: "Supporting decision-making",
    workbook: practice(
      "Consent through accessible choices",
      "Choose a practical way to help the person express a decision.",
      "A person seems unsure whether they want support with washing. What is a helpful next step?",
      [
        "Explain the options simply, check what matters to them, and give time to respond",
        "Continue because the support is already in the care plan",
        "Ask a family member to answer instead of the person",
      ],
    ),
  },
  {
    courseTitle: "Safeguarding & Professional Boundaries",
    lessonTitle: "Types of abuse",
    workbook: practice(
      "Noticing possible harm",
      "Read and consider; no personal disclosure is required. Select the safeguarding response to a concerning observation.",
      "A person says a neighbour has been using their bank card without permission. What should you do?",
      [
        "Record their account as accurately as possible and report it through safeguarding procedures",
        "Ask the neighbour to return the card before telling anyone",
        "Treat it as a private disagreement because they know each other",
      ],
    ),
  },
  {
    courseTitle: "Safeguarding & Professional Boundaries",
    lessonTitle: "Professional curiosity",
    workbook: practice(
      "Checking an explanation with care",
      "Read and consider; no personal disclosure is required. Choose a respectful, non-leading response.",
      "You notice a new mark that does not seem to fit the explanation offered. What is the best action?",
      [
        "Record what you observed and were told, then share the concern with your manager",
        "Accuse the person present of causing the mark",
        "Ignore the mismatch unless you can prove how it happened",
      ],
    ),
  },
  {
    courseTitle: "Safeguarding & Professional Boundaries",
    lessonTitle: "Self-neglect",
    workbook: practice(
      "Balancing choice and safety",
      "Read and consider; no personal disclosure is required. Choose a compassionate response that respects autonomy.",
      "A person declines help with a task, and you notice a developing safety concern at home. What should you do?",
      [
        "Listen without shaming, document the concern objectively, and report it for coordinated support",
        "Threaten to withdraw visits unless they accept help",
        "Assume the refusal proves they cannot make decisions",
      ],
    ),
  },
  {
    courseTitle: "Safeguarding & Professional Boundaries",
    lessonTitle: "Domestic abuse",
    workbook: practice(
      "Responding safely to a disclosure",
      "Read and consider; no personal disclosure is required. Choose the response that prioritises safety and trust.",
      "In a private moment, a person says someone close to them frightens them at home. What should you do?",
      [
        "Listen, thank them for telling you, avoid promising secrecy, and report through safeguarding channels",
        "Confront the person they are worried about before leaving",
        "Tell them they must immediately end the relationship",
      ],
    ),
  },
  {
    courseTitle: "Safeguarding & Professional Boundaries",
    lessonTitle: "Whistleblowing",
    workbook: practice(
      "Speaking up about unsafe practice",
      "Read and consider; no personal disclosure is required. Choose the appropriate reporting route.",
      "You are asked to alter a care record to hide a missed visit, and your manager is involved. What should you do?",
      [
        "Escalate to a more senior or external appropriate channel and keep a factual record",
        "Make the change because the manager requested it",
        "Delete your own notes so you are not connected to the issue",
      ],
    ),
  },
  {
    courseTitle: "Safeguarding & Professional Boundaries",
    lessonTitle: "Lone-working safety",
    workbook: practice(
      "Responding to a lone-working concern",
      "Choose the action that follows your safety procedure while preserving support for the person.",
      "You arrive for a visit and the situation feels unsafe before you enter the home. What should you do?",
      [
        "Do not enter; move to safety and contact your manager using the lone-working procedure",
        "Enter quickly so the person is not left waiting",
        "Ask the person to come outside while you enter alone",
      ],
    ),
  },
  {
    courseTitle: "End-of-Life & Palliative Care",
    lessonTitle: "Comfort care",
    workbook: practice(
      "Comfort and choice",
      "Read and consider; no personal disclosure is required. Choose a response that respects comfort and the person's expressed wishes.",
      "A person receiving comfort-focused care declines a drink and turns away. What should you do?",
      [
        "Respect the refusal, offer comfort and another opportunity later, and report any concern",
        "Insist they drink a full cup because hydration is always the priority",
        "Stop offering any drinks for the rest of the day",
      ],
    ),
  },
  {
    courseTitle: "End-of-Life & Palliative Care",
    lessonTitle: "Emotional support",
    workbook: practice(
      "Being present in difficult conversations",
      "Read and consider; no personal disclosure is required. Choose a supportive response without trying to remove the person's feelings.",
      "A person says they are frightened about what may happen next. What could you say?",
      [
        "I can hear that this feels frightening. Would you like to tell me more?",
        "You should not think about that; try to stay positive",
        "I know exactly how you feel, so there is no need to explain",
      ],
    ),
  },
  {
    courseTitle: "End-of-Life & Palliative Care",
    lessonTitle: "Recognising final days",
    workbook: practice(
      "Changes that need sensitive communication",
      "Read and consider; no personal disclosure is required. Choose a response that observes, reports, and communicates sensitively.",
      "You notice a new change in a person's alertness and breathing pattern. What should you do?",
      [
        "Record the changes objectively and promptly inform the appropriate clinician or manager",
        "Tell the family that death is certain based on your observation",
        "Wait until the next routine review before passing on the information",
      ],
    ),
  },
  {
    courseTitle: "End-of-Life & Palliative Care",
    lessonTitle: "Supporting families",
    workbook: practice(
      "Listening to a family member",
      "Read and consider; no personal disclosure is required. Select a response that is compassionate and within your role.",
      "A family member asks whether a loved one will recover. What is the best response?",
      [
        "Acknowledge how difficult the uncertainty is and offer to connect them with the clinician for an update",
        "Give your own prediction so they have a clear answer",
        "Avoid them for the rest of the visit",
      ],
    ),
  },
  {
    courseTitle: "Record Keeping & Documentation",
    lessonTitle: "Accurate daily notes",
    workbook: practice(
      "Writing an objective care note",
      "Choose the entry that is factual, specific, and free of judgement.",
      "A person leaves most of their meal and says they feel nauseated. Which note is most appropriate?",
      [
        "Left about three-quarters of lunch; stated, 'I feel sick'; manager informed at 1:20 pm",
        "Was difficult and refused to eat properly",
        "Did not eat because they are probably unwell",
      ],
    ),
  },
  {
    courseTitle: "Record Keeping & Documentation",
    lessonTitle: "Incident reporting",
    workbook: practice(
      "Reporting an incident promptly",
      "Choose the action that preserves evidence and supports a timely response.",
      "You find that a person has fallen and they are awake but report new pain. What should you do?",
      [
        "Follow the immediate safety and escalation procedure, then complete an accurate incident report",
        "Help them up immediately and record it only if a bruise appears",
        "Wait until your shift ends to tell anyone",
      ],
    ),
  },
  {
    courseTitle: "Record Keeping & Documentation",
    lessonTitle: "Communication logs",
    workbook: practice(
      "A useful handover",
      "Choose the handover that helps the next worker understand what changed and what follow-up is needed.",
      "You have reported a new concern and are handing over to a colleague. What information should you include?",
      [
        "The observed facts, when they occurred, who was informed, and any agreed next action",
        "Your guess about the cause, presented as a confirmed diagnosis",
        "Only that the visit was difficult, without details",
      ],
    ),
  },
  {
    courseTitle: "Record Keeping & Documentation",
    lessonTitle: "Confidentiality and GDPR",
    workbook: practice(
      "Sharing information appropriately",
      "Choose the action that protects privacy while allowing necessary safeguarding information to be shared.",
      "A neighbour asks you to explain why a person's care visits have increased. What should you do?",
      [
        "Do not disclose private information; direct them to the person or appropriate service contact",
        "Explain the care plan because the neighbour is concerned",
        "Share only the diagnosis, not the person's name",
      ],
    ),
  },
  {
    courseTitle: "Specialist Conditions",
    lessonTitle: "Parkinson's",
    workbook: practice(
      "Supporting predictable routines",
      "Choose the response that respects the person's plan and reports a change without altering treatment.",
      "A person with Parkinson's says their movement is much slower than usual today. What should you do?",
      [
        "Allow time, support them according to their plan, and report the change",
        "Move their medication time earlier without consulting anyone",
        "Rush the transfer so they do not become tired",
      ],
    ),
  },
  {
    courseTitle: "Specialist Conditions",
    lessonTitle: "Stroke",
    workbook: practice(
      "Recognising a possible new stroke",
      "Choose the response to a sudden change in speech and facial movement.",
      "During a visit, a person suddenly develops facial weakness and slurred speech. What should you do?",
      [
        "Call 999 immediately and note when the symptoms began",
        "Wait for your manager to return your call before taking action",
        "Offer food and drink and review again later",
      ],
    ),
  },
  {
    courseTitle: "Specialist Conditions",
    lessonTitle: "Diabetes",
    workbook: practice(
      "A sudden change for a person with diabetes",
      "Choose a response that follows the person's plan and recognises when urgent help is needed.",
      "A person with diabetes becomes shaky and sweaty but is awake and able to swallow. What should you do?",
      [
        "Follow their agreed hypo plan and seek urgent help if they do not improve or deteriorate",
        "Give their usual insulin dose immediately",
        "Leave them alone to rest until the symptoms pass",
      ],
    ),
  },
  {
    courseTitle: "Specialist Conditions",
    lessonTitle: "COPD",
    workbook: practice(
      "Responding to increased breathlessness",
      "Select an action that supports breathing and obtains help for a significant change.",
      "A person with COPD is much more breathless than usual while sitting. What should you do?",
      [
        "Help them into a comfortable position, follow their plan, and promptly escalate the change",
        "Ask them to lie flat and wait until they calm down",
        "Change the prescribed oxygen flow without instruction",
      ],
    ),
  },
  {
    courseTitle: "Specialist Conditions",
    lessonTitle: "Heart failure",
    workbook: practice(
      "Noticing a change in fluid-related symptoms",
      "Choose the response that identifies a meaningful change and keeps treatment decisions with clinicians.",
      "A person with heart failure has newly swollen ankles and is more breathless when walking indoors. What should you do?",
      [
        "Document the changes and report promptly for clinical advice",
        "Recommend doubling their diuretic dose",
        "Assume swelling is normal and do not mention it",
      ],
    ),
  },
  {
    courseTitle: "Specialist Conditions",
    lessonTitle: "Learning disabilities",
    workbook: practice(
      "Making health communication accessible",
      "Choose the approach that includes the person and supports their understanding.",
      "A person with a learning disability is offered a health appointment. How can you support their involvement?",
      [
        "Use accessible information, give time, and ask the person how they want support",
        "Discuss the appointment only with their supporter",
        "Assume they cannot understand because they need information simplified",
      ],
    ),
  },
  {
    courseTitle: "Specialist Conditions",
    lessonTitle: "Autism awareness",
    workbook: practice(
      "Supporting sensory needs",
      "Choose an adjustment that responds to the person's stated or known sensory preferences.",
      "A person becomes distressed by a sudden loud appliance during care. What could you do?",
      [
        "Pause if safe, reduce the noise, explain what will happen, and follow their sensory plan",
        "Continue without comment so the person becomes used to it",
        "Tell them the noise should not bother them",
      ],
    ),
  },
];
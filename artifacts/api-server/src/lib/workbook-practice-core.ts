function practice(title: string, question: string, options: [string, string, string]): string {
  return `## Learner Practice — ${title}

### Consider the situation

**1.1** ${question}

◯ ${options[0]}
◯ ${options[1]}
◯ ${options[2]}`;
}

/** Selectable practice replacements for the original written workbooks. */
export const workbookPracticeCore: Record<string, string> = {
  "Medication types, routes and safe storage": practice(
    "Medication Types, Routes and Safe Storage",
    "A medicine is labelled for refrigeration. Which storage action is appropriate?",
    ["Keep it at 2–8°C and do not freeze it", "Store it beside a radiator so it stays dry", "Transfer it to an unlabelled container"],
  ),
  "The MAR chart and accurate recording": practice(
    "The MAR Chart and Accurate Recording",
    "A dose has been given as prescribed. When should its MAR entry be signed?",
    ["Immediately after administration", "Before the visit begins", "At the end of the week"],
  ),
  "Medication errors and reporting": practice(
    "Medication Errors and Reporting",
    "A worker spots that the wrong medicine has been given. What is the first priority?",
    ["Assess the person's immediate wellbeing", "Wait to see whether symptoms develop", "Change the next dose without advice"],
  ),
  "Medication refusal and person-centred practice": practice(
    "Medication Refusal and Person-Centred Practice",
    "A person with capacity declines a dose. Which response best respects their rights?",
    ["Respect the decision, record it factually and inform the manager", "Hide the dose in food", "Threaten to withdraw other support"],
  ),
  "Types of abuse and neglect": practice(
    "Types of Abuse and Neglect",
    "A fictional care recipient is repeatedly left without help to change wet clothing. Which concern does this indicate?",
    ["Neglect or an act of omission", "A harmless difference in routine", "A financial disagreement"],
  ),
  "Recognising and reporting safeguarding concerns": practice(
    "Recognising and Reporting Safeguarding Concerns",
    "A worker notices a new unexplained injury and feels something is wrong. What should they do?",
    ["Record objective observations and report promptly to the manager", "Question the alleged cause until a confession is obtained", "Wait for proof before raising any concern"],
  ),
  "Mental Capacity Act and safeguarding": practice(
    "Mental Capacity Act and Safeguarding",
    "A person makes a choice others consider unwise. What does the MCA require staff to assume unless assessed otherwise?",
    ["The person has capacity to make that decision", "The person lacks capacity for every decision", "Family members automatically decide"],
  ),
  "Professional boundaries and safeguarding culture": practice(
    "Professional Boundaries and Safeguarding Culture",
    "A service recipient offers a worker an expensive personal gift. What is the safest professional response?",
    ["Follow the organisation's gifts policy and discuss it with the manager", "Accept it secretly to avoid offence", "Ask for a more useful gift instead"],
  ),
  "Chain of infection and standard precautions": practice(
    "Chain of Infection and Standard Precautions",
    "Which action interrupts transmission between care tasks?",
    ["Perform hand hygiene at the appropriate moments", "Wear the same gloves between people", "Leave used equipment for the next visit"],
  ),
  "Hand hygiene and PPE": practice(
    "Hand Hygiene and PPE",
    "After removing contaminated gloves, what should happen before the next care task?",
    ["Clean hands and select fresh PPE if needed", "Put the same gloves back on", "Use hand gel over visibly soiled hands without washing"],
  ),
  "Managing and reporting infections": practice(
    "Managing and Reporting Infections",
    "Several people linked to a care service develop similar vomiting symptoms. What is the appropriate response?",
    ["Report promptly through the manager and follow infection-control procedures", "Continue visits as usual without precautions", "Diagnose the cause and prescribe treatment"],
  ),
  "Cleaning, decontamination and clinical waste": practice(
    "Cleaning, Decontamination and Clinical Waste",
    "A reusable care item is visibly soiled after use. What should the worker do?",
    ["Clean and decontaminate it using the approved procedure", "Put it away for the next person", "Wipe it with a dry cloth only"],
  ),
  "Recognising medical emergencies": practice(
    "Recognising Medical Emergencies",
    "A person suddenly becomes unresponsive and is not breathing normally. What is the immediate action?",
    ["Call 999 and follow emergency-response training", "Leave to find the person's routine appointment letter", "Offer food or drink"],
  ),
  "CPR and basic life support": practice(
    "CPR and Basic Life Support",
    "When an adult is unresponsive and not breathing normally, what should a trained responder do?",
    ["Call 999, start CPR and use an AED when available", "Place them in a chair and wait", "Give water and monitor"],
  ),
  "Choking, falls and other emergencies": practice(
    "Choking, Falls and Other Emergencies",
    "A person who was choking becomes unresponsive. What should the worker do?",
    ["Call 999 and begin the appropriate trained emergency response", "Offer a drink to clear the airway", "Leave them alone while completing notes"],
  ),
  "Documentation and post-emergency responsibilities": practice(
    "Documentation and Post-Emergency Responsibilities",
    "After emergency help has been arranged and the person is safe, what supports continuity?",
    ["Record factual timings, observations, actions and people notified", "Write only that everything was fine", "Wait several days before telling the team"],
  ),
  "Common mental health conditions": practice(
    "Common Mental Health Conditions",
    "A person experiencing low mood says they are finding daily routines difficult. What is a supportive first response?",
    ["Listen without judgement and follow the agreed support and escalation plan", "Dismiss the concern as attention-seeking", "Promise that the condition will quickly disappear"],
  ),
  "Suicide awareness and mental health crises": practice(
    "Suicide Awareness and Mental Health Crises",
    "In a fictional training scenario, someone expresses immediate intent to harm themselves. What should a worker do?",
    ["Stay with them if safe and seek urgent help through emergency and organisational procedures", "Promise secrecy and leave them alone", "Treat it as a routine concern for the next review"],
  ),
  "Supporting wellbeing and professional self-care": practice(
    "Supporting Wellbeing and Professional Self-Care",
    "A worker notices that work stress is affecting concentration. Which step is constructive?",
    ["Speak with a manager or support service and use agreed wellbeing measures", "Ignore it and take on extra shifts", "Share confidential case details publicly"],
  ),
  "Stroke recognition and emergency response": practice(
    "Stroke Recognition and Emergency Response",
    "A person suddenly develops facial droop and slurred speech. What response is appropriate?",
    ["Call 999 immediately and note when symptoms began", "Wait an hour to see if it passes", "Offer food and continue the visit"],
  ),
  "Post-stroke care and neurological conditions": practice(
    "Post-Stroke Care and Neurological Conditions",
    "A person's rehabilitation plan sets a goal they can attempt with support. How should a care worker help?",
    ["Follow the agreed plan and encourage the person's safe participation", "Complete every task for them without asking", "Change the therapy goal independently"],
  ),
  "Multiple sclerosis and acquired brain injury": practice(
    "Multiple Sclerosis and Acquired Brain Injury",
    "A person's energy and mobility vary from day to day. What is a person-centred approach?",
    ["Adapt support to current needs while following their plan", "Assume today's ability will always be the same", "Discourage activity on every visit"],
  ),
  "Neurological conditions — care planning and communication": practice(
    "Neurological Conditions — Care Planning and Communication",
    "A person uses extra time to respond to a question. What should the worker do?",
    ["Allow time and use the person's preferred communication approach", "Answer for them immediately", "Repeat the question more loudly without checking"],
  ),
  "Types of stoma and psychological support": practice(
    "Types of Stoma and Psychological Support",
    "A fictional person is adjusting to a new stoma and appears hesitant to discuss it. What is a respectful response?",
    ["Offer privacy, listen, and let them choose whether to talk", "Insist they explain their feelings", "Make jokes to reduce awkwardness"],
  ),
  "Stoma bag changing procedure": practice(
    "Stoma Bag Changing Procedure",
    "Before supporting a stoma pouch change within your training, what is important?",
    ["Follow the care plan, explain each step and maintain clean technique", "Use any available adhesive remover without checking", "Rush without checking the person's comfort"],
  ),
  "Stoma complications and reporting": practice(
    "Stoma Complications and Reporting",
    "A stoma appears unusually pale and the person feels unwell. What should the worker do?",
    ["Report promptly and seek clinical advice in line with the escalation plan", "Wait until the next scheduled review", "Apply an unprescribed treatment"],
  ),
  "Nutrition, hydration and quality of life with a stoma": practice(
    "Nutrition, Hydration and Quality of Life with a Stoma",
    "A person with an ileostomy reports signs of dehydration. What should a care worker do?",
    ["Record and promptly report the concern under the care plan", "Restrict fluids without clinical advice", "Change their diet plan independently"],
  ),
  "Understanding urinary catheters and continence": practice(
    "Understanding Urinary Catheters and Continence",
    "Which description best reflects a care worker's role with a catheter?",
    ["Provide support specified in the care plan and report changes", "Change the catheter whenever it looks uncomfortable", "Disconnect the system as a routine step"],
  ),
  "Catheter hygiene and CAUTI prevention": practice(
    "Catheter Hygiene and CAUTI Prevention",
    "Which routine action helps reduce catheter-associated infection risk?",
    ["Use hand hygiene and follow the catheter care plan", "Allow the outlet tap to touch the floor", "Disconnect the drainage system for convenience"],
  ),
  "Catheter bag management and reporting": practice(
    "Catheter Bag Management and Reporting",
    "A drainage bag is positioned above bladder level. What should the worker do?",
    ["Reposition it below bladder level, following the care plan", "Leave it there until the bag is full", "Clamp the tubing without instruction"],
  ),
  "Dignity, continence promotion and specialist referral": practice(
    "Dignity, Continence Promotion and Specialist Referral",
    "A person requests help with continence discreetly. What supports dignity?",
    ["Respond promptly, protect privacy and follow their agreed routine", "Discuss the request loudly in a shared space", "Tell them to wait until the next visit"],
  ),
  "Importance of oral health in care": practice(
    "Importance of Oral Health in Care",
    "Why should a care worker report persistent mouth pain or difficulty eating?",
    ["It can affect comfort, nutrition and general health and may need review", "It is always an expected part of ageing", "It should be addressed only at an annual visit"],
  ),
  "Oral care technique and denture care": practice(
    "Oral Care Technique and Denture Care",
    "When supporting denture care, which action is appropriate?",
    ["Handle dentures carefully and follow the person's cleaning routine", "Use boiling water to disinfect them", "Leave them unlabelled in a shared sink"],
  ),
  "Recognising oral health problems": practice(
    "Recognising Oral Health Problems",
    "A person has a persistent mouth ulcer and new difficulty swallowing. What should the worker do?",
    ["Report the changes promptly so appropriate clinical advice can be sought", "Diagnose the cause and recommend medication", "Wait several months to see whether it resolves"],
  ),
  "Understanding pressure injuries and risk factors": practice(
    "Understanding Pressure Injuries and Risk Factors",
    "Which combination can increase pressure-injury risk?",
    ["Limited mobility, moisture and poor nutrition", "Regular movement and intact skin", "Well-fitting pressure-relieving equipment"],
  ),
  "Repositioning, skin inspection and pressure-relieving equipment": practice(
    "Repositioning, Skin Inspection and Pressure-Relieving Equipment",
    "A repositioning plan is in place. What should the worker do at each planned change?",
    ["Use the agreed safe technique, observe skin and record the action", "Skip it if the person is asleep without checking the plan", "Change the schedule independently"],
  ),
  "Wound assessment and reporting": practice(
    "Wound Assessment and Reporting",
    "A wound looks more red and produces new discharge. What should the care worker do?",
    ["Report the observed change promptly and document it factually", "Apply a new dressing product without authorisation", "Wait for the next routine visit"],
  ),
  "Nutrition, hydration and skin care in pressure prevention": practice(
    "Nutrition, Hydration and Skin Care in Pressure Prevention",
    "How can adequate nutrition and hydration support skin integrity?",
    ["They support skin condition and tissue repair", "They remove the need for repositioning", "They prevent every skin problem by themselves"],
  ),
  "Understanding diabetes": practice(
    "Understanding Diabetes",
    "A care worker is supporting a person with diabetes. What determines the worker's medication tasks?",
    ["Their training, assessed competence, authorisation and the care plan", "A family member's request alone", "What another worker usually does"],
  ),
  "Hypoglycaemia recognition and response": practice(
    "Hypoglycaemia Recognition and Response",
    "A conscious person with diabetes shows signs of a hypo. What should the worker do?",
    ["Follow the person's hypo plan and seek help if needed", "Give insulin to correct it", "Leave them alone to recover"],
  ),
  "Foot care and diabetes management": practice(
    "Foot Care and Diabetes Management",
    "During agreed routine support, a care worker notices a new foot blister. What is appropriate?",
    ["Report it promptly and follow the care plan", "Cut the blister open to inspect it", "Apply an unprescribed cream and conceal it"],
  ),
  "Hyperglycaemia, medication and monitoring": practice(
    "Hyperglycaemia, Medication and Monitoring",
    "A glucose reading is outside the target range recorded in the care plan. What should the worker do?",
    ["Record it and report it using the agreed escalation process", "Adjust insulin without clinical direction", "Delete the reading and test until it is normal"],
  ),

  "update:45": practice(
    "Effective Communication Skills",
    "A person has difficulty hearing a question. Which adjustment can support communication?",
    ["Face them, reduce background noise and use their preferred method", "Speak from another room", "Ask someone else to answer for them"],
  ),
  "update:46": practice(
    "Active Listening",
    "Which response best demonstrates active listening?",
    ["Give attention, allow pauses and check your understanding", "Interrupt to provide advice immediately", "Look at a phone while the person speaks"],
  ),
  "update:47": practice(
    "Validation and Reassurance Techniques",
    "A person with dementia is distressed about a concern that feels real to them. What is a validating response?",
    ["Acknowledge the feeling and offer calm reassurance", "Argue that the concern is impossible", "Tell them they are being silly"],
  ),
  "update:48": practice(
    "Life History and Meaningful Engagement",
    "A person once enjoyed gardening but has limited mobility now. Which activity may build on that interest?",
    ["Look through seed catalogues or care for a houseplant together", "Choose an unrelated activity without asking", "Assume they no longer enjoy gardening"],
  ),
  "update:49": practice(
    "Supporting People with Sensory Loss",
    "Before assisting a person with sight loss, what is helpful?",
    ["Identify yourself, explain what is happening and keep items in known places", "Move belongings without telling them", "Approach silently and take their arm"],
  ),
  "update:50": practice(
    "Dementia Awareness",
    "A person with dementia needs longer to understand an instruction. What should the worker do?",
    ["Use clear short phrases and allow time for a response", "Give several instructions at once", "Speak only to the person's companion"],
  ),
  "update:51": practice(
    "Sundowning",
    "A person becomes more unsettled in the evening. What is a suitable first response?",
    ["Check for unmet needs and follow familiar calming routines", "Assume the behaviour is deliberate", "Use restraint to enforce the usual schedule"],
  ),
  "update:52": practice(
    "Distressed Behaviours",
    "A person appears distressed during a task. What should the worker do first?",
    ["Pause if safe, consider possible unmet needs and respond calmly", "Continue more quickly to finish", "Label the person as difficult in the notes"],
  ),
  "update:53": practice(
    "Reminiscence and Orientation",
    "A familiar photograph helps a person engage in conversation. How can it be used?",
    ["Invite them to share memories if they wish", "Quiz them to test their memory", "Correct every detail they recall"],
  ),
  "update:54": practice(
    "Supporting Independence",
    "A person can complete part of a daily task with extra time. What should the worker do?",
    ["Encourage them to do the parts they can safely manage", "Take over every step to save time", "Withdraw support without checking safety"],
  ),
  "update:55": practice(
    "Medication Prompts vs Administration",
    "A worker is authorised only to prompt medication. What is within that role?",
    ["Remind the person and allow them to self-administer", "Place the tablet in their mouth", "Change the prescribed dose"],
  ),
  "update:56": practice(
    "MAR Chart Accuracy",
    "A MAR entry was recorded incorrectly. What correction keeps the audit trail clear?",
    ["Follow policy: single line through, mark the error, sign and date", "Use correction fluid", "Erase it so no one can see the original"],
  ),
  "update:57": practice(
    "Side-Effect Awareness",
    "A person reports a new possible medicine side effect. What should the worker do?",
    ["Record their report and promptly notify the manager", "Stop the medicine independently", "Tell them the symptom is unrelated"],
  ),
  "update:58": practice(
    "Pain Recognition",
    "A person who communicates non-verbally is unusually tense and withdrawn. What is appropriate?",
    ["Observe, record and report possible pain using the agreed process", "Assume they are not in pain because they did not say so", "Give an unprescribed painkiller"],
  ),
  "update:59": practice(
    "Recognising Deterioration (Soft Signs)",
    "A person is unusually confused and less active than normal. What should the worker do?",
    ["Treat the change as significant, record observations and escalate promptly", "Wait several days before mentioning it", "Assume it is a normal part of ageing"],
  ),
  "update:60": practice(
    "Vital Signs Awareness (Non-Clinical)",
    "A care worker takes an observation only when trained and authorised. What should happen with an unexpected result?",
    ["Record it and follow the agreed escalation pathway", "Interpret it as a diagnosis", "Repeat it until a preferred result appears"],
  ),
  "update:61": practice(
    "Safe Eating and Drinking",
    "A person's plan specifies an upright position for meals. What should the worker do?",
    ["Support the agreed posture and follow the eating and drinking plan", "Offer food while they are lying flat", "Change the texture without advice"],
  ),
  "update:62": practice(
    "Choking Awareness",
    "A person cannot speak, cough or breathe while eating. What should the worker do?",
    ["Call for emergency help and use their choking-response training", "Offer a drink", "Leave them to cough it out"],
  ),
  "update:63": practice(
    "Fortified Diets",
    "A care plan recommends food fortification. Which action follows the plan?",
    ["Offer the specified enriched foods and record intake as required", "Replace meals with supplements without advice", "Remove high-energy foods to reduce calories"],
  ),
  "update:64": practice(
    "Thickened Fluids",
    "A person is prescribed thickened drinks. What should the worker do?",
    ["Prepare drinks to the exact level and method in the plan", "Estimate thickness by appearance", "Offer unthickened water to save time"],
  ),
  "update:65": practice(
    "Malnutrition and Dehydration Signs",
    "A person has eaten and drunk much less than usual over several visits. What is appropriate?",
    ["Record the pattern and report it promptly", "Wait until there is visible weight loss", "Withhold drinks to reduce toileting"],
  ),
  "update:66": practice(
    "Pressure Sore Prevention",
    "A person has limited mobility and an agreed pressure-care plan. What helps prevent injury?",
    ["Follow repositioning guidance and report skin changes", "Massage any reddened area firmly", "Ignore redness if the person has no pain"],
  ),
  "update:67": practice(
    "Repositioning",
    "Before repositioning a person, what is essential?",
    ["Follow the assessed plan, use suitable equipment and get required assistance", "Pull them by the arms", "Use a technique you have not been trained in"],
  ),
  "update:68": practice(
    "Moisture-Associated Skin Damage",
    "Skin is persistently exposed to moisture. Which action is suitable?",
    ["Follow the skin-care plan, keep the area clean and dry, and report damage", "Scrub the skin forcefully", "Apply any available product without checking"],
  ),
  "update:69": practice(
    "Equipment Use: Cushions and Mattresses",
    "A pressure-relieving mattress alarm indicates a fault. What should the worker do?",
    ["Report it promptly and arrange the approved alternative support", "Switch it off and leave it", "Repair the electrical unit independently"],
  ),
  "update:70": practice(
    "Safe Transfers",
    "A transfer plan requires a standing aid. What must the worker do?",
    ["Use the specified equipment and follow trained procedure", "Attempt a manual lift if the aid is unavailable", "Ask the person to hold onto the worker's neck"],
  ),
  "update:71": practice(
    "Hoist Training",
    "Before a planned hoist transfer, what checks are essential?",
    ["Check the hoist and correct sling, follow the plan and use required staff", "Use any sling that fits approximately", "Proceed alone even when two workers are required"],
  ),
  "update:72": practice(
    "Slide Sheets",
    "A slide sheet is used for repositioning. Which practice is safe?",
    ["Use the assessed technique with the required number of trained workers", "Pull the sheet sharply from beneath the person", "Use it as a lifting sling"],
  ),
  "update:73": practice(
    "Falls Prevention",
    "A new trip hazard is found on a person's usual route. What should the worker do?",
    ["Reduce immediate risk and report it under the environmental safety plan", "Leave it because the person knows the route", "Move mobility equipment out of reach"],
  ),
  "update:74": practice(
    "Posture and Body Mechanics",
    "When moving an item during care, which body-mechanics choice is safer?",
    ["Keep the load close and avoid twisting", "Reach far forward with a rounded back", "Twist while lifting to change direction"],
  ),
  "update:75": practice(
    "Types of Abuse",
    "A fictional adult's money is repeatedly taken without permission. Which category is relevant?",
    ["Financial or material abuse", "Self-neglect", "Accidental injury"],
  ),
  "update:76": practice(
    "Professional Curiosity",
    "A person's explanation does not seem to fit an observed change. What does professional curiosity involve?",
    ["Notice, ask sensitively where appropriate, record facts and escalate concerns", "Assume the first explanation must be complete", "Conduct a private investigation"],
  ),
  "update:77": practice(
    "Self-Neglect",
    "A person with capacity declines support and their living conditions raise concern. What should a worker do?",
    ["Respect their choices while reporting and documenting concerns for appropriate follow-up", "Force entry and provide care", "Ignore the situation because capacity is present"],
  ),
  "update:78": practice(
    "Domestic Abuse",
    "A fictional person seems afraid when a partner answers for them. What is a safe response?",
    ["Seek a safe opportunity, follow safeguarding procedures and report concerns", "Confront the partner in front of the person", "Promise not to tell anyone"],
  ),
  "update:79": practice(
    "Whistleblowing",
    "A worker's manager dismisses a serious safety concern. What is the next appropriate step?",
    ["Use the organisation's escalation or whistleblowing route", "Drop the concern permanently", "Post identifying details online"],
  ),
  "update:80": practice(
    "Lone-Working Safety",
    "A lone worker arrives and finds an unexpected safety risk at the address. What should they do?",
    ["Follow check-in and safety procedures and seek help before proceeding", "Enter regardless to avoid a late visit", "Disable the check-in system"],
  ),
  "update:81": practice(
    "Mental Capacity Act Principles",
    "A person can decide one matter but struggles with another. How should capacity be considered?",
    ["Assess the specific decision at the relevant time", "Assume incapacity for all decisions", "Let a relative decide automatically"],
  ),
  "update:82": practice(
    "Best-Interest Decisions",
    "A person lacks capacity for a particular decision. What should a best-interest process do?",
    ["Consider their wishes, involve appropriate people and choose the least restrictive option", "Use the easiest option for staff", "Exclude the person's known preferences"],
  ),
  "update:83": practice(
    "Covert Medication Awareness",
    "A fictional person refuses medicine and someone suggests hiding it in food. What should a care worker do?",
    ["Do not conceal it; escalate for the required capacity and best-interest process", "Hide it if a relative agrees", "Crush it and record it as accepted"],
  ),
  "update:84": practice(
    "Supporting Decision-Making",
    "A person needs support to choose between care options. What should the worker do?",
    ["Give accessible information, allow time and support their own decision", "Choose for them to save time", "Ask a relative to decide without involving them"],
  ),
  "update:85": practice(
    "Comfort Care",
    "A person receiving comfort-focused care appears uncomfortable. What is appropriate?",
    ["Offer reassurance and promptly report symptoms to the responsible team", "Change prescribed treatment independently", "Ignore symptoms because care is comfort-focused"],
  ),
  "update:86": practice(
    "Emotional Support",
    "A person facing serious illness wishes to talk about their feelings. What response helps?",
    ["Listen with compassion and follow their wishes about further support", "Tell them to stay positive and change the subject", "Promise a medical outcome"],
  ),
  "update:87": practice(
    "Recognising Final Days",
    "A person receiving end-of-life care has new changes in breathing and alertness. What should the worker do?",
    ["Report promptly to the responsible clinical team and follow the plan", "Assume no action is needed", "Change medication doses"],
  ),
  "update:88": practice(
    "Supporting Families",
    "A family member is distressed after a death. Which response is appropriate?",
    ["Offer compassionate listening and signpost to agreed support", "Promise that grief will end by a set date", "Share another family's private experience"],
  ),
  "update:89": practice(
    "Accurate Daily Notes",
    "Which care note is most useful for the next worker?",
    ["Timed, factual observations, actions and outcomes", "A personal judgement about someone's attitude", "A vague entry with no time or detail"],
  ),
  "update:90": practice(
    "Incident Reporting",
    "A near miss causes no injury. What should the worker do?",
    ["Report it through the incident process so risks can be addressed", "Ignore it because nobody was harmed", "Wait until the same event causes injury"],
  ),
  "update:91": practice(
    "Communication Logs",
    "A change in a person's routine matters to the next visit. What belongs in the communication log?",
    ["Relevant factual information and action needed for continuity", "Unrelated personal opinions", "Sensitive details shared with people who do not need them"],
  ),
  "update:92": practice(
    "Confidentiality and GDPR",
    "A worker needs to share care information for direct support. What principle should guide access?",
    ["Share only relevant information with authorised people who need to know", "Send the whole record to any requester", "Discuss it in a public place"],
  ),
  "update:93": practice(
    "Parkinson's",
    "A person's movement becomes slower when their Parkinson's symptoms fluctuate. What should the worker do?",
    ["Allow extra time and follow the person's care and medication plan", "Rush them through the task", "Alter medication timing independently"],
  ),
  "update:94": practice(
    "Stroke",
    "A person develops sudden weakness on one side and slurred speech. What should happen?",
    ["Call 999 immediately and note the time symptoms began", "Arrange a routine review next week", "Offer food and wait"],
  ),
  "update:95": practice(
    "Diabetes",
    "A person with diabetes becomes sweaty, shaky and confused. What should the worker do?",
    ["Follow their hypo plan and seek urgent help if they are unresponsive or worsening", "Give an extra insulin dose", "Ignore it until the next scheduled check"],
  ),
  "update:96": practice(
    "COPD",
    "A person with COPD is suddenly very breathless and cannot speak in full sentences. What is appropriate?",
    ["Follow the emergency plan and call 999 for severe acute breathing difficulty", "Ask them to lie flat and wait", "Withhold their prescribed reliever"],
  ),
  "update:97": practice(
    "Heart Failure",
    "A person with heart failure has new swelling and increased breathlessness. What should the worker do?",
    ["Record the changes and promptly contact the manager or clinical team", "Change fluid limits independently", "Wait until the next routine review"],
  ),
  "update:98": practice(
    "Learning Disabilities",
    "A person with a learning disability is offered a choice. What supports informed participation?",
    ["Use accessible information and allow time for their response", "Make the choice on their behalf by default", "Use complex terms and expect immediate agreement"],
  ),
  "update:99": practice(
    "Autism Awareness",
    "A change to a familiar routine is needed. How can a worker support an autistic person?",
    ["Explain the change clearly and offer predictability where possible", "Make the change without warning", "Assume every autistic person has the same preferences"],
  ),
  "update:100": practice(
    "Time Management",
    "An urgent safety concern arises during a busy shift. What should the worker prioritise?",
    ["Address immediate safety and inform the appropriate person", "Ignore it to keep the schedule", "Silently skip another person's care"],
  ),
  "update:101": practice(
    "Lone-Working Safety",
    "A lone worker cannot complete a required check-in. What should they do?",
    ["Follow the escalation procedure and contact the designated person", "Assume someone will notice", "Turn off the phone and continue"],
  ),
  "update:102": practice(
    "Professional Boundaries",
    "A person asks a worker to connect on a personal social-media account. What is appropriate?",
    ["Maintain professional boundaries and follow workplace policy", "Accept and share personal details", "Use the account to discuss other clients"],
  ),
  "update:103": practice(
    "Managing Challenging Conversations",
    "A conversation becomes tense. Which approach may help de-escalate it?",
    ["Stay calm, listen and use respectful, clear language", "Raise your voice to gain control", "Threaten consequences immediately"],
  ),
  "update:104": practice(
    "Stress Management and Resilience",
    "A worker notices stress is affecting their wellbeing. What is a constructive next step?",
    ["Use available support and discuss adjustments with a manager", "Keep it secret and take on more work", "Share confidential work details online"],
  ),
};
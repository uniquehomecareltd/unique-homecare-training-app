import { db, coursesTable, quizzesTable, progressTable, quizRetakeFlagsTable, quizRepairRunsTable } from "@workspace/db";
import { and, eq, isNull, lte, ne, or, sql } from "drizzle-orm";
import { logger } from "./logger";

export type QuizQuestion = {
  id?: number;
  questionText: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
};

export type QuizCorrection = {
  title: string;
  questions: QuizQuestion[];
};

// These corrections are keyed by title rather than numeric course ID. Course IDs have
// changed as the catalogue grew, which was the cause of the original quiz mismatches.
export const QUIZ_CORRECTIONS: QuizCorrection[] = [
  {
    "title": "Dementia & Alzheimer Care",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Focusing on memory drills",
          "Adapting care to the person's unique life history and preferences",
          "Ensuring all patients follow the same daily schedule",
          "Managing symptoms with medication as the first line of defence"
        ],
        "questionText": "What is the primary goal of person-centred dementia care?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "As a sign of a bad attitude",
          "As a form of communication of an unmet need or distress",
          "As an inevitable part of all dementia cases",
          "As a reason for immediate transfer to a clinical setting"
        ],
        "questionText": "How should a care worker interpret 'behaviours that challenge' in dementia?"
      },
      {
        "correctAnswer": 2,
        "options": [
          "Using complex sentences to keep their brain active",
          "Speaking loudly in their ear",
          "Using short, simple sentences and allowing extra time for them to respond",
          "Finishing their sentences for them to save time"
        ],
        "questionText": "Which communication technique is most effective when speaking to a person with dementia?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To provide a medical diagnosis",
          "To assist in tailoring care to the person's individual history and personality",
          "To keep records for the CQC",
          "To document medication changes"
        ],
        "questionText": "What is a 'life story' tool used for in dementia care?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Reducing sensory clutter and ensuring a calm environment in the evening",
          "Giving them extra medication without consultation",
          "Keeping them in a bright room with high activity levels",
          "Ignoring the behaviour as it is part of their condition"
        ],
        "questionText": "How can you support a person with dementia who is experiencing 'sundowning' (increased agitation in the late afternoon)?"
      }
    ]
  },
  {
    "title": "PEG Feeding & Enteral Nutrition",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "To drain medication from the stomach",
          "To provide nutritional support and hydration directly to the stomach",
          "To monitor stomach pH levels",
          "To treat severe abdominal pain"
        ],
        "questionText": "What is the primary purpose of a PEG tube?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To improve the flavour of the feed",
          "To prevent the tube from becoming blocked",
          "To check if the tube is in the right place",
          "To cool down the formula feed"
        ],
        "questionText": "Why is it essential to flush a PEG tube with water before and after administering feeds?"
      },
      {
        "correctAnswer": 2,
        "options": [
          "Apply an adhesive bandage",
          "Ignore it if there is no pain",
          "Report the concern to your manager and the district nursing team",
          "Clean it with alcohol and continue feeding"
        ],
        "questionText": "What should you do if the PEG site appears red, swollen, or starts leaking?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Lying completely flat",
          "Sitting upright or at a 30-45 degree angle",
          "On their left side",
          "In any position that is most comfortable"
        ],
        "questionText": "How should a service user be positioned during a PEG feed to reduce aspiration risk?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "The feed is flowing steadily",
          "The service user complains of nausea, vomiting, or abdominal pain during or after feeding",
          "The tube is securely taped to the skin",
          "The service user is alert and resting"
        ],
        "questionText": "What is a key sign of a potential complication with a PEG tube?"
      }
    ]
  },
  {
    "title": "Nutrition & Hydration in Home Care",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "High activity levels",
          "Dark-coloured urine and dry mouth",
          "Clear and frequent urination",
          "Improved appetite"
        ],
        "questionText": "What is a primary sign of dehydration in an older adult?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "To assess the risk of malnutrition",
          "To plan daily physical exercise",
          "To record medication allergies",
          "To check for dementia"
        ],
        "questionText": "Why is the MUST (Malnutrition Universal Screening Tool) used?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To increase the nutritional content of the drink",
          "To make swallowing safer by reducing the risk of choking",
          "To improve the taste of the fluid",
          "To speed up the hydration process"
        ],
        "questionText": "What does a 'thickened fluid' diet aim to achieve for a person with dysphagia?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Force-feed them to ensure nutrition",
          "Report the refusal to your manager and ensure it is documented",
          "Ignore the refusal as they will eat when hungry",
          "Offer only their favourite foods regardless of nutritional value"
        ],
        "questionText": "If a service user consistently refuses meals, what is the correct first action?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Adding heavy spices to food",
          "Increasing the energy and protein content of meals without increasing volume",
          "Serving meals in larger portions only",
          "Reducing all fat from the diet"
        ],
        "questionText": "What is meant by 'fortifying' a diet?"
      }
    ]
  },
  {
    "title": "Moving & Handling - Safe Techniques",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Use your back muscles for strength",
          "Maintain a neutral spine and bend at the knees",
          "Twist your torso while lifting to save time",
          "Lift as quickly as possible"
        ],
        "questionText": "What is the primary rule for safe manual handling?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To avoid having to use equipment",
          "To ensure you can adapt to changes in the environment or the service user's condition",
          "To document that you have completed the task",
          "To save time during your care call"
        ],
        "questionText": "Why must you conduct a dynamic risk assessment before a transfer?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "The hoist is the cheapest model available",
          "The hoist has a current, valid service sticker and the sling is the correct size",
          "The hoist has been cleaned with bleach",
          "The hoist is moved to a different room"
        ],
        "questionText": "What should be checked before using a hoist?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "A mechanical hoist",
          "A slide sheet",
          "A mobility frame",
          "A transfer belt"
        ],
        "questionText": "Which type of equipment is typically used to move someone sideways on a bed?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "When they are heavy and frail",
          "Only when their care plan states it is safe and you have been trained to do so",
          "Always, to promote their independence",
          "When you are in a rush to complete your schedule"
        ],
        "questionText": "When is it appropriate to handle a service user alone?"
      }
    ]
  },
  {
    "title": "Infection Prevention & Control",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Using anti-bacterial sprays on everything",
          "Hand hygiene using soap and water or alcohol hand rub",
          "Wearing gloves for all household tasks",
          "Avoiding contact with service users"
        ],
        "questionText": "Which is the most effective way to prevent the spread of infection?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Measures taken for every service user to prevent the spread of pathogens",
          "Guidelines only for when a service user is known to be ill",
          "Rules that only apply to hospitals",
          "Procedures used only when handling blood"
        ],
        "questionText": "What are 'standard precautions' in infection control?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Only at the start and end of your shift",
          "Immediately before and after direct care, and after removing gloves",
          "Only when your hands look visibly dirty",
          "Only after a service user coughs or sneezes"
        ],
        "questionText": "When should you perform hand hygiene?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "In the domestic bin",
          "In a designated yellow clinical waste bag",
          "Outside in a black bin bag",
          "Down the toilet"
        ],
        "questionText": "Where should clinical waste be disposed of?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Wash with soap and water, report it, and seek medical advice immediately",
          "Ignore it if the needle was clean",
          "Put a plaster over it and finish the shift",
          "Squeeze the wound until it stops bleeding"
        ],
        "questionText": "What should you do if you sustain a sharps injury?"
      }
    ]
  },
  {
    "title": "First Aid & Emergency Response",
    "questions": [
      {
        "correctAnswer": 0,
        "options": [
          "Call for help/ambulance and check for danger",
          "Check for pulse on their wrist",
          "Attempt CPR immediately",
          "Call their family members"
        ],
        "questionText": "What is the first action to take when you find a collapsed service user?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "15 compressions to 2 breaths",
          "30 compressions to 2 breaths",
          "50 compressions to 5 breaths",
          "10 compressions to 1 breath"
        ],
        "questionText": "What is the recommended ratio for chest compressions and rescue breaths in adult CPR?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Perform abdominal thrusts immediately",
          "Encourage them to cough and monitor them",
          "Give them a drink of water",
          "Lay them on the floor"
        ],
        "questionText": "What should you do for a choking adult if they are conscious and coughing?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Look, listen, and feel for no more than 10 seconds",
          "Wait for 2 minutes to see if they recover",
          "Check their skin temperature",
          "Ask the person to hold their breath"
        ],
        "questionText": "How can you check if someone is breathing effectively?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To manually restart the heart",
          "To deliver a shock to correct a lethal heart rhythm",
          "To monitor blood pressure",
          "To provide artificial oxygen"
        ],
        "questionText": "What is the purpose of an AED (Automated External Defibrillator)?"
      }
    ]
  },
  {
    "title": "Mental Health Awareness",
    "questions": [
      {
        "correctAnswer": 0,
        "options": [
          "A sudden, severe change in behaviour or mood, posing a risk of harm",
          "A preference for spending time alone",
          "Increased energy and sociability",
          "Talking about the past"
        ],
        "questionText": "What is a common sign of a person experiencing a mental health crisis?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Change the subject to cheer them up",
          "Take it seriously, stay with them, and alert your manager/emergency services",
          "Tell them not to be silly",
          "Ask them to write their feelings in a diary"
        ],
        "questionText": "How should you respond if a service user expresses suicidal thoughts?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To cure the condition entirely",
          "To live a meaningful and fulfilling life despite symptoms",
          "To ensure the person returns to full employment",
          "To eliminate the need for any support"
        ],
        "questionText": "What is the main goal of recovery in mental health?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "It makes services cheaper",
          "It creates barriers to seeking help and can lead to isolation",
          "It encourages people to be more resilient",
          "It is legally required to be avoided"
        ],
        "questionText": "Why is stigma a problem in mental health care?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Encouraging them to 'pull themselves together'",
          "Listening actively and showing empathy",
          "Avoiding talking to them to reduce pressure",
          "Suggesting they change their personality"
        ],
        "questionText": "Which of these is a helpful way to support someone with low mood?"
      }
    ]
  },
  {
    "title": "Stroke & Neurological Care",
    "questions": [
      {
        "correctAnswer": 0,
        "options": [
          "Face, Arms, Speech, Time",
          "Feet, Airway, Strength, Temperature",
          "Fast, Alert, Stand, Talk",
          "Feel, Assess, Support, Test"
        ],
        "questionText": "What does the FAST test stand for?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To fill out the correct forms",
          "Because brain cells are dying and urgent treatment is required",
          "To notify the family before the hospital",
          "Because the ambulance service is slow"
        ],
        "questionText": "Why is 'Time' the most critical factor in a suspected stroke?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Aphasia, causing difficulty with speaking or understanding speech",
          "The person will stop eating",
          "The person will lose their sight completely",
          "A sudden improvement in vocabulary"
        ],
        "questionText": "What is a common effect of a stroke on communication?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Doing everything for them to save time",
          "Encouraging their independence while ensuring they remain safe and supported",
          "Refusing to let them walk at all",
          "Asking them to wait for the family to help"
        ],
        "questionText": "How should you support someone with mobility issues after a stroke?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To make the person comfortable for sleeping",
          "To keep the airway clear and prevent aspiration",
          "To help them wake up faster",
          "To reduce the risk of muscle cramps"
        ],
        "questionText": "What is the recovery position used for following a seizure?"
      }
    ]
  },
  {
    "title": "Stoma Care Fundamentals",
    "questions": [
      {
        "correctAnswer": 0,
        "options": [
          "To provide a permanent exit for waste",
          "To collect medication",
          "To assist in breathing",
          "To filter blood"
        ],
        "questionText": "What is the primary function of a stoma?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "The colour of the stoma and the condition of the surrounding skin",
          "The size of the person's appetite",
          "Whether the stoma is still vibrating",
          "The texture of the person's clothing"
        ],
        "questionText": "What should you observe when changing a stoma bag?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "The stoma is pink and moist",
          "There is blood, severe irritation, or retraction of the stoma",
          "The output is consistent with previous days",
          "The bag is securely attached"
        ],
        "questionText": "What might indicate a complication with a stoma?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Because it is a legal requirement in all settings",
          "Because it respects the person's privacy and supports their confidence",
          "Because it makes the task go faster",
          "Because the family requires it"
        ],
        "questionText": "Why is personal care and dignity important when managing stoma care?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Use heavy-duty cleaners on the skin",
          "Report it to your manager or the stoma nurse for advice",
          "Ignore it until the next scheduled review",
          "Apply regular body lotion to the stoma itself"
        ],
        "questionText": "What should you do if the stoma skin looks sore or inflamed?"
      }
    ]
  },
  {
    "title": "Catheter Care & Continence Support",
    "questions": [
      {
        "correctAnswer": 0,
        "options": [
          "To prevent infections like CAUTI (Catheter-Associated Urinary Tract Infection)",
          "To make the catheter easier to remove",
          "To stop the service user from drinking water",
          "To ensure the bag looks clean"
        ],
        "questionText": "What is the main goal of good catheter hygiene?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Increased energy and appetite",
          "Confusion, agitation, or a change in behaviour",
          "Lower skin temperature",
          "Increased hair growth"
        ],
        "questionText": "What are potential signs of a UTI in an older person?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To ensure it stays hidden from view",
          "To allow gravity drainage and prevent backflow of urine",
          "To keep it clean from floor dust",
          "To help measure output more accurately"
        ],
        "questionText": "Why should you keep a catheter drainage bag below the level of the bladder?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Using the same toileting schedule for everyone",
          "Respecting preferences, promoting dignity, and using professional assessment",
          "Focusing only on using pads for convenience",
          "Limiting fluid intake to prevent accidents"
        ],
        "questionText": "What does person-centred continence care look like?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Only if the service user complains of pain",
          "Whenever you notice leakage, discolouration, or pain/fever",
          "Only if the bag has broken",
          "Only when instructed by the family"
        ],
        "questionText": "When should you report concerns about a catheter?"
      }
    ]
  },
  {
    "title": "Oral Health & Personal Care",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "It prevents heart disease in everyone",
          "It is linked to nutritional health, dignity, and preventing respiratory infections",
          "It has no impact on general health",
          "It is just for aesthetic reasons"
        ],
        "questionText": "Why is oral health important for overall well-being?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Any loose teeth, bleeding gums, or sores",
          "If the person has enough toothpaste",
          "If the toothbrush is a brand new one",
          "The person's favourite flavour of mouthwash"
        ],
        "questionText": "What should you check for when assisting with oral care?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Using boiling water to disinfect them",
          "Brushing them over a bowl of water or towel to prevent breaking if dropped",
          "Leaving them in vinegar overnight",
          "Cleaning them with household soap"
        ],
        "questionText": "What is the correct way to clean dentures?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Only once a week",
          "Daily, to prevent infections and maintain hygiene",
          "Only if they complain of discomfort",
          "Only when they eat crunchy food"
        ],
        "questionText": "How often should a person with dentures be encouraged to clean their mouth and gums?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "A person refusing to brush their teeth",
          "White patches, persistent bad breath, or difficulty swallowing",
          "The person wanting to use mouthwash",
          "The person needing help with brushing"
        ],
        "questionText": "What is a sign of poor oral health that should be reported?"
      }
    ]
  },
  {
    "title": "Pressure Area Care & Prevention",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Eating too much salt",
          "Sustained pressure or friction restricting blood flow to the skin",
          "Allergic reactions to laundry detergent",
          "Standing for too long"
        ],
        "questionText": "What is a primary cause of pressure ulcers?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Surface, Keep moving, Incontinence, Nutrition",
          "Safety, Keeping notes, Inspection, Nursing",
          "Skin, Knowledge, Intake, Never-fail",
          "Soap, Kitting, Inspection, Nutrients"
        ],
        "questionText": "What does the 'SKIN' bundle acronym represent in pressure ulcer prevention?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To prevent them from getting bored",
          "To relieve pressure on vulnerable areas of the skin",
          "To help them get dressed easier",
          "To ensure they stay alert"
        ],
        "questionText": "Why is repositioning important for immobile service users?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Rub the area vigorously to increase blood flow",
          "Record it and report it immediately as a potential pressure ulcer",
          "Put a cream on it and wait until tomorrow",
          "Ignore it if the person says it doesn't hurt"
        ],
        "questionText": "What should you do if you notice a new area of non-blanching redness?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "It has no impact on skin strength",
          "Proper nutrition and hydration support skin health and healing",
          "Only vitamin supplements improve skin quality",
          "Drinking water is sufficient, diet does not matter"
        ],
        "questionText": "How does nutrition and hydration affect skin integrity?"
      }
    ]
  },
  {
    "title": "Diabetes Management in Home Care",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Type 1 is caused by diet; Type 2 is autoimmune",
          "Type 1 is autoimmune; Type 2 is often related to lifestyle and insulin resistance",
          "Type 2 is always more severe than Type 1",
          "There is no difference in their management"
        ],
        "questionText": "What is the difference between Type 1 and Type 2 diabetes?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "High energy and happiness",
          "Shaking, sweating, confusion, and pallor",
          "Fruity breath and frequent thirst",
          "None, it is always silent"
        ],
        "questionText": "What are common symptoms of hypoglycaemia (low blood sugar)?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Call 999 immediately without doing anything else",
          "Provide 15-20g of fast-acting glucose, such as juice or glucose tablets",
          "Give them a large meal to settle them",
          "Leave them to rest until it passes"
        ],
        "questionText": "What should you do if a person is having a hypoglycaemic episode and is conscious?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Because they are legally required to have pedicures",
          "Because nerve damage and poor circulation increase the risk of serious infections",
          "Because diabetes causes the feet to change shape",
          "To help them walk faster"
        ],
        "questionText": "Why is foot care crucial for someone with diabetes?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Restrict all carbohydrates",
          "Follow their individual care plan and advice from their GP or dietitian",
          "Only give them sugar-free food",
          "Insist they eat the same portions every day"
        ],
        "questionText": "How should you support a diabetic person with meals?"
      }
    ]
  },
  {
    "title": "Care Certificate Standard 12 — Basic Life Support",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Checking their pulse",
          "Checking for danger to yourself and the person",
          "Calling their next of kin",
          "Attempting to wake them by shaking"
        ],
        "questionText": "What is the priority when assessing an unresponsive person?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To inflate the lungs",
          "To manually pump blood around the body to maintain organ perfusion",
          "To clear a blockage in the throat",
          "To assess the heart's rhythm"
        ],
        "questionText": "What is the primary purpose of chest compressions?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Wait for paramedics to bring their own",
          "Use it immediately following the voice prompts",
          "Only use it after 30 minutes of CPR",
          "Ask the person's family if it is okay"
        ],
        "questionText": "What should you do if an AED device is available?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Helping a person breathe when they are unconscious but breathing",
          "Administering medication",
          "Preventing seizures",
          "Monitoring blood pressure"
        ],
        "questionText": "What is the correct recovery position used for?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Ask them to speak",
          "Observe if they are clutching their throat or unable to breathe/speak/cough",
          "Check their pulse",
          "Wait to see if they pass out"
        ],
        "questionText": "How do you check if a person is choking?"
      }
    ]
  },
  {
    "title": "Care Certificate Standard 13 — Health and Safety",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "A form to be filled out after an accident",
          "A process to identify hazards and implement controls to reduce risk",
          "A list of duties assigned to staff",
          "A way to blame staff for accidents"
        ],
        "questionText": "What is a risk assessment?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Care Of Safety and Hazardous Handling",
          "Control of Substances Hazardous to Health",
          "Compliance with Safety, Health and Hygiene",
          "Control of Serious Health Hazards"
        ],
        "questionText": "What does COSHH stand for?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Ignore it if it is small",
          "Clean it up immediately or alert the service user to the hazard",
          "Wait for someone else to report it",
          "Walk carefully around it and do nothing"
        ],
        "questionText": "What should you do if you encounter a slip hazard, like a wet floor?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Only the employer",
          "Both the employer and the employee",
          "Only the health and safety officer",
          "The service user"
        ],
        "questionText": "Who is responsible for health and safety in the workplace?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "A risk assessment done annually",
          "A continuous process of assessing risks as you work",
          "A formal document requiring manager signature",
          "A risk assessment for equipment only"
        ],
        "questionText": "What is a 'dynamic' risk assessment?"
      }
    ]
  },
  {
    "title": "Care Certificate Standard 14 — Handling Information",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "To restrict all data sharing",
          "To ensure personal data is protected, processed lawfully, and handled securely",
          "To stop all communication in care",
          "To allow only the manager to see files"
        ],
        "questionText": "What is the main purpose of GDPR?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "A request by a professional for more records",
          "The right of an individual to request a copy of their personal data",
          "A request to share information with the police",
          "A request to delete all medical history"
        ],
        "questionText": "What is a 'subject access request'?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "In the recycling bin",
          "By using a cross-cut shredder or a secure confidential waste service",
          "By tearing them into small pieces and binning them",
          "By leaving them for the service user"
        ],
        "questionText": "How should confidential paper records be disposed of?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Do nothing, as it might go unnoticed",
          "Report it immediately to your manager as a data breach",
          "Wait to see if there is a complaint",
          "Delete the email and hope it is fine"
        ],
        "questionText": "What should you do if you accidentally share personal data with the wrong person?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Using as little paper as possible",
          "Collecting and using only the information necessary for the care task",
          "Deleting all information after a week",
          "Sharing data only with family"
        ],
        "questionText": "What is 'data minimisation'?"
      }
    ]
  },
  {
    "title": "Care Certificate Standard 15 — Infection Prevention and Control",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "The steps taken to stop a cold",
          "The stages through which an infection is transmitted from one host to another",
          "The order of donning PPE",
          "The process of sanitising equipment"
        ],
        "questionText": "What is the chain of infection?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Precautions for isolation rooms only",
          "Basic infection control practices applied to all care tasks",
          "Rules for when you are sick",
          "Cleaning procedures for the office"
        ],
        "questionText": "What are 'standard precautions'?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Instead of hand washing when hands are visibly dirty",
          "When hands are not visibly soiled, as part of routine hygiene",
          "Only when handling clinical waste",
          "Only after a spill"
        ],
        "questionText": "When is the correct time to use an alcohol-based hand rub?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Gloves, then apron, then mask (if used)",
          "Apron, then gloves",
          "Mask, then gloves",
          "Any order that is convenient"
        ],
        "questionText": "What is the correct order for removing PPE (doffing)?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To ensure the surface looks shiny",
          "To remove organic matter that can protect pathogens from disinfectants",
          "To save time",
          "To make the room smell better"
        ],
        "questionText": "Why is cleaning necessary before disinfecting?"
      }
    ]
  },
  {
    "title": "Care Certificate Standard 9 — Mental Health, Dementia & Learning Disability Awareness",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "That they are always caused by injury in adulthood",
          "That they mean a person cannot understand, learn, or cope independently in the same way as others",
          "That they are the same as mental health conditions",
          "That they affect all people in the same way"
        ],
        "questionText": "What is a common misconception about learning disabilities?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "When someone has too many health conditions",
          "When symptoms are incorrectly attributed to a learning disability rather than a physical illness",
          "When a person forgets their diagnosis",
          "When a service user hides their symptoms"
        ],
        "questionText": "What is 'diagnostic overshadowing'?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Only using speech",
          "Using multiple methods like gestures, signs, pictures, and technology to suit the person",
          "Requiring the person to learn BSL",
          "Speaking slowly and loudly only"
        ],
        "questionText": "How can you support 'Total Communication'?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To make all decisions for the person",
          "To give the person the information and time they need to make their own choices",
          "To involve their family in all decisions",
          "To allow only the GP to make decisions"
        ],
        "questionText": "What is the goal of supported decision-making?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "They have better access to healthcare than average",
          "They often experience worse health outcomes and barriers to care",
          "They require no extra healthcare support",
          "They always prefer to avoid doctors"
        ],
        "questionText": "What is the impact of health inequalities on people with learning disabilities?"
      }
    ]
  },
  {
    "title": "Personal Care & Daily Living Support",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Completing it as quickly as possible",
          "Maintaining dignity, privacy, and independence",
          "Using the most expensive toiletries",
          "Doing it exactly the same way for every person"
        ],
        "questionText": "What is the most important principle when providing personal care?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Explain what you are going to do and gain the person's consent",
          "Just start the task to save time",
          "Ask the family member for permission",
          "Assume the person knows the routine"
        ],
        "questionText": "What should you do before starting a personal care task?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Do everything for them",
          "Encourage them to do as much as they can safely do for themselves",
          "Stop them from trying as it takes too long",
          "Only help them when they ask"
        ],
        "questionText": "How can you promote a person's independence during washing?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "It is just a nice thing to do",
          "It is fundamental to respecting their dignity and identity",
          "It is required for the company's marketing",
          "It makes the service user eat more"
        ],
        "questionText": "Why is supporting a person's cultural or religious needs important in personal care?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Tell them there is no reason to be embarrassed",
          "Reassure them, be professional and sensitive, and maintain their dignity",
          "Ask a colleague to join to make it faster",
          "Ignore their feelings to finish the task"
        ],
        "questionText": "What should you do if a person is embarrassed about needing help with personal care?"
      }
    ]
  },
  {
    "title": "Communication & Person-Centred Care",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Sitting quietly and waiting for your turn",
          "Giving full attention, using non-verbal cues, and checking understanding",
          "Nodding to show you are listening while thinking of your own tasks",
          "Interrupting to ask for clarification"
        ],
        "questionText": "What is active listening?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "It ensures everyone gets the same generic care",
          "It ensures care is tailored to their unique needs and wishes",
          "It allows the service user to decide who works for the agency",
          "It reduces the amount of paperwork for carers"
        ],
        "questionText": "How does person-centred care benefit a service user?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Travel assistance",
          "Documenting an individual's specific communication needs and preferences",
          "Tracking the hours worked",
          "Listing all the languages the person speaks"
        ],
        "questionText": "What are 'communication passports' used for?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Shouting",
          "Adapting your approach to their specific sensory need, like facing them clearly",
          "Giving up if they don't understand immediately",
          "Using only written notes"
        ],
        "questionText": "What is a good way to communicate with someone who has sensory loss?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "It shows you aren't well-trained",
          "It ensures the service user understands and is involved in their care",
          "It is faster for you",
          "It isn't important as long as the work gets done"
        ],
        "questionText": "Why is it important to use plain language instead of medical jargon?"
      }
    ]
  },
  {
    "title": "Dementia & Cognitive Support",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Practice, Listen, Action, Next",
          "Pause, Listen, Acknowledge, Navigate",
          "Prevent, Look, Act, Notify",
          "Position, Language, Assess, Neutralise"
        ],
        "questionText": "What does the PLAN model stand for in de-escalation?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Ignore it until they stop",
          "Stay calm, give them space, and listen to understand the underlying need",
          "Insist they finish the care task immediately",
          "Call their doctor at once"
        ],
        "questionText": "What is the best way to support someone experiencing distress?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Keep the environment confusing to make them focus",
          "Use clocks, calendars, and familiar items to provide cues",
          "Hide the time from them",
          "Change their furniture layout regularly"
        ],
        "questionText": "How can you help a person with dementia stay oriented?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Correcting the person when they are confused",
          "Accepting the person's reality and acknowledging their feelings",
          "Asking the family to explain why the person is confused",
          "Ignoring what the person says until they talk about the present"
        ],
        "questionText": "What is the 'validation' technique in dementia care?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "It makes the carer's life easier",
          "It reduces anxiety and confusion",
          "It ensures they only eat at certain times",
          "It is required for clinical monitoring"
        ],
        "questionText": "Why is it important to maintain a consistent routine for someone with dementia?"
      }
    ]
  },
  {
    "title": "Medication & Health Monitoring",
    "questions": [
      {
        "correctAnswer": 0,
        "options": [
          "Right person, drug, dose, route, time, and documentation",
          "Right person, price, pharmacy, place, time, and dose",
          "Right person, dose, doctor, drug, day, and delivery",
          "Right person, drug, route, dose, day, and description"
        ],
        "questionText": "What are the 'six rights' of medication administration?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "There is no difference",
          "Prompting is reminding someone to take their own medicine; administration is giving it to them",
          "Administration is safer than prompting",
          "Prompting requires a nursing degree"
        ],
        "questionText": "What is the difference between a medication 'prompt' and 'administration'?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Fix it yourself so no one knows",
          "Stay calm, check the service user for harm, and inform your manager immediately",
          "Only tell your manager if you think someone will notice",
          "Wait for the person to complain"
        ],
        "questionText": "What should you do if you notice a medication error?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To get more money from the service user",
          "To detect small changes before they become serious emergencies",
          "To avoid doing care tasks",
          "To keep records for the GP"
        ],
        "questionText": "Why is it important to recognise 'soft signs' of deterioration?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "The history of all the person's illnesses",
          "A record of prescribed medication and when it was administered",
          "The person's dietary requirements",
          "The cost of the medication"
        ],
        "questionText": "What does a MAR chart show?"
      }
    ]
  },
  {
    "title": "Nutrition & Hydration",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Give them a large drink of water",
          "Stop what you are doing and follow the choking protocol (e.g. back blows/thrusts)",
          "Wait to see if they can clear it",
          "Try to reach into their throat to remove the object"
        ],
        "questionText": "What should you do if you suspect a service user is choking?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Adding extra salt",
          "Adding calories and protein to food without increasing volume",
          "Serving larger portions",
          "Removing all food variety"
        ],
        "questionText": "What does 'fortifying' a diet mean?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Frequent urination",
          "Dark urine, dry mouth, and confusion",
          "Feeling energetic",
          "High intake of water"
        ],
        "questionText": "What are signs of potential dehydration?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To ensure the plate is clean",
          "To prevent choking and maintain good nutritional health",
          "To save the care agency time",
          "To make sure the person uses their own cutlery"
        ],
        "questionText": "Why is safe eating and drinking important?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "For everyone as a standard",
          "For people with dysphagia as recommended by a speech and language therapist",
          "When the person has diabetes",
          "Only when the person is thirsty"
        ],
        "questionText": "When should thickened fluids be used?"
      }
    ]
  },
  {
    "title": "Skin Integrity & Pressure Care",
    "questions": [
      {
        "correctAnswer": 0,
        "options": [
          "Limited mobility, poor nutrition, and incontinence",
          "High energy levels and good diet",
          "Being young and active",
          "Eating too much sugar"
        ],
        "questionText": "What are common risk factors for pressure ulcers?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To make the chair more comfortable",
          "To distribute weight and reduce pressure on vulnerable areas",
          "To prevent the person from falling",
          "To hide the bed frames"
        ],
        "questionText": "What is the purpose of pressure-relieving equipment (cushions/mattresses)?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Skin damage caused by sweating",
          "Skin irritation and breakdown due to prolonged contact with moisture (urine/sweat)",
          "A type of allergy to clothing",
          "Normal ageing of the skin"
        ],
        "questionText": "What is moisture-associated skin damage (MASD)?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Only once a day",
          "According to an individual care plan, usually every 2 hours or as needed",
          "Only when the person asks",
          "Only during the night"
        ],
        "questionText": "How often should repositioning occur for high-risk individuals?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Only yourself, as you noticed it",
          "Your manager and tissue viability or district nursing teams",
          "The service user's family only",
          "Nobody, just document it in the notes"
        ],
        "questionText": "Who should be involved if you notice a pressure sore?"
      }
    ]
  },
  {
    "title": "Mobility & Manual Handling",
    "questions": [
      {
        "correctAnswer": 0,
        "options": [
          "Removing rugs, clearing walkways, and ensuring good lighting",
          "Adding as many obstacles as possible to make them careful",
          "Moving the furniture every day",
          "Closing the curtains to keep it private"
        ],
        "questionText": "How do you prevent falls in a home environment?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Check the service user's weight",
          "Inspect the hoist for a valid service sticker and ensure the sling is correct",
          "Use it without checking to save time",
          "Ask a family member if it works"
        ],
        "questionText": "What must you do before using a hoist?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Bending at the waist to lean into the person",
          "Keeping your back straight, knees bent, and core engaged",
          "Stretching your arms fully",
          "Twisting your body"
        ],
        "questionText": "What is good posture while assisting someone with mobility?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Using the technique specified in the care plan",
          "Using whatever method seems fastest",
          "Asking the service user to jump",
          "Carrying them if they are small"
        ],
        "questionText": "How should a safe transfer be conducted?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Covering the bed",
          "Moving a person across a bed surface with reduced friction",
          "Cleaning the floor",
          "Providing warmth"
        ],
        "questionText": "What are slide sheets used for?"
      }
    ]
  },
  {
    "title": "Safeguarding & Professional Boundaries",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Being nosy about a service user's life",
          "Asking questions to uncover underlying safeguarding concerns",
          "Trying to find out who the person votes for",
          "Being interested in the person's hobbies"
        ],
        "questionText": "What is 'professional curiosity'?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "A person choosing to live a simple life",
          "A significant decline in personal hygiene, living environment, or nutritional care",
          "A person having many visitors",
          "A person complaining about their care"
        ],
        "questionText": "What is a sign of self-neglect?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "To get a colleague into trouble",
          "To provide a safe way for staff to report serious concerns about bad practice",
          "To discuss personal issues with the manager",
          "To gossip about other care providers"
        ],
        "questionText": "What is the purpose of whistleblowing policies?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Confront the perpetrator",
          "Report your concerns through your organisation's safeguarding procedures",
          "Ignore it until you have proof",
          "Ask the service user's family for their opinion"
        ],
        "questionText": "What should you do if you suspect domestic abuse?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "They keep the service user and carer safe from over-involvement",
          "They prevent you from becoming friends with the service user",
          "They stop the service user from talking",
          "They save time"
        ],
        "questionText": "Why are professional boundaries important?"
      }
    ]
  },
  {
    "title": "Mental Capacity & Consent",
    "questions": [
      {
        "correctAnswer": 0,
        "options": [
          "Assume the person has capacity unless proven otherwise",
          "Assume the person lacks capacity if they have a diagnosis",
          "Make decisions for the person if you think they are unwise",
          "Always involve the family first"
        ],
        "questionText": "What is the first principle of the Mental Capacity Act (MCA)?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "What you think is best for the person",
          "A decision made in the person's interest, following a specific process when they lack capacity",
          "Whatever the family member wants",
          "Whatever the doctor says is best"
        ],
        "questionText": "What is a 'best interest' decision?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Giving medicine without the person knowing, which requires specific legal authorisation",
          "Changing the dose without telling the doctor",
          "Giving medication on time",
          "Leaving medication out for the person to take"
        ],
        "questionText": "What is 'covert' medication administration?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Make it for them quickly",
          "Provide relevant information in an accessible way and offer time",
          "Only give them one option",
          "Tell them what you would do"
        ],
        "questionText": "How should you support someone to make a decision?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "When they make an 'unwise' decision",
          "When they have an impairment and cannot understand/retain/use information for that specific decision",
          "When they have a physical illness",
          "When they disagree with the carer"
        ],
        "questionText": "When is a person considered to lack capacity?"
      }
    ]
  },
  {
    "title": "End of Life Care & Palliative Support",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Cure the underlying illness as quickly as possible",
          "Relieve pain and other distressing symptoms, and support quality of life for people with life-limiting illness and their families",
          "Provide life-prolonging treatment at all costs",
          "Focus exclusively on physical symptoms and exclude emotional needs"
        ],
        "questionText": "Palliative care aims to:"
      },
      {
        "correctAnswer": 2,
        "options": [
          "A request for specific treatments to be given at end of life",
          "A document appointing a family member to make all healthcare decisions",
          "A legally binding decision made by a person with capacity, refusing a specific treatment in a future situation where they may lack capacity",
          "A care plan completed by the GP on behalf of the patient"
        ],
        "questionText": "An Advance Decision to Refuse Treatment (ADRT) is:"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Increased appetite and energy levels",
          "Mottling of the skin, cold extremities, changes in breathing pattern, and reduced consciousness",
          "Improved blood pressure and stronger pulse",
          "Increased interest in conversation and activity"
        ],
        "questionText": "Which of the following is a recognised sign that a person may be in the last hours or days of life?"
      },
      {
        "correctAnswer": 2,
        "options": [
          "Change the subject to avoid upsetting them further",
          "Tell them not to worry because everything will be fine",
          "Listen with compassion, acknowledge their feelings, and let your manager and the clinical team know",
          "Leave the room to give them privacy"
        ],
        "questionText": "When a person at end of life expresses distress about dying, you should:"
      },
      {
        "correctAnswer": 1,
        "options": [
          "It is only needed if the family request a copy",
          "It ensures the person's wishes, symptoms, and care are clearly communicated to all involved, supports continuity of care, and protects staff if decisions are questioned",
          "Documentation is less important at end of life as the focus is on comfort only",
          "It is only required by the coroner after death"
        ],
        "questionText": "Why is accurate documentation especially important at end of life?"
      }
    ]
  },
  {
    "title": "End-of-Life & Palliative Care",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "To cure the underlying illness",
          "To provide comfort, symptom relief, and support quality of life",
          "To prolong life at all costs",
          "To ensure the person is always sleeping"
        ],
        "questionText": "What is the focus of palliative care?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Ask them to leave so you can work",
          "Listen, be compassionate, and provide a calm, supportive environment",
          "Tell them not to worry as everything will be okay",
          "Talk about yourself to distract them"
        ],
        "questionText": "How can you support the family of someone near the end of life?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "A sudden return to eating well",
          "Changes in breathing patterns and reduced consciousness",
          "Increased energy and desire to move",
          "Improved mobility"
        ],
        "questionText": "What is a common sign that a person may be in the final days of life?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "It is part of the job description",
          "It helps the individual and family cope with their feelings and fears",
          "It stops the person from crying",
          "It makes the shift end faster"
        ],
        "questionText": "Why is emotional support important during end-of-life care?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Only when the service user asks",
          "Accurately and contemporaneously, focusing on comfort and symptom management",
          "Only after the death has occurred",
          "In a general diary, not a care record"
        ],
        "questionText": "How should you document end-of-life care?"
      }
    ]
  },
  {
    "title": "Specialist Conditions",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "A temporary chest infection",
          "A progressive condition that limits airflow and causes breathing difficulty",
          "A form of heart disease",
          "An allergy to dust"
        ],
        "questionText": "What is COPD (Chronic Obstructive Pulmonary Disease)?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "A condition that can be cured",
          "A lifelong neurodevelopmental condition that affects how a person interacts with the world",
          "A type of learning disability only",
          "A mental illness needing medication"
        ],
        "questionText": "What is autism best described as?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "The person having too many symptoms",
          "Wrongly attributing physical symptoms to the disability rather than a treatable condition",
          "The doctor missing a learning disability",
          "The care worker not understanding the diagnosis"
        ],
        "questionText": "What is diagnostic overshadowing in a learning disability context?"
      },
      {
        "correctAnswer": 0,
        "options": [
          "Their mobility, stability, and need for extra time with tasks",
          "Their need for loud music",
          "Their ability to run fast",
          "Their desire for spicy food"
        ],
        "questionText": "What should you consider when supporting someone with Parkinson's?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "It makes the person easier to manage",
          "It treats the person, not the condition, respecting their individual needs and choices",
          "It reduces the cost of care",
          "It is only required for complex conditions"
        ],
        "questionText": "Why is person-centred care vital for specialist conditions?"
      }
    ]
  },
  {
    "title": "Professional Skills",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Feeling a bit tired after a shift",
          "A state of pressure that becomes overwhelming, impacting well-being and performance",
          "Normal for all jobs",
          "Only caused by working with difficult people"
        ],
        "questionText": "What is work-related stress?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "By ignoring all emotional reactions",
          "Through reflective practice, supervision, and prioritizing self-care",
          "By working as many hours as possible",
          "By not talking to colleagues"
        ],
        "questionText": "How can resilience be fostered in a care career?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "A programme to monitor your performance",
          "A confidential support service offering counselling and practical advice",
          "A bonus scheme for attendance",
          "A disciplinary process for stress"
        ],
        "questionText": "What is an Employee Assistance Programme (EAP)?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Getting tired of being kind",
          "Emotional exhaustion resulting from long-term empathic caregiving",
          "Being too happy at work",
          "A lack of training"
        ],
        "questionText": "What is 'compassion fatigue'?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Get angry back",
          "Stay calm, listen actively, and remain professional",
          "Ignore what the person says",
          "Tell them they are wrong"
        ],
        "questionText": "How should you manage a challenging conversation?"
      }
    ]
  },
  {
    "title": "Safeguarding Adults",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Identify, Report, Record, Refer, Review, and Respond",
          "Empowerment, Prevention, Proportionality, Protection, Partnership, and Accountability",
          "Prevent, Protect, Pursue, Prosecute, Participate, and Review",
          "Safety, Dignity, Respect, Consent, Confidentiality, and Compliance"
        ],
        "questionText": "What are the six safeguarding principles set out in the Care Act 2014 statutory guidance?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Only physical abuse, financial abuse, and neglect in registered care homes",
          "Physical, domestic, sexual, psychological, financial or material, modern slavery, discriminatory, organisational, neglect and acts of omission, and self-neglect",
          "Physical and verbal abuse only, provided the person has made a formal complaint",
          "Any disagreement between a service user and their family about daily routines"
        ],
        "questionText": "Which of the following are all recognised categories of adult abuse and neglect under the Care Act 2014?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Asking the service user to investigate the concern themselves before staff report it",
          "Putting the adult at the centre of safeguarding decisions, focusing on their wishes, feelings, and desired outcomes rather than a tick-box process",
          "Keeping all safeguarding referrals confidential from the service user so they are not upset",
          "Following the same fixed safeguarding checklist regardless of what the person wants"
        ],
        "questionText": "What does 'Making Safeguarding Personal' mean in domiciliary care?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Wait until the next staff meeting or supervision to mention it informally",
          "Ensure the person's immediate safety, record factual observations accurately, and report the concern immediately to the Registered Manager and/or the local authority safeguarding team (or call 999 in an emergency)",
          "Confront the suspected perpetrator directly before deciding whether to report",
          "Only report the concern if you have witnessed the abuse yourself with proof"
        ],
        "questionText": "If you suspect or witness abuse or neglect of a service user during a home care visit, what must you do?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Question the person in detail to prove who is responsible and tidy the scene afterwards",
          "Listen calmly without asking leading questions, do not investigate the allegation yourself, and preserve any physical or written evidence for the safeguarding team or police",
          "Promise complete secrecy so the person feels safe telling you more",
          "Delete or rewrite any earlier care notes that look unclear before reporting"
        ],
        "questionText": "When a service user discloses abuse or you notice signs of possible abuse, how should you handle questioning and evidence?"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Only after leaving the organisation so there is no conflict at work",
          "When you suspect poor practice, abuse, neglect, or cover-up within the service — especially if raising the concern internally has not been acted upon or involves a manager",
          "Only if a service user's family asks you to contact the CQC on their behalf",
          "Never, because employment confidentiality overrides safeguarding concerns"
        ],
        "questionText": "When should a care worker use the organisation's whistleblowing procedure (or report externally to the CQC or local authority)?"
      }
    ]
  },
  {
    "title": "Care Certificate Standard 10 — Safeguarding Adults",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Are over 60 with any support needs",
          "Have care and support needs and are unable to protect themselves from abuse or neglect due to those needs",
          "Live in registered care settings only",
          "Have been subject to a previous safeguarding enquiry"
        ],
        "questionText": "The Care Act 2014 duty to safeguard applies to adults who:"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Any adult reports a concern about another person",
          "An adult with care and support needs may be experiencing or at risk of abuse or neglect",
          "A provider receives a CQC warning notice",
          "A service user raises a complaint about their care"
        ],
        "questionText": "Section 42 of the Care Act 2014 requires local authorities to make enquiries when:"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Prevent, Protect, Pursue, Prosecute, Participate, and Prevent recurrence",
          "Empowerment, Prevention, Proportionality, Protection, Partnership, and Accountability",
          "Identify, Report, Record, Refer, Review, and Respond",
          "Alert, Investigate, Assess, Plan, Act, and Evaluate"
        ],
        "questionText": "The six safeguarding principles under the Care Act are:"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Promise confidentiality before they tell you more",
          "Listen without interrupting, not promise confidentiality, explain you must report it, and then do so immediately",
          "Investigate the allegation yourself before reporting",
          "Delay reporting until you have written evidence"
        ],
        "questionText": "When a service user discloses abuse to you, you should:"
      },
      {
        "correctAnswer": 1,
        "options": [
          "A service user spending their own money freely as they choose",
          "Theft, misuse of power of attorney, pressure to change a will, or inappropriate charges for care",
          "Family members managing finances with the person's consent and knowledge",
          "A person donating to charity voluntarily"
        ],
        "questionText": "Financial abuse can include:"
      }
    ]
  },
  {
    "title": "Care Certificate Standard 11 — Safeguarding Children",
    "questions": [
      {
        "correctAnswer": 1,
        "options": [
          "Ofsted inspections of schools",
          "Local agencies working together to safeguard and promote the welfare of children in the area",
          "Youth offending teams and youth justice services",
          "Adoption and fostering processes"
        ],
        "questionText": "In England, under Working Together to Safeguard Children (2018, updated 2023), Local Safeguarding Partnerships (Safeguarding Partners) coordinate:"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Ask the service user's permission before reporting",
          "Report the concern to your manager and follow your organisation's safeguarding children policy",
          "Contact the school or health visitor directly",
          "Only act if the child discloses abuse directly to you"
        ],
        "questionText": "A care worker who has concerns about a child in a service user's household should:"
      },
      {
        "correctAnswer": 1,
        "options": [
          "A child who is talkative and well-presented",
          "Unexplained injuries, changes in behaviour, fear of a particular person, or age-inappropriate sexual knowledge",
          "A child who is noisy and active",
          "Normal developmental behaviour for the child's age"
        ],
        "questionText": "The signs of possible child abuse include:"
      },
      {
        "correctAnswer": 1,
        "options": [
          "A legally protected cultural practice in the UK",
          "Illegal in the UK; a mandatory report must be made to police if a professional discovers it has been carried out on a girl under 18",
          "Only a safeguarding concern if the child is under 10 years old",
          "Something that must be reported to the CQC"
        ],
        "questionText": "Female genital mutilation (FGM) is:"
      },
      {
        "correctAnswer": 1,
        "options": [
          "Guidance for schools only",
          "Statutory guidance setting out how Safeguarding Partners and local agencies must work together to safeguard and promote children's welfare",
          "Voluntary guidance that organisations may choose to follow",
          "A code of conduct for foster carers"
        ],
        "questionText": "Working Together to Safeguard Children (2018, updated 2023) is:"
      }
    ]
  },
  {
    "title": "Fire Safety in People's Homes",
    "questions": [
      {
        "id": 1,
        "options": [
          "Only paraffin products can ever affect fire risk.",
          "Washing guarantees all risk has gone.",
          "Residue can increase how readily fabrics burn near an ignition source."
        ],
        "explanation": "Fire risk concerns contaminated fabrics and ignition sources, not only one ingredient.",
        "questionText": "Why must emollient-contaminated fabrics be considered in a fire-risk review?",
        "correctAnswer": 2
      },
      {
        "id": 2,
        "options": [
          "The exact address, access and whether anyone may still be inside.",
          "The worker's next appointment time.",
          "Only the name of the care agency."
        ],
        "explanation": "Accurate location and risk information supports an effective emergency response.",
        "questionText": "What information is especially important when calling 999 about a home fire?",
        "correctAnswer": 0
      },
      {
        "id": 3,
        "options": [
          "Yes, before calling anyone.",
          "Yes, if the person asks.",
          "No; follow the emergency plan and remain within specific training and safe limits."
        ],
        "explanation": "Awareness does not replace role-specific training or a safe escape route.",
        "questionText": "Does fire awareness training alone mean you should fight a fire?",
        "correctAnswer": 2
      },
      {
        "id": 4,
        "options": [
          "Leave it, because it is the person's own home.",
          "Address any immediate danger within your role, report the concern to your manager and record what you observed and did.",
          "Remove the heater from the property and throw it away.",
          "Assume the smoke alarm will deal with any risk."
        ],
        "explanation": "New fire risks should be dealt with safely within your role, reported and recorded so the agreed fire-risk plan can be reviewed.",
        "questionText": "During a visit you find a portable heater placed right next to a person's bedding. What is the most appropriate action?",
        "correctAnswer": 1
      },
      {
        "id": 5,
        "options": [
          "Only the person's medication list.",
          "The person's fire-risk and evacuation arrangements, including the address, exits, alarm arrangements, how help is summoned and any agreed assistance needs.",
          "Nothing, because fire safety is only the fire service's responsibility.",
          "That they will be able to carry the person out unaided if a fire starts."
        ],
        "explanation": "Knowing the agreed fire-risk and evacuation arrangements, including mobility, cognition and communication needs, supports a safe response.",
        "questionText": "Before working alone in a person's home, what should a care worker know about fire safety there?",
        "correctAnswer": 1
      }
    ]
  },
  {
    "title": "Care Certificate Standard 16 — Awareness of Learning Disability and Autism",
    "questions": [
      {
        "id": 1,
        "options": [
          "They are two names for the same condition.",
          "They are distinct and people require individual rather than stereotyped support.",
          "Either diagnosis removes decision-making rights."
        ],
        "explanation": "Assessment and adjustments must be person-centred.",
        "questionText": "Which statement is correct about learning disability and autism?",
        "correctAnswer": 1
      },
      {
        "id": 2,
        "options": [
          "Attributing a health concern to a disability or autism and failing to investigate it appropriately.",
          "Making an agreed reasonable adjustment.",
          "Using accessible information."
        ],
        "explanation": "Recognising changed health needs is essential to equitable care.",
        "questionText": "What is diagnostic overshadowing?",
        "correctAnswer": 0
      },
      {
        "id": 3,
        "options": [
          "No; use the legitimate programme and record its stage-specific evidence separately.",
          "Yes, the subject matter is related.",
          "Yes, if a manager prints the local certificate."
        ],
        "explanation": "Related awareness is not equivalent to completion of the official programme.",
        "questionText": "Does this local Standard 16 quiz count as official Oliver McGowan Tier 2 completion?",
        "correctAnswer": 0
      },
      {
        "id": 4,
        "options": [
          "Ask family members to make every decision for them.",
          "Use the person's preferred way of communicating and include them in decisions about their care.",
          "Assume that because they use little speech they cannot understand or have no views.",
          "Make the decisions yourself to save time on the visit."
        ],
        "explanation": "Communication differences do not prove a lack of capacity or an absence of preferences.",
        "questionText": "A person with a learning disability uses little speech but clearly indicates their preferences with gestures and pictures. What is the most appropriate approach?",
        "correctAnswer": 1
      },
      {
        "id": 5,
        "options": [
          "Assume the diagnosis means the person cannot make decisions.",
          "Presume the person has capacity and support them with the specific decision, using genuine, manageable choices.",
          "Let the care worker decide what is best without asking the person.",
          "Ask the person's relatives to make all decisions on their behalf."
        ],
        "explanation": "Under the Mental Capacity Act 2005, capacity is presumed and is decision-specific; people should be supported to make their own decisions.",
        "questionText": "How should a care worker approach decision-making with a person who has a learning disability or is autistic?",
        "correctAnswer": 1
      }
    ]
  }
];

export const RETAKE_FLAGGED_QUIZ_REASONS: Readonly<Record<string, string>> = {
  "Safeguarding Adults":
    "Retake required (quiz corrected): earlier completion used a mismatched Mental Capacity Act / DoLS final quiz instead of Safeguarding Adults.",
  "Care Certificate Standard 10 — Safeguarding Adults":
    "Retake required (quiz corrected): earlier completion used a mismatched learning disability and mental health final quiz instead of Safeguarding Adults.",
  "Care Certificate Standard 11 — Safeguarding Children":
    "Retake required (quiz corrected): earlier completion used a mismatched or outdated final quiz instead of the updated Safeguarding Children assessment.",
};

export async function ensureRetakeFlagTables(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS quiz_retake_flags (
      id serial PRIMARY KEY,
      progress_id integer NOT NULL UNIQUE,
      user_id integer NOT NULL,
      course_id integer NOT NULL,
      reason text NOT NULL,
      flagged_at timestamp NOT NULL DEFAULT now(),
      original_quiz_score integer,
      original_completed_at timestamp,
      original_renewal_date timestamp,
      original_completion_source text,
      cleared_at timestamp,
      retake_quiz_score integer
    )
  `);
  await db.execute(sql`
    ALTER TABLE quiz_retake_flags
      ADD COLUMN IF NOT EXISTS original_renewal_date timestamp
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS quiz_retake_flags_user_course_idx
      ON quiz_retake_flags (user_id, course_id)
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS quiz_repair_runs (
      course_title text PRIMARY KEY,
      course_id integer NOT NULL,
      repaired_at timestamp NOT NULL DEFAULT now()
    )
  `);
}

function validateQuestions(
  courseTitle: string,
  questions: unknown,
  minimumQuestionCount = 1,
): asserts questions is QuizQuestion[] {
  if (!Array.isArray(questions) || questions.length < minimumQuestionCount) {
    throw new Error(
      `Final assessment for "${courseTitle}" must have at least ${minimumQuestionCount} valid questions`,
    );
  }

  const seenQuestions = new Set<string>();

  questions.forEach((candidate, questionIndex) => {
    if (!candidate || typeof candidate !== "object") {
      throw new Error(`Final assessment for "${courseTitle}" has an invalid question at position ${questionIndex + 1}`);
    }

    const question = candidate as Partial<QuizQuestion>;
    if (typeof question.questionText !== "string" || question.questionText.trim().length === 0) {
      throw new Error(`Final assessment for "${courseTitle}" has a blank question at position ${questionIndex + 1}`);
    }

    const normalizedText = question.questionText.trim().toLocaleLowerCase("en-GB");
    if (seenQuestions.has(normalizedText)) {
      throw new Error(`Final assessment for "${courseTitle}" contains a duplicate question: "${question.questionText}"`);
    }
    seenQuestions.add(normalizedText);

    if (!Array.isArray(question.options) || question.options.length < 2) {
      throw new Error(`Question ${questionIndex + 1} in "${courseTitle}" has fewer than two answer options`);
    }

    if (question.options.some((option) => typeof option !== "string" || option.trim().length === 0)) {
      throw new Error(`Question ${questionIndex + 1} in "${courseTitle}" has a blank answer option`);
    }

    if (
      !Number.isInteger(question.correctAnswer) ||
      question.correctAnswer === undefined ||
      question.correctAnswer < 0 ||
      question.correctAnswer >= question.options.length
    ) {
      throw new Error(`Question ${questionIndex + 1} in "${courseTitle}" has an invalid correct answer index`);
    }
  });
}

/**
 * Checks the audited, global final-assessment catalogue before it is seeded.
 * The titles deliberately use exact matching: a renamed course must be reviewed
 * rather than silently receiving the assessment for a similarly named subject.
 */
export function validateAuditedQuizCatalogue(
  corrections: readonly QuizCorrection[],
  globalCourseTitles: readonly string[],
): void {
  const correctionTitles = new Set<string>();

  for (const correction of corrections) {
    if (
      typeof correction.title !== "string" ||
      correction.title.trim().length === 0
    ) {
      throw new Error("Global final assessment catalogue contains a blank course title");
    }

    if (correctionTitles.has(correction.title)) {
      throw new Error(
        `Global final assessment catalogue contains a duplicate course title: "${correction.title}"`,
      );
    }
    correctionTitles.add(correction.title);

    validateQuestions(correction.title, correction.questions, 5);

    const matchingCourseCount = globalCourseTitles.filter(
      (courseTitle) => courseTitle === correction.title,
    ).length;

    if (matchingCourseCount === 0) {
      throw new Error(
        `Final assessment for "${correction.title}" does not match any global course title`,
      );
    }

    if (matchingCourseCount > 1) {
      throw new Error(
        `Final assessment for "${correction.title}" matches ${matchingCourseCount} global courses; expected exactly one`,
      );
    }
  }
}

function canonicalizeJson(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalizeJson);
  }

  if (value !== null && typeof value === "object") {
    return Object.keys(value)
      .sort()
      .reduce<Record<string, unknown>>((normalized, key) => {
        normalized[key] = canonicalizeJson((value as Record<string, unknown>)[key]);
        return normalized;
      }, {});
  }

  return value;
}

function jsonValuesAreEqual(left: unknown, right: unknown): boolean {
  return JSON.stringify(canonicalizeJson(left)) === JSON.stringify(canonicalizeJson(right));
}

export async function ensureQuizCatalogueIntegrity(): Promise<void> {
  await ensureRetakeFlagTables();

  let correctedCount = 0;
  let flaggedCount = 0;
  const globalCourses = await db
    .select({ id: coursesTable.id, title: coursesTable.title })
    .from(coursesTable)
    .where(isNull(coursesTable.clientId));

  const presentTitles = new Set(globalCourses.map(({ title }) => title));
  const applicableCorrections = QUIZ_CORRECTIONS.filter((correction) => presentTitles.has(correction.title));
  const missingTitles = QUIZ_CORRECTIONS
    .map((correction) => correction.title)
    .filter((title) => !presentTitles.has(title));
  if (missingTitles.length > 0) {
    logger.warn({ missingTitles }, "Skipping quiz catalogue corrections for courses that are not in this database yet");
  }

  validateAuditedQuizCatalogue(
    applicableCorrections,
    globalCourses.map(({ title }) => title),
  );

  for (const correction of applicableCorrections) {
    const course = globalCourses.find(({ title }) => title === correction.title);
    if (!course) {
      continue;
    }

    const [quiz] = await db
      .select({ id: quizzesTable.id, questions: quizzesTable.questions })
      .from(quizzesTable)
      .where(eq(quizzesTable.courseId, course.id))
      .limit(1);

    if (!quiz) {
      await db.insert(quizzesTable).values({
        courseId: course.id,
        passingScore: 70,
        questions: correction.questions,
      });
      correctedCount += 1;
    } else if (!jsonValuesAreEqual(quiz.questions, correction.questions)) {
      await db
        .update(quizzesTable)
        .set({ questions: correction.questions })
        .where(eq(quizzesTable.id, quiz.id));
      correctedCount += 1;
    }

    const retakeReason = RETAKE_FLAGGED_QUIZ_REASONS[correction.title];
    if (retakeReason) {
      const newlyFlagged = await db.transaction(async (tx) => {
        const repairedAt = new Date();
        const [repairRun] = await tx
          .insert(quizRepairRunsTable)
          .values({
            courseTitle: correction.title,
            courseId: course.id,
            repairedAt,
          })
          .onConflictDoNothing({ target: quizRepairRunsTable.courseTitle })
          .returning({ courseTitle: quizRepairRunsTable.courseTitle, repairedAt: quizRepairRunsTable.repairedAt });

        if (!repairRun) {
          return 0;
        }

        const earlierCompletions = await tx
          .select({
            id: progressTable.id,
            userId: progressTable.userId,
            courseId: progressTable.courseId,
            quizScore: progressTable.quizScore,
            completedAt: progressTable.completedAt,
            renewalDate: progressTable.renewalDate,
            completionSource: progressTable.completionSource,
          })
          .from(progressTable)
          .where(
            and(
              eq(progressTable.courseId, course.id),
              eq(progressTable.status, "completed"),
              or(isNull(progressTable.completionSource), ne(progressTable.completionSource, "external")),
              or(isNull(progressTable.completedAt), lte(progressTable.completedAt, repairRun.repairedAt)),
            ),
          );

        if (earlierCompletions.length === 0) {
          return 0;
        }

        const inserted = await tx
          .insert(quizRetakeFlagsTable)
          .values(
            earlierCompletions.map((record) => ({
              progressId: record.id,
              userId: record.userId,
              courseId: record.courseId,
              reason: retakeReason,
              flaggedAt: repairRun.repairedAt,
              originalQuizScore: record.quizScore,
              originalCompletedAt: record.completedAt,
              originalRenewalDate: record.renewalDate,
              originalCompletionSource: record.completionSource,
              clearedAt: null,
              retakeQuizScore: null,
            })),
          )
          .onConflictDoNothing({ target: quizRetakeFlagsTable.progressId })
          .returning({ id: quizRetakeFlagsTable.id });

        return inserted.length;
      });
      flaggedCount += newlyFlagged;
    }
  }

  const catalogue = await db
    .select({
      courseTitle: coursesTable.title,
      status: coursesTable.status,
      deliveryMode: coursesTable.deliveryMode,
      seedKey: coursesTable.seedKey,
      quizId: quizzesTable.id,
      questions: quizzesTable.questions,
    })
    .from(coursesTable)
    .leftJoin(quizzesTable, eq(quizzesTable.courseId, coursesTable.id));

  for (const course of catalogue) {
    validateCourseAssessment({
      ...course,
      assessmentRequired: course.seedKey?.startsWith("curriculum:") === true ||
        QUIZ_CORRECTIONS.some(correction => correction.title === course.courseTitle),
    });
  }

  logger.info(
    { correctedCount, flaggedCount, validatedCount: catalogue.length },
    "Final assessment catalogue repaired and validated",
  );
}

/** Official routes have no local quiz; custom read-and-review courses may legitimately have none. */
export function validateCourseAssessment(course: {
  courseTitle: string; status: string; deliveryMode: string; quizId: number | null; questions: unknown; assessmentRequired?: boolean;
}) {
  if (course.deliveryMode === "external") return;
  if (!course.quizId) {
    if (course.status !== "published" || course.assessmentRequired === false) return;
    throw new Error(`Course "${course.courseTitle}" has no final assessment`);
  }
  validateQuestions(course.courseTitle, course.questions);
}

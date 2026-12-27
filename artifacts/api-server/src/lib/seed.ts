import { db } from "@workspace/db";
import { usersTable, coursesTable, lessonsTable, progressTable, organizationSettingsTable } from "@workspace/db";
import { eq, isNull, and, sql } from "drizzle-orm";
import { logger } from "./logger";

const REAL_STAFF = [
  { name: "Courtney Basterfield", email: "courtney.b_@hotmail.co.uk",       role: "trainee" as const, jobTitle: "Care Professional", phone: "07777 805 121", dateOfBirth: "1998-05-15", address: "86 Firetrees Avenue, Preston, PR2 6PQ",          hireDate: "2022-09-05", niNumber: "PW987389B", region: "Garstang" },
  { name: "Anna Burkill",         email: "annaburkill@hotmail.co.uk",        role: "trainee" as const, jobTitle: "Care Professional", phone: "07572 267 513", dateOfBirth: "1999-03-31", address: "57 Meadow Park, Preston, PR3 2TA",                hireDate: "2022-12-05", niNumber: "PE528712A", region: null },
  { name: "Chloe Carroll",        email: "chloecdlp2@gmail.com",             role: "admin"   as const, jobTitle: "Hub Team Manager",  phone: "07473 838 878", dateOfBirth: "1998-02-12", address: "1st Marys Road, Preston, PR30YJ",                 hireDate: "2022-09-02", niNumber: "PC849221B", region: null },
  { name: "Gemma Coates",         email: "gemmacookson@hotmail.co.uk",       role: "trainee" as const, jobTitle: "Care Professional", phone: "07908 366 501", dateOfBirth: "1981-03-16", address: "65 Green Lane, Lancashire, LA1 2EZ",              hireDate: "2023-02-20", niNumber: "JS681896A", region: null },
  { name: "Jill Dixon",           email: "jillormesher@hotmail.com",         role: "trainee" as const, jobTitle: "Care Professional", phone: "07523 173 820", dateOfBirth: "1971-03-30", address: "34A Ruskin Drive, Morecambe, LA4 6EZ",            hireDate: "2025-06-27", niNumber: "NW598841A", region: "Lancaster" },
  { name: "James Duffin",         email: "jduff0@hotmail.co.uk",             role: "trainee" as const, jobTitle: "Care Professional", phone: "07856 203 912", dateOfBirth: "1987-09-05", address: "82 Lingmoor Rise, Kendal, LA9 7NU",               hireDate: "2018-12-17", niNumber: "JS971486C", region: "Lancaster" },
  { name: "Ann Goode",            email: "ann.goode@hotmail.com",            role: "trainee" as const, jobTitle: "Care Professional", phone: "07375 856 483", dateOfBirth: "1959-06-18", address: "6 Ashton Road, Poulton-Le-Fylde, FY6 0BU",       hireDate: "2022-02-04", niNumber: "WE076464B", region: "Garstang" },
  { name: "Kaili Guo",            email: "kailiguo26@icloud.com",            role: "trainee" as const, jobTitle: "Care Professional", phone: "07535923867",   dateOfBirth: "2006-07-26", address: "9 The Heathers, FY6 0FD",                        hireDate: "2026-05-02", niNumber: null,        region: "Garstang" },
  { name: "Beth Hartley",         email: "bethhartley96@gmail.com",          role: "trainee" as const, jobTitle: "Care Professional", phone: "07787 936 413", dateOfBirth: "1997-10-21", address: "14 Dallam Chase, Milnthorpe, LA7 7DW",            hireDate: "2018-10-01", niNumber: "PC327907D", region: "Lancaster" },
  { name: "Janet Holt",           email: "janomm@icloud.com",                role: "trainee" as const, jobTitle: "Care Professional", phone: "07738658734",   dateOfBirth: "1965-05-02", address: "1a Towneley Rod West, Preston, PR3 3AB",          hireDate: "2018-10-24", niNumber: null,        region: "Garstang" },
  { name: "Annie Hopton",         email: "sweetpea190164@sky.com",           role: "admin"   as const, jobTitle: "Hub Team Manager",  phone: "07761 204 884", dateOfBirth: "1964-10-01", address: "10 Gadwall, Preston, PR3 5NF",                    hireDate: "2023-03-15", niNumber: "NB476870A", region: "Garstang" },
  { name: "Matthew Lee",          email: "mlee6473@yahoo.co.uk",             role: "trainee" as const, jobTitle: "Care Professional", phone: "07701 026 345", dateOfBirth: "1978-09-28", address: "Greenhill House, Halton, LA2 6PF",                hireDate: "2026-04-01", niNumber: null,        region: "Lancaster" },
  { name: "Sharon McDonald",      email: "shazmc2702@gmail.com",             role: "trainee" as const, jobTitle: "Care Professional", phone: "07359 987 791", dateOfBirth: "1970-02-27", address: "48 Links Road, Knott End-on-Sea, FY6 0DG",       hireDate: "2026-04-24", niNumber: null,        region: "Garstang" },
  { name: "Lawal Odunayo",        email: "odunayo.lawal58@gmail.com",        role: "trainee" as const, jobTitle: "Care Professional", phone: "07424 908 962", dateOfBirth: "1985-04-01", address: "2 Rydal Road, Preston, PR1 5SL",                  hireDate: "2024-01-07", niNumber: "TJ968685B", region: null },
  { name: "Andrew Parnell",       email: "cojax_88@hotmail.co.uk",           role: "trainee" as const, jobTitle: "Care Professional", phone: "07860 813 425", dateOfBirth: "1988-04-17", address: "80 Newsham Road, Lancaster, LA1 4DH",             hireDate: "2021-05-18", niNumber: "JM491499D", region: null },
  { name: "Metin Selvi",          email: "theselvi1234@gmail.com",           role: "trainee" as const, jobTitle: "Care Professional", phone: "07377 452 052", dateOfBirth: "1989-05-30", address: "15 Kingfisher Drive, Heysham, LA3 2FT",           hireDate: "2022-10-01", niNumber: "JN345219D", region: null },
  { name: "Cheryl Sodeau",        email: "cheryldawnobrien@live.com",        role: "admin"   as const, jobTitle: "Hub Team Manager",  phone: "07867 410 352", dateOfBirth: "1989-08-25", address: "15 Christie Avenue, Morecambe, LA4 5UN",          hireDate: "2023-11-01", niNumber: "JK518845B", region: "Lancaster" },
  { name: "Michelle Thompson",    email: "michelle29.mt@googlemail.com",     role: "admin"   as const, jobTitle: "Hub Team Manager",  phone: "07977 486 076", dateOfBirth: "1976-11-13", address: "Tan Yard Farm, Preston, PR3 3YA",                 hireDate: null,         niNumber: "JG183911D", region: null },
  { name: "Lauren Turner",        email: "laurenturnerxox1@gmail.com",       role: "trainee" as const, jobTitle: "Care Professional", phone: "07597 969 922", dateOfBirth: "1996-03-13", address: "5 Rothwell Crescent, Preston, PR2 6SN",           hireDate: "2023-05-01", niNumber: "PA846384A", region: null },
  { name: "Martin Walsworth",     email: "martinwalsworth@hotmail.com",      role: "admin"   as const, jobTitle: "Hub Team Manager",  phone: "07903 351 517", dateOfBirth: "1967-07-19", address: "9 Shady Lane, Lancaster, LA2 6JL",                hireDate: "2019-11-20", niNumber: "NP201993D", region: null },
];

const COURSE_DUE_DATE = new Date("2026-11-01");

const TRAINING_COURSES: Array<{
  title: string;
  category: string;
  durationMinutes: number;
  lessons: Array<{ title: string; content: string }>;
}> = [
  {
    title: "Personal Care & Daily Living Support",
    category: "Personal Care",
    durationMinutes: 45,
    lessons: [
      { title: "Bathing, washing, grooming", content: "Safe and dignified techniques for supporting service users with bathing, washing, and grooming routines, respecting personal preferences and cultural needs." },
      { title: "Oral care", content: "The importance of oral hygiene, techniques for supporting oral care, and recognising signs of dental problems in service users." },
      { title: "Continence care", content: "Supporting continence needs with dignity, managing continence aids, and recognising signs of urinary or bowel problems." },
      { title: "Dressing and undressing", content: "Skills to support service users with dressing and undressing while promoting independence, dignity, and personal choice." },
      { title: "Supporting sexuality, dignity and privacy", content: "Respecting and supporting the personal identity and intimate needs of service users while maintaining professional boundaries." },
      { title: "Supporting people with cultural or religious personal-care needs", content: "Recognising and respecting the diverse cultural and religious requirements that influence personal care routines and preferences." },
    ],
  },
  {
    title: "Communication & Person-Centred Care",
    category: "Communication",
    durationMinutes: 40,
    lessons: [
      { title: "Effective communication skills", content: "Verbal and non-verbal communication techniques that support positive interactions with service users, families, and the care team." },
      { title: "Active listening", content: "How to listen attentively, show genuine interest, and respond in ways that make service users feel heard and valued." },
      { title: "Validation and reassurance techniques", content: "Approaches to acknowledging feelings and providing comfort, particularly for people with dementia or anxiety." },
      { title: "Life history and meaningful engagement", content: "Using life history information to engage service users in meaningful activities that reflect their interests and identity." },
      { title: "Supporting people with sensory loss", content: "Adapting communication for people with hearing or visual impairment, including the use of assistive technology and alternative methods." },
    ],
  },
  {
    title: "Dementia & Cognitive Support",
    category: "Dementia Care",
    durationMinutes: 50,
    lessons: [
      { title: "Dementia awareness", content: "The different types of dementia, how they progress, and their impact on daily living, behaviour, and communication." },
      { title: "Sundowning", content: "Understanding sundowning behaviour — increased confusion and agitation in late afternoon and evening — and practical strategies to manage it." },
      { title: "Distressed behaviours", content: "Identifying triggers for distressed behaviour in people with dementia and using person-centred, non-pharmacological approaches to de-escalate." },
      { title: "Reminiscence and orientation", content: "Using reminiscence activities and reality orientation techniques to support cognitive engagement and emotional wellbeing." },
      { title: "Supporting independence", content: "Enabling people with dementia to maintain skills and independence for as long as possible using a strengths-based approach." },
    ],
  },
  {
    title: "Medication & Health Monitoring",
    category: "Medication",
    durationMinutes: 50,
    lessons: [
      { title: "Medication prompts vs administration", content: "The difference between prompting and administering medication, your legal responsibilities, and when each is appropriate." },
      { title: "MAR chart accuracy", content: "How to complete Medication Administration Records accurately, including recording refusals, late doses, and as-required medications." },
      { title: "Side-effect awareness", content: "Common side effects of medications used in home care and how to recognise, document, and report them." },
      { title: "Pain recognition", content: "Identifying signs of pain in service users who may not be able to communicate verbally, using observational and assessment tools." },
      { title: "Recognising deterioration (soft signs)", content: "Early warning signs that a service user's condition may be deteriorating, and the correct escalation process." },
      { title: "Vital signs awareness (non-clinical)", content: "Understanding normal ranges for pulse, respiratory rate, temperature, and blood pressure, and when to raise a concern." },
    ],
  },
  {
    title: "Nutrition & Hydration",
    category: "Nutrition",
    durationMinutes: 40,
    lessons: [
      { title: "Safe eating and drinking", content: "Supporting mealtimes safely, including correct positioning, appropriate textures, and assisting with eating and drinking." },
      { title: "Choking awareness", content: "Recognising the signs of choking, safe responses including back blows and abdominal thrusts, and how to prevent choking during meals." },
      { title: "Fortified diets", content: "Understanding when and how to use fortified foods and supplements to increase calorie and nutrient intake in at-risk service users." },
      { title: "Thickened fluids", content: "The IDDSI framework for thickened fluids, correct preparation, and why consistency matters for people with dysphagia." },
      { title: "Malnutrition and dehydration signs", content: "Identifying signs of malnutrition and dehydration, the MUST tool, and how to report concerns to the wider care team." },
    ],
  },
  {
    title: "Skin Integrity & Pressure Care",
    category: "Skin Care",
    durationMinutes: 40,
    lessons: [
      { title: "Pressure sore prevention", content: "Risk factors for pressure ulcers, the four categories of pressure damage, and preventative strategies within your care role." },
      { title: "Repositioning", content: "Safe repositioning schedules, techniques for turning and positioning in bed and chair, and documenting repositioning correctly." },
      { title: "Moisture-associated skin damage", content: "Distinguishing moisture-associated skin damage from pressure ulcers, correct skin barrier products, and keeping skin dry." },
      { title: "Equipment use (cushions, mattresses)", content: "Understanding pressure-relieving equipment, how to check it is working correctly, and reporting equipment concerns." },
    ],
  },
  {
    title: "Mobility & Manual Handling",
    category: "Moving & Handling",
    durationMinutes: 50,
    lessons: [
      { title: "Safe transfers", content: "Risk assessment principles and safe techniques for assisting service users to transfer between positions, beds, chairs, and vehicles." },
      { title: "Hoist training", content: "Types of hoist and sling, pre-use checks, two-person hoist technique, and documenting hoist use correctly." },
      { title: "Slide sheets", content: "When and how to use slide sheets for repositioning and transfers, and maintaining your own posture and safety." },
      { title: "Falls prevention", content: "Assessing falls risk in the home environment, implementing prevention strategies, and responding safely to a fall." },
      { title: "Posture and body mechanics", content: "Protecting your own back and joints through good posture, bending, and lifting techniques during care tasks." },
    ],
  },
  {
    title: "Infection Prevention & Control",
    category: "Infection Control",
    durationMinutes: 35,
    lessons: [
      { title: "PPE use", content: "Selecting, donning, doffing, and disposing of personal protective equipment correctly in the home care setting." },
      { title: "Hand hygiene", content: "The WHO five moments for hand hygiene, correct handwashing and alcohol gel technique, and when each is appropriate." },
      { title: "Managing outbreaks", content: "Responding to suspected outbreaks of infection (gastroenteritis, respiratory illness) in home care, including isolation and notification procedures." },
      { title: "Environmental cleanliness", content: "Standards for cleaning equipment, surfaces, and the care environment to prevent the spread of infection." },
    ],
  },
  {
    title: "Safeguarding & Professional Boundaries",
    category: "Safeguarding",
    durationMinutes: 50,
    lessons: [
      { title: "Types of abuse", content: "The ten categories of adult abuse, indicators of each type, and your duty to report concerns without delay." },
      { title: "Professional curiosity", content: "What professional curiosity means in practice, why it matters for safeguarding, and how to ask the right questions." },
      { title: "Self-neglect", content: "Recognising self-neglect, understanding capacity and autonomy, and when and how to escalate concerns." },
      { title: "Domestic abuse", content: "Identifying signs of domestic abuse in service users, how to raise concerns safely, and available support pathways." },
      { title: "Whistleblowing", content: "Your legal right and duty to raise concerns about unsafe or abusive care, the whistleblowing process, and protection from detriment." },
      { title: "Lone-working safety", content: "Risk assessment before lone visits, personal safety strategies, communication protocols, and what to do in an emergency." },
    ],
  },
  {
    title: "Mental Capacity & Consent",
    category: "Mental Capacity",
    durationMinutes: 40,
    lessons: [
      { title: "MCA principles", content: "The five statutory principles of the Mental Capacity Act 2005 and how they apply to everyday care decisions." },
      { title: "Best-interest decisions", content: "The best-interest checklist, involving the person and their network, and documenting best-interest decisions correctly." },
      { title: "Covert medication awareness", content: "The legal and ethical framework for covert medication, your role as a care worker, and the importance of following agreed plans." },
      { title: "Supporting decision-making", content: "Practical ways to support a person's capacity — using accessible information, the right environment, and communication aids." },
    ],
  },
  {
    title: "End-of-Life & Palliative Care",
    category: "End of Life",
    durationMinutes: 45,
    lessons: [
      { title: "Comfort care", content: "Principles of comfort-focused care in the final stages of life, including symptom management, positioning, and mouth care." },
      { title: "Emotional support", content: "Providing emotional and psychological support to dying service users and their families with compassion and appropriate boundaries." },
      { title: "Recognising final days", content: "Recognising the signs that a person is entering the final hours or days of life and how to care for them and communicate with the family." },
      { title: "Supporting families", content: "How to support bereaved families after a death, including practical steps, signposting to bereavement services, and self-care for carers." },
    ],
  },
  {
    title: "Record Keeping & Documentation",
    category: "Record Keeping",
    durationMinutes: 35,
    lessons: [
      { title: "Accurate daily notes", content: "What makes a good care note — factual, objective, timed, and person-centred — and common mistakes to avoid." },
      { title: "Incident reporting", content: "What constitutes a reportable incident, how to complete an incident form accurately, and the importance of reporting without delay." },
      { title: "Communication logs", content: "Maintaining clear handover records and communication logs that support continuity of care across the team." },
      { title: "Confidentiality and GDPR", content: "Your responsibilities under GDPR for handling personal data, maintaining confidentiality, and what to do if there is a data breach." },
    ],
  },
  {
    title: "Specialist Conditions",
    category: "Specialist",
    durationMinutes: 60,
    lessons: [
      { title: "Parkinson's", content: "Understanding Parkinson's disease, its impact on mobility, speech, and swallowing, and person-centred approaches to support." },
      { title: "Stroke", content: "Recognising the effects of stroke, supporting rehabilitation goals, and using FAST to identify a new stroke." },
      { title: "Diabetes", content: "Supporting people with Type 1 and Type 2 diabetes, recognising hypoglycaemia and hyperglycaemia, and safe medication prompting." },
      { title: "COPD", content: "Understanding chronic obstructive pulmonary disease, breathlessness management techniques, and when to escalate breathing concerns." },
      { title: "Heart failure", content: "Recognising the signs and symptoms of heart failure, fluid management, and how to respond to a sudden deterioration." },
      { title: "Learning disabilities", content: "Person-centred support for people with learning disabilities, reasonable adjustments, and communication approaches." },
      { title: "Autism awareness", content: "Understanding autism spectrum conditions, sensory sensitivities, routine and predictability, and supporting autistic service users." },
    ],
  },
  {
    title: "Data Security & Confidentiality",
    category: "Information Governance",
    durationMinutes: 45,
    lessons: [
      { title: "UK GDPR and Your Responsibilities", content: "The six data protection principles, lawful bases for processing personal data in care, what counts as special category data, your obligations as a data handler, and the consequences of getting it wrong." },
      { title: "Confidentiality and the Caldicott Principles", content: "The Caldicott Guardian role, the eight Caldicott Principles, the duty of confidence, when sharing is permitted (direct care, safeguarding, legal requirement), and the concept of 'need to know'." },
      { title: "Handling Care Records Safely", content: "Paper and electronic records — access control, not leaving records visible, secure disposal, retention periods, and what to do if you find records in the wrong place." },
      { title: "Recognising and Reporting Data Breaches", content: "What counts as a personal data breach, your immediate duty to report to your manager (do not wait), examples of breaches in care settings, and the ICO 72-hour notification requirement." },
      { title: "Cyber Security in Your Daily Work", content: "Strong passwords and multi-factor authentication, phishing emails, device security, using personal devices for work, social media risks, and safe remote working." },
    ],
  },
  {
    title: "DSP Toolkit Compliance for Managers",
    category: "Information Governance",
    durationMinutes: 60,
    lessons: [
      { title: "The 10 NDG Data Security Standards", content: "All ten National Data Guardian standards, how they map to the DSP Toolkit assertion framework, what evidence is required for a Standards Met submission, and the annual assessment cycle." },
      { title: "Data Flows, Legal Basis and Privacy Notices", content: "Mapping personal data flows, selecting and documenting the correct lawful basis under UK GDPR, drafting compliant privacy notices, and when a Data Protection Impact Assessment (DPIA) is required." },
      { title: "Managing Staff Access and Data Minimisation", content: "Role-based access control, the principle of minimum necessary access, joiners/movers/leavers processes, audit trails, and documenting access decisions for DSP Toolkit evidence." },
      { title: "Responding to Data Security Incidents", content: "Incident classification (near miss, breach, serious incident), immediate containment steps, internal investigation, ICO reporting obligations (72-hour rule), DSP Toolkit incident logging, and lessons-learned process." },
      { title: "Cyber Essentials and Technical Controls", content: "The five Cyber Essentials controls (firewalls, secure configuration, user access control, malware protection, software updates/patching), how they satisfy DSP Toolkit Standards 8 and 9, and what a DSP Toolkit technical evidence pack looks like." },
      { title: "Supplier Management and Data Sharing Agreements", content: "Article 28 Data Processing Agreements with IT suppliers and data processors, NHS Data Security and Protection contracts, Data Sharing Agreements with other care providers, and how to evidence compliant supplier relationships in your DSP Toolkit submission." },
    ],
  },
  {
    title: "Infection Control in Practice",
    category: "Infection Control",
    durationMinutes: 60,
    lessons: [
      { title: "The Chain of Infection", content: "How infections spread through the six links of the chain — infectious agent, reservoir, portal of exit, route of transmission, portal of entry, susceptible host — and how care workers break each link." },
      { title: "Hand Hygiene in Depth", content: "The WHO five moments, the difference between soap-and-water and alcohol gel, correct technique for both, and the common mistakes that render hand hygiene ineffective." },
      { title: "PPE — Selection, Donning and Doffing", content: "Choosing the right PPE for the task, the correct sequence for putting on and removing PPE safely, and safe disposal to prevent self-contamination." },
      { title: "Sharps and Clinical Waste", content: "Safe handling of sharps in home care, needlestick injury procedure, the categories of clinical and hazardous waste, and correct disposal routes." },
      { title: "Outbreak Management", content: "Responding to norovirus, Clostridioides difficile (C.diff), influenza, COVID-19 and other outbreaks — isolation principles, notification duties, PPE escalation, and cohort care." },
      { title: "Cleaning and Decontamination", content: "The three levels of decontamination (cleaning, disinfection, sterilisation), managing blood and body fluid spillages, reusable equipment, and the care worker's cleaning responsibilities in service users' homes." },
    ],
  },
  {
    title: "Syringe Driver Awareness",
    category: "End of Life",
    durationMinutes: 45,
    lessons: [
      { title: "What Is a Syringe Driver and Why Is It Used?", content: "What a continuous subcutaneous infusion (CSCI) syringe driver does, when it is used in palliative care, and the types of medication commonly delivered through it." },
      { title: "Types of Syringe Driver", content: "The McKinley T34 (NHS standard), the legacy Graseby devices (MS16A and MS26), what the display readings mean, and why you must never confuse device types." },
      { title: "The Care Worker's Role — Observation and Boundaries", content: "Exactly what care workers are and are not responsible for: what to observe at each visit, what to never do, and why the boundaries exist." },
      { title: "Recognising and Reporting Problems", content: "Site reactions, occlusion and air-in-line alarms, infusion running behind or ahead of schedule, precipitation, and a clear escalation pathway for each problem." },
      { title: "Communication, Documentation and Dignity", content: "Recording observations accurately, using SBAR to report to the district nurse or on-call team, and supporting the person and family at end of life when a syringe driver is in use." },
    ],
  },
  {
    title: "Epilepsy Awareness in Home Care",
    category: "Health Conditions",
    durationMinutes: 50,
    lessons: [
      { title: "Understanding Epilepsy", content: "What epilepsy is, how it affects the brain, prevalence, causes, and common myths and misconceptions that care workers encounter." },
      { title: "Types of Seizures", content: "Generalised and focal seizures, tonic-clonic, absence, myoclonic, atonic, focal aware and focal impaired awareness seizures — how to recognise each type." },
      { title: "First Aid for Seizures", content: "Step-by-step first aid for different seizure types, what to do, what NOT to do, when to call 999, and the recovery position." },
      { title: "Epilepsy Medication and Rescue Therapy", content: "Anti-epileptic drugs (AEDs), the importance of adherence, common AEDs and their side effects, rescue medication (midazolam, diazepam), and your role." },
      { title: "Living with Epilepsy — Triggers and Safety", content: "Common seizure triggers, risk management in the home, supporting independence while managing safety, driving restrictions, and emotional wellbeing." },
      { title: "Seizure Recording, Care Planning and Communication", content: "How to complete a seizure diary, what to record during and after a seizure, care plan documentation, reporting to managers and healthcare professionals." },
    ],
  },
  {
    title: "Unique Homecare Induction",
    category: "Induction",
    durationMinutes: 120,
    lessons: [
      { title: "Welcome to Unique Homecare", content: "Our organisation, mission, values, CQC registration, and what makes Unique Homecare a great place to work." },
      { title: "Your Employment with Us", content: "Your contract, pay, working hours, sickness reporting, uniform, timekeeping, and probationary period expectations." },
      { title: "Key Policies and Your Responsibilities", content: "Understanding our most important policies including confidentiality, social media, mobile phone use, conduct, and whistleblowing." },
      { title: "Health, Safety and Risk", content: "Your legal duties under the Health & Safety at Work Act, risk assessment, COSHH, manual handling, fire safety, and accident reporting." },
      { title: "Safeguarding Adults", content: "Types of abuse, your duty to protect, how to recognise and report concerns, the local authority process, and your role under Making Safeguarding Personal." },
      { title: "Information Governance and GDPR", content: "Data protection principles, what counts as personal and sensitive data, your responsibilities, record keeping, and what to do if data is compromised." },
      { title: "Equality, Diversity and Inclusion", content: "The Equality Act 2010, the nine protected characteristics, unconscious bias, promoting inclusion, and eliminating discrimination in care." },
      { title: "Person-Centred Care", content: "What person-centred care means in practice, reading and following care plans, consent, mental capacity, and involving people in decisions about their own care." },
      { title: "Communication in Care", content: "Effective written and verbal communication, accurate record keeping, handover best practice, working with families, and professional boundaries." },
      { title: "Medication Awareness", content: "Your role in medication support, MAR charts, safe handling, common types of medication used in home care, and what to do if something goes wrong." },
    ],
  },
  {
    title: "Care Scenarios: KLOE in Practice",
    category: "CQC Compliance",
    durationMinutes: 55,
    lessons: [
      { title: "Introduction to CQC KLOE", content: "What the five Key Lines of Enquiry are, why they matter in home care, and how CQC inspectors use them to judge whether a service is safe, effective, caring, responsive and well-led." },
      { title: "Safe — Scenarios in practice", content: "Realistic scenarios covering medication safety, safeguarding concerns, infection control and falls prevention, with KLOE Safe analysis of what went right and wrong." },
      { title: "Effective — Scenarios in practice", content: "Scenarios around consent, care planning, health monitoring and handover — examining what effective evidence-based practice looks like in the home care setting." },
      { title: "Caring — Scenarios in practice", content: "Scenarios focused on dignity, emotional support, involving people in their own care and maintaining compassionate professional relationships." },
      { title: "Responsive — Scenarios in practice", content: "Scenarios exploring person-centred care, recognising unmet needs, acting on feedback and complaints, and adapting to changing circumstances." },
      { title: "Well-led — Scenarios in practice", content: "Scenarios around raising concerns, staff culture, governance, learning from incidents, and what good leadership looks like from a front-line care worker's perspective." },
    ],
  },
  {
    title: "Lone Worker Safety",
    category: "Health & Safety",
    durationMinutes: 45,
    lessons: [
      { title: "What is lone working and why does it matter?", content: "Understanding lone working in home care, the legal framework, and why lone workers face specific risks that require active management." },
      { title: "Risk assessment before the visit", content: "How to review care plans and risk assessments, identify environmental and service user risk factors, and communicate concerns before entering a property." },
      { title: "Personal safety during visits", content: "Maintaining situational awareness, de-escalation techniques, professional boundaries, and knowing when not to enter or when to leave." },
      { title: "Check-in and communication protocols", content: "Lone worker check-in systems, devices and apps, escalation procedures when contact is lost, and your responsibility to follow the system." },
      { title: "Responding to emergencies", content: "Actions to take in medical emergencies, aggressive situations, accidents during visits, and the importance of reporting and reviewing all incidents." },
    ],
  },
  {
    title: "Professional Skills",
    category: "Professional Development",
    durationMinutes: 40,
    lessons: [
      { title: "Time management", content: "Organising your care visits effectively, prioritising tasks, and managing unexpected situations without compromising quality of care." },
      { title: "Lone-working safety", content: "Staying safe when working alone, communication check-in protocols, risk assessment, and lone-worker devices." },
      { title: "Professional boundaries", content: "Understanding what professional boundaries mean in home care, why they protect both you and service users, and how to maintain them." },
      { title: "Managing challenging conversations", content: "Approaches to having difficult conversations with service users, families, and colleagues with confidence and empathy." },
      { title: "Stress management and resilience", content: "Recognising the signs of work-related stress, self-care strategies, and building resilience in the caring role." },
    ],
  },
];

export async function seedRealStaff() {
  try {
    const seeded = await db.transaction(async tx => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(730243, 1)`);
      const [settings] = await tx.select({
        realStaffSeededAt: organizationSettingsTable.realStaffSeededAt,
      }).from(organizationSettingsTable)
        .where(eq(organizationSettingsTable.id, 1)).for("update");
      if (settings?.realStaffSeededAt) return false;

      const existingUsers = await tx.select({ id: usersTable.id }).from(usersTable).limit(1);
      const now = new Date();
      if (existingUsers.length === 0) {
        await tx.insert(usersTable).values(REAL_STAFF);
      }
      await tx.insert(organizationSettingsTable).values({
        id: 1,
        realStaffSeededAt: now,
      }).onConflictDoUpdate({
        target: organizationSettingsTable.id,
        set: { realStaffSeededAt: now, updatedAt: now },
      });
      return existingUsers.length === 0;
    });
    logger.info(seeded
      ? "Seed: initial staff catalogue created"
      : "Seed: current staff state retained; deleted accounts will not be recreated");
  } catch (err) {
    logger.error({ err }, "Seed: failed to seed staff");
  }
}

export async function seedCourses() {
  try {
    const existingCourses = await db.select({ id: coursesTable.id, title: coursesTable.title, dueDate: coursesTable.dueDate, seedKey: coursesTable.seedKey }).from(coursesTable);
    const existingTitles = new Set(existingCourses.map(c => c.title));

    let created = 0;
    for (const course of TRAINING_COURSES) {
      if (existingTitles.has(course.title)) continue;

      const [inserted] = await db
        .insert(coursesTable)
        .values({
          title: course.title,
          category: course.category,
          durationMinutes: course.durationMinutes,
          status: "published",
          dueDate: COURSE_DUE_DATE,
        })
        .returning();

      for (let i = 0; i < course.lessons.length; i++) {
        await db.insert(lessonsTable).values({
          courseId: inserted.id,
          title: course.lessons[i]!.title,
          content: course.lessons[i]!.content,
          contentType: "workbook",
          orderIndex: i + 1,
          durationMinutes: Math.ceil(course.durationMinutes / course.lessons.length),
        });
      }

      created++;
    }

    // Backfill due_date on all existing courses that don't have one yet
    const needsDueDate = existingCourses.filter(c => !c.dueDate && !c.seedKey?.startsWith("curriculum:")).map(c => c.id);
    for (const id of needsDueDate) {
      await db.update(coursesTable).set({ dueDate: COURSE_DUE_DATE }).where(eq(coursesTable.id, id));
    }

    const backfilled = needsDueDate.length;
    logger.info({ created, backfilled }, "Seed: courses synced");
  } catch (err) {
    logger.error({ err }, "Seed: failed to seed courses");
  }
}

export async function seedProgressRecords() {
  try {
    const users = await db.select({ id: usersTable.id, role: usersTable.role, managesCarers: usersTable.managesCarers }).from(usersTable);
    const courses = await db
      .select({ id: coursesTable.id, audience: coursesTable.audience, seedKey: coursesTable.seedKey })
      .from(coursesTable)
      .where(eq(coursesTable.status, "published"));

    let created = 0;
    for (const user of users) {
      for (const course of courses) {
        // Curriculum additions are allocated deliberately, never to every worker at startup.
        if (course.seedKey?.startsWith("curriculum:")) continue;
        if (course.audience !== "all" && !(course.audience === "managers" && (user.role === "admin" || user.managesCarers))) continue;
        const existing = await db
          .select({ id: progressTable.id })
          .from(progressTable)
          .where(
            and(
              eq(progressTable.userId, user.id),
              eq(progressTable.courseId, course.id),
            ),
          );
        if (existing.length === 0) {
          await db.insert(progressTable).values({
            userId: user.id,
            courseId: course.id,
            status: "not_started",
            progressPercent: 0,
          });
          created++;
        }
      }
    }

    if (created > 0) {
      logger.info({ created }, "Seed: progress records initialised");
    } else {
      logger.info("Seed: progress records already complete");
    }
  } catch (err) {
    logger.error({ err }, "Seed: failed to seed progress records");
  }
}

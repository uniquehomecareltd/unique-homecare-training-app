/**
 * Narrow, verified corrections only. These are not a clinical sign-off.
 * Do not replace whole lessons: administrators may have edited surrounding text.
 * Sources and outstanding review limits are recorded in the accompanying audit.
 */
export function correctTrainingReferences(text: string, subject: string): string {
  let next = text;
  const replace = (from: string, to: string) => { next = next.split(from).join(to); };
  const context = `${subject}\n${text}`;

  replace("NICE CG161", "NICE NG249");
  replace("NICE CG90", "NICE NG222");
  replace("NICE CG133", "NICE NG225");
  replace("NICE CG131", "NICE NG151");
  if (/pressure|reposition|skin integrity|MASD/i.test(context)) {
    replace("NICE NG89", "NICE CG179");
  }
  if (/stroke/i.test(context)) {
    replace("NICE CG68", /post.stroke|rehabilitation|supporting recovery/i.test(context)
      ? "NICE NG236" : "NICE NG128");
  }
  if (/autism/i.test(context)) replace("NICE NG148", "NICE CG142");
  replace("NICE NG23 — Dysphagia", "NICE CG32 — Nutrition support, including swallowing difficulties");
  replace("NICE SC1 — Medicines Optimisation",
    "NICE NG67 — Managing medicines for adults receiving social care in the community");
  replace("**NICE NG125** (COVID-19 rapid guideline)",
    "**UKHSA/DHSC infection prevention and control in adult social care guidance (2026)**");
  replace("Care workers must receive annual flu vaccination (strongly recommended by NHS)",
    "Care workers are strongly encouraged to receive seasonal flu vaccination when eligible; vaccination is not mandatory");
  replace("Hand hygiene alone breaks the chain at links 3, 4 and 5.",
    "Hand hygiene reduces transmission; it must be combined with the other standard infection control precautions.");
  replace("**Yellow bags/sharps bins** — infectious clinical waste (soiled dressings, used PPE, sharps)",
    "**Clinical waste** — segregate using the locally agreed waste assessment and collection arrangements; never put sharps in a waste bag");
  replace("Tiger stripe (orange/yellow striped)", "Tiger stripe (yellow and black striped)");
  replace("The ORDER of putting on (donning): Apron → Gloves (mask and eye protection if needed)",
    "Select PPE using the task risk assessment and current IPC advice. Where all items are needed, put on apron or gown, then mask or respirator, then eye protection, and gloves last. Follow the specific equipment instructions.");
  replace("- Required when: caring for someone with a respiratory infection, procedures generating respiratory droplets, some aerosol-generating procedures",
    "- Select masks, eye protection and any respiratory protective equipment using the current infection-specific risk assessment and local IPC advice; respirators require appropriate assessment, training and fit testing where required");
  replace("- Mask, apron, gloves for close contact with infected person",
    "- Follow current infection-specific IPC advice and the task risk assessment for PPE; do not wear gloves or aprons automatically for every interaction");
  replace("**WHO 7-step hand-washing technique (minimum 15–30 seconds with soap and water, or 20–30 seconds with alcohol hand gel):**",
    "**Hand hygiene technique:** Follow the current UKHSA handwashing poster and employer training, covering every hand surface, rinsing and drying thoroughly. For alcohol-based hand rub, cover all surfaces and allow at least 20 seconds to dry naturally. The movements below describe handwashing; apply alcohol rub to dry hands, without wetting or rinsing:");
  if (/infection control in practice/i.test(subject)) {
    replace("1,000 ppm available chlorine (1:10 dilution of standard bleach)",
      "Use the product and dilution specified by the IPC plan and manufacturer; never infer a dilution from unspecified household bleach");
    replace("10,000 ppm (1:1 dilution)",
      "Use the product and dilution specified for this contamination by the IPC plan and manufacturer");
    replace("10,000 ppm bleach solution (1:1 dilution of standard bleach)",
      "the disinfectant and dilution specified by the current IPC plan and manufacturer");
    replace("2. **Apply chlorine granules** to the spillage (or pour 10,000 ppm bleach solution around the edge and work inward)",
      "2. **Use the approved spill procedure and product** — follow current IPC advice, the product instructions and COSHH assessment; do not improvise a bleach dilution or apply chemicals directly to urine");
    replace("Chlorine granules or 10,000 ppm bleach solution",
      "Approved spill product and procedure for the particular body fluid; follow the manufacturer and current IPC plan");
  }

  // Remove numbered legacy KLOE cross-references, not the adjoining NICE,
  // legislation or clinical text. No one-to-one quality-statement mapping is implied.
  next = next.replace(
    /(?:\*\*)?CQC KLOE:(?:\*\*)?\s*[SECRW]\d(?:\s*\([^)\n]*\))?(?:\s*[,;]\s*[SECRW]\d(?:\s*\([^)\n]*\))?)*/g,
    match => match.includes(":**")
      ? "**CQC assessment framework:** five key questions and quality statements"
      : `${match.startsWith("**") ? "**" : ""}CQC assessment framework: five key questions and quality statements`,
  );
  next = next.replace(
    /KLOE (Safe|Effective|Caring|Responsive|Well-led) link \([SECRW]\d(?:\s*[&,]\s*[SECRW]\d)*\)/g,
    "CQC $1 key question",
  );
  return next;
}

const OLD_FIRST_AID_STEPS = `3. **Shout for help**
4. **Open airway** — head tilt, chin lift
5. **Check breathing** — look, listen, feel for up to 10 seconds
6. **Call 999** — or ask bystander to call and get AED`;
const NEW_FIRST_AID_STEPS = `3. **Shout for help and call 999 immediately for an unresponsive person** — use speakerphone; send a bystander for an AED if available
4. **Open airway** — head tilt, chin lift
5. **Assess breathing while waiting for the call to be answered** — look for normal breathing for no more than 10 seconds; gasping is not normal breathing
6. **Follow the call handler's instructions** — if unresponsive and breathing is absent or abnormal, start CPR without delay`;
const OLD_CC_STEPS = `3. **Shout for help** — do not leave the person alone yet
4. **Open the airway** — head-tilt/chin-lift; look in the mouth for obvious obstruction
5. **Check for normal breathing** — look, listen, feel for no more than 10 seconds
6. **Call 999** — or send someone. Tell the operator: cardiac arrest, location, your name`;

export function correctEmergencyGuidance(text: string): string {
  return text
    .split(OLD_FIRST_AID_STEPS).join(NEW_FIRST_AID_STEPS)
    .split(OLD_CC_STEPS).join(NEW_FIRST_AID_STEPS)
    .replaceAll("Only after confirming unresponsiveness and absent normal breathing should you call 999 and begin CPR.",
      "Call 999 immediately once unresponsiveness is confirmed; assess breathing while waiting for the call to be answered. If breathing is absent or abnormal, start CPR without delay.")
    .replace(/(Resuscitation Council UK[^\n]*?)2021/g, (_match, prefix: string) => `${prefix}2025`)
    .replaceAll("A second adrenaline injection may be given 5–15 minutes later if no improvement",
      "If symptoms have not improved after 5 minutes, use a second adrenaline auto-injector if available, following the emergency plan and device instructions; do not let the person stand or walk")
    .replaceAll("NICE Guideline CG137 — Acutely ill adults",
      "Resuscitation Council UK — Adult Basic Life Support Guidelines (2025)");
}

/** Traverse values only: never reorder quiz arrays or alter answer indices. */
export function correctTrainingValue(value: unknown, subject: string): unknown {
  if (typeof value === "string") {
    const referenced = correctTrainingReferences(value, subject);
    return /basic life support|first aid|CPR|emergency response/i.test(subject)
      ? correctEmergencyGuidance(referenced) : referenced;
  }
  if (Array.isArray(value)) return value.map(item => correctTrainingValue(item, subject));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) =>
      [key, correctTrainingValue(item, subject)]));
  }
  return value;
}

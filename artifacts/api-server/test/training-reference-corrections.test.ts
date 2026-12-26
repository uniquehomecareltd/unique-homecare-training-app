import assert from "node:assert/strict";
import { test } from "node:test";
import { correctTrainingReferences, correctEmergencyGuidance, correctTrainingValue } from "../src/lib/curriculum/reference-corrections";

test("verified NICE corrections are scoped to the right clinical topic", () => {
  assert.equal(correctTrainingReferences("NICE NG89", "Pressure injury prevention"), "NICE CG179");
  assert.equal(correctTrainingReferences("NICE NG89", "Venous thromboembolism"), "NICE NG89");
  assert.equal(correctTrainingReferences("NICE NG148", "Acute kidney injury"), "NICE NG148");
  assert.equal(correctTrainingReferences("NICE NG148 — Autism", "Autism"), "NICE CG142 — Autism");
  assert.equal(correctTrainingReferences("NICE CG68", "Stroke rehabilitation"), "NICE NG236");
  assert.equal(correctTrainingReferences("NICE CG68", "Recognising stroke"), "NICE NG128");
  assert.equal(correctTrainingReferences("NICE CG161", "Falls"), "NICE NG249");
});

test("legacy CQC reference codes are removed without removing adjoining sources", () => {
  const output = correctTrainingReferences("**CQC KLOE:** S2 (Are medicines managed safely?). **Regulation 12** — Safe Care and Treatment.", "");
  assert.equal(output, "**CQC assessment framework:** five key questions and quality statements. **Regulation 12** — Safe Care and Treatment.");
  assert.match(correctTrainingReferences("**CQC KLOE: C1, C2. NICE NG142.**", ""), /NICE NG142/);
  assert.doesNotMatch(correctTrainingReferences("**CQC KLOE:** S2, S3. NICE NG89", "Pressure care"), /S2|S3|KLOE|NG89/);
});

test("CPR explanation calls 999 on unresponsiveness, not after checking breathing", () => {
  const old = "Only after confirming unresponsiveness and absent normal breathing should you call 999 and begin CPR.";
  const output = correctEmergencyGuidance(old);
  assert.match(output, /Call 999 immediately once unresponsiveness is confirmed/);
  assert.doesNotMatch(output, /Only after/);
  assert.match(correctEmergencyGuidance("Resuscitation Council UK — Adult Basic Life Support Guidelines 2021."), /2025/);
  const steps = `3. **Shout for help**
4. **Open airway** — head tilt, chin lift
5. **Check breathing** — look, listen, feel for up to 10 seconds
6. **Call 999** — or ask bystander to call and get AED`;
  const corrected = correctEmergencyGuidance(steps);
  assert.ok(corrected.indexOf("call 999 immediately") < corrected.indexOf("Assess breathing"));
  assert.match(corrected, /start CPR without delay/);
});

test("JSON changes preserve question positions, options and correct answer indices", () => {
  const questions = [{ question: "NICE CG161 concerns what?", options: ["Falls", "Other"], correctIndex: 0 },
    { questionText: "Rate?", options: ["100–120", "Other"], correctAnswer: 0 }];
  const result = correctTrainingValue(questions, "First Aid") as typeof questions;
  assert.equal(result.length, questions.length);
  assert.deepEqual(result.map(q => q.options), questions.map(q => q.options));
  assert.equal(result[0].correctIndex, 0);
  assert.equal(result[1].correctAnswer, 0);
  assert.equal(questions[0].question, "NICE CG161 concerns what?", "input is not mutated");
  assert.deepEqual(correctTrainingValue(result, "First Aid"), result, "refresh is idempotent");
});

test("targeted edits preserve neighbouring admin text and unrelated dates", () => {
  const output = correctTrainingValue("Admin custom text. NICE CG90. Domestic Abuse Act 2021.", "Mental health");
  assert.equal(output, "Admin custom text. NICE NG222. Domestic Abuse Act 2021.");
  assert.equal(correctTrainingValue(null, ""), null);
});

test("IPC corrections remove unsafe unspecified bleach ratios and blanket vaccination claims", () => {
  const text = "1,000 ppm available chlorine (1:10 dilution of standard bleach). Care workers must receive annual flu vaccination (strongly recommended by NHS).";
  const corrected = correctTrainingValue(text, "Infection Control in Practice") as string;
  assert.doesNotMatch(corrected, /1:10|must receive/);
  assert.match(corrected, /manufacturer/);
  assert.match(corrected, /not mandatory/);
  assert.equal(correctTrainingValue(corrected, "Infection Control in Practice"), corrected);
});

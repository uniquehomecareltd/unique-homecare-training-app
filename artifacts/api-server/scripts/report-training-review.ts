import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { db, pool, coursesTable, lessonsTable, courseTopicMappingsTable } from "@workspace/db";
import { isNull } from "drizzle-orm";
import { SOURCES } from "../src/lib/training-topic-definitions";

const escape = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
try {
  const courses = await db.select().from(coursesTable).where(isNull(coursesTable.clientId));
  const lessons = await db.select().from(lessonsTable);
  const mappings = await db.select().from(courseTopicMappingsTable);
  const rows = courses.sort((a, b) => a.title.localeCompare(b.title)).map(course => {
    const units = lessons.filter(l => l.courseId === course.id);
    const text = units.map(l => `${l.content}\n${l.workbook}\n${JSON.stringify(l.lessonQuestions)}`).join("\n");
    const map = mappings.filter(m => m.courseId === course.id && m.active);
    const flags: string[] = [];
    if (!map.length) flags.push("No active topic mapping: coverage must be established, not inferred from the title.");
    if (map.some(m => m.coverage !== "full")) flags.push("Partial topic mapping remains.");
    if (course.status !== "published") flags.push("Draft: not made live or marked reviewed by this correction pass.");
    if (/\bKLOE\b|key lines of enquiry/i.test(text) || /KLOE/.test(course.title))
      flags.push("Legacy KLOE teaching remains outside the corrected reference labels; review against current quality statements.");
    if (/Care Certificate Standard [1249]\s*—/.test(course.title))
      flags.push("Check all outcomes against the March 2025 Care Certificate, including human rights, digital skills and the separate Standard 16.");
    if (/basic life support|first aid|infection control in practice|infection prevention/i.test(course.title))
      flags.push("Qualified reviewer must check the complete practical/emergency or IPC procedure and local policy, not only corrected passages.");
    if (!flags.length) flags.push("Reference scan completed; full clinical and local-policy approval has not been established.");
    return `<tr><td>${escape(course.title)}</td><td>${escape(course.status)}</td><td>${units.length}</td><td>${map.length}</td><td>${flags.map(escape).join("<br><br>")}</td></tr>`;
  });
  const published = courses.filter(c => c.status === "published").length;
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Training library — reference and safety review</title><style>
body{font:16px/1.55 system-ui,sans-serif;color:#18312f;margin:40px auto;padding:0 24px;max-width:1200px}h1,h2{line-height:1.2}aside{background:#fff4d8;padding:20px;border-left:5px solid #b77c08}table{border-collapse:collapse;width:100%;font-size:14px}th,td{padding:12px;border:1px solid #ccd8d5;text-align:left;vertical-align:top}th{background:#e9f3ef}a{color:#056951}li{margin:8px 0}@media print{body{margin:0}thead{display:table-header-group}tr{break-inside:avoid}}</style>
<h1>Training library: reference and safety correction pass</h1><p>Prepared 22 November 2026. Scope: ${courses.length} global courses; ${published} published and ${courses.length - published} draft.</p>
<aside><strong>This is not a certificate of compliance, accreditation or completed clinical approval.</strong>
All courses were included in the reference scan. This pass corrected specific verified passages, not every clinical assertion.
No course was automatically approved or published. Learner progress and practical competency records were not changed.</aside>
<h2>Verified corrections applied</h2><ul>
<li>Corrected selected NICE citations for pressure ulcers, falls, depression, self-harm, stroke, colorectal cancer, adult autism, dysphagia and community medicines support.</li>
<li>Updated the two known adult CPR sequences and the associated explanation to call 999 immediately for an unresponsive person, assessing breathing while the call connects, in line with RCUK 2025.</li>
<li>Corrected selected IPC statements about vaccination, risk-based PPE, donning order, waste and unsafe unspecified bleach dilution ratios.</li>
<li>Replaced numbered CQC KLOE reference labels with references to the current assessment framework. Narrative KLOE teaching still needs review where flagged below.</li></ul>
<h2>Approval still required</h2><p>A suitably competent reviewer must review the complete guide, practice and questions against current guidance and local procedures, record the review against each mapping, and confirm practical or official external evidence requirements. A content-size threshold or corrected citation alone is not approval.</p>
<h2>Course-by-course inventory and remaining checks</h2><table><thead><tr><th>Course</th><th>Status</th><th>Lessons</th><th>Active mappings</th><th>Outstanding checks</th></tr></thead><tbody>${rows.join("")}</tbody></table>
<h2>Primary references checked</h2><ul>${[SOURCES.cc, SOURCES.cqcFramework, SOURCES.ipc2026, SOURCES.resus2025, SOURCES.meds].map(s => `<li><a href="${escape(s.url)}">${escape(s.label)}</a></li>`).join("")}
${["cg179","ng249","ng222","ng225","ng128","ng236","ng151","cg142","cg32"].map(code => `<li><a href="https://www.nice.org.uk/guidance/${code}">NICE ${code.toUpperCase()}</a></li>`).join("")}
<li><a href="https://www.nhs.uk/conditions/anaphylaxis/">NHS: anaphylaxis</a></li></ul></html>`;
  const directory = resolve(import.meta.dirname, "../../../generated-artifacts");
  await mkdir(directory, { recursive: true });
  const path = resolve(directory, "training-review.html");
  await writeFile(path, html);
  console.log(JSON.stringify({ courses: courses.length, published, draft: courses.length - published, report: path }));
} finally { await pool.end(); }

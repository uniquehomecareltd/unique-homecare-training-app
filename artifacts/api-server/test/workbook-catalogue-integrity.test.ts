import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import ts from "typescript";
import { practiceWorkbookCandidates, practiceWorkbookOriginals } from "../src/lib/refresh-practice-workbooks";
import { originalLessonUpdateWorkbooks, personalCareBaseOriginalWorkbooks } from "../src/lib/seed-lesson-content";
import { personalCareWorkbook } from "../src/lib/personal-care-workbook-choices";
import { bathingWorkbookChoices } from "../src/lib/bathing-workbook-choices";
import { personalCareRichOriginalWorkbooks, personalNutritionOriginalWorkbooks } from "../src/lib/seed-personal-nutrition";
import { workbookPracticeLegacy } from "../src/lib/workbook-practice-legacy";
import { workbookPracticeReplacements } from "../src/lib/workbook-practice-clinical";
import { workbookPracticeSpecialist } from "../src/lib/workbook-practice-specialist";
import { workbookPracticeRemaining } from "../src/lib/workbook-practice-remaining";
import { workbookPracticeCore } from "../src/lib/workbook-practice-core";

const libDir = join(dirname(fileURLToPath(import.meta.url)), "../src/lib");
const key = (course: string, lesson: string) => `${course}\0${lesson}`;
const blanks = /_{2,}|^\s*\d+[.)]\s*$/m;

function checkPractice(label: string, workbook: string): void {
  assert.doesNotMatch(workbook, blanks, `${label}: written answer field in published practice`);
  const lines = workbook.split("\n");
  let question = "";
  const groups = new Map<string, number>();
  for (const line of lines) {
    const number = line.match(/^\*\*(\d+\.\d+)\*\*/)?.[1];
    if (number) {
      question = number;
      assert.ok(!groups.has(number), `${label}: duplicate question number ${number} merges radio groups`);
      groups.set(number, 0);
    }
    if (line.startsWith("◯ ")) {
      assert.ok(question, `${label}: radio option without a numbered question`);
      assert.ok(line.slice(2).trim(), `${label}: empty radio option`);
      groups.set(question, (groups.get(question) ?? 0) + 1);
    }
  }
  if ([...groups.values()].every((count) => count === 0)) {
    assert.match(workbook, /read and consider/i, `${label}: no selectable practice or read-and-consider exception`);
  } else {
    for (const [number, count] of groups) {
      assert.ok(count >= 2, `${label}: question ${number} has ${count} options (expected at least two)`);
    }
  }
}

describe("published global workbook catalogue", () => {
  test("every authored seed workbook is registered for review", () => {
    const registered = new Set([
      ...practiceWorkbookOriginals().map(({ workbook }) => workbook),
      ...originalLessonUpdateWorkbooks.map(({ workbook }) => workbook),
      ...personalNutritionOriginalWorkbooks.map(({ workbook }) => workbook),
      ...personalCareBaseOriginalWorkbooks.map(({ workbook }) => workbook),
    ]);
    let found = 0;
    for (const file of readdirSync(libDir).filter((name) => /^seed-.*\.ts$/.test(name))) {
      const source = ts.createSourceFile(file, readFileSync(join(libDir, file), "utf8"), ts.ScriptTarget.Latest, true);
      const visit = (node: ts.Node) => {
        if (ts.isPropertyAssignment(node) && node.name.getText(source) === "workbook") {
          const value = node.initializer;
          if (ts.isNoSubstitutionTemplateLiteral(value) || ts.isStringLiteral(value)) {
            found++;
            assert.ok(registered.has(value.text), `${file}:${source.getLineAndCharacterOfPosition(value.pos).line + 1}: workbook is missing from the audited seed catalogue`);
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
    assert.ok(found > 100, `Expected seed workbooks to be scanned, found ${found}`);
  });

  test("every seeded written workbook has a selectable published replacement", () => {
    const { byTitle, byLegacyId } = practiceWorkbookCandidates();
    for (const original of practiceWorkbookOriginals()) {
      const label = `${original.courseTitle} / ${original.lessonTitle}`;
      if (original.courseTitle === "Personal Care & Daily Living Support") continue;
      const candidates = byTitle.get(key(original.courseTitle, original.lessonTitle)) ?? [];
      const replacement = candidates.find((candidate) => candidate.original === original.workbook)?.replacement;
      assert.ok(replacement || !blanks.test(original.workbook), `${label}: written seed workbook has no replacement`);
      checkPractice(label, replacement ?? original.workbook);
    }
    for (const { id, workbook } of originalLessonUpdateWorkbooks) {
      const replacement = byLegacyId.get(id)?.find((candidate) => candidate.original === workbook)?.replacement;
      if (id >= 1) assert.ok(replacement || !blanks.test(workbook) || personalCareBaseOriginalWorkbooks.some((entry) => entry.workbook === workbook),
        `legacy lesson ${id}: written seed workbook has no replacement`);
      if (replacement) checkPractice(`legacy lesson ${id}`, replacement);
    }
    for (const { title, workbook } of personalCareRichOriginalWorkbooks) {
      checkPractice(`Personal Care / ${title}`, personalCareWorkbook(title, workbook));
    }
    for (const { title, workbook } of personalCareBaseOriginalWorkbooks) {
      checkPractice(`Personal Care / ${title}`, personalCareWorkbook(title, workbook));
    }
    checkPractice("Personal Care / Bathing, washing, grooming", bathingWorkbookChoices);
  });

  test("all directly authored published practice has valid question numbering and option groups", () => {
    for (const [title, workbook] of Object.entries(workbookPracticeCore)) checkPractice(title, workbook);
    for (const entry of [...workbookPracticeReplacements, ...workbookPracticeSpecialist, ...workbookPracticeRemaining, ...workbookPracticeLegacy]) {
      if (entry.workbook) checkPractice(`${entry.lessonTitle}`, entry.workbook);
    }
  });

  test("rejects missing options, repeated numbering and written-only practice", () => {
    assert.throws(() => checkPractice("missing", "**1.1** Choose\n◯ Only one"), /at least two/);
    assert.throws(() => checkPractice("duplicate", "**1.1** A\n◯ Yes\n◯ No\n**1.1** B\n◯ Yes\n◯ No"), /duplicate/);
    assert.throws(() => checkPractice("written", "**1.1** Explain\n_________"), /written answer/);
    assert.doesNotThrow(() => checkPractice("intentional", "**Read and consider only.**\n\nA fictional scenario."));
  });
});
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { removeLegacyWorkbookAnswers } from "../src/lib/workbook-privacy";

function memoryStorage(initial: Record<string, string>) {
  const values = new Map(Object.entries(initial));
  return {
    get length() { return values.size; },
    key(index: number) { return [...values.keys()][index] ?? null; },
    removeItem(key: string) { values.delete(key); },
    snapshot: () => Object.fromEntries(values),
  };
}

describe("workbook answer privacy", () => {
  test("removes all legacy answer keys even when indexes shift on deletion", () => {
    const storage = memoryStorage({
      "workbook-1": '{"f0":"private disclosure"}',
      "workbook-2": '{"f0":"care detail"}',
      "workbook-done-1": "1",
      "workbook-done-2": "1",
      "other-setting": "keep",
      "workbook-draft": "unrelated",
    });
    removeLegacyWorkbookAnswers(storage);
    assert.deepEqual(storage.snapshot(), {
      "workbook-done-1": "1",
      "workbook-done-2": "1",
      "other-setting": "keep",
      "workbook-draft": "unrelated",
    });
    removeLegacyWorkbookAnswers(storage);
    assert.equal(storage.snapshot()["workbook-done-1"], "1");
  });

  test("the renderer keeps draft responses in React state instead of persistent storage", () => {
    const source = readFileSync(new URL("../src/components/lesson-viewer.tsx", import.meta.url), "utf8");
    const workbook = source.split("function WorkbookSection(")[1].split("// ─── MCQ Knowledge Check")[0];
    assert.match(workbook, /useState<Record<string, string>>\(\{\}\)/);
    assert.doesNotMatch(workbook, /localStorage|sessionStorage/);
    assert.match(source, /<TabsContent value="workbook" forceMount/);
    assert.match(source, /key=\{`wb-\$\{lessonId\}-\$\{lesson\.workbookRevision\}-\$\{workbookDone\}`\}/);
    assert.doesNotMatch(source, /localStorage\.getItem\(`workbook-done-/);
    assert.match(source, /\{lessonId && lesson && \(/);
  });
});
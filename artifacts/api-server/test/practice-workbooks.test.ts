import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { practiceWorkbookCandidates, practiceWorkbookOriginals } from "../src/lib/refresh-practice-workbooks";
import { originalLessonUpdateWorkbooks } from "../src/lib/seed-lesson-content";

describe("published practice workbook upgrades", () => {
  const { byTitle, byLegacyId } = practiceWorkbookCandidates();
  const candidates = [...byTitle.values(), ...byLegacyId.values()].flat();

  it("has a selectable or read-and-consider replacement for every mapped seed", () => {
    assert.ok(byTitle.size >= 150);
    assert.equal(byLegacyId.size, 60);
    for (const { original, replacement } of candidates) {
      assert.ok(original.length > 0);
      assert.ok(replacement.startsWith("## "));
      assert.ok(
        replacement.includes("◯ ") || replacement.includes("Read and consider only."),
        "Practice must provide a choice or explicitly be read-and-consider",
      );
      assert.doesNotMatch(replacement, /_{5,}/, "Practice must not require typing");
    }
  });

  it("covers every eligible seeded workbook, not just already mapped candidates", () => {
    for (const original of practiceWorkbookOriginals()) {
      if (original.courseTitle === "Personal Care & Daily Living Support") continue;
      const id = `${original.courseTitle}\0${original.lessonTitle}`;
      assert.ok(
        byTitle.get(id)?.some((entry) => entry.original === original.workbook),
        `No replacement for ${original.courseTitle} / ${original.lessonTitle}`,
      );
    }
    for (const { id, workbook } of originalLessonUpdateWorkbooks) {
      if (id >= 39 && id <= 44) continue; // Personal Care has its own upgrade.
      assert.ok(byLegacyId.get(id)?.some((entry) => entry.original === workbook), `No replacement for legacy lesson ${id}`);
    }
  });

  it("matches exact shipped originals but not an administrator's edited copy", () => {
    const entries = byTitle.get("Food Hygiene Level 2 — Homecare\0Food Safety Law & CQC Regulations");
    assert.ok(entries?.length);
    const original = entries[0]!.original;
    assert.ok(entries.some((entry) => entry.original === original));
    assert.ok(!entries.some((entry) => entry.original === `${original}\nAdmin note`));
    assert.ok(!entries.some((entry) => entry.original === entries[0]!.replacement));
  });

  it("recognises the earlier expanded medication workbook as well as its base", () => {
    const entries = byLegacyId.get(55);
    assert.ok(entries?.some((entry) => entry.original.includes("### Activity 4 —")));
    assert.ok(entries?.some((entry) => !entry.original.includes("### Activity 4 —")));
  });
});
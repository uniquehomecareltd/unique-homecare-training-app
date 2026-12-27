import assert from "node:assert/strict";
import { test } from "node:test";
import { workbookChoiceGroups, workbookChoiceKey, workbookQuestionNumber } from "../src/components/workbook-choices";

test("renderer and completion count share the same numbered radio groups", () => {
  const text = "**1.1** First\n◯ Yes\n◯ No\n**1.2** Second\n◯ One\n◯ Two";
  assert.equal(workbookQuestionNumber("**1.2** Second"), "1.2");
  assert.deepEqual(workbookChoiceGroups(text), [workbookChoiceKey("1.1", 1), workbookChoiceKey("1.2", 4)]);
  assert.deepEqual(workbookChoiceGroups("**1.1** First\n◯ Yes\n◯ No\n**1.1** Repeated\n◯ Yes"), ["workbook-choice-1.1"]);
});
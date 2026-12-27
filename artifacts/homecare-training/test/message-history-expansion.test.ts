import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  getMessageHistoryEntryPresentation,
  toggleAnnouncementExpansion,
} from "../src/lib/message-history-expansion";

const LONG_MESSAGE_ID = 42;
const OTHER_MESSAGE_ID = 7;

describe("message history expand/collapse", () => {
  test("a long announcement initially renders as a three-line preview", () => {
    const initial = getMessageHistoryEntryPresentation(new Set(), LONG_MESSAGE_ID);

    assert.equal(initial.isExpanded, false);
    assert.equal(initial.bodyClassName, "line-clamp-3");
    assert.equal(initial.toggleLabel, "Read full message");
    assert.equal(initial.ariaExpanded, false);
  });

  test("activating 'Read full message' reveals the complete text", () => {
    const expandedIds = toggleAnnouncementExpansion(new Set(), LONG_MESSAGE_ID);
    const expanded = getMessageHistoryEntryPresentation(expandedIds, LONG_MESSAGE_ID);

    assert.equal(expanded.isExpanded, true);
    assert.equal(expanded.bodyClassName, "whitespace-pre-wrap");
    assert.equal(expanded.toggleLabel, "Show less");
  });

  test("activating 'Show less' restores the preview", () => {
    const afterExpand = toggleAnnouncementExpansion(new Set(), LONG_MESSAGE_ID);
    const afterCollapse = toggleAnnouncementExpansion(afterExpand, LONG_MESSAGE_ID);
    const collapsed = getMessageHistoryEntryPresentation(afterCollapse, LONG_MESSAGE_ID);

    assert.equal(collapsed.isExpanded, false);
    assert.equal(collapsed.bodyClassName, "line-clamp-3");
    assert.equal(collapsed.toggleLabel, "Read full message");
    assert.equal(collapsed.ariaExpanded, false);
  });

  test("the toggle exposes its expanded state accessibly via aria-expanded", () => {
    let expandedIds: ReadonlySet<number> = new Set();

    assert.equal(getMessageHistoryEntryPresentation(expandedIds, LONG_MESSAGE_ID).ariaExpanded, false);

    expandedIds = toggleAnnouncementExpansion(expandedIds, LONG_MESSAGE_ID);
    assert.equal(getMessageHistoryEntryPresentation(expandedIds, LONG_MESSAGE_ID).ariaExpanded, true);

    expandedIds = toggleAnnouncementExpansion(expandedIds, LONG_MESSAGE_ID);
    assert.equal(getMessageHistoryEntryPresentation(expandedIds, LONG_MESSAGE_ID).ariaExpanded, false);
  });

  test("expanding one announcement leaves other entries collapsed", () => {
    const expandedIds = toggleAnnouncementExpansion(new Set(), LONG_MESSAGE_ID);

    assert.equal(getMessageHistoryEntryPresentation(expandedIds, OTHER_MESSAGE_ID).isExpanded, false);
    assert.equal(getMessageHistoryEntryPresentation(expandedIds, OTHER_MESSAGE_ID).toggleLabel, "Read full message");
  });

  test("toggling does not mutate the previous expansion state", () => {
    const original = new Set([OTHER_MESSAGE_ID]);
    const next = toggleAnnouncementExpansion(original, LONG_MESSAGE_ID);

    assert.deepEqual([...original], [OTHER_MESSAGE_ID]);
    assert.deepEqual([...next].sort((a, b) => a - b), [OTHER_MESSAGE_ID, LONG_MESSAGE_ID].sort((a, b) => a - b));
  });
});

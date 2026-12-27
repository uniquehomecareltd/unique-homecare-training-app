/**
 * Presentation logic for expanding/collapsing long announcements in the
 * Message History sheet. Kept framework-free so the open/close behaviour
 * and its accessible state can be verified by automated tests.
 */

export interface MessageHistoryEntryPresentation {
  /** Whether the entry currently shows the full message. */
  isExpanded: boolean;
  /** CSS class applied to the message body. */
  bodyClassName: "whitespace-pre-wrap" | "line-clamp-3";
  /** Label of the toggle control. */
  toggleLabel: "Show less" | "Read full message";
  /** Value for the toggle's aria-expanded attribute. */
  ariaExpanded: boolean;
}

/** Returns a new set with the given announcement's expanded state flipped. */
export function toggleAnnouncementExpansion(
  expandedIds: ReadonlySet<number>,
  announcementId: number,
): Set<number> {
  const next = new Set(expandedIds);
  if (next.has(announcementId)) next.delete(announcementId);
  else next.add(announcementId);
  return next;
}

/** Derives how a history entry should render for the current expansion state. */
export function getMessageHistoryEntryPresentation(
  expandedIds: ReadonlySet<number>,
  announcementId: number,
): MessageHistoryEntryPresentation {
  const isExpanded = expandedIds.has(announcementId);
  return {
    isExpanded,
    bodyClassName: isExpanded ? "whitespace-pre-wrap" : "line-clamp-3",
    toggleLabel: isExpanded ? "Show less" : "Read full message",
    ariaExpanded: isExpanded,
  };
}

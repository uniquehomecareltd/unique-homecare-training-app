export type ClientDocumentSortDirection = "asc" | "desc" | null;

export interface ClientDocumentSortItem {
  name: string;
  lastDocumentUpdatedAt: string | null | undefined;
}

export function getNextClientDocumentSortDirection(
  currentDirection: ClientDocumentSortDirection,
): Exclude<ClientDocumentSortDirection, null> {
  return currentDirection === "asc" ? "desc" : "asc";
}

function getDocumentUpdatedAtMs(lastUpdatedAt: string | null | undefined): number | null {
  if (!lastUpdatedAt) return null;

  const timestamp = new Date(lastUpdatedAt).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

/**
 * Keeps the default alphabetical API order intact and orders documented
 * clients by their latest document date when the date column is activated.
 */
export function sortClientsByDocumentUpdate<T extends ClientDocumentSortItem>(
  clients: readonly T[] | undefined,
  direction: ClientDocumentSortDirection,
): T[] | undefined {
  if (!clients) return undefined;
  if (!direction) return [...clients];

  return [...clients].sort((first, second) => {
    const firstUpdatedAt = getDocumentUpdatedAtMs(first.lastDocumentUpdatedAt);
    const secondUpdatedAt = getDocumentUpdatedAtMs(second.lastDocumentUpdatedAt);

    if (firstUpdatedAt === null && secondUpdatedAt === null) {
      return first.name.localeCompare(second.name);
    }
    if (firstUpdatedAt === null) return direction === "asc" ? 1 : -1;
    if (secondUpdatedAt === null) return direction === "asc" ? -1 : 1;

    const dateDifference = firstUpdatedAt - secondUpdatedAt;
    return dateDifference === 0
      ? first.name.localeCompare(second.name)
      : direction === "asc"
        ? dateDifference
        : -dateDifference;
  });
}
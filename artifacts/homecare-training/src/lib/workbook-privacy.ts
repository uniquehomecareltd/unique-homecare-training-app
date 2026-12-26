/**
 * Older versions saved workbook free text as workbook-<lesson id>. Remove only
 * those answers; workbook-done-<lesson id> is a separate completion marker.
 */
export function removeLegacyWorkbookAnswers(
  storage: Pick<Storage, "length" | "key" | "removeItem">,
): void {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && /^workbook-\d+$/.test(key)) keys.push(key);
  }
  for (const key of keys) storage.removeItem(key);
}
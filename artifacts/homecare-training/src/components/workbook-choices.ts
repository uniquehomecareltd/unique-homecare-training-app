/** Keep question detection and radio grouping identical for progress and rendering. */
export function workbookQuestionNumber(line: string): string | null {
  return line.match(/^\*\*(\d+\.\d+)\*\*/)?.[1] ?? null;
}

export function workbookChoiceKey(question: string, lineIndex: number): string {
  return `workbook-choice-${question || lineIndex}`;
}

export function workbookChoiceGroups(content: string): string[] {
  let question = "";
  const groups = new Set<string>();
  content.split("\n").forEach((line, index) => {
    question = workbookQuestionNumber(line) ?? question;
    if (line.startsWith("◯ ")) groups.add(workbookChoiceKey(question, index));
  });
  return [...groups];
}
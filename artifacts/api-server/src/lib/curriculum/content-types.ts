export type Question = { questionText: string; options: string[]; correctAnswer: number; explanation: string };
export type Unit = { title: string; guide: string; practice: Question; check: Question };
export type DraftCourse = { key: string; title: string; topics: string[]; units: Unit[]; assessment: Question; manager?: boolean; practical?: boolean };
export const q = (questionText: string, answer: string, wrong1: string, wrong2: string, explanation: string): Question => {
  const position = [...questionText].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 3;
  const options = [wrong1, wrong2];
  options.splice(position, 0, answer);
  return { questionText, options, correctAnswer: position, explanation };
};

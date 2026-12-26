import React, { useState, useEffect } from "react";
import { useGetLesson, getGetLessonQueryKey, useSubmitLessonQuiz, useCompleteLessonWorkbook } from "@workspace/api-client-react";
import type { LessonQuestion } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { submissionErrorMessage } from "@/lib/submission-error";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { PlayCircle, FileText, Clock, BookOpen, PenLine, HelpCircle, CheckCircle2, XCircle } from "lucide-react";
import { workbookChoiceGroups, workbookChoiceKey, workbookQuestionNumber } from "./workbook-choices";

type MCQQuestion = LessonQuestion;

interface LessonViewerProps {
  lessonId: number | null;
  onClose: () => void;
  progressId?: number;
  courseTitle?: string;
  userName?: string;
  jobTitle?: string | null;
  onComplete?: () => void;
}

// ─── Training Guide renderer ───────────────────────────────────────────────

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**")
          ? <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>
          : part
      )}
    </>
  );
}

function renderGuide(text: string): React.ReactNode[] {
  return text.split("\n").map((line, i) => {
    if (line.startsWith("## "))
      return <h2 key={i} className="text-xl font-serif font-bold text-foreground mt-8 mb-3 first:mt-0 pb-2 border-b border-border">{line.slice(3)}</h2>;
    if (line.startsWith("### "))
      return <h3 key={i} className="text-base font-semibold text-foreground mt-5 mb-2">{line.slice(4)}</h3>;
    if (line.match(/^\*\*[^*]+\*\*$/) && line.length > 4)
      return <p key={i} className="font-semibold text-foreground mt-4 mb-1">{line.slice(2, -2)}</p>;
    if (line.startsWith("- "))
      return (
        <li key={i} className="flex gap-2 text-muted-foreground ml-1 my-1">
          <span className="mt-2 shrink-0 w-1.5 h-1.5 rounded-full bg-primary/60 inline-block" />
          <span>{renderInline(line.slice(2))}</span>
        </li>
      );
    if (line.match(/^\d+\. /)) {
      const m = line.match(/^(\d+)\. (.+)/);
      if (m) return (
        <li key={i} className="flex gap-3 text-muted-foreground ml-1 my-1 list-none">
          <span className="shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center mt-0.5">{m[1]}</span>
          <span>{renderInline(m[2])}</span>
        </li>
      );
    }
    if (line.trim() === "") return <div key={i} className="h-2" />;
    return <p key={i} className="text-muted-foreground leading-relaxed">{renderInline(line)}</p>;
  });
}

// ─── Workbook renderer — with interactive fields ───────────────────────────

function WorkbookSection({ content, choices, onChoiceChange }: {
  content: string;
  choices: Record<string, string>;
  onChoiceChange: (group: string, option: string) => void;
}) {
  // Drafts are deliberately limited to this open lesson, never device storage.
  const [responses, setResponses] = useState<Record<string, string>>({});

  const save = (key: string, val: string) => {
    setResponses(prev => ({ ...prev, [key]: val }));
  };

  // Collapse consecutive standalone blank lines into one so they render as a
  // single answer area instead of multiple separate boxes.
  const collapsedLines = content.split("\n").reduce<string[]>((acc, line) => {
    const isBlankField = line.trim().replace(/_/g, "").trim() === "" && line.includes("___");
    const prevIsBlankField = acc.length > 0 && acc[acc.length - 1].trim().replace(/_/g, "").trim() === "" && acc[acc.length - 1].includes("___");
    if (isBlankField && prevIsBlankField) return acc; // skip duplicate consecutive blank lines
    acc.push(line);
    return acc;
  }, []);

  let fieldIndex = 0;
  let choiceQuestion = "";
  const nodes: React.ReactNode[] = [];

  collapsedLines.forEach((line, i) => {
    const BLANK = /_{5,}/g;
    const question = workbookQuestionNumber(line);
    if (question) choiceQuestion = question;

    if (line.startsWith("## ")) {
      nodes.push(<h2 key={i} className="text-xl font-serif font-bold text-foreground mt-8 mb-3 first:mt-0 pb-2 border-b border-border">{line.slice(3)}</h2>);
    } else if (line.startsWith("### ")) {
      nodes.push(<h3 key={i} className="text-base font-semibold text-foreground mt-5 mb-2">{line.slice(4)}</h3>);
    } else if (line.match(/^\*\*[^*]+\*\*$/) && line.length > 4) {
      nodes.push(<p key={i} className="font-semibold text-foreground mt-4 mb-1">{line.slice(2, -2)}</p>);
    } else if (line.startsWith("◯ ")) {
      const option = line.slice(2).trim();
      const group = workbookChoiceKey(choiceQuestion, i);
      nodes.push(
        <label key={i} className="flex items-start gap-3 my-2 px-3 py-2 rounded-lg border border-border cursor-pointer hover:bg-muted/40">
          <input
            type="radio"
            name={group}
            data-workbook-choice
            aria-label={`${choiceQuestion}: ${option}`}
            className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            checked={choices[group] === option}
            onChange={() => onChoiceChange(group, option)}
          />
          <span className="text-sm text-foreground">{renderInline(option)}</span>
        </label>
      );
    } else if (line.startsWith("| ") && line.includes("|")) {
      // table header/separator
      if (line.match(/^\|[-| ]+\|$/)) {
        // skip separator rows
      } else {
        const cells = line.split("|").filter((_, ci) => ci > 0 && ci < line.split("|").length - 1).map(c => c.trim());
        const isHeader = cells.some(c => c.match(/^\*\*/) || ["Type", "Nutrient", "Task", "Observation", "Situation", "Statement", "Diet", "Barrier", "Document", "ABC Component", "Characteristic", "Function", "Feature"].includes(c));
        nodes.push(
          <tr key={i} className={`border-b border-border ${isHeader ? "bg-muted/50" : ""}`}>
            {cells.map((cell, ci) => {
              const fk = `f${fieldIndex}`;
              if (!isHeader && cell === "") {
                fieldIndex++;
                return (
                  <td key={ci} className="px-3 py-2 text-sm">
                    <input
                      className="w-full border-b border-border bg-transparent text-foreground focus:outline-none focus:border-primary placeholder:text-muted-foreground/50 py-0.5"
                      placeholder="Your answer..."
                      value={responses[fk] ?? ""}
                      onChange={e => save(fk, e.target.value)}
                    />
                  </td>
                );
              }
              return <td key={ci} className={`px-3 py-2 text-sm text-muted-foreground ${isHeader ? "font-semibold text-foreground" : ""}`}>{renderInline(cell)}</td>;
            })}
          </tr>
        );
      }
    } else if (line.trim().replace(/_/g, "").trim() === "" && line.includes("___")) {
      // standalone blank line → full textarea
      const fk = `f${fieldIndex++}`;
      nodes.push(
        <textarea
          key={i}
          rows={3}
          className="w-full mt-1 mb-2 px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-y placeholder:text-muted-foreground/50"
          placeholder="Write your answer here..."
          value={responses[fk] ?? ""}
          onChange={e => save(fk, e.target.value)}
        />
      );
    } else if (/^\s*(\d+)[.)]\s*$/.test(line)) {
      // Some workbooks use bare "1.", "2.", "3." lines instead of underscores.
      // Keep these keys separate so existing saved answers keep their positions.
      const number = line.match(/^\s*(\d+)[.)]/)![1];
      const fk = `list-${i}`;
      nodes.push(
        <label key={i} className="flex items-center gap-3 my-2 text-sm text-muted-foreground">
          <span className="shrink-0 w-6 text-right font-semibold">{number}.</span>
          <input
            type="text"
            aria-label={`Answer ${number}`}
            className="min-w-0 flex-1 px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            placeholder="Write your answer here..."
            value={responses[fk] ?? ""}
            onChange={e => save(fk, e.target.value)}
          />
        </label>
      );
    } else if (/^(?:\s*\d+[.)]\s*_{2,}){2,}\s*$/.test(line)) {
      // Compact numbered lists ("1. __ 2. __ 3. __") need usable space
      // for each answer, not a row of tiny inline inputs.
      const numbers = [...line.matchAll(/(\d+)[.)]\s*_{2,}/g)];
      nodes.push(
        <div key={i} className="my-2 space-y-2">
          {numbers.map((match) => {
            const fk = `f${fieldIndex++}`;
            return (
              <label key={fk} className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="shrink-0 w-6 text-right font-semibold">{match[1]}.</span>
                <input
                  type="text"
                  aria-label={`Answer ${match[1]}`}
                  className="min-w-0 flex-1 px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  placeholder="Write your answer here..."
                  value={responses[fk] ?? ""}
                  onChange={e => save(fk, e.target.value)}
                />
              </label>
            );
          })}
        </div>
      );
    } else if ((line.match(/_{2,}/g)?.length ?? 0) > 1 || (line.includes("__") && !BLANK.test(line))) {
      // Short blanks and multiple blanks on one line each need their own answer field.
      // Keep the surrounding text (including question numbers) beside the inputs.
      const parts = line.split(/(_{2,})/g);
      let blankNumber = 0;
      nodes.push(
        <div key={i} className="flex flex-wrap items-center gap-x-2 gap-y-2 my-2 text-sm text-muted-foreground">
          {parts.map((part, pi) => {
            if (!/^_{2,}$/.test(part)) return <span key={pi} className="whitespace-pre-wrap">{renderInline(part)}</span>;
            const fk = `f${fieldIndex++}`;
            blankNumber++;
            const number = parts[pi - 1]?.match(/(\d+)\.\s*$/)?.[1];
            const label = number ? `Answer ${number}` : `Answer ${blankNumber}`;
            return (
              <input
                key={pi}
                type="text"
                aria-label={label}
                className="w-28 max-w-full px-2 py-1 rounded border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                value={responses[fk] ?? ""}
                onChange={e => save(fk, e.target.value)}
              />
            );
          })}
        </div>
      );
    } else if (BLANK.test(line)) {
      // line has blanks inline (e.g. "- I already knew: _________")
      const fk = `f${fieldIndex++}`;
      const labelText = line.replace(/^[-•]\s*/, "").replace(BLANK, "").replace(/:$/, "").trim();
      nodes.push(
        <div key={i} className="mt-1 mb-1">
          {labelText && <label className="block text-sm text-muted-foreground mb-1">{renderInline(labelText)}</label>}
          <textarea
            rows={2}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-y placeholder:text-muted-foreground/50"
            placeholder="Write your answer here..."
            value={responses[fk] ?? ""}
            onChange={e => save(fk, e.target.value)}
          />
        </div>
      );
    } else if (line.startsWith("- ")) {
      nodes.push(
        <li key={i} className="flex gap-2 text-muted-foreground ml-1 my-1">
          <span className="mt-2 shrink-0 w-1.5 h-1.5 rounded-full bg-primary/60 inline-block" />
          <span>{renderInline(line.slice(2))}</span>
        </li>
      );
    } else if (line.match(/^\d+\. /)) {
      const m = line.match(/^(\d+)\. (.+)/);
      if (m) nodes.push(
        <li key={i} className="flex gap-3 text-muted-foreground ml-1 my-1 list-none">
          <span className="shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center mt-0.5">{m[1]}</span>
          <span>{renderInline(m[2])}</span>
        </li>
      );
    } else if (line.match(/^☐ /)) {
      const fk = `chk${fieldIndex++}`;
      nodes.push(
        <label key={i} className="flex items-start gap-2 my-1 cursor-pointer">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-border text-primary accent-primary shrink-0"
            checked={responses[fk] === "1"}
            onChange={e => save(fk, e.target.checked ? "1" : "")}
          />
          <span className="text-sm text-muted-foreground">{renderInline(line.slice(2))}</span>
        </label>
      );
    } else if (line.trim() === "") {
      nodes.push(<div key={i} className="h-2" />);
    } else {
      nodes.push(<p key={i} className="text-muted-foreground leading-relaxed">{renderInline(line)}</p>);
    }
  });

  // Wrap any table rows
  const wrapped: React.ReactNode[] = [];
  let tableRows: React.ReactNode[] = [];
  nodes.forEach((node, i) => {
    if ((node as any)?.type === "tr") {
      tableRows.push(node);
    } else {
      if (tableRows.length) {
        wrapped.push(
          <div key={`tbl-${i}`} className="overflow-x-auto my-3 rounded-lg border border-border">
            <table className="w-full text-sm"><tbody>{tableRows}</tbody></table>
          </div>
        );
        tableRows = [];
      }
      wrapped.push(node);
    }
  });
  if (tableRows.length) {
    wrapped.push(
      <div key="tbl-last" className="overflow-x-auto my-3 rounded-lg border border-border">
        <table className="w-full text-sm"><tbody>{tableRows}</tbody></table>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        Use fictional examples only. Do not enter personal health information, names or real care details.
        Answers are not saved: they disappear when you close or reload this lesson. Submitting records
        workbook completion, not your practice choices or written answers.
      </p>
      {(Object.values(responses).some(Boolean) || Object.values(choices).some(Boolean)) && (
        <Button type="button" variant="outline" size="sm" onClick={() => {
          setResponses({});
          Object.keys(choices).forEach((group) => onChoiceChange(group, ""));
        }}>
          Clear workbook answers
        </Button>
      )}
      <div className="space-y-1">{wrapped}</div>
    </div>
  );
}

// ─── MCQ Knowledge Check ───────────────────────────────────────────────────

interface QuizSectionProps {
  questions: MCQQuestion[];
  lessonId: number;
  progressId?: number;
  courseTitle?: string;
  userName?: string;
  jobTitle?: string | null;
  onComplete?: () => void;
  onWorkbookNotSaved?: () => void;
}

function QuizSection({ questions, lessonId, progressId, courseTitle, userName, jobTitle, onComplete, onWorkbookNotSaved }: QuizSectionProps) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<{ allCorrect: boolean; score: number; total: number; correct: boolean[]; explanations: string[]; completedAt?: string | null; renewalDate?: string | null } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitLessonQuiz = useSubmitLessonQuiz();

  const submitted = quizResult !== null;
  const score = quizResult?.score ?? 0;
  const allAnswered = questions.length > 0 && questions.every((_, i) => answers[i] !== undefined);
  const isPerfect = quizResult?.allCorrect ?? false;

  const handleSubmit = () => {
    const formattedAnswers = questions.map((_, i) => answers[i] ?? -1);
    setSubmitError(null);
    submitLessonQuiz.mutate(
      { id: lessonId, data: { answers: formattedAnswers, progressId } },
      {
        onSuccess: (result) => {
          setQuizResult(result);
          if (result.allCorrect) {
            onComplete?.();
          }
        },
        onError: (error) => {
          if (error instanceof Error && error.message.includes("Workbook must be completed")) {
            onWorkbookNotSaved?.();
            setSubmitError("The workbook has changed or your completion was not saved. Review and submit the latest Learner Workbook, then retry this Knowledge Check.");
            return;
          }
          setSubmitError(submissionErrorMessage(error, "Could not submit your answers. Please try again."));
        },
      }
    );
  };

  return (
    <div className="space-y-5">
      {submitted && (
        <div className={`rounded-xl p-4 flex items-center gap-4 ${
          isPerfect ? "bg-primary/10 border border-primary/20"
          : score >= questions.length * 0.6 ? "bg-amber-50 border border-amber-200"
          : "bg-red-50 border border-red-200"
        }`}>
          <div className={`text-3xl font-bold ${isPerfect ? "text-primary" : score >= questions.length * 0.6 ? "text-amber-700" : "text-red-600"}`}>
            {score}/{questions.length}
          </div>
          <div>
            <div className={`font-semibold ${isPerfect ? "text-primary" : score >= questions.length * 0.6 ? "text-amber-700" : "text-red-600"}`}>
              {isPerfect ? "Excellent work!" : score >= questions.length * 0.6 ? "Good effort!" : "Keep studying"}
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {isPerfect
                ? "Knowledge check passed. Any practical sign-off still has to be recorded by your manager."
                : "Review the explanations below, then re-read the Training Guide."}
            </p>
          </div>
        </div>
      )}

      {questions.map((q, qIdx) => {
        const selected = answers[qIdx];
        const isCorrect = submitted && (quizResult?.correct[qIdx] ?? false);
        const isWrong = submitted && selected !== undefined && !(quizResult?.correct[qIdx] ?? false);

        return (
          <Card key={qIdx} className={`border ${
            submitted
              ? isCorrect ? "border-primary/40 bg-primary/5"
              : isWrong ? "border-red-300 bg-red-50/40"
              : "border-border"
              : "border-border"
          }`}>
            <CardContent className="p-5 space-y-3">
              <div className="flex gap-3 items-start">
                <span className="shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary text-sm font-bold flex items-center justify-center mt-0.5">
                  {qIdx + 1}
                </span>
                <p className="font-medium text-foreground leading-snug pt-0.5">{q.question}</p>
              </div>

              <div className="space-y-2 ml-10">
                {q.options.map((opt, optIdx) => {
                  const isSelected = selected === optIdx;
                  const isCorrectOpt = submitted && isCorrect && isSelected;

                  let cls = "w-full text-left px-4 py-3 rounded-xl text-sm transition-all flex items-center gap-3 border ";
                  if (!submitted) {
                    cls += isSelected
                      ? "border-primary bg-primary/10 text-foreground font-medium"
                      : "border-border bg-background hover:bg-muted hover:border-primary/40 text-muted-foreground";
                  } else {
                    if (isCorrectOpt) cls += "border-primary bg-primary/10 text-foreground font-medium cursor-default";
                    else if (isSelected) cls += "border-red-400 bg-red-50 text-red-700 cursor-default";
                    else cls += "border-border bg-muted/30 text-muted-foreground opacity-50 cursor-default";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => {
                        if (!submitted) {
                          setAnswers(prev => ({ ...prev, [qIdx]: optIdx }));
                        }
                      }}
                      className={cls}
                    >
                      {submitted && isCorrectOpt && <CheckCircle2 size={15} className="text-primary shrink-0" />}
                      {submitted && isSelected && !isCorrectOpt && <XCircle size={15} className="text-red-500 shrink-0" />}
                      {!submitted && (
                        <span className={`w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center ${
                          isSelected ? "border-primary" : "border-muted-foreground/30"
                        }`}>
                          {isSelected && <span className="w-2 h-2 rounded-full bg-primary block" />}
                        </span>
                      )}
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {submitted && quizResult?.explanations[qIdx] && (
                <div className="ml-10 p-3 rounded-lg bg-muted border border-border text-sm">
                  <span className="font-semibold text-foreground">Why: </span>
                  <span className="text-muted-foreground">{quizResult.explanations[qIdx]}</span>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}

      {submitError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {submitError}
        </p>
      )}
      <div className="flex gap-3 pt-2">
        {!submitted ? (
          <Button
            className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 h-11"
            disabled={!allAnswered || submitLessonQuiz.isPending}
            onClick={handleSubmit}
          >
            {submitLessonQuiz.isPending ? "Submitting…" : allAnswered ? "Submit Answers" : `Answer all ${questions.length} questions to submit`}
          </Button>
        ) : isPerfect ? (
          <div className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-primary/10 border border-primary/30 h-11 text-primary font-semibold text-sm">
            <CheckCircle2 size={16} />
            Knowledge check passed — well done!
          </div>
        ) : (
          <Button
            variant="outline"
            className="flex-1 h-11"
            onClick={() => { setAnswers({}); setQuizResult(null); }}
          >
            Try Again
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── Main Lesson Viewer ────────────────────────────────────────────────────

export function LessonViewer({ lessonId, onClose, progressId, courseTitle, userName, jobTitle, onComplete }: LessonViewerProps) {
  const queryClient = useQueryClient();
  const { data: lesson, isLoading } = useGetLesson(lessonId ?? 0, {
    query: { enabled: !!lessonId, queryKey: getGetLessonQueryKey(lessonId ?? 0), refetchOnMount: "always" },
  });
  const completeLessonWorkbook = useCompleteLessonWorkbook();
  const [workbookError, setWorkbookError] = useState<string | null>(null);
  const [workbookChoices, setWorkbookChoices] = useState<Record<string, string>>({});

  const questions: MCQQuestion[] = lesson?.lessonQuestions ?? [];

  const workbook: string = lesson?.workbook ?? "";
  const choiceGroups = workbookChoiceGroups(workbook);
  const allChoicesSelected = choiceGroups.every((group) => Boolean(workbookChoices[group]));
  const hasWorkbook = workbook.trim().length > 0;
  const hasQuiz = questions.length > 0;

  const workbookDone = lesson?.workbookCompleted === true;
  useEffect(() => {
    setWorkbookError(null);
    setWorkbookChoices({});
  }, [lessonId]);

  const handleSubmitWorkbook = () => {
    if (!lessonId) return;
    setWorkbookError(null);
    if (!allChoicesSelected) {
      setWorkbookError("Choose an answer for each workbook question before submitting.");
      return;
    }
    if (progressId && lesson?.workbookRevision) {
      completeLessonWorkbook.mutate(
        { id: lessonId, data: { progressId, workbookRevision: lesson.workbookRevision } },
        {
          onSuccess: () => {
            queryClient.setQueryData(getGetLessonQueryKey(lessonId), (current: typeof lesson | undefined) =>
              current?.workbookRevision === lesson.workbookRevision
                ? { ...current, workbookCompleted: true }
                : current
            );
            queryClient.invalidateQueries({ queryKey: getGetLessonQueryKey(lessonId) });
            onComplete?.();
          },
          onError: (error) => {
            queryClient.invalidateQueries({ queryKey: getGetLessonQueryKey(lessonId) });
            setWorkbookError(submissionErrorMessage(error, "Could not save your workbook. Please try again."));
          },
        }
      );
    } else {
      setWorkbookError("Your training record is still being set up. Wait a moment, then submit again.");
    }
  };

  // Quiz is unlocked when there's no workbook, or workbook is marked done
  const quizUnlocked = !hasWorkbook || workbookDone;

  return (
    <Sheet open={!!lessonId} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent side="right" className="w-full sm:max-w-2xl flex flex-col p-0 overflow-hidden">
        {/* SheetTitle always present for accessibility */}
        <SheetTitle className="sr-only">
          {lesson ? `${lesson.orderIndex}. ${lesson.title}` : "Loading lesson…"}
        </SheetTitle>

        {isLoading && (
          <div className="p-8 space-y-4 pt-12">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-7 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-full" />
          </div>
        )}

        {lessonId && lesson && (
          <div className="flex flex-col h-full overflow-hidden">
            {/* Visible header */}
            <div className="bg-primary/5 border-b border-border px-6 py-4 shrink-0">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1.5">
                {lesson.contentType === "video" ? <PlayCircle size={13} /> : <FileText size={13} />}
                <span className="capitalize">{lesson.contentType}</span>
                {lesson.durationMinutes && (
                  <><span>·</span><Clock size={13} /><span>{lesson.durationMinutes} mins</span></>
                )}
              </div>
              <h2 className="text-xl font-serif font-bold text-foreground leading-tight">
                {lesson.orderIndex}. {lesson.title}
              </h2>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="guide" className="flex flex-col flex-1 min-h-0">
              <TabsList className="w-full rounded-none border-b border-border bg-background justify-start px-4 h-11 shrink-0 gap-1">
                <TabsTrigger value="guide" className="gap-1.5 text-xs rounded-md data-[state=active]:bg-primary/10 data-[state=active]:text-primary">
                  <BookOpen size={13} /> Training Guide
                </TabsTrigger>
                <TabsTrigger value="workbook" className="gap-1.5 text-xs rounded-md data-[state=active]:bg-primary/10 data-[state=active]:text-primary">
                  <PenLine size={13} /> Learner Workbook
                  {hasWorkbook && workbookDone && <CheckCircle2 size={12} className="ml-1 text-primary" />}
                </TabsTrigger>
                <TabsTrigger
                  value="questions"
                  disabled={hasWorkbook && !workbookDone && hasQuiz}
                  className="gap-1.5 text-xs rounded-md data-[state=active]:bg-primary/10 data-[state=active]:text-primary disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <HelpCircle size={13} /> Knowledge Check
                  {hasQuiz && (
                    <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-[10px] h-4">{questions.length}</Badge>
                  )}
                </TabsTrigger>
              </TabsList>

              <TabsContent value="guide" className="flex-1 overflow-y-auto px-6 py-5 mt-0 space-y-1 data-[state=inactive]:hidden">
                {lesson.content
                  ? renderGuide(lesson.content)
                  : <p className="text-muted-foreground italic">No training guide content available yet.</p>}
                {!hasWorkbook && questions.length === 0 && (
                  <div className="mt-6 border-t pt-4">
                    <Button onClick={handleSubmitWorkbook} disabled={completeLessonWorkbook.isPending || lesson.knowledgeCheckCompleted}>
                      {lesson.knowledgeCheckCompleted ? "Lesson reviewed" : completeLessonWorkbook.isPending ? "Saving…" : "Mark lesson reviewed"}
                    </Button>
                    {workbookError && <p role="alert" className="mt-2 text-sm text-destructive">{workbookError}</p>}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="workbook" forceMount className="flex-1 overflow-y-auto px-6 py-5 mt-0 data-[state=inactive]:hidden">
                {hasWorkbook ? (
                  <div className="space-y-6">
                    <WorkbookSection
                      key={`wb-${lessonId}-${lesson.workbookRevision}-${workbookDone}`}
                      content={workbook}
                      choices={workbookChoices}
                      onChoiceChange={(group, option) => {
                        setWorkbookChoices((previous) => ({ ...previous, [group]: option }));
                        setWorkbookError(null);
                      }}
                    />
                    {hasQuiz && (
                      workbookDone ? (
                        <div className="flex items-center gap-2 text-sm text-primary font-medium py-3 px-4 rounded-xl bg-primary/10 border border-primary/20">
                          <CheckCircle2 size={16} /> Workbook submitted — you can now take the Knowledge Check
                        </div>
                      ) : (
                        <Button
                          className="w-full bg-primary text-primary-foreground hover:bg-primary/90 h-11"
                          disabled={completeLessonWorkbook.isPending || !allChoicesSelected}
                          onClick={handleSubmitWorkbook}
                        >
                          {completeLessonWorkbook.isPending ? "Submitting workbook…" : !allChoicesSelected
                            ? `Choose an answer for each question (${choiceGroups.filter((group) => workbookChoices[group]).length}/${choiceGroups.length})`
                            : "Submit Workbook & Unlock Knowledge Check"}
                        </Button>
                      )
                    )}
                    {!workbookDone && hasWorkbook && (
                      <p className="text-sm text-muted-foreground">Review this workbook and submit it to unlock the Knowledge Check. If the workbook was updated, your earlier completion no longer applies.</p>
                    )}
                    {workbookError && (
                      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{workbookError}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground italic">No workbook content available yet.</p>
                )}
              </TabsContent>

              <TabsContent value="questions" className="flex-1 overflow-y-auto px-6 py-5 mt-0 data-[state=inactive]:hidden">
                {!quizUnlocked ? (
                  <div className="flex flex-col items-center justify-center h-full gap-4 text-center py-16">
                    <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                      <HelpCircle size={24} className="text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground mb-1">Complete the Learner Workbook first</p>
                       <p className="text-sm text-muted-foreground">Complete the workbook to unlock the Knowledge Check. Your practice choices and written answers are not saved.</p>
                    </div>
                  </div>
                ) : hasQuiz ? (
                  <QuizSection
                    key={`quiz-${lessonId}`}
                    questions={questions}
                    lessonId={lesson.id}
                    progressId={progressId}
                    courseTitle={courseTitle}
                    userName={userName}
                    jobTitle={jobTitle}
                    onComplete={onComplete}
                    onWorkbookNotSaved={() => {
                      queryClient.setQueryData(getGetLessonQueryKey(lessonId), (current: typeof lesson | undefined) =>
                        current ? { ...current, workbookCompleted: false } : current
                      );
                      queryClient.invalidateQueries({ queryKey: getGetLessonQueryKey(lessonId) });
                    }}
                  />
                ) : (
                  <p className="text-muted-foreground italic">No questions available for this lesson yet.</p>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

import React, { useState } from "react";
import { useRecordBulkCompletion, type BulkCompletionResult } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

export function BulkCompletionDialog({ user, courses, onClose }: {
  user: { id: number; name: string };
  courses: { id: number; title: string; alreadyCompleted?: boolean }[];
  onClose: () => void;
}) {
  const [selection, setSelection] = useState(() => new Set(courses.map(c => c.id)));
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [retryAvailable, setRetryAvailable] = useState(false);
  const [saveResult, setSaveResult] = useState<BulkCompletionResult | null>(null);
  const mutation = useRecordBulkCompletion();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const pending = mutation.isPending;
  const selectedCompletedCourses = courses.filter(course => selection.has(course.id) && course.alreadyCompleted);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!date || date > new Date().toISOString().slice(0, 10) || note.trim().length < 3 || !confirmed || !selection.size) {
      setError("Choose at least one course, a valid completion date, a note and confirm the declaration.");
      return;
    }
    setError("");
    try {
      const result = await mutation.mutateAsync({ data: {
        userId: user.id, courseIds: [...selection], completedOn: date, note: note.trim(), confirmed,
      } });
      // Includes matrix, learner views, dashboard and readiness consumers.
      await queryClient.invalidateQueries();
      setSaveResult(result);
      toast(result.recorded === 0
        ? { title: "Existing completions preserved",
          description: `No new completions were recorded for ${user.name}; ${result.preserved} existing completions preserved.` }
        : { title: "Prior completions recorded",
          description: `${result.recorded} recorded for ${user.name}; ${result.preserved} existing completions preserved.` });
    } catch (failure) {
      if (failure && typeof failure === "object" && "status" in failure
        && typeof failure.status === "number" && failure.status >= 500) {
        setError("Could not save. Nothing was saved. Your selections and date are still here; please retry.");
        setRetryAvailable(true);
      } else if (failure && typeof failure === "object" && "data" in failure
        && failure.data && typeof failure.data === "object" && "error" in failure.data
        && typeof failure.data.error === "string") {
        setError(failure.data.error);
      } else {
        setError("We couldn't confirm whether the save completed. Check the training matrix before trying again.");
      }
    }
  }

  return <Dialog open onOpenChange={open => { if (!open && !pending) onClose(); }}>
    <DialogContent className="max-w-xl max-h-[90dvh] overflow-y-auto" onInteractOutside={event => { if (pending) event.preventDefault(); }}>
      <DialogHeader>
        <DialogTitle>{saveResult ? "Prior-completion results" : "Record prior completions"}</DialogTitle>
        <DialogDescription>{saveResult
          ? `${user.name} — review the outcome for each selected course.`
          : `${user.name} — record self-declared training already completed. This does not create quiz scores, app certificates or practical sign-offs. Official external programmes are excluded.`}</DialogDescription>
      </DialogHeader>
      {saveResult ? <section className="space-y-4" data-testid="bulk-completion-results">
        <p className="text-sm" role="status">
          {saveResult.recorded === 0
            ? <>No new completions were recorded; {saveResult.preserved} existing {saveResult.preserved === 1 ? "completion" : "completions"} preserved.</>
            : <>{saveResult.recorded} {saveResult.recorded === 1 ? "course recorded" : "courses recorded"};{" "}
              {saveResult.preserved} existing {saveResult.preserved === 1 ? "completion preserved" : "completions preserved"}.</>}
        </p>
        <ul className="max-h-64 overflow-y-auto rounded-md border p-3 text-sm space-y-2" aria-label="Course outcomes">
          {saveResult.courses.map(course => <li key={course.courseId}>
            {course.title} — {course.outcome === "recorded" ? "recorded" : "existing completion preserved"}
          </li>)}
        </ul>
        <DialogFooter><Button type="button" onClick={onClose} data-testid="button-bulk-results-done">Done</Button></DialogFooter>
      </section> :
      <form onSubmit={submit} className="space-y-4" data-testid="form-bulk-completion">
        <fieldset disabled={pending} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="bulk-completion-date">Actual date completed</Label>
            <Input id="bulk-completion-date" data-testid="input-bulk-completion-date" type="date" required max={new Date().toISOString().slice(0, 10)} value={date} onChange={e => setDate(e.target.value)} />
            <p className="text-xs text-muted-foreground">This date applies to every selected course. Record different dates in separate batches. Existing expiry dates are kept.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bulk-completion-note">Completion note</Label>
            <Textarea id="bulk-completion-note" data-testid="input-bulk-completion-note" required minLength={3} maxLength={350} value={note} onChange={e => setNote(e.target.value)} placeholder="For example: staff member confirmed prior completion; no certificate supplied." />
            <p className="text-xs text-muted-foreground">The declaration identifies the administrator saving it and retains earlier progress. If recorded by mistake, use “Review prior-completion history” in the matrix to review a correction.</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium" data-testid="text-bulk-selection">{selection.size} of {courses.length} courses selected</p>
            <Button type="button" variant="outline" size="sm" data-testid="button-bulk-select-all" onClick={() => setSelection(selection.size === courses.length ? new Set() : new Set(courses.map(c => c.id)))}>
              {selection.size === courses.length ? "Clear selection" : "Select all"}
            </Button>
          </div>
          <div className="max-h-48 overflow-y-auto rounded-md border p-3 space-y-2" role="group" aria-label="Courses to record">
            {courses.map(course => <label key={course.id} className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" data-testid={`checkbox-bulk-course-${course.id}`} checked={selection.has(course.id)} onChange={event => {
                const checked = event.target.checked;
                setSelection(old => { const next = new Set(old); if (checked) next.add(course.id); else next.delete(course.id); return next; });
              }} />
              <span>{course.title}{course.alreadyCompleted && <span className="ml-1 text-xs text-muted-foreground">(already complete; will be preserved)</span>}</span>
            </label>)}
          </div>
          {selectedCompletedCourses.length > 0 && (
            <section
              className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"
              role="status"
              data-testid="bulk-completed-review"
              aria-label="Selected courses already complete"
            >
              <p className="font-medium">
                {selectedCompletedCourses.length} selected {selectedCompletedCourses.length === 1 ? "course is" : "courses are"} already marked complete.
              </p>
              <p>If still complete when saved, these records will be preserved rather than overwritten. The server checks each course at save time and determines the final outcome.</p>
              <ul className="list-inside list-disc">
                {selectedCompletedCourses.map(course => <li key={course.id}>{course.title}</li>)}
              </ul>
            </section>
          )}
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" data-testid="checkbox-bulk-confirm" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} required />
            I confirm these selected courses were already completed on this date. Practical competence and official certificates must be recorded separately.
          </label>
        </fieldset>
        {error && <p role="alert" className="text-sm text-destructive" data-testid="error-bulk-completion">{error}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={pending} onClick={onClose} data-testid="button-bulk-cancel">Cancel</Button>
          <Button type="submit" disabled={pending || !selection.size || !confirmed} data-testid="button-bulk-save">
            {pending ? "Recording…" : retryAvailable
              ? `Retry recording ${selection.size} completion${selection.size === 1 ? "" : "s"}`
              : `Record ${selection.size} completion${selection.size === 1 ? "" : "s"}`}
          </Button>
        </DialogFooter>
      </form>}
    </DialogContent>
  </Dialog>;
}

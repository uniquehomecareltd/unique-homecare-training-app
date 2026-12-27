import React, { useEffect, useMemo, useState } from "react";
import { useRecordBulkCompetency, getListAllProgressQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

type Candidate = { id: number; name: string; alreadyAssessed: boolean };
type AssessmentCourse = { id: number; title: string; candidates: Candidate[] };
function localDateToday() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

export function BulkCompetencyDialog({ courses, onClose }: {
  courses: AssessmentCourse[];
  onClose: () => void;
}) {
  const [courseId, setCourseId] = useState(courses[0]?.id ?? 0);
  const course = courses.find(item => item.id === courseId);
  const eligible = course?.candidates.filter(person => !person.alreadyAssessed) ?? [];
  const activeAssessmentCount = course?.candidates.filter(person => person.alreadyAssessed).length ?? 0;
  const [userIds, setUserIds] = useState<number[]>([]);
  const [date, setDate] = useState(localDateToday);
  const [expiresAt, setExpiresAt] = useState("");
  const [evidence, setEvidence] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const mutation = useRecordBulkCompetency();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const pending = mutation.isPending;
  const eligibleIds = useMemo(() => new Set(eligible.map(person => person.id)), [eligible]);

  useEffect(() => {
    setUserIds(eligible.map(person => person.id));
    setConfirmed(false);
    setError("");
  }, [courseId, eligible.map(person => person.id).join(",")]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!course || !userIds.length || userIds.length > 200 || !date ||
      date > localDateToday() || !evidence.trim() || evidence.trim().length < 10 ||
      (expiresAt && expiresAt <= date) || !confirmed) {
      setError("Choose at least one eligible staff member, enter a valid assessment date and specific evidence, and confirm each selected person was assessed.");
      return;
    }
    setError("");
    try {
      const result = await mutation.mutateAsync({ data: {
        courseId: course.id,
        userIds,
        confirmedAt: date,
        expiresAt: expiresAt || null,
        evidence: evidence.trim(),
        confirmed,
      } });
      await queryClient.invalidateQueries({ queryKey: getListAllProgressQueryKey() });
      toast({ title: "Practical assessments recorded",
        description: `${result.recorded} recorded; ${result.preserved} existing sign-offs preserved.` });
      onClose();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save. Your selections and evidence are kept so you can retry.");
    }
  }

  return <Dialog open onOpenChange={open => { if (!open && !pending) onClose(); }}>
    <DialogContent className="max-w-xl max-h-[90dvh] overflow-y-auto" onInteractOutside={event => { if (pending) event.preventDefault(); }}>
      <DialogHeader>
        <DialogTitle>Bulk practical sign-off</DialogTitle>
        <DialogDescription>Record one course at a time. Select only staff you individually observed and assessed. Each selected person receives a separate attributed assessment record; this does not create course passes or replace official certificates.</DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="space-y-4" data-testid="form-bulk-competency">
        <fieldset disabled={pending} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="bulk-competency-course">Course / practical skill</Label>
            <select id="bulk-competency-course" data-testid="select-bulk-competency-course" value={courseId}
              onChange={event => setCourseId(Number(event.target.value))}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm">
              {courses.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bulk-competency-date">Date assessed</Label>
            <Input id="bulk-competency-date" data-testid="input-bulk-competency-date" type="date"
              max={localDateToday()} required value={date} onChange={event => setDate(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bulk-competency-expiry">Review / reassessment date (optional)</Label>
            <Input id="bulk-competency-expiry" data-testid="input-bulk-competency-expiry" type="date"
              min={date || undefined} value={expiresAt} onChange={event => setExpiresAt(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bulk-competency-evidence">What you observed</Label>
            <Textarea id="bulk-competency-evidence" data-testid="input-bulk-competency-evidence"
              required minLength={10} maxLength={1000} value={evidence}
              onChange={event => setEvidence(event.target.value)}
              placeholder="Describe the practical task and safe actions observed. This evidence note is recorded against each selected assessment." />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium" data-testid="text-bulk-competency-selection">{userIds.length} staff selected · {activeAssessmentCount} already signed off</span>
            <Button type="button" variant="outline" size="sm" data-testid="button-bulk-competency-select-all"
              onClick={() => setUserIds(userIds.length === eligible.length ? [] : eligible.map(person => person.id))}>
              {userIds.length === eligible.length ? "Clear selection" : "Select all"}
            </Button>
          </div>
          <div className="max-h-52 overflow-y-auto rounded-md border p-3 space-y-2" role="group" aria-label="Staff assessed for this course">
            {course?.candidates.map(person => <label key={person.id} className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" data-testid={`checkbox-bulk-competency-${person.id}`}
                checked={person.alreadyAssessed || userIds.includes(person.id)}
                disabled={person.alreadyAssessed}
                onChange={event => setUserIds(current => event.target.checked
                  ? current.includes(person.id) || current.length >= 200 ? current : [...current, person.id]
                  : current.filter(id => id !== person.id))} />
              <span>{person.name}{person.alreadyAssessed ? " — already signed off" : ""}</span>
            </label>)}
            {!course?.candidates.length && <p className="text-sm text-muted-foreground">No staff have completed this course yet.</p>}
          </div>
          {userIds.length > 200 && <p role="alert" className="text-sm text-destructive">Select no more than 200 staff in one batch.</p>}
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" data-testid="checkbox-bulk-competency-confirm"
              checked={confirmed} onChange={event => setConfirmed(event.target.checked)} required />
            I confirm I personally assessed every selected staff member for this course on the date entered.
          </label>
        </fieldset>
        {error && <p role="alert" className="text-sm text-destructive" data-testid="error-bulk-competency">{error}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={pending} data-testid="button-bulk-competency-cancel">Cancel</Button>
          <Button type="submit" disabled={pending || !userIds.length || !confirmed || !eligibleIds.size}
            data-testid="button-bulk-competency-save">
            {pending ? "Recording…" : `Sign off ${userIds.length} staff`}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

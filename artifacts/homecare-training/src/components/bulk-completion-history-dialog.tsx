import React, { useState } from "react";
import { useListBulkCompletionDeclarations, useReverseBulkCompletionDeclaration,
  type BulkCompletionDeclaration } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

export function BulkCompletionHistoryDialog({ user, onClose }: {
  user: { id: number; name: string }; onClose: () => void;
}) {
  const history = useListBulkCompletionDeclarations(user.id, { query: { staleTime: 0 } });
  const reverse = useReverseBulkCompletionDeclaration();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selected, setSelected] = useState<BulkCompletionDeclaration | null>(null);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const affected = selected?.courses.filter(course => course.eligible) ?? [];
  const pending = reverse.isPending;
  const dateRangeError = startDate && endDate && startDate > endDate
    ? "End completion date must be on or after the start date."
    : "";
  const exportQuery = new URLSearchParams();
  if (startDate) exportQuery.set("startDate", startDate);
  if (endDate) exportQuery.set("endDate", endDate);
  const exportHref = `/api/users/${user.id}/bulk-completions/export${exportQuery.size ? `?${exportQuery}` : ""}`;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!selected || !confirmed || reason.trim().length < 10 || !affected.length) return;
    setError("");
    try {
      const result = await reverse.mutateAsync({ userId: user.id, declarationId: selected.id,
        data: { confirmed, reason: reason.trim(), courseIds: affected.map(course => course.courseId) } });
      await queryClient.invalidateQueries();
      setSelected(null); setReason(""); setConfirmed(false);
      toast({ title: "Prior-completion declaration corrected",
        description: `${result.reversed} courses restored; ${result.preserved} later records preserved. Correction history has been kept.` });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not correct the declaration.");
      // Require a new review, not another click using the same stale preview.
      setSelected(null); setConfirmed(false);
      await history.refetch();
    }
  }

  function review(batch: BulkCompletionDeclaration) {
    setSelected(batch); setReason(""); setConfirmed(false); setError("");
  }

  return <Dialog open onOpenChange={open => { if (!open && !pending) onClose(); }}>
    <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto" onEscapeKeyDown={event => { if (pending) event.preventDefault(); }}
      onInteractOutside={event => { if (pending) event.preventDefault(); }}>
      <DialogHeader>
        <DialogTitle>{selected ? "Confirm declaration correction" : "Prior-completion history"}</DialogTitle>
        <DialogDescription>{user.name} — corrections restore earlier incomplete progress without deleting records. Later changes, quiz results and practical evidence are protected.</DialogDescription>
      </DialogHeader>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!selected ? <div className="space-y-4">
        {history.isLoading && <p role="status">Loading declaration history…</p>}
        {history.isError && <div role="alert">Could not load declaration history. <Button variant="outline" onClick={() => history.refetch()}>Try again</Button></div>}
        {!history.isLoading && !history.isError && !history.data?.length && <p>No reversible bulk declarations have been recorded for this person.</p>}
        <p className="text-xs text-muted-foreground">Only declarations recorded with a saved prior state appear here. Older declarations and individual external completions cannot be automatically reversed.</p>
        {!!history.data?.length && <div className="space-y-3 rounded-md border p-3">
          <p className="text-sm font-medium">Filter declarations by completion date</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="bulk-completion-audit-start">Start date</Label>
              <input id="bulk-completion-audit-start" type="date" className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={startDate} onChange={event => setStartDate(event.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="bulk-completion-audit-end">End date</Label>
              <input id="bulk-completion-audit-end" type="date" className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={endDate} onChange={event => setEndDate(event.target.value)} />
            </div>
          </div>
          {dateRangeError && <p role="alert" className="text-sm text-destructive">{dateRangeError}</p>}
          {dateRangeError
            ? <Button variant="outline" disabled data-testid="download-all-declarations">Download declarations</Button>
            : <Button asChild variant="outline">
              <a href={exportHref} download={`prior-completion-declarations-${user.id}.csv`}
                data-testid="download-all-declarations">Download declarations</a>
            </Button>}
          <p className="text-xs text-muted-foreground">Selected dates are included. Leave either date blank to keep that limit open.</p>
        </div>}
        {history.data?.map(batch => <section key={batch.id} className="rounded-md border p-4 space-y-2" data-testid={`declaration-${batch.id}`}>
          <h3 className="font-medium text-sm">Declaration {batch.id} · completed {batch.completedOn}</h3>
          <p className="text-xs text-muted-foreground">Recorded by {batch.recordedByName ?? `Administrator ${batch.recordedBy}`} on {new Date(batch.recordedAt).toLocaleString("en-GB")}</p>
          <p className="text-sm whitespace-pre-wrap">{batch.note}</p>
          <ul className="text-sm space-y-1">
            {batch.courses.map(course => <li key={course.courseId}>{course.title} — {
              course.outcome === "reversed" ? "restored to earlier progress" :
              course.eligible ? `can restore to ${course.previousStatus.replaceAll("_", " ")} (${course.previousPercent}%)` :
              "preserved: changed or no longer available"}</li>)}
          </ul>
          <Button asChild variant="outline" size="sm">
            <a href={`/api/users/${user.id}/bulk-completions/${batch.id}/export`}
              download={`prior-completion-declaration-${batch.id}.csv`}
              data-testid={`download-declaration-${batch.id}`}>Download declaration</a>
          </Button>
          {batch.reversedAt && <p className="text-sm">Corrected by {batch.reversedByName} on {new Date(batch.reversedAt).toLocaleString("en-GB")}: {batch.reversalReason}</p>}
          {!batch.reversedAt && <Button variant="outline" size="sm" disabled={!batch.courses.some(course => course.eligible) || history.isFetching}
            onClick={() => review(batch)} data-testid={`review-declaration-${batch.id}`}>Review correction</Button>}
        </section>)}
        <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
      </div> : <form onSubmit={submit} className="space-y-4">
        <p className="text-sm font-medium">Declaration {selected.id} · completed {selected.completedOn} · {affected.length} affected courses</p>
        <ul className="rounded-md border p-3 text-sm space-y-2" aria-label="Courses to restore">
          {affected.map(course => <li key={course.courseId}>{course.title} → {course.previousStatus.replaceAll("_", " ")} ({course.previousPercent}%)</li>)}
        </ul>
        {selected.courses.some(course => !course.eligible) && <div className="text-sm">
          <p>These later or unavailable records will not be changed:</p>
          <ul>{selected.courses.filter(course => !course.eligible).map(course => <li key={course.courseId}>{course.title}</li>)}</ul>
        </div>}
        <Label htmlFor="bulk-reversal-reason">Reason for correction</Label>
        <Textarea id="bulk-reversal-reason" required minLength={10} maxLength={1000} disabled={pending}
          value={reason} onChange={event => setReason(event.target.value)} />
        <label className="flex gap-2 items-start text-sm">
          <input type="checkbox" required checked={confirmed} disabled={pending} onChange={event => setConfirmed(event.target.checked)} />
          I confirm this declaration was recorded by mistake. Restore only the listed courses to their earlier incomplete progress and retain the correction history.
        </label>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={pending} onClick={() => setSelected(null)}>Back</Button>
          <Button type="submit" variant="destructive" disabled={pending || !confirmed || reason.trim().length < 10 || !affected.length}>
            {pending ? "Correcting…" : `Confirm correction of ${affected.length} courses`}
          </Button>
        </DialogFooter>
      </form>}
    </DialogContent>
  </Dialog>;
}

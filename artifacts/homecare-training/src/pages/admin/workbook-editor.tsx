import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetLessonQueryKey,
  getListLessonsQueryKey,
  useListLessons,
  useUpdateLesson,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

type EditingLesson = { id: number; title: string; original: string | null };
type Comparison = { latest: string | null; draftAtConflict: string };

export function WorkbookEditor({ course, onClose }: {
  course: { id: number; title: string };
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: lessons, isPending, isError, refetch } = useListLessons(course.id);
  const updateLesson = useUpdateLesson();
  const [editing, setEditing] = useState<EditingLesson | null>(null);
  const [workbook, setWorkbook] = useState("");
  const [conflicted, setConflicted] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [comparison, setComparison] = useState<Comparison | null>(null);

  const close = () => {
    if (updateLesson.isPending) return;
    if (editing && workbook !== (editing.original ?? "") && !window.confirm("Discard your unsaved workbook changes?")) return;
    onClose();
  };

  const selectLesson = (lesson: NonNullable<typeof lessons>[number]) => {
    if (updateLesson.isPending) return;
    if (editing?.id === lesson.id) return;
    if (editing && workbook !== (editing.original ?? "") && !window.confirm("Discard your unsaved workbook changes?")) return;
    setEditing({ id: lesson.id, title: lesson.title, original: lesson.workbook ?? null });
    setWorkbook(lesson.workbook ?? "");
    setConflicted(false);
    setComparison(null);
  };

  const save = () => {
    if (!editing || conflicted) return;
    updateLesson.mutate({ id: editing.id, data: { workbook, expectedWorkbook: editing.original } }, {
      onSuccess: (updated) => {
        queryClient.setQueryData(getGetLessonQueryKey(updated.id), (previous: unknown) =>
          previous && typeof previous === "object" ? { ...previous, ...updated } : previous,
        );
        queryClient.invalidateQueries({ queryKey: getListLessonsQueryKey(course.id) });
        setEditing({ id: updated.id, title: updated.title, original: updated.workbook ?? null });
        setWorkbook(updated.workbook ?? "");
        setConflicted(false);
        setComparison(null);
        toast({ title: "Learner workbook saved" });
      },
      onError: (error) => {
        if (error.status === 409) {
          setConflicted(true);
          setComparison(null);
        } else {
          toast({ title: "Could not save the workbook. Your changes are still here.", variant: "destructive" });
        }
      },
    });
  };

  const fetchLatest = async () => {
    if (!editing) return null;
    const result = await refetch();
    if (result.error || !result.data) throw result.error ?? new Error("No lessons returned");
    const latest = result.data.find((lesson) => lesson.id === editing.id);
    if (!latest) throw new Error("Lesson no longer exists");
    return { id: latest.id, title: latest.title, workbook: latest.workbook ?? null };
  };

  const compareLatest = async () => {
    if (!editing) return;
    setReloading(true);
    try {
      const latest = await fetchLatest();
      if (!latest) return;
      setComparison({ latest: latest.workbook, draftAtConflict: workbook });
      // Do not replace the draft or its save precondition until the admin accepts the comparison.
    } catch {
      toast({ title: "Could not load the latest workbook. Your draft is still here.", variant: "destructive" });
    } finally {
      setReloading(false);
    }
  };

  const acceptComparison = () => {
    if (!editing || !comparison) return;
    setEditing({ ...editing, original: comparison.latest });
    setConflicted(false);
  };

  const reloadLatest = async () => {
    if (!editing || !window.confirm("Replace your unsaved draft with the latest saved workbook?")) return;
    setReloading(true);
    try {
      const latest = await fetchLatest();
      if (!latest) return;
      setEditing({ id: latest.id, title: latest.title, original: latest.workbook });
      setWorkbook(latest.workbook ?? "");
      setConflicted(false);
      setComparison(null);
    } catch {
      toast({ title: "Could not reload the workbook. Your draft is still here.", variant: "destructive" });
    } finally {
      setReloading(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Workbooks · {course.title}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Edit the learner-facing workbook text for this global course. Changes are saved for everyone taking the lesson.
        </p>
        {isPending ? <p>Loading lessons…</p> : isError ? (
          <div role="alert">
            Could not load lessons. <Button variant="outline" onClick={() => refetch()}>Try again</Button>
          </div>
        ) : lessons?.length ? (
          <div className="grid gap-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
            <div className="space-y-1" aria-label="Lessons">
              {lessons.map((lesson) => (
                <Button
                  key={lesson.id}
                  type="button"
                  variant={editing?.id === lesson.id ? "secondary" : "ghost"}
                  className="w-full h-auto whitespace-normal text-left justify-start"
                  onClick={() => selectLesson(lesson)}
                >
                  {lesson.title}
                </Button>
              ))}
            </div>
            {editing ? (
              <div className="space-y-3">
                {comparison && (
                  <div className="rounded-md border bg-muted/30 p-3 space-y-2 text-sm" data-testid="status-workbook-comparison">
                    <p className="font-medium">Compare the latest saved workbook with your draft</p>
                    <p>Review both versions before saving. Your draft stays editable. Saving it as-is will replace the latest saved text, including changes made by someone else.</p>
                    {conflicted ? (
                      <Button type="button" variant="outline" onClick={acceptComparison} data-testid="button-accept-workbook-comparison">
                        Continue with my draft against latest
                      </Button>
                    ) : (
                      <p>Latest version accepted as the save base. Edit your reconciled draft, then save. If it changes again before you save, you will need to compare again.</p>
                    )}
                  </div>
                )}
                <div className={comparison ? "grid gap-3 lg:grid-cols-2" : ""}>
                  {comparison && (
                    <div className="space-y-2 min-w-0">
                      <Label htmlFor="admin-workbook-latest">Latest saved workbook (read only)</Label>
                      <Textarea id="admin-workbook-latest" value={comparison.latest ?? ""} readOnly rows={16} className="bg-muted/30" data-testid="text-latest-workbook" />
                    </div>
                  )}
                  <div className="space-y-2 min-w-0">
                    <Label htmlFor="admin-workbook">{comparison ? "Your reconciled draft" : `Learner workbook · ${editing.title}`}</Label>
                    <Textarea
                      id="admin-workbook"
                      value={workbook}
                      onChange={(event) => setWorkbook(event.target.value)}
                      rows={16}
                      disabled={updateLesson.isPending || reloading}
                      data-testid="input-admin-workbook"
                    />
                  </div>
                </div>
                {comparison && workbook !== comparison.draftAtConflict && (
                  <Button type="button" variant="ghost" onClick={() => setWorkbook(comparison.draftAtConflict)} disabled={updateLesson.isPending || reloading} data-testid="button-restore-workbook-draft">
                    Restore my original draft
                  </Button>
                )}
                <p className="text-xs text-muted-foreground">A blank workbook removes the workbook step for this lesson.</p>
                {conflicted && (
                  <div role="alert" className="space-y-2 rounded-md border border-destructive p-3 text-sm">
                    <p>Someone else changed this workbook since you opened it. Your draft is still here, but it has not been saved.</p>
                    <div className="flex flex-wrap gap-2">
                      {!comparison && (
                        <Button type="button" variant="outline" onClick={compareLatest} disabled={reloading} data-testid="button-compare-workbook">
                          {reloading ? "Loading…" : "Compare with latest"}
                        </Button>
                      )}
                      <Button type="button" variant="outline" onClick={reloadLatest} disabled={reloading} data-testid="button-reload-workbook">
                        {reloading ? "Reloading…" : "Replace draft with latest"}
                      </Button>
                    </div>
                  </div>
                )}
                <Button onClick={save} disabled={updateLesson.isPending || reloading || conflicted || workbook === (editing.original ?? "")} data-testid="button-save-workbook">
                  {updateLesson.isPending ? "Saving…" : "Save workbook"}
                </Button>
              </div>
            ) : <p className="text-sm text-muted-foreground">Select a lesson to edit its workbook.</p>}
          </div>
        ) : <p className="text-sm text-muted-foreground">This course has no lessons yet.</p>}
        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={updateLesson.isPending || reloading}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
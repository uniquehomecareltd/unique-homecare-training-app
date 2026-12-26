import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListTrainingTopics,
  getListTrainingTopicsQueryKey,
  useListCourses,
  useGetCourse,
  getGetCourseQueryKey,
  useListLessons,
  getListLessonsQueryKey,
  useSaveTopicMapping,
  useRemoveTopicMapping,
} from "@workspace/api-client-react";
import type { TrainingTopic, TopicCourseMapping } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, ExternalLink, Plus, RefreshCw, Search, Trash2, ClipboardCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CoverageBadge, DeliveryBadge, ReviewBadge, COVERAGE_COPY } from "@/components/topic-badges";
import { fmtDate } from "@/lib/training-requirements";

function errStatus(e: unknown): number | undefined {
  return typeof e === "object" && e !== null && "status" in e ? Number((e as { status: unknown }).status) : undefined;
}

function useInvalidateTraining() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: getListTrainingTopicsQueryKey() });
    qc.invalidateQueries({ queryKey: ["/api/courses"] });
    qc.invalidateQueries({ predicate: q => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).includes("/progress") });
    qc.invalidateQueries({ predicate: q => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith("/api/courses/") });
  };
}

function MappingEditor({ topic, courseId, mapping, onClose }: { topic: TrainingTopic; courseId: number; mapping?: TopicCourseMapping; onClose: () => void }) {
  const { toast } = useToast();
  const invalidate = useInvalidateTraining();
  const courseQ = useGetCourse(courseId, { query: { enabled: !!courseId, queryKey: getGetCourseQueryKey(courseId) } });
  const lessonsQ = useListLessons(courseId, { query: { enabled: !!courseId, queryKey: getListLessonsQueryKey(courseId) } });
  const save = useSaveTopicMapping();
  const [coverage, setCoverage] = useState<"substantive" | "partial">(mapping?.coverage ?? "partial");
  const [evidence, setEvidence] = useState(mapping?.evidence ?? "");
  const [attest, setAttest] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [openLesson, setOpenLesson] = useState<number | null>(null);

  const course = courseQ.data;
  const hash = course?.contentHash ?? mapping?.contentHash ?? "";
  const evidenceOk = evidence.trim().length >= 20;
  const lessons = [...(lessonsQ.data ?? [])].sort((a, b) => a.orderIndex - b.orderIndex);

  async function reload() {
    setStale(false); setError(null); setAttest(false);
    await Promise.all([courseQ.refetch(), lessonsQ.refetch()]);
    invalidate();
  }

  async function submit(approve: boolean) {
    setError(null);
    if (!evidenceOk) { setError("Describe the specific lessons and outcomes you reviewed (at least 20 characters)."); return; }
    if (approve && !attest) { setError("Tick the attestation before approving."); return; }
    if (!hash) { setError("Course content has not loaded yet."); return; }
    try {
      await save.mutateAsync({ topicId: topic.id, courseId, data: { coverage, evidence: evidence.trim(), approve, expectedContentHash: hash } });
      invalidate();
      toast({ title: approve ? "Mapping approved" : "Mapping saved as pending review" });
      onClose();
    } catch (e) {
      if (errStatus(e) === 409) {
        setStale(true);
        setAttest(false);
        setError("This course changed after you opened it. Nothing was saved. Reload the content, review it again, then decide.");
      } else {
        const msg = e instanceof Error ? e.message : "Could not save this mapping.";
        setError(approve && /thin|content|question|character/i.test(msg) ? `${msg} Approval needs enough real content (guide text or questions); save as pending until the course is expanded.` : msg);
      }
    }
  }

  return (
    <Dialog open onOpenChange={o => { if (!o && !save.isPending) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">{mapping ? "Review mapping" : "Map course to topic"}</DialogTitle>
          <DialogDescription>{topic.name}</DialogDescription>
        </DialogHeader>

        {courseQ.isLoading || lessonsQ.isLoading ? (
          <div className="space-y-2"><Skeleton className="h-16 w-full" /><Skeleton className="h-24 w-full" /></div>
        ) : !course ? (
          <p className="text-sm text-destructive">Could not load this course.</p>
        ) : (
          <div className="space-y-5">
            <div className="rounded-xl border border-border p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium text-foreground">{course.title}</p>
                <Badge variant="outline" className="capitalize">{course.status}</Badge>
                <DeliveryBadge mode={course.deliveryMode} />
                {course.requiresCompetency && <Badge variant="outline" className="border-amber-300 text-amber-800">Practical sign-off</Badge>}
              </div>
              {course.status === "draft" && (
                <p className="text-xs text-muted-foreground">Draft. After approving, publish it from <Link href="/admin/courses" className="text-primary underline">Admin Setup</Link>. Publishing is blocked until the current content is approved.</p>
              )}
              <p className="text-xs text-muted-foreground">Topic outcomes to check against:</p>
              <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-0.5">{topic.outcomes.map((o, i) => <li key={i}>{o}</li>)}</ul>
            </div>

            <div>
              <p className="text-sm font-medium mb-2">Course content ({lessons.length} lessons)</p>
              {lessons.length === 0 ? (
                <p className="text-sm text-muted-foreground">This course has no lessons.</p>
              ) : (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {lessons.map(l => (
                    <li key={l.id} className="p-3">
                      <button type="button" className="w-full text-left flex items-center justify-between gap-2" onClick={() => setOpenLesson(openLesson === l.id ? null : l.id)} data-testid={`button-inspect-lesson-${l.id}`}>
                        <span className="text-sm font-medium">{l.orderIndex}. {l.title}</span>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {l.lessonQuestions?.length ?? 0} questions{l.workbook ? " · workbook" : ""}
                        </span>
                      </button>
                      {openLesson === l.id && (
                        <div className="mt-2 max-h-64 overflow-y-auto rounded-lg bg-muted/50 p-3 text-xs whitespace-pre-wrap text-foreground/90">
                          {l.content || "No written content."}
                          {l.lessonQuestions && l.lessonQuestions.length > 0 && (
                            <div className="mt-3 border-t border-border pt-2">
                              <p className="font-semibold">Knowledge check</p>
                              <ol className="list-decimal pl-4">{l.lessonQuestions.map((q, i) => <li key={i}>{q.question}</li>)}</ol>
                            </div>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2">
              <Label>Coverage</Label>
              <Select value={coverage} onValueChange={v => setCoverage(v as "substantive" | "partial")}>
                <SelectTrigger data-testid="select-coverage"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="partial">Partial: covers some outcomes</SelectItem>
                  <SelectItem value="substantive">Substantive: covers the topic outcomes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mapping-evidence">Review evidence</Label>
              <Textarea id="mapping-evidence" rows={4} maxLength={4000} value={evidence} onChange={e => setEvidence(e.target.value)} placeholder="Which lessons and questions cover which outcomes, and anything missing" data-testid="input-mapping-evidence" />
              <p className={`text-xs ${evidenceOk ? "text-muted-foreground" : "text-amber-700"}`}>{evidence.trim().length}/20 minimum. Name specific lessons and outcomes.</p>
            </div>
            <label className="flex items-start gap-3 rounded-xl border border-border p-3 cursor-pointer">
              <Checkbox checked={attest} onCheckedChange={v => setAttest(v === true)} disabled={stale} data-testid="checkbox-attest" className="mt-0.5" />
              <span className="text-sm">I have read the exact lesson content and questions shown above and confirm they support the coverage I selected.</span>
            </label>
            {error && (
              <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive space-y-2">
                <p>{error}</p>
                {stale && <Button size="sm" variant="outline" onClick={reload} data-testid="button-reload-content"><RefreshCw size={14} className="mr-1.5" /> Reload content</Button>}
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2 flex-col sm:flex-row">
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>Cancel</Button>
          <Button variant="secondary" onClick={() => submit(false)} disabled={save.isPending || stale || !course} data-testid="button-save-pending">Save as pending</Button>
          <Button onClick={() => submit(true)} disabled={save.isPending || stale || !attest || !evidenceOk || !course} data-testid="button-approve-mapping">
            <ClipboardCheck size={15} className="mr-1.5" /> {save.isPending ? "Saving..." : "Approve review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TopicPanel({ topic, onEdit }: { topic: TrainingTopic; onEdit: (courseId: number, mapping?: TopicCourseMapping) => void }) {
  const { toast } = useToast();
  const invalidate = useInvalidateTraining();
  const { data: courses } = useListCourses();
  const remove = useRemoveTopicMapping();
  const [adding, setAdding] = useState("");
  const mappedIds = new Set(topic.mappings.map(m => m.courseId));
  const candidates = (courses ?? []).filter(c => c.clientId == null && !mappedIds.has(c.id) && c.status !== "archived");

  async function doRemove(m: TopicCourseMapping) {
    if (!confirm(`Remove "${m.title}" from this topic? The course and learner progress are kept.`)) return;
    try {
      await remove.mutateAsync({ topicId: topic.id, courseId: m.courseId });
      invalidate();
      toast({ title: "Mapping removed" });
    } catch (e) {
      toast({ title: "Could not remove mapping", description: e instanceof Error ? e.message : undefined, variant: "destructive" });
    }
  }

  return (
    <div className="space-y-4 border-t border-border pt-4">
      <div className="grid gap-3 sm:grid-cols-2 text-sm">
        <p><span className="font-medium">Requirement: </span><span className="text-muted-foreground">{topic.requirement}</span></p>
        <p><span className="font-medium">Renewal: </span><span className="text-muted-foreground">{topic.renewalGuidance}</span></p>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {topic.sources.map(s => (
          <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1">{s.label} <ExternalLink size={10} /></a>
        ))}
      </div>

      {topic.mappings.length === 0 ? (
        <p className="text-sm text-muted-foreground italic">No courses mapped.</p>
      ) : (
        <ul className="space-y-2">
          {topic.mappings.map(m => (
            <li key={m.courseId} className="rounded-xl border border-border p-3 flex flex-col md:flex-row md:items-center justify-between gap-3" data-testid={`row-mapping-${topic.id}-${m.courseId}`}>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-sm">{m.title}</span>
                  <Badge variant="outline" className="capitalize text-xs">{m.status}</Badge>
                  <DeliveryBadge mode={m.deliveryMode} />
                  <ReviewBadge status={m.reviewStatus} />
                  <Badge variant="outline" className="text-xs">{m.coverage}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {m.lessonCount} lessons · {m.questionCount} questions · {m.guideCharacters.toLocaleString()} characters of guide
                  {m.reviewedAt && <> · reviewed {fmtDate(m.reviewedAt)}</>}
                </p>
                {m.evidence && <p className="text-xs text-foreground/80 line-clamp-2">{m.evidence}</p>}
              </div>
              <div className="flex gap-2 shrink-0">
                <Button size="sm" variant="outline" asChild><Link href={`/courses/${m.courseId}`}>Open</Link></Button>
                <Button size="sm" onClick={() => onEdit(m.courseId, m)} data-testid={`button-review-mapping-${m.courseId}`}>Review</Button>
                <Button size="icon" variant="ghost" onClick={() => doRemove(m)} disabled={remove.isPending} aria-label="Remove mapping" data-testid={`button-remove-mapping-${m.courseId}`}>
                  <Trash2 size={15} className="text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <Select value={adding} onValueChange={setAdding}>
          <SelectTrigger className="sm:max-w-sm" data-testid="select-add-course"><SelectValue placeholder="Choose a course to map" /></SelectTrigger>
          <SelectContent>
            {candidates.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.title} ({c.status})</SelectItem>)}
          </SelectContent>
        </Select>
        <Button variant="outline" disabled={!adding} onClick={() => { onEdit(Number(adding)); setAdding(""); }} data-testid="button-add-mapping">
          <Plus size={15} className="mr-1.5" /> Inspect and map
        </Button>
      </div>
    </div>
  );
}

export default function TrainingCoverage() {
  const topicsQ = useListTrainingTopics();
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const focusCourseId = Number(new URLSearchParams(window.location.search).get("courseId")) || null;
  const { data: allCourses } = useListCourses();
  const focusCourse = focusCourseId ? allCourses?.find(c => c.id === focusCourseId) : undefined;
  const [onlyFocus, setOnlyFocus] = useState(true);
  const [editing, setEditing] = useState<{ topicId: string; courseId: number; mapping?: TopicCourseMapping } | null>(null);

  const topics = topicsQ.data ?? [];
  const categories = useMemo(() => Array.from(new Set(topics.map(t => t.category))), [topics]);
  const q = search.trim().toLowerCase();
  const visible = topics.filter(t => (category === "all" || t.category === category) && (status === "all" || t.coverageStatus === status) && (!q || t.name.toLowerCase().includes(q)) && (!focusCourseId || !onlyFocus || t.mappings.some(m => m.courseId === focusCourseId)));
  const counts = Object.keys(COVERAGE_COPY).map(k => [k, topics.filter(t => t.coverageStatus === k).length] as const);
  const editingTopic = editing ? topics.find(t => t.id === editing.topicId) : undefined;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Link href="/admin/courses" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary"><ArrowLeft size={16} className="mr-1" /> Admin Setup</Link>
      <div>
        <h1 className="text-3xl font-serif text-foreground mb-2">Training coverage</h1>
        <p className="text-muted-foreground max-w-3xl">Map courses to the {topics.length || 47} curriculum topics and record what you actually reviewed. Framework sources are references, not accreditation.</p>
      </div>

      {focusCourseId && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2" data-testid="notice-focus-course">
          <span>Opened from course: <span className="font-semibold">{focusCourse?.title ?? `#${focusCourseId}`}</span>{onlyFocus ? " · showing its mapped topics only. To add a topic, show all and use Inspect and map." : ""}</span>
          <Button size="sm" variant="outline" onClick={() => setOnlyFocus(o => !o)}>{onlyFocus ? "Show all topics" : "Only this course"}</Button>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Approval requires substantial content (at least 1000 characters of guide or 3 questions) unless it is an official external route. Mapped drafts publish only when every mapping is reviewed and substantive; partial mappings never count as full coverage.</p>

      <div className="flex flex-wrap gap-2">
        {counts.map(([k, n]) => (
          <button key={k} type="button" onClick={() => setStatus(status === k ? "all" : k)} className={`rounded-full ${status === k ? "ring-2 ring-primary" : ""}`} data-testid={`filter-status-${k}`}>
            <span className="inline-flex items-center gap-1"><CoverageBadge status={k} /><span className="text-xs text-muted-foreground">{n}</span></span>
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search topics" className="pl-9" data-testid="input-search-coverage" />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="sm:w-64" data-testid="select-category"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {topicsQ.isLoading ? (
        <div className="space-y-2">{[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>
      ) : topicsQ.isError ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5">
          <p className="font-medium">Could not load topics.</p>
          <Button size="sm" variant="outline" className="mt-3" onClick={() => topicsQ.refetch()}>Try again</Button>
        </div>
      ) : visible.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">No topics match these filters.</p>
      ) : (
        <div className="space-y-2">
          {visible.map(t => (
            <Card key={t.id} className="border border-border shadow-none" data-testid={`card-coverage-${t.id}`}>
              <CardContent className="p-4">
                <button type="button" className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2" onClick={() => setExpanded(expanded === t.id ? null : t.id)} aria-expanded={expanded === t.id}>
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.category} · {t.audience === "managers" ? "Managers" : "All staff"} · {t.mappings.length} mapped</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0"><DeliveryBadge mode={t.delivery} /><CoverageBadge status={t.coverageStatus} /></div>
                </button>
                {expanded === t.id && <div className="mt-4"><TopicPanel topic={t} onEdit={(courseId, mapping) => setEditing({ topicId: t.id, courseId, mapping })} /></div>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {editing && editingTopic && (
        <MappingEditor key={`${editing.topicId}-${editing.courseId}`} topic={editingTopic} courseId={editing.courseId} mapping={editing.mapping} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

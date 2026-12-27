import React, { useEffect, useRef, useState } from "react";
import { useListUsers, useListCourses, useListAllProgress, useListAllClientAssignments, useRecordExternalCompletion, useRecordCompetency, getListAllProgressQueryKey, getGetUserProgressQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Search, CheckCircle2, Clock, AlertTriangle, XCircle, MinusCircle, ShieldAlert, Download, FileText } from "lucide-react";
import { requirementOf } from "@/lib/training-requirements";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { BulkCompletionDialog } from "@/components/bulk-completion-dialog";
import { BulkCompetencyDialog } from "@/components/bulk-competency-dialog";
import { generateTrainingMatrixPdf, type MatrixExportPayload } from "@/lib/matrix-pdf-export";
import { BulkCompletionHistoryDialog } from "@/components/bulk-completion-history-dialog";

type CellStatus = "completed" | "retake-required" | "evidence-pending" | "due-soon" | "overdue" | "in-progress" | "not-started" | "unassigned";

type CompetencyHistoryEntry = {
  id: number;
  action: "assessment" | "reassessment" | "revocation";
  assessedAt?: string | null;
  reviewDate?: string | null;
  evidence?: string | null;
  withdrawalReason?: string | null;
  recordedByName?: string | null;
  recordedAt?: string | null;
};

interface CellInfo {
  status: CellStatus;
  reminderKind?: "practical_review" | "official_renewal";
  renewalDate?: string | null;
  dueDate?: string | null;
  completedAt?: string | null;
  progressPercent?: number;
  quizScore?: number | null;
  completionSource?: string | null;
  externalEvidence?: string | null;
  verified?: boolean;
  competencyConfirmedAt?: string | null;
  competencyExpiresAt?: string | null;
  competencyEvidence?: string | null;
  retakeRequired?: boolean;
  retakeReason?: string | null;
  retakeFlaggedAt?: string | null;
  retakeClearedAt?: string | null;
  originalCompletedAt?: string | null;
  originalQuizScore?: number | null;
}

function getStatus(progress: any | undefined, courseDueDate?: string | null): CellInfo {
  if (!progress) return { status: "unassigned" };
  if (progress.status === "not_started") return { status: "not-started", progressPercent: 0, dueDate: courseDueDate };
  if (progress.status === "in_progress") return { status: "in-progress", progressPercent: progress.progressPercent, dueDate: courseDueDate };

  if (progress.status === "completed") {
    const renewal = progress.renewalDate ? new Date(progress.renewalDate) : null;
    const now = new Date();
    const req = requirementOf(progress);
    const external = {
      completionSource: progress.completionSource,
      externalEvidence: progress.externalEvidence,
      verified: req === "verified",
      competencyConfirmedAt: progress.competencyConfirmedAt,
      competencyExpiresAt: progress.competencyExpiresAt,
      competencyEvidence: progress.competencyEvidence,
      retakeRequired: Boolean(progress.retakeRequired),
      retakeReason: progress.retakeReason ?? null,
      retakeFlaggedAt: progress.retakeFlaggedAt ?? null,
      retakeClearedAt: progress.retakeClearedAt ?? null,
      originalCompletedAt: progress.originalCompletedAt ?? null,
      originalQuizScore: progress.originalQuizScore ?? null,
    };
    if (progress.retakeRequired) {
      return {
        status: "retake-required",
        completedAt: progress.completedAt,
        quizScore: progress.quizScore,
        renewalDate: progress.renewalDate,
        ...external,
      };
    }
    const compExpiry = progress.competencyExpiresAt ? new Date(progress.competencyExpiresAt) : null;
    const dueDates = [
      ...(progress.competencyConfirmedAt && compExpiry
        ? [{ date: compExpiry, kind: "practical_review" as const }]
        : []),
      ...(renewal
        ? [{ date: renewal, kind: "official_renewal" as const }]
        : []),
    ].sort((a, b) => a.date.getTime() - b.date.getTime());
    const nextDue = dueDates[0];
    if (nextDue && nextDue.date.getTime() <= now.getTime()) {
      return {
        status: "overdue",
        reminderKind: nextDue.kind,
        completedAt: progress.completedAt,
        quizScore: progress.quizScore,
        renewalDate: progress.renewalDate,
        ...external,
      };
    }
    if (req === "evidence_required") {
      return { status: "evidence-pending", completedAt: progress.completedAt, quizScore: progress.quizScore, renewalDate: progress.renewalDate, ...external };
    }
    if (nextDue && nextDue.date.getTime() <= now.getTime() + 30 * 24 * 60 * 60 * 1000) {
      return {
        status: "due-soon",
        reminderKind: nextDue.kind,
        completedAt: progress.completedAt,
        quizScore: progress.quizScore,
        renewalDate: progress.renewalDate,
        ...external,
      };
    }
    return { status: "completed", renewalDate: progress.renewalDate, completedAt: progress.completedAt, quizScore: progress.quizScore, ...external };
  }
  return { status: "unassigned" };
}

const STATUS_CONFIG: Record<CellStatus, { label: string; bg: string; text: string; icon: React.ElementType; badge: string }> = {
  completed:    { label: "Completed",    bg: "bg-emerald-50",  text: "text-emerald-700", icon: CheckCircle2,  badge: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  "retake-required": { label: "Retake required (quiz corrected)", bg: "bg-orange-50 border border-orange-400", text: "text-orange-800", icon: AlertTriangle, badge: "bg-orange-100 text-orange-900 border-orange-300" },
  "evidence-pending": { label: "Knowledge only, evidence pending", bg: "bg-amber-50 border border-dashed border-amber-400", text: "text-amber-800", icon: ShieldAlert, badge: "bg-amber-50 text-amber-900 border-amber-300 border-dashed" },
  "due-soon":   { label: "Due Soon",     bg: "bg-amber-50",    text: "text-amber-700",   icon: AlertTriangle, badge: "bg-amber-100 text-amber-800 border-amber-200" },
  overdue:      { label: "Overdue",      bg: "bg-red-50",      text: "text-red-700",     icon: XCircle,       badge: "bg-red-100 text-red-800 border-red-200" },
  "in-progress":{ label: "In Progress",  bg: "bg-blue-50",     text: "text-blue-700",    icon: Clock,         badge: "bg-blue-100 text-blue-800 border-blue-200" },
  "not-started":{ label: "Not Started",  bg: "bg-muted/40",    text: "text-muted-foreground", icon: MinusCircle, badge: "bg-muted text-muted-foreground border-border" },
  unassigned:   { label: "Not Assigned", bg: "bg-background",  text: "text-muted-foreground/40", icon: MinusCircle, badge: "bg-background text-muted-foreground/40 border-border" },
};

function fmt(d: string | null | undefined) {
  if (!d) return null;
  return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function MatrixCell({ info, onClick, label }: { info: CellInfo; onClick?: () => void; label: string }) {
  const cfg = STATUS_CONFIG[info.status];
  const Icon = cfg.icon;
  const statusDate = info.reminderKind === "practical_review"
    ? info.competencyExpiresAt
    : info.renewalDate;
  const statusDateLabel = info.reminderKind === "practical_review" ? "Review" : "Renewal";

  let tooltip = cfg.label;
  if (info.completionSource === "external") tooltip += "\nCompleted elsewhere";
  if (info.completedAt) tooltip += `\nCompleted: ${fmt(info.completedAt)}`;
  if (info.renewalDate) tooltip += `\nRenewal: ${fmt(info.renewalDate)}`;
  if (info.dueDate && (info.status === "not-started" || info.status === "in-progress")) tooltip += `\nDue: ${fmt(info.dueDate)}`;
  if (info.quizScore != null && info.completionSource !== "external") tooltip += `\nScore: ${info.quizScore}%`;
  if (info.externalEvidence) tooltip += `\nEvidence: ${info.externalEvidence}`;
  if (info.progressPercent != null && info.status === "in-progress") tooltip += `\n${info.progressPercent}% done`;
  if (info.verified) tooltip += "\nPractical competence verified";
  if (info.competencyConfirmedAt) tooltip += `\nCompetence confirmed: ${fmt(info.competencyConfirmedAt)}`;
  if (info.competencyExpiresAt) tooltip += `\nCompetence review: ${fmt(info.competencyExpiresAt)}`;
  if (info.competencyEvidence) tooltip += `\nAssessment: ${info.competencyEvidence}`;
  if (info.retakeRequired) {
    tooltip += `\nRetake required (quiz corrected)`;
    if (info.retakeFlaggedAt) tooltip += `\nFlagged: ${fmt(info.retakeFlaggedAt)}`;
    if (info.retakeReason) tooltip += `\n${info.retakeReason}`;
  } else if (info.retakeClearedAt) {
    tooltip += `\nRetaken on corrected quiz: ${fmt(info.retakeClearedAt)}`;
    if (info.originalCompletedAt) tooltip += `\nOriginal completion: ${fmt(info.originalCompletedAt)}${info.originalQuizScore != null ? ` (${info.originalQuizScore}%)` : ""}`;
  }
  if (onClick) tooltip += info.status === "evidence-pending" || info.verified ? "\nClick to record or revoke competence" : "\nClick to record or edit external completion";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" disabled={!onClick} onClick={onClick} aria-label={label} className={`flex flex-col items-center justify-center gap-0.5 h-14 w-full rounded-md transition-all ${onClick ? "cursor-pointer hover:ring-2 hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" : "cursor-default"} ${cfg.bg}`}>
          <Icon size={15} className={cfg.text} />
          {info.status === "retake-required" && <span className="text-[9px] font-semibold text-orange-900 leading-tight text-center">Retake required</span>}
          {info.status === "evidence-pending" && <span className="text-[9px] font-semibold text-amber-800 leading-tight text-center">Evidence pending</span>}
          {info.verified && info.status === "completed" && <span className={`text-[9px] font-semibold ${cfg.text}`}>Verified</span>}
          {info.completionSource === "external" && <span className={`text-[9px] font-semibold ${cfg.text}`}>External</span>}
          {info.status === "completed" && info.renewalDate && (
            <span className={`text-[9px] leading-tight font-medium text-center px-1 ${cfg.text}`}>
              {fmt(info.renewalDate)}
            </span>
          )}
          {info.status === "due-soon" && statusDate && (
            <span className="text-[9px] leading-tight font-medium text-center px-1 text-amber-700">
              {statusDateLabel} {fmt(statusDate)}
            </span>
          )}
          {info.status === "overdue" && statusDate && (
            <span className="text-[9px] leading-tight font-medium text-center px-1 text-red-700">
              {statusDateLabel} overdue
            </span>
          )}
          {info.status === "in-progress" && info.progressPercent != null && (
            <span className="text-[9px] leading-tight font-medium text-blue-600">{info.progressPercent}%</span>
          )}
          {(info.status === "not-started") && info.dueDate && (
            <span className="text-[9px] leading-tight font-medium text-center px-1 text-muted-foreground">
              {fmt(info.dueDate)}
            </span>
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="whitespace-pre-line text-xs max-w-48">
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

export default function TrainingMatrix() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const recordExternal = useRecordExternalCompletion();
  const usersQuery = useListUsers();
  const coursesQuery = useListCourses({});
  const progressQuery = useListAllProgress();
  const assignmentsQuery = useListAllClientAssignments();
  const { data: users, isLoading: loadingUsers } = usersQuery;
  const { data: courses, isLoading: loadingCourses } = coursesQuery;
  const { data: allProgress, isLoading: loadingProgress } = progressQuery;
  const { data: allAssignments, isLoading: loadingAssignments } = assignmentsQuery;
  const [search, setSearch] = useState("");
  const [selectedStaffIds, setSelectedStaffIds] = useState<number[]>([]);
  const [bulkUser, setBulkUser] = useState<{ id: number; name: string } | null>(null);
  const [bulkCompetencyOpen, setBulkCompetencyOpen] = useState(false);
  const [bulkHistoryUser, setBulkHistoryUser] = useState<{ id: number; name: string } | null>(null);
  const [pendingPracticalUser, setPendingPracticalUser] = useState<{ id: number; name: string } | null>(null);
  const openedReminderLink = useRef("");
  const reminderQuery = window.location.search;
  const [renewalLinkMessage, setRenewalLinkMessage] = useState("");
  const [selected, setSelected] = useState<{ userId: number; userName: string; courseId: number; courseTitle: string; source?: string | null } | null>(null);
  const [completedOn, setCompletedOn] = useState("");
  const [renewOn, setRenewOn] = useState("");
  const [evidence, setEvidence] = useState("");
  const [formError, setFormError] = useState("");

  function openExternal(user: typeof staff[number], course: typeof activeCourses[number]) {
    const progress = progressMap.get(user.id)?.get(course.id);
    setSelected({ userId: user.id, userName: user.name, courseId: course.id, courseTitle: course.title, source: progress?.completionSource });
    setCompletedOn(progress?.completionSource === "external" ? progress.completedAt?.slice(0, 10) ?? "" : "");
    setRenewOn(progress?.completionSource === "external" ? progress.renewalDate?.slice(0, 10) ?? "" : "");
    setEvidence(progress?.completionSource === "external" ? progress.externalEvidence ?? "" : "");
    setFormError("");
  }

  function submitExternal(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    if (!completedOn || evidence.trim().length < 3 || (renewOn && renewOn <= completedOn) || completedOn > new Date().toISOString().slice(0, 10)) {
      setFormError("Enter the actual completion date, where the evidence can be found, and if there is an expiry, a later date.");
      return;
    }
    recordExternal.mutate({
      data: {
        userId: selected.userId,
        courseId: selected.courseId,
        completedOn,
        renewOn: renewOn || null,
        evidence: evidence.trim(),
      },
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAllProgressQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetUserProgressQueryKey(selected.userId) });
        toast({ title: "External training recorded", description: `${selected.userName}’s completion is now shown in the matrix.` });
        setSelected(null);
      },
      onError: (error) => setFormError(error instanceof Error ? error.message : "Could not save this completion."),
    });
  }

  const recordCompetency = useRecordCompetency();
  const [comp, setComp] = useState<{ userId: number; userName: string; courseId: number; courseTitle: string; hasEvidence: boolean; history: CompetencyHistoryEntry[] } | null>(null);
  const [compDate, setCompDate] = useState("");
  const [compExpiry, setCompExpiry] = useState("");
  const [compEvidence, setCompEvidence] = useState("");
  const [revoking, setRevoking] = useState(false);
  const [withdrawalReason, setWithdrawalReason] = useState("");
  const [compError, setCompError] = useState("");

  function openCompetency(user: { id: number; name: string }, course: { id: number; title: string }) {
    const p = progressMap.get(user.id)?.get(course.id);
    setComp({
      userId: user.id,
      userName: user.name,
      courseId: course.id,
      courseTitle: course.title,
      hasEvidence: Boolean(p?.competencyConfirmedAt),
      history: p?.competencyHistory ?? [],
    });
    setCompDate(p?.competencyConfirmedAt?.slice(0, 10) ?? "");
    setCompExpiry(p?.competencyExpiresAt?.slice(0, 10) ?? "");
    setCompEvidence(p?.competencyEvidence ?? "");
    setRevoking(false);
    setWithdrawalReason("");
    setCompError("");
  }

  async function saveCompetency(revoke: boolean) {
    if (!comp) return;
    const today = new Date().toISOString().slice(0, 10);
    if (!revoke && (!compDate || compDate > today || compEvidence.trim().length < 10 || (compExpiry && compExpiry <= compDate))) {
      setCompError("Enter the date competence was observed (not in the future), at least 10 characters of assessment evidence, and an expiry only if it is later.");
      return;
    }
    if (revoke && withdrawalReason.trim().length < 10) {
      setCompError("Enter at least 10 characters explaining why this competence record is being withdrawn.");
      return;
    }
    setCompError("");
    try {
      await recordCompetency.mutateAsync({ data: revoke
        ? { userId: comp.userId, courseId: comp.courseId, revoke: true, withdrawalReason: withdrawalReason.trim() }
        : { userId: comp.userId, courseId: comp.courseId, revoke: false, confirmedAt: compDate === today ? new Date().toISOString() : `${compDate}T00:00:00.000Z`, expiresAt: compExpiry ? `${compExpiry}T23:59:59.999Z` : null, evidence: compEvidence.trim() } });
      queryClient.invalidateQueries({ queryKey: getListAllProgressQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetUserProgressQueryKey(comp.userId) });
      toast({ title: revoke ? "Competence revoked" : "Competence recorded", description: `${comp.userName} · ${comp.courseTitle}` });
      setComp(null);
    } catch (error) {
      setCompError(error instanceof Error ? error.message : "Could not save competence.");
    }
  }

  const matrixQueries = [usersQuery, coursesQuery, progressQuery, assignmentsQuery];
  const hasMatrixError = matrixQueries.some(query => query.isError);
  const isRefreshingMatrix = matrixQueries.some(query => query.isFetching);
  const isLoading = loadingUsers || loadingCourses || loadingProgress || loadingAssignments;
  const retryMatrixData = () => {
    void Promise.all(matrixQueries.map(query => query.refetch()));
  };

  const allStaff = (users ?? [])
    .filter(u => u.role === "trainee" || u.role === "admin")
    .sort((a, b) => a.name.localeCompare(b.name));
  const staff = allStaff.filter(u => !search || u.name.toLowerCase().includes(search.toLowerCase()));
  const selectedVisibleCount = staff.filter(user => selectedStaffIds.includes(user.id)).length;
  const allVisibleSelected = staff.length > 0 && selectedVisibleCount === staff.length;
  const auditExportHref = selectedStaffIds.length
    ? `/api/bulk-completions/export?${selectedStaffIds.map(id => `userIds=${encodeURIComponent(String(id))}`).join("&")}`
    : undefined;

  const [exportingPdf, setExportingPdf] = useState(false);

  const handleExportCsv = () => {
    window.location.href = "/api/governance/training-matrix/export.csv";
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const res = await fetch("/api/governance/training-matrix/export-data", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load matrix export data");
      const payload = await res.json() as MatrixExportPayload;
      generateTrainingMatrixPdf(payload);
    } catch {
      toast({ title: "Could not export Training Matrix PDF", variant: "destructive" });
    } finally {
      setExportingPdf(false);
    }
  };

  const activeCourses = (courses ?? []).filter(c => c.status === "published");

  // Build a lookup: progressMap[userId][courseId] = progress record
  const progressMap = new Map<number, Map<number, any>>();
  (allProgress ?? []).forEach(p => {
    if (!progressMap.has(p.userId)) progressMap.set(p.userId, new Map());
    progressMap.get(p.userId)!.set(p.courseId, p);
  });

  // Build a lookup: clientAssignmentMap[clientId] = Set<userId>
  const clientAssignmentMap = new Map<number, Set<number>>();
  (allAssignments ?? []).forEach(a => {
    if (!clientAssignmentMap.has(a.clientId)) clientAssignmentMap.set(a.clientId, new Set());
    clientAssignmentMap.get(a.clientId)!.add(a.userId);
  });

  function bulkEligibleCourses(user: { id: number; role?: string; managesCarers?: boolean }) {
    return activeCourses.filter(course =>
      course.deliveryMode !== "external"
      && (course.audience !== "managers" || user.role === "admin" || user.managesCarers)
      && (course.clientId == null || clientAssignmentMap.get(course.clientId)?.has(user.id)))
      .map(course => ({
        id: course.id,
        title: course.title,
        alreadyCompleted: progressMap.get(user.id)?.get(course.id)?.status === "completed",
      }));
  }

  const bulkCompetencyCourses = activeCourses.filter(course =>
    course.deliveryMode !== "external" && (course.requiresCompetency || course.deliveryMode === "blended"),
  ).map(course => ({
    id: course.id,
    title: course.title,
    candidates: allStaff.filter(user => {
      const progress = progressMap.get(user.id)?.get(course.id);
      return progress?.status === "completed" &&
        (course.audience !== "managers" || user.role === "admin" || user.managesCarers) &&
        (course.clientId == null || clientAssignmentMap.get(course.clientId)?.has(user.id));
    }).map(user => {
      const progress = progressMap.get(user.id)!.get(course.id);
      const hasActiveAssessment = !!progress.competencyConfirmedAt &&
        (!progress.competencyExpiresAt || new Date(progress.competencyExpiresAt) > new Date());
      return { id: user.id, name: user.name, alreadyAssessed: hasActiveAssessment };
    }),
  })).filter(course => course.candidates.length > 0);

  function pendingPracticalCourses(user: { id: number; role?: string; managesCarers?: boolean }) {
    const now = new Date();
    return activeCourses.filter(course => {
      if (course.deliveryMode === "external" || (!course.requiresCompetency && course.deliveryMode !== "blended")) return false;
      if (course.audience === "managers" && user.role !== "admin" && !user.managesCarers) return false;
      if (course.clientId != null && !clientAssignmentMap.get(course.clientId)?.has(user.id)) return false;
      const progress = progressMap.get(user.id)?.get(course.id);
      if (!progress || progress.status !== "completed") return false;
      return !progress.competencyConfirmedAt || (!!progress.competencyExpiresAt && new Date(progress.competencyExpiresAt) <= now);
    });
  }

  function getCellInfo(userId: number, course: typeof activeCourses[number]): CellInfo {
    if (course.clientId !== null && course.clientId !== undefined) {
      const assigned = clientAssignmentMap.get(course.clientId)?.has(userId) ?? false;
      if (!assigned) return { status: "unassigned" };
    }
    return getStatus(progressMap.get(userId)?.get(course.id), course.dueDate ?? null);
  }

  useEffect(() => {
    if (hasMatrixError || isLoading || !users || !courses || !allProgress || !allAssignments || !reminderQuery) return;
    if (openedReminderLink.current === reminderQuery) return;

    const params = new URLSearchParams(reminderQuery);
    const rawUserId = params.get("userId");
    const rawCourseId = params.get("courseId");
    const evidence = params.get("evidence");
    const validId = (value: string | null) => {
      if (!value || !/^[1-9]\d*$/.test(value)) return null;
      const id = Number(value);
      return Number.isSafeInteger(id) ? id : null;
    };
    const userId = validId(rawUserId);
    const courseId = validId(rawCourseId);
    const rejectLink = (message: string) => {
      openedReminderLink.current = reminderQuery;
      setRenewalLinkMessage(message);
    };
    setRenewalLinkMessage("");
    if (userId === null || courseId === null || (evidence !== "competency" && evidence !== "external")) {
      rejectLink("This renewal link is incomplete or invalid. Open the Training Matrix to review current training records.");
      return;
    }

    const user = users.find((candidate) => candidate.id === userId);
    const course = courses.find((candidate) => candidate.id === courseId);
    if (!user || (user.role !== "trainee" && user.role !== "admin")) {
      rejectLink("The staff member for this renewal link is no longer available.");
      return;
    }
    if (!course || course.status !== "published") {
      rejectLink("The course for this renewal link is no longer available.");
      return;
    }

    const progress = allProgress.find(
      (candidate) => candidate.userId === userId && candidate.courseId === courseId,
    );
    if (!progress || progress.status !== "completed") {
      rejectLink("The completion for this renewal link is no longer available.");
      return;
    }
    if (
      course.clientId != null
      && !allAssignments.some(
        (assignment) => assignment.clientId === course.clientId && assignment.userId === userId,
      )
    ) {
      rejectLink("This course is no longer assigned to the staff member for this renewal link.");
      return;
    }

    const isCompetencyLink = evidence === "competency"
      && (course.requiresCompetency || course.deliveryMode === "blended");
    const isExternalLink = evidence === "external" && progress.completionSource === "external";
    if (!isCompetencyLink && !isExternalLink) {
      rejectLink("The completion details for this renewal link are no longer available.");
      return;
    }
    openedReminderLink.current = reminderQuery;
    if (isCompetencyLink) {
      openCompetency(user, course);
    } else if (isExternalLink) {
      openExternal(user, course);
    }
  }, [allAssignments, allProgress, courses, hasMatrixError, isLoading, reminderQuery, users]);

  // Summary counts for the legend
  const counts = { completed: 0, "retake-required": 0, "evidence-pending": 0, "due-soon": 0, overdue: 0, "in-progress": 0, "not-started": 0, unassigned: 0 };
  staff.forEach(u => {
    activeCourses.forEach(c => {
      const info = getCellInfo(u.id, c);
      counts[info.status]++;
    });
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-foreground mb-2">Training Matrix</h1>
          <p className="text-muted-foreground">Green means ready: knowledge complete and any required practical or official evidence recorded. Amber dashed cells are knowledge only and still need assessed competence.</p>
        </div>
      </div>

      {renewalLinkMessage && (
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-semibold">Renewal link unavailable</p>
          <p className="mt-1">{renewalLinkMessage}</p>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-2">
        {(Object.entries(STATUS_CONFIG) as [CellStatus, typeof STATUS_CONFIG[CellStatus]][])
          .filter(([k]) => k !== "unassigned")
          .map(([key, cfg]) => {
            const Icon = cfg.icon;
            return (
              <span key={key} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${cfg.badge}`}>
                <Icon size={12} />
                {cfg.label}
                {counts[key] > 0 && <span className="opacity-70">({counts[key]})</span>}
              </span>
            );
          })}
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border bg-background text-muted-foreground/50 border-border">
          <MinusCircle size={12} />
          Not Assigned
          {counts.unassigned > 0 && <span className="opacity-70">({counts.unassigned})</span>}
        </span>
      </div>

      {/* Search and multi-staff prior-completion audit */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        {(allStaff.length > 5 || search) && (
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
            <Input
              placeholder="Filter by name…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={hasMatrixError || isLoading}
            onClick={handleExportCsv}
            data-testid="button-export-matrix-csv"
          >
            <Download size={14} className="mr-1.5" />
            Export CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={hasMatrixError || isLoading || exportingPdf}
            onClick={handleExportPdf}
            data-testid="button-export-matrix-pdf"
          >
            <FileText size={14} className="mr-1.5" />
            {exportingPdf ? "Building PDF…" : "Export PDF"}
          </Button>
          {bulkCompetencyCourses.length > 0 && (
            <Button type="button" variant="outline" size="sm" disabled={hasMatrixError || isLoading}
              onClick={() => setBulkCompetencyOpen(true)} data-testid="button-open-bulk-competency">
              Bulk practical sign-off
            </Button>
          )}
        </div>
        {selectedStaffIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" data-testid="selected-staff-audit-actions">
            <span className="text-sm text-muted-foreground" role="status">
              {selectedStaffIds.length} staff member{selectedStaffIds.length === 1 ? "" : "s"} selected
            </span>
            {auditExportHref && (
              <Button asChild variant="outline" size="sm">
                <a href={auditExportHref} download="prior-completion-audit.csv" data-testid="download-selected-audit">
                  Download audit CSV
                </a>
              </Button>
            )}
            <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedStaffIds([])}>
              Clear selection
            </Button>
          </div>
        )}
      </div>
      {selectedStaffIds.length >= 500 && (
        <p className="text-xs text-muted-foreground">The audit export supports up to 500 staff members at a time.</p>
      )}

      {hasMatrixError ? (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Training matrix data could not be loaded</p>
            <p className="mt-1">This may be temporary. No staff, courses, completions, or assignments have been marked as removed.</p>
          </div>
          <Button type="button" variant="outline" onClick={retryMatrixData} disabled={isRefreshingMatrix}>
            {isRefreshingMatrix ? "Retrying…" : "Retry"}
          </Button>
        </div>
      ) : isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
        </div>
      ) : staff.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <p className="text-lg font-medium mb-1">No staff members yet</p>
          <p className="text-sm">Add your team members under My Team to see the matrix.</p>
        </div>
      ) : activeCourses.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <p className="text-lg font-medium mb-1">No published courses yet</p>
          <p className="text-sm">Publish courses in Admin Setup to populate the matrix.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border shadow-sm">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-muted/50 border-b border-border">
                <th className="sticky left-0 z-10 bg-muted/50 text-left px-4 py-3 text-sm font-semibold text-foreground min-w-[220px] border-r border-border">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      aria-label="Select all visible staff"
                      aria-checked={selectedVisibleCount > 0 && !allVisibleSelected ? "mixed" : allVisibleSelected}
                      checked={allVisibleSelected}
                      onChange={event => setSelectedStaffIds(current => {
                        const visibleIds = staff.map(user => user.id);
                        if (!event.target.checked) {
                          const visible = new Set(visibleIds);
                          return current.filter(id => !visible.has(id));
                        }
                        return [...new Set([...current, ...visibleIds])].slice(0, 500);
                      })}
                    />
                    <span>Team Member</span>
                  </div>
                </th>
                {activeCourses.map(c => (
                  <th key={c.id} className="px-2 py-3 text-center min-w-[110px] max-w-[130px]">
                    <div className="text-[11px] font-semibold text-foreground leading-tight line-clamp-3 text-center px-1">
                      {c.title}
                    </div>
                    {c.durationMinutes && (
                      <div className="text-[9px] text-muted-foreground mt-0.5">{c.durationMinutes} min</div>
                    )}
                  </th>
                ))}
                <th className="px-3 py-3 text-center min-w-[90px] border-l border-border">
                  <span className="text-[11px] font-semibold text-foreground">Summary</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {staff.map((user, rowIdx) => {
                const cellInfos = activeCourses.map(c => getCellInfo(user.id, c));
                const assignedCourses = activeCourses.filter(c =>
                  c.clientId === null || c.clientId === undefined || (clientAssignmentMap.get(c.clientId)?.has(user.id) ?? false)
                );
                const completedCount = cellInfos.filter(i => i.status === "completed").length;
                const overdueCount = cellInfos.filter(i => i.status === "overdue").length;
                const dueSoonCount = cellInfos.filter(i => i.status === "due-soon").length;

                return (
                  <tr
                    key={user.id}
                    className={`border-b border-border transition-colors hover:bg-muted/20 ${rowIdx % 2 === 0 ? "" : "bg-muted/5"}`}
                  >
                    {/* Name column */}
                    <td className="sticky left-0 z-10 bg-card px-4 py-2 border-r border-border">
                      <div className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          aria-label={`Select ${user.name} for prior-completion audit`}
                          data-testid={`select-audit-staff-${user.id}`}
                          checked={selectedStaffIds.includes(user.id)}
                          disabled={!selectedStaffIds.includes(user.id) && selectedStaffIds.length >= 500}
                          onChange={event => setSelectedStaffIds(current => event.target.checked
                            ? current.length >= 500 ? current : [...current, user.id]
                            : current.filter(id => id !== user.id))}
                          className="mt-1"
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-sm text-foreground truncate">{user.name}</div>
                          <div className="text-[11px] text-muted-foreground truncate">{user.jobTitle || (user.role === "admin" ? "Hub Team Manager" : "Care Professional")}</div>
                        </div>
                      </div>
                      {(() => {
                        const pendingPractical = pendingPracticalCourses(user);
                        return pendingPractical.length > 0 ? (
                          <Button type="button" variant="link" size="sm" className="block h-auto px-0 py-1 text-xs font-semibold text-amber-800"
                            disabled={hasMatrixError || isLoading}
                            data-testid={`button-signoff-practical-${user.id}`}
                            aria-label={`Sign off practical courses for ${user.name}`}
                            onClick={() => setPendingPracticalUser({ id: user.id, name: user.name })}>
                            Sign off practical ({pendingPractical.length})
                          </Button>
                        ) : null;
                      })()}
                      <Button type="button" variant="link" size="sm" className="h-auto px-0 py-1 text-xs"
                        disabled={!bulkEligibleCourses(user).length || hasMatrixError || isLoading}
                        data-testid={`button-bulk-completion-${user.id}`}
                        aria-label={`Record prior completions for ${user.name}`}
                        onClick={() => setBulkUser({ id: user.id, name: user.name })}>
                        Record prior completions
                      </Button>
                      <Button type="button" variant="link" size="sm" className="block h-auto px-0 py-1 text-xs"
                        data-testid={`button-bulk-history-${user.id}`} aria-label={`Prior-completion history for ${user.name}`}
                        onClick={() => setBulkHistoryUser({ id: user.id, name: user.name })}>
                        Review prior-completion history
                      </Button>
                    </td>

                    {/* Course cells */}
                    {cellInfos.map((info, cIdx) => (
                      <td key={activeCourses[cIdx].id} className="px-2 py-2">
                        <MatrixCell
                          info={info}
                          label={`${user.name}, ${activeCourses[cIdx].title}: ${info.status}${info.completionSource === "external" ? ", completed elsewhere" : ""}`}
                          onClick={(activeCourses[cIdx].deliveryMode === "blended" || activeCourses[cIdx].requiresCompetency)
                            && info.status !== "unassigned" && info.completedAt != null
                            ? () => openCompetency(user, activeCourses[cIdx])
                            : info.status === "unassigned" && activeCourses[cIdx].clientId != null
                            || activeCourses[cIdx].audience === "managers" && user.role !== "admin" && !user.managesCarers
                            || info.status !== "unassigned" && info.completionSource !== "external" && info.completedAt != null
                            ? undefined : () => openExternal(user, activeCourses[cIdx])}
                        />
                      </td>
                    ))}

                    {/* Summary column */}
                    <td className="px-3 py-2 border-l border-border">
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-xs font-semibold text-foreground">{completedCount}/{assignedCourses.length}</span>
                        <div className="flex gap-1">
                          {overdueCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-red-700 bg-red-50 px-1.5 rounded-full border border-red-200">
                              <XCircle size={9} /> {overdueCount}
                            </span>
                          )}
                          {dueSoonCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-700 bg-amber-50 px-1.5 rounded-full border border-amber-200">
                              <AlertTriangle size={9} /> {dueSoonCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Hover hint */}
      {!isLoading && staff.length > 0 && activeCourses.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">Hover for dates and evidence. Click an eligible cell to manage practical or external training evidence.</p>
      )}
      {bulkHistoryUser && <BulkCompletionHistoryDialog key={bulkHistoryUser.id} user={bulkHistoryUser} onClose={() => setBulkHistoryUser(null)} />}
      {bulkCompetencyOpen && <BulkCompetencyDialog courses={bulkCompetencyCourses} onClose={() => setBulkCompetencyOpen(false)} />}
      {bulkUser && (() => {
        const user = (users ?? []).find(candidate => candidate.id === bulkUser.id);
        return user ? <BulkCompletionDialog user={bulkUser} courses={bulkEligibleCourses(user)} onClose={() => setBulkUser(null)} /> : null;
      })()}
      <Dialog open={!!pendingPracticalUser && !comp} onOpenChange={open => { if (!open) setPendingPracticalUser(null); }}>
        <DialogContent className="max-w-lg max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Practical sign-off — {pendingPracticalUser?.name}</DialogTitle>
            <DialogDescription>Select a course below to record the observed practical assessment date and evidence.</DialogDescription>
          </DialogHeader>
          {(() => {
            const targetUser = pendingPracticalUser ? (users ?? []).find(candidate => candidate.id === pendingPracticalUser.id) : null;
            const pending = targetUser ? pendingPracticalCourses(targetUser) : [];
            if (!pending.length) {
              return <p className="text-sm text-muted-foreground">All practical sign-offs for this staff member have been recorded.</p>;
            }
            return (
              <div className="space-y-2" data-testid="list-pending-practical-courses">
                {pending.map(course => (
                  <div key={course.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{course.title}</p>
                      <p className="text-xs text-muted-foreground">Online knowledge completed · practical competence pending</p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      data-testid={`button-open-practical-signoff-${course.id}`}
                      onClick={() => targetUser && openCompetency(targetUser, course)}
                    >
                      Sign off
                    </Button>
                  </div>
                ))}
              </div>
            );
          })()}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPendingPracticalUser(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!comp} onOpenChange={open => { if (!open && !recordCompetency.isPending) { setComp(null); setRevoking(false); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{comp?.hasEvidence ? "Practical competence recorded" : "Record assessed competence"}</DialogTitle>
            <DialogDescription>{comp?.userName} · {comp?.courseTitle}. Record only what you or a qualified assessor observed in practice, separate from the online knowledge check.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {!!comp?.history.length && (
              <section aria-label="Assessment history" className="max-h-56 space-y-3 overflow-y-auto rounded-md border p-3">
                <h3 className="text-sm font-semibold">Assessment history</h3>
                {comp.history.map(entry => (
                  <article key={entry.id} className="border-l-2 pl-3 text-xs space-y-1">
                    <p className="font-medium capitalize">{entry.action} · {entry.recordedByName ?? "Previous assessor"} · {fmt(entry.recordedAt ?? entry.assessedAt) ?? "Date not recorded"}</p>
                    {entry.assessedAt && <p>Observed: {fmt(entry.assessedAt)}</p>}
                    {entry.reviewDate && <p>Review by: {fmt(entry.reviewDate)}</p>}
                    {entry.evidence && <p className="whitespace-pre-wrap">{entry.evidence}</p>}
                    {entry.withdrawalReason && <p>Withdrawal reason: {entry.withdrawalReason}</p>}
                  </article>
                ))}
              </section>
            )}
            {!revoking && (
              <>
            <div className="space-y-1.5">
              <Label htmlFor="comp-date">Date competence observed</Label>
              <Input id="comp-date" type="date" max={new Date().toISOString().slice(0, 10)} value={compDate} onChange={e => setCompDate(e.target.value)} data-testid="input-competency-date" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="comp-expiry">Reassessment date (optional)</Label>
              <Input id="comp-expiry" type="date" min={compDate || undefined} value={compExpiry} onChange={e => setCompExpiry(e.target.value)} data-testid="input-competency-expiry" />
              <p className="text-xs text-muted-foreground">Leave blank if your policy sets no fixed reassessment date.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="comp-evidence">Assessment evidence</Label>
              <Textarea id="comp-evidence" maxLength={1000} placeholder="Who assessed, what was observed, and where the signed record is kept" value={compEvidence} onChange={e => setCompEvidence(e.target.value)} data-testid="input-competency-evidence" />
            </div>
              </>
            )}
            {revoking && (
              <div className="space-y-1.5">
                <Label htmlFor="competency-withdrawal-reason">Reason for withdrawal</Label>
                <Textarea id="competency-withdrawal-reason" minLength={10} maxLength={1000} placeholder="Explain why this competence record is being withdrawn" value={withdrawalReason} onChange={e => setWithdrawalReason(e.target.value)} />
              </div>
            )}
            {compError && <p role="alert" className="text-sm text-destructive">{compError}</p>}
            <DialogFooter className="gap-2 flex-col sm:flex-row">
              {comp?.hasEvidence && !revoking && (
                <Button type="button" variant="outline" className="text-destructive" onClick={() => { setRevoking(true); setCompError(""); }} disabled={recordCompetency.isPending} data-testid="button-revoke-competency">Revoke</Button>
              )}
              {revoking && <Button type="button" variant="outline" onClick={() => { setRevoking(false); setWithdrawalReason(""); setCompError(""); }} disabled={recordCompetency.isPending}>Keep competence</Button>}
              <Button type="button" variant="outline" onClick={() => { setComp(null); setRevoking(false); }} disabled={recordCompetency.isPending}>Cancel</Button>
              {!revoking && <Button type="button" onClick={() => saveCompetency(false)} disabled={recordCompetency.isPending} data-testid="button-save-competency">{recordCompetency.isPending ? "Saving..." : "Save competence"}</Button>}
              {revoking && <Button type="button" variant="destructive" onClick={() => saveCompetency(true)} disabled={recordCompetency.isPending} data-testid="button-confirm-revoke-competency">{recordCompetency.isPending ? "Saving..." : "Confirm revocation"}</Button>}
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!selected} onOpenChange={open => { if (!open && !recordExternal.isPending) setSelected(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected?.source === "external" ? "Edit external completion" : "Record training completed elsewhere"}</DialogTitle>
            <DialogDescription>{selected?.userName} · {selected?.courseTitle}. This will count as completed in the matrix without recording an in-app quiz pass.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submitExternal} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="external-completed-on">Date completed elsewhere</Label>
              <Input id="external-completed-on" type="date" required max={new Date().toISOString().slice(0, 10)} value={completedOn} onChange={e => {
                setCompletedOn(e.target.value);
              }} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="external-renew-on">Renewal / expiry date (optional)</Label>
              <Input id="external-renew-on" type="date" min={completedOn || undefined} value={renewOn} onChange={e => setRenewOn(e.target.value)} />
              <p className="text-xs text-muted-foreground">Copy the expiry from the official certificate. Leave blank if it has no expiry.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="external-evidence">Evidence or provider</Label>
              <Textarea id="external-evidence" required minLength={3} maxLength={500} placeholder="Provider and where the certificate or proof is held" value={evidence} onChange={e => setEvidence(e.target.value)} />
              <p className="text-xs text-muted-foreground">Do not enter private health details. The record will show this note to admins.</p>
            </div>
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSelected(null)} disabled={recordExternal.isPending}>Cancel</Button>
              <Button type="submit" disabled={recordExternal.isPending}>{recordExternal.isPending ? "Saving…" : "Save external completion"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

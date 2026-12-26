import React, { useState, useEffect } from "react";
import {
  useGetUser,
  useGetUserProgress,
  getGetUserProgressQueryKey,
  useListCourses,
  useMarkCourseComplete,
  useGetCourseQuiz,
} from "@workspace/api-client-react";
import { NotificationsBell } from "@/components/notifications-bell";
import { useQueryClient } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import {
  CheckCircle2, Clock, CircleDashed, PlayCircle, Award, BookOpen, LogOut,
  X, ChevronDown, ChevronUp, HeartHandshake, Settings,
} from "lucide-react";
import { generateCertificate } from "@/lib/certificate-generator";
import { Library, ExternalLink } from "lucide-react";
import { requirementOf, REQUIREMENT_COPY, fmtDate } from "@/lib/training-requirements";
import type { RequirementStatus } from "@/lib/training-requirements";

interface MyTrainingProps {
  userId: number;
  onSignOut: () => void;
  hideHeader?: boolean;
}

const HOW_IT_WORKS_STEPS = [
  { icon: BookOpen, label: "Browse your courses", color: "text-primary" },
  { icon: PlayCircle, label: "Work through the lessons", color: "text-secondary" },
  { icon: CheckCircle2, label: "Pass the quiz", color: "text-primary" },
  { icon: Award, label: "Download your certificate", color: "text-secondary" },
];

function HowItWorksBanner({ userId }: { userId: number }) {
  const key = `uh-how-it-works-dismissed-${userId}`;
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(key) === "1");
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (dismissed) localStorage.setItem(key, "1");
  }, [dismissed, key]);

  if (dismissed) return null;

  return (
    <div className="bg-primary/5 border border-primary/20 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <button
          className="flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors"
          onClick={() => setExpanded(e => !e)}
        >
          <BookOpen size={15} />
          How does training work?
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        <button
          className="text-primary/50 hover:text-primary transition-colors p-1 rounded"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
        >
          <X size={14} />
        </button>
      </div>

      {expanded && (
        <div className="px-4 pb-4 grid grid-cols-2 gap-3 border-t border-primary/10 pt-3">
          {HOW_IT_WORKS_STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={i} className="flex items-center gap-2">
                <div className={`w-6 h-6 rounded-full bg-white border border-primary/20 flex items-center justify-center shrink-0`}>
                  <span className="text-xs font-bold text-primary">{i + 1}</span>
                </div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <Icon size={13} className={`shrink-0 ${step.color}`} />
                  <span className="text-xs text-foreground truncate">{step.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function MyTrainingPage({ userId, onSignOut, hideHeader }: MyTrainingProps) {
  const queryClient = useQueryClient();

  const { data: user, isLoading: loadingUser } = useGetUser(userId);
  const { data: progresses, isLoading: loadingProgress } = useGetUserProgress(userId, {
    query: { queryKey: getGetUserProgressQueryKey(userId) },
  });
  const { data: courses, isLoading: loadingCourses } = useListCourses();

  const enriched = (courses ?? [])
    .filter(c => c.status === "published")
    .map(c => {
      const p = (progresses ?? []).find(pr => pr.courseId === c.id);
      return {
        progressId: p?.id ?? null as number | null,
        courseId: c.id,
        course: c,
        status: p?.status ?? "not_started",
        progressPercent: p?.progressPercent ?? 0,
        completedAt: p?.completedAt ?? null,
        quizScore: p?.quizScore ?? null,
        completionSource: p?.completionSource ?? null,
        requirement: requirementOf(p),
        competencyExpiresAt: p?.competencyExpiresAt ?? null,
        retakeRequired: Boolean(p?.retakeRequired),
        retakeReason: p?.retakeReason ?? null,
        retakeFlaggedAt: p?.retakeFlaggedAt ?? null,
      };
    })
    .sort((a, b) => {
      if (a.retakeRequired !== b.retakeRequired) return a.retakeRequired ? -1 : 1;
      const order: Record<string, number> = { in_progress: 0, not_started: 1, completed: 2 };
      return (order[a.status] ?? 1) - (order[b.status] ?? 1);
    });

  const completedCount = enriched.filter(p => (p.requirement === "verified" || p.requirement === "knowledge_only") && !p.retakeRequired).length;
  const retakeRequiredCount = enriched.filter(p => p.retakeRequired).length;
  const evidencePendingCount = enriched.filter(p => p.requirement === "evidence_required").length;
  const inProgressCount = enriched.filter(p => p.status === "in_progress").length;
  const notStartedCount = enriched.filter(p => p.status === "not_started").length;

  const initials = (name: string) =>
    name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();

  if (loadingUser || loadingProgress || loadingCourses) {
    return (
      <div className="space-y-6 max-w-2xl mx-auto py-8 px-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className={hideHeader ? "" : "min-h-screen bg-background"}>
      {/* Header — hidden when embedded in admin layout */}
      {!hideHeader && (
        <div className="bg-card border-b border-border px-4 py-4 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9">
              <AvatarImage src={user.avatarUrl ?? ""} />
              <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-foreground text-sm leading-none">{user.name}</p>
              {user.jobTitle && <p className="text-xs text-muted-foreground mt-0.5">{user.jobTitle}</p>}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <NotificationsBell />
            <Button variant="ghost" size="icon" className="text-muted-foreground" asChild>
              <Link href="/settings" aria-label="Notification settings" title="Notification settings">
                <Settings size={17} />
              </Link>
            </Button>
            <Button variant="ghost" size="sm" className="text-muted-foreground gap-2" onClick={onSignOut}>
              <LogOut size={15} />
              Switch User
            </Button>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-card rounded-xl border border-border p-4 text-center">
            <div className="text-2xl font-bold text-primary leading-none">{completedCount}</div>
            <div className="text-xs text-muted-foreground mt-1">Requirements met</div>
          </div>
          <div className="bg-card rounded-xl border border-border p-4 text-center">
            <div className="text-2xl font-bold text-secondary leading-none">{inProgressCount}</div>
            <div className="text-xs text-muted-foreground mt-1">In Progress</div>
          </div>
          <div className="bg-card rounded-xl border border-border p-4 text-center">
            <div className="text-2xl font-bold text-foreground leading-none">{notStartedCount}</div>
            <div className="text-xs text-muted-foreground mt-1">To Start</div>
          </div>
        </div>

        {retakeRequiredCount > 0 && (
          <div className="rounded-xl border border-orange-300 bg-orange-50 p-4 text-sm text-orange-950" data-testid="notice-retake-required">
            <p className="font-semibold">
              {retakeRequiredCount} course{retakeRequiredCount === 1 ? "" : "s"} require a quiz retake (quiz corrected)
            </p>
            <p className="mt-0.5">
              The final quiz for {retakeRequiredCount === 1 ? "this course" : "these courses"} was corrected. Your earlier completion record is preserved for audit history — select Retake Quiz below to complete the updated assessment.
            </p>
          </div>
        )}

        {evidencePendingCount > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" data-testid="notice-evidence-pending">
            <p className="font-semibold">{evidencePendingCount} course{evidencePendingCount === 1 ? "" : "s"} need practical sign-off</p>
            <p className="mt-0.5">You finished the online knowledge, but a manager still has to observe you or record your official certificate before this counts as competent.</p>
            {hideHeader && (
              <Link
                href="/training-matrix"
                className="mt-2 inline-flex items-center gap-1.5 font-medium text-amber-950 underline underline-offset-4 hover:text-amber-800"
                data-testid="link-open-training-matrix-signoff"
              >
                Open Training Matrix to record practical sign-off
              </Link>
            )}
          </div>
        )}

        <Link href="/courses" className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 hover:border-primary/40 transition-colors" data-testid="link-all-topics">
          <span className="flex items-center gap-3">
            <Library size={18} className="text-primary shrink-0" />
            <span>
              <span className="block text-sm font-semibold text-foreground">Browse all training topics</span>
              <span className="block text-xs text-muted-foreground">See the full curriculum and what each topic needs</span>
            </span>
          </span>
          <ExternalLink size={14} className="text-muted-foreground shrink-0" />
        </Link>

        {/* How it works banner */}
        {!hideHeader && <HowItWorksBanner userId={userId} />}

        {/* Training list */}
        <div>
          <h2 className="text-xl font-serif font-semibold text-foreground mb-4">My Training</h2>

          {enriched.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <BookOpen className="mx-auto text-muted-foreground mb-3" size={40} />
                <p className="font-medium text-foreground mb-1">No training assigned yet</p>
                <p className="text-sm text-muted-foreground">Your manager will assign courses to you soon.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {enriched.map(p => (
                <TrainingCard
                  key={p.courseId}
                  progressId={p.progressId}
                  userId={userId}
                  courseId={p.courseId}
                  courseTitle={p.course.title}
                  category={p.course.category}
                  dueDate={p.course.dueDate ?? null}
                  status={p.status}
                  progressPercent={p.progressPercent}
                  completedAt={p.completedAt ?? null}
                  userName={user.name}
                  jobTitle={user.jobTitle ?? null}
                  quizScore={p.quizScore ?? null}
                  completionSource={p.completionSource}
                  deliveryMode={p.course.deliveryMode ?? "online"}
                  externalUrl={p.course.externalUrl ?? null}
                  requirement={p.requirement}
                  competencyExpiresAt={p.competencyExpiresAt}
                  retakeRequired={p.retakeRequired}
                  retakeReason={p.retakeReason}
                  retakeFlaggedAt={p.retakeFlaggedAt}
                  onComplete={() => {
                    queryClient.invalidateQueries({ queryKey: getGetUserProgressQueryKey(userId) });
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface TrainingCardProps {
  progressId: number | null;
  userId: number;
  courseId: number;
  courseTitle: string;
  category: string;
  dueDate: string | null;
  status: string;
  progressPercent: number;
  completedAt: string | null;
  userName: string;
  jobTitle: string | null;
  quizScore: number | null;
  completionSource: string | null;
  deliveryMode: string;
  externalUrl: string | null;
  requirement: RequirementStatus;
  competencyExpiresAt: string | null;
  retakeRequired: boolean;
  retakeReason: string | null;
  retakeFlaggedAt: string | null;
  onComplete: () => void;
}

function TrainingCard({
  progressId, userId, courseId, courseTitle, category, dueDate, status, progressPercent,
  completedAt, userName, jobTitle, quizScore, completionSource, deliveryMode, externalUrl, requirement, competencyExpiresAt,
  retakeRequired, retakeReason, retakeFlaggedAt, onComplete,
}: TrainingCardProps) {
  const markComplete = useMarkCourseComplete();
  const { data: quiz, isLoading: loadingQuiz } = useGetCourseQuiz(courseId, {
    query: { enabled: status !== "completed" && deliveryMode !== "external", retry: false, queryKey: [`/api/courses/${courseId}/quiz`] },
  });

  const isCompleted = status === "completed";
  const isInProgress = status === "in_progress";
  const hasQuiz = !loadingQuiz && !!quiz;
  const canComplete = progressPercent >= 99 && !isCompleted;

  const handleMarkComplete = () => {
    if (progressId == null) return;
    markComplete.mutate({ id: progressId }, { onSuccess: onComplete });
  };

  const handleDownloadCertificate = () => {
    const completionDate = completedAt
      ? new Date(completedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
      : new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    if (deliveryMode === "external") return;
    generateCertificate({
      learnerName: userName,
      courseTitle,
      completionDate,
      quizScore,
      jobTitle,
      deliveryMode,
      staffUserId: userId,
      courseId,
      completedAtIso: completedAt ? new Date(completedAt).toISOString() : null,
    }).catch(() => undefined);
  };

  return (
    <Card className={`border ${isCompleted ? "border-primary/30 bg-primary/[0.02]" : "border-border"}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3 mb-3">
          <div className={`mt-0.5 shrink-0 ${isCompleted ? "text-primary" : isInProgress ? "text-secondary" : "text-muted-foreground"}`}>
            {isCompleted ? <CheckCircle2 size={20} /> : isInProgress ? <Clock size={20} /> : <CircleDashed size={20} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-foreground text-sm leading-snug">{courseTitle}</h3>
              <Badge
                variant="outline"
                className={`text-xs shrink-0 ${retakeRequired ? "border-orange-400 text-orange-900 bg-orange-50" : isCompleted ? "border-primary/40 text-primary bg-primary/5" : isInProgress ? "border-secondary/40 text-secondary bg-secondary/5" : ""}`}
              >
                {retakeRequired ? "Retake required (quiz corrected)" : isCompleted ? REQUIREMENT_COPY[requirement].label : isInProgress ? "In Progress" : deliveryMode === "external" ? "Official route" : "Not Started"}
              </Badge>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              {category === "Client Briefing" ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-secondary bg-secondary/10 rounded-full px-2 py-0.5">
                  <HeartHandshake size={10} /> Client Briefing
                </span>
              ) : (
                <p className="text-xs text-muted-foreground">{category}</p>
              )}
            </div>
          </div>
        </div>

        {!isCompleted && dueDate && (
          <div className="ml-7 mb-1">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 bg-orange-50 border border-orange-200 rounded-full px-2 py-0.5">
              <Clock size={10} />
              Due {new Date(dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          </div>
        )}

        {!isCompleted && (
          <div className="ml-7 mb-3">
            <Progress value={progressPercent} className="h-1.5 bg-border [&>div]:bg-primary" />
            <p className="text-xs text-muted-foreground mt-1">{progressPercent}% complete</p>
          </div>
        )}

        {isCompleted && completedAt && (
          <div className="ml-7 mb-3 flex items-center gap-2 text-xs text-muted-foreground">
            <Award size={13} className="text-primary" />
            Completed {new Date(completedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
            {completionSource === "external" ? <span className="font-medium text-foreground">· Completed elsewhere</span>
              : quizScore != null && <span className="font-medium text-foreground">· Score: {quizScore}%</span>}
          </div>
        )}

        {retakeRequired && (
          <p className="ml-7 mb-3 text-xs text-orange-900">
            {retakeReason ?? "Retake required (quiz corrected)."}
            {retakeFlaggedAt ? ` Flagged ${new Date(retakeFlaggedAt).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}.` : ""}
          </p>
        )}

        {isCompleted && requirement === "evidence_required" && (
          <p className="ml-7 mb-3 text-xs text-amber-800">Knowledge only. Ask your manager to assess and record your practical competence.</p>
        )}
        {isCompleted && requirement === "verified" && competencyExpiresAt && (
          <p className="ml-7 mb-3 text-xs text-muted-foreground">Competence review due {fmtDate(competencyExpiresAt)}</p>
        )}
        {!isCompleted && deliveryMode === "external" && (
          <p className="ml-7 mb-3 text-xs text-muted-foreground">Complete with the official provider, then give your manager the certificate to record.</p>
        )}

        <div className="ml-7 flex items-center gap-2 flex-wrap">
          {!isCompleted && deliveryMode === "external" ? (
            <>
              {externalUrl && (
                <Button size="sm" className="gap-1.5" asChild>
                  <a href={externalUrl} target="_blank" rel="noreferrer">Official provider <ExternalLink size={12} /></a>
                </Button>
              )}
              <Button size="sm" variant="outline" asChild>
                <Link href={`/courses/${courseId}?userId=${userId}`}>Details</Link>
              </Button>
            </>
          ) : isCompleted ? (
            <>
              {retakeRequired && deliveryMode !== "external" && (
                <Button size="sm" className="bg-orange-600 text-white hover:bg-orange-700 gap-1.5" asChild>
                  <Link href={`/courses/${courseId}/quiz?userId=${userId}`}>
                    <PlayCircle size={13} />
                    Retake Quiz
                  </Link>
                </Button>
              )}
              <Button size="sm" variant="outline" asChild>
                <Link href={`/courses/${courseId}?userId=${userId}`}>Review Course</Link>
              </Button>
              {completionSource !== "external" && deliveryMode !== "external" && (
                <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5" onClick={handleDownloadCertificate}>
                  <Award size={13} />
                  Knowledge certificate
                </Button>
              )}
            </>
          ) : hasQuiz ? (
            <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5" asChild>
              <Link href={`/courses/${courseId}?userId=${userId}`}>
                <PlayCircle size={13} />
                {isInProgress ? "Continue" : "Start"}
              </Link>
            </Button>
          ) : canComplete ? (
            <>
              <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5" asChild>
                <Link href={`/courses/${courseId}?userId=${userId}`}>
                  <PlayCircle size={13} />
                  {isInProgress ? "Continue" : "Start"}
                </Link>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleMarkComplete}
                disabled={markComplete.isPending}
              >
                {markComplete.isPending ? "Saving…" : "Mark as Complete"}
              </Button>
            </>
          ) : (
            <Button size="sm" className="gap-1.5" asChild>
              <Link href={`/courses/${courseId}?userId=${userId}`}>
                <PlayCircle size={13} />
                {isInProgress ? "Continue" : "Start"}
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

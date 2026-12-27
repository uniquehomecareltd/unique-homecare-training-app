import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ShieldCheck, CheckCircle2, AlertTriangle, Search, History, Archive } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface RetakeFlagItem {
  id: number;
  progressId: number;
  userId: number;
  staffName: string;
  staffRole: string;
  isArchived: boolean;
  archivedAtFormatted: string;
  courseId: number;
  courseTitle: string;
  courseStatus: string;
  reason: string;
  flaggedAt: string;
  flaggedAtFormatted: string;
  originalQuizScore: number | null;
  originalCompletedAt: string | null;
  originalCompletedAtFormatted: string;
  clearedAt: string | null;
  clearedAtFormatted: string;
  retakeQuizScore: number | null;
  signedOffBy: string | null;
  signedOffByUserId: number | null;
  signOffNote: string | null;
  resolution: "open" | "manager_sign_off" | "retake_passed";
}

interface RetakeFlagsResponse {
  safeguardingCourseIds: number[];
  openCount: number;
  openSafeguardingCount: number;
  signedOffCount: number;
  retakenCount: number;
  flags: RetakeFlagItem[];
}

const API_BASE = `${import.meta.env.BASE_URL}api/governance`;

export default function RetakeSignOffsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "archived">("all");
  const [search, setSearch] = useState("");
  const [confirmSingleFlag, setConfirmSingleFlag] = useState<RetakeFlagItem | null>(null);
  const [confirmBulkOpen, setConfirmBulkOpen] = useState(false);
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [submittingBulk, setSubmittingBulk] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery<RetakeFlagsResponse>({
    queryKey: ["governance", "retake-flags"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/retake-flags`, { credentials: "include" });
      if (!res.ok) throw new Error("Could not load quiz retake flags");
      return res.json();
    },
  });

  const allFlags = data?.flags ?? [];
  const safeguardingIds = data?.safeguardingCourseIds ?? [13, 31, 37];

  const courseOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const f of allFlags) {
      if (!map.has(f.courseId)) {
        map.set(f.courseId, f.courseTitle);
      }
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [allFlags]);

  const applyFilters = (items: RetakeFlagItem[]) => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (courseFilter === "safeguarding") {
        if (!safeguardingIds.includes(item.courseId)) return false;
      } else if (courseFilter === "other") {
        if (safeguardingIds.includes(item.courseId)) return false;
      } else if (courseFilter !== "all") {
        if (String(item.courseId) !== courseFilter) return false;
      }

      if (statusFilter === "active" && item.isArchived) return false;
      if (statusFilter === "archived" && !item.isArchived) return false;

      if (q) {
        const hay = `${item.staffName} ${item.courseTitle} #${item.courseId} ${item.reason}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  };

  const openFlags = useMemo(
    () => applyFilters(allFlags.filter((f) => f.resolution === "open")),
    [allFlags, courseFilter, statusFilter, search],
  );

  const historyFlags = useMemo(
    () => applyFilters(allFlags.filter((f) => f.resolution !== "open")),
    [allFlags, courseFilter, statusFilter, search],
  );

  const invalidateTrainingViews = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["governance"] }),
      queryClient.invalidateQueries({
        predicate: (query) => {
          const first = query.queryKey[0];
          return typeof first === "string" && (first.includes("/api/progress") || first.includes("/api/governance"));
        },
      }),
    ]);
  };

  const handleSingleSignOff = async () => {
    if (!confirmSingleFlag) return;
    const target = confirmSingleFlag;
    setSubmittingId(target.id);
    try {
      const res = await fetch(`${API_BASE}/retake-flags/${target.id}/sign-off`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to sign off retake");
      }
      const body = (await res.json()) as {
        signedOffCount: number;
        alreadyCleared?: boolean;
        signedOffBy?: string;
        clearedAtFormatted?: string;
      };

      await invalidateTrainingViews();
      toast({
        title: body.alreadyCleared ? "Already cleared" : "Retake signed off",
        description: body.alreadyCleared
          ? `${target.staffName}'s flag for ${target.courseTitle} was already cleared.`
          : `${target.staffName} — ${target.courseTitle} signed off as complete by ${body.signedOffBy} (${body.clearedAtFormatted}).`,
      });
    } catch (err) {
      toast({
        title: "Could not sign off retake",
        description: err instanceof Error ? err.message : "Unexpected error",
        variant: "destructive",
      });
    } finally {
      setSubmittingId(null);
      setConfirmSingleFlag(null);
    }
  };

  const handleBulkSignOffSafeguarding = async () => {
    setSubmittingBulk(true);
    try {
      const res = await fetch(`${API_BASE}/retake-flags/sign-off-safeguarding`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to sign off Safeguarding retakes");
      }
      const body = (await res.json()) as {
        signedOffCount: number;
        signedOffBy: string;
        clearedAtFormatted: string;
      };

      await invalidateTrainingViews();
      toast({
        title: body.signedOffCount > 0 ? "Safeguarding retakes signed off" : "No open Safeguarding retakes",
        description:
          body.signedOffCount > 0
            ? `${body.signedOffCount} open Safeguarding retake flag${body.signedOffCount === 1 ? "" : "s"} signed off as complete by ${body.signedOffBy} (${body.clearedAtFormatted}).`
            : "All Safeguarding retake flags for Courses 13, 31, and 37 were already cleared.",
      });
    } catch (err) {
      toast({
        title: "Could not sign off Safeguarding retakes",
        description: err instanceof Error ? err.message : "Unexpected error",
        variant: "destructive",
      });
    } finally {
      setSubmittingBulk(false);
      setConfirmBulkOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" />
            Retake Sign-Offs
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manager-only sign-off for open quiz retake flags. Signing off clears the retake flag while preserving the original completion date, score, and renewal date without creating any quiz attempt.
          </p>
        </div>

        <Button
          variant="default"
          disabled={isLoading || submittingBulk || (data?.openSafeguardingCount ?? 0) === 0}
          onClick={() => setConfirmBulkOpen(true)}
          data-testid="button-bulk-sign-off-safeguarding"
          className="shrink-0"
        >
          <CheckCircle2 className="h-4 w-4 mr-2" />
          Sign off all Safeguarding retakes (Courses 13, 31, 37)
        </Button>
      </div>

      {/* Summary KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Open Retake Flags</CardDescription>
            <CardTitle className="text-3xl flex items-center gap-2" data-testid="stat-open-flags">
              {isLoading ? <Skeleton className="h-8 w-16" /> : (data?.openCount ?? 0)}
              {(data?.openCount ?? 0) > 0 && (
                <AlertTriangle className="h-5 w-5 text-amber-500" />
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Across all courses (active and archived staff)
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Open Safeguarding Flags (13, 31, 37)</CardDescription>
            <CardTitle className="text-3xl" data-testid="stat-open-safeguarding">
              {isLoading ? <Skeleton className="h-8 w-16" /> : (data?.openSafeguardingCount ?? 0)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Eligible for one-click Safeguarding bulk sign-off
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Signed Off / Cleared History</CardDescription>
            <CardTitle className="text-3xl text-emerald-700" data-testid="stat-cleared-flags">
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                (data?.signedOffCount ?? 0) + (data?.retakenCount ?? 0)
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {data
              ? `${data.signedOffCount} manager sign-off${data.signedOffCount === 1 ? "" : "s"}, ${data.retakenCount} staff retake pass${data.retakenCount === 1 ? "" : "es"}`
              : "Audit record of resolved retake flags"}
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search staff name or course..."
                className="pl-9"
                data-testid="input-retake-search"
              />
            </div>

            <Select value={courseFilter} onValueChange={setCourseFilter}>
              <SelectTrigger data-testid="select-course-filter">
                <SelectValue placeholder="Filter by course" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All flagged courses</SelectItem>
                <SelectItem value="safeguarding">All Safeguarding (Courses 13, 31, 37)</SelectItem>
                <SelectItem value="13">Course 13 — Safeguarding Adults</SelectItem>
                <SelectItem value="31">Course 31 — Care Certificate Standard 10</SelectItem>
                <SelectItem value="37">Course 37 — Care Certificate Standard 11</SelectItem>
                <SelectItem value="other">Other flagged courses</SelectItem>
                {courseOptions
                  .filter(([id]) => !safeguardingIds.includes(id))
                  .map(([id, title]) => (
                    <SelectItem key={id} value={String(id)}>
                      Course {id} — {title}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as "all" | "active" | "archived")}
            >
              <SelectTrigger data-testid="select-staff-status-filter">
                <SelectValue placeholder="Staff status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Active &amp; Archived staff</SelectItem>
                <SelectItem value="active">Active staff only</SelectItem>
                <SelectItem value="archived">Archived staff only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isError ? (
        <Card>
          <CardContent className="py-10 text-center space-y-3">
            <p className="text-sm text-destructive">Failed to load retake flags.</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="open" className="space-y-4">
          <TabsList>
            <TabsTrigger value="open" data-testid="tab-open-flags">
              Open Retake Flags ({openFlags.length})
            </TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-sign-off-history">
              <History className="h-4 w-4 mr-1.5" />
              Signed-Off &amp; Cleared History ({historyFlags.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="open">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Open Retake Flags</CardTitle>
                <CardDescription>
                  Staff members currently flagged as Retake Required. Signing off records your name, today&apos;s date, and restores the course as Completed in the training matrix and Care Certificate tracker.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                ) : openFlags.length === 0 ? (
                  <div className="py-10 text-center text-muted-foreground space-y-1">
                    <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-600" />
                    <p className="font-medium text-foreground">No open retake flags match the current filters</p>
                    <p className="text-xs">All cleared records appear in the Signed-Off &amp; Cleared History tab.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {openFlags.map((flag) => (
                      <div
                        key={flag.id}
                        className="py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                        data-testid={`open-flag-row-${flag.id}`}
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-foreground">{flag.staffName}</span>
                            {flag.isArchived ? (
                              <Badge variant="secondary" className="gap-1">
                                <Archive className="h-3 w-3" />
                                Archived{flag.archivedAtFormatted ? ` (${flag.archivedAtFormatted})` : ""}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="border-emerald-300 text-emerald-800 bg-emerald-50">
                                Active
                              </Badge>
                            )}
                            <Badge variant="outline">Course #{flag.courseId}</Badge>
                            <span className="text-sm font-medium text-foreground">{flag.courseTitle}</span>
                          </div>

                          <p className="text-xs text-muted-foreground">{flag.reason}</p>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span>
                              Flagged: <strong className="text-foreground">{flag.flaggedAtFormatted || "—"}</strong>
                            </span>
                            <span>
                              Original score:{" "}
                              <strong className="text-foreground">
                                {flag.originalQuizScore !== null ? `${flag.originalQuizScore}%` : "—"}
                              </strong>
                            </span>
                            <span>
                              Original completion:{" "}
                              <strong className="text-foreground">
                                {flag.originalCompletedAtFormatted || "—"}
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={submittingId === flag.id || submittingBulk}
                            onClick={() => setConfirmSingleFlag(flag)}
                            data-testid={`button-sign-off-${flag.id}`}
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1.5 text-emerald-600" />
                            Sign off retake
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Signed-Off &amp; Cleared History</CardTitle>
                <CardDescription>
                  Audit trail of retake flags resolved either by Registered Manager sign-off or by the staff member passing the updated assessment.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-24 w-full" />
                ) : historyFlags.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No signed-off or cleared retake flags yet.
                  </p>
                ) : (
                  <div className="divide-y divide-border">
                    {historyFlags.map((flag) => (
                      <div
                        key={flag.id}
                        className="py-4 space-y-1.5"
                        data-testid={`history-flag-row-${flag.id}`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-foreground">{flag.staffName}</span>
                          {flag.isArchived ? (
                            <Badge variant="secondary">Archived</Badge>
                          ) : (
                            <Badge variant="outline" className="border-emerald-300 text-emerald-800 bg-emerald-50">
                              Active
                            </Badge>
                          )}
                          <Badge variant="outline">Course #{flag.courseId}</Badge>
                          <span className="text-sm font-medium text-foreground">{flag.courseTitle}</span>
                          {flag.resolution === "manager_sign_off" ? (
                            <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white">
                              Manager Sign-Off
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              Retake Passed{flag.retakeQuizScore !== null ? ` (${flag.retakeQuizScore}%)` : ""}
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          {flag.signedOffBy && (
                            <span>
                              Signed off by: <strong className="text-foreground">{flag.signedOffBy}</strong>
                            </span>
                          )}
                          <span>
                            Cleared: <strong className="text-foreground">{flag.clearedAtFormatted || "—"}</strong>
                          </span>
                          <span>
                            Original score:{" "}
                            <strong className="text-foreground">
                              {flag.originalQuizScore !== null ? `${flag.originalQuizScore}%` : "—"}
                            </strong>
                          </span>
                          <span>
                            Original completion:{" "}
                            <strong className="text-foreground">
                              {flag.originalCompletedAtFormatted || "—"}
                            </strong>
                          </span>
                        </div>

                        {flag.signOffNote && (
                          <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2.5 py-1.5 inline-block">
                            {flag.signOffNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Single flag confirmation dialog */}
      <AlertDialog
        open={confirmSingleFlag !== null}
        onOpenChange={(open) => {
          if (!open && submittingId === null) setConfirmSingleFlag(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign off retake as complete?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <p>
                  You are about to sign off the open retake flag for{" "}
                  <strong>{confirmSingleFlag?.staffName}</strong> on{" "}
                  <strong>
                    Course #{confirmSingleFlag?.courseId} — {confirmSingleFlag?.courseTitle}
                  </strong>
                  .
                </p>
                <p>
                  This will clear the retake flag, record your name and today&apos;s date with the note{" "}
                  <em>&ldquo;Signed off as complete by Registered Manager&rdquo;</em>, and restore the course as Completed in the training matrix, exports, and Care Certificate tracker.
                </p>
                <p className="text-xs text-muted-foreground">
                  No quiz attempt is created and the original score (
                  {confirmSingleFlag?.originalQuizScore !== null && confirmSingleFlag?.originalQuizScore !== undefined
                    ? `${confirmSingleFlag.originalQuizScore}%`
                    : "—"}
                  ), completion date ({confirmSingleFlag?.originalCompletedAtFormatted || "—"}), and renewal date remain unchanged.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submittingId !== null}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSingleSignOff}
              disabled={submittingId !== null}
              data-testid="confirm-single-sign-off"
            >
              {submittingId !== null ? "Signing off..." : "Confirm sign-off"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Safeguarding confirmation dialog */}
      <AlertDialog
        open={confirmBulkOpen}
        onOpenChange={(open) => {
          if (!open && !submittingBulk) setConfirmBulkOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign off all open Safeguarding retakes?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <p>
                  This will sign off{" "}
                  <strong>
                    {data?.openSafeguardingCount ?? 0} open retake flag
                    {(data?.openSafeguardingCount ?? 0) === 1 ? "" : "s"}
                  </strong>{" "}
                  across Courses 13 (Safeguarding Adults), 31 (Care Certificate Standard 10), and 37 (Care Certificate Standard 11) in a single transaction.
                </p>
                <p>
                  Each flag will be marked cleared with your name, today&apos;s date, and the note{" "}
                  <em>&ldquo;Signed off as complete by Registered Manager&rdquo;</em>. All historical quiz scores, completion dates, and renewal dates remain unchanged, and no quiz attempts are created.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submittingBulk}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkSignOffSafeguarding}
              disabled={submittingBulk}
              data-testid="confirm-bulk-sign-off"
            >
              {submittingBulk
                ? "Signing off..."
                : `Sign off ${data?.openSafeguardingCount ?? 0} open flag${(data?.openSafeguardingCount ?? 0) === 1 ? "" : "s"}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

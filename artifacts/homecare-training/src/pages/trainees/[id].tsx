import React, { useState, useEffect } from "react";
import { useRoute, Link } from "wouter";
import {
  useGetUser,
  getGetUserQueryKey,
  useGetUserProgress,
  getGetUserProgressQueryKey,
  useListCourses,
  useUpsertProgress,
  useDeleteProgress,
  useUpdateUser,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ResetPinDialog } from "@/components/reset-pin-dialog";
import {
  ArrowLeft, Mail, Briefcase, Award, CheckCircle2, Clock,
  CircleDashed, BookOpen, PlusCircle, Trash2, Search, GraduationCap, PlayCircle,
  Phone, MapPin, Calendar, CreditCard, Building2, Pencil, RefreshCw, AlertTriangle,
} from "lucide-react";
import { AccountLoginLock } from "@/components/account-login-lock";
import { requirementOf, REQUIREMENT_COPY, fmtDate } from "@/lib/training-requirements";

function getRenewalStatus(renewalDate: string) {
  const now = new Date();
  const due = new Date(renewalDate);
  const daysUntil = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysUntil < 0) return { label: "Overdue", color: "text-red-600 bg-red-50 border-red-200" };
  if (daysUntil <= 90) return { label: `Due in ${daysUntil}d`, color: "text-amber-600 bg-amber-50 border-amber-200" };
  return { label: `Renew ${due.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`, color: "text-primary bg-primary/5 border-primary/20" };
}

export default function TraineeProfile() {
  const [, params] = useRoute("/trainees/:id");
  const traineeId = params?.id ? parseInt(params.id) : 0;

  const [assignOpen, setAssignOpen] = useState(false);
  const [courseSearch, setCourseSearch] = useState("");
  const [selectedCourseIds, setSelectedCourseIds] = useState<number[]>([]);
  const [assigning, setAssigning] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<{ id: number; title: string } | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "", email: "", phone: "", dateOfBirth: "", hireDate: "", niNumber: "", address: "", region: "",
    managesCarers: false,
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: trainee, isLoading: loadingTrainee } = useGetUser(traineeId, {
    query: { enabled: !!traineeId, queryKey: getGetUserQueryKey(traineeId) }
  });

  const { data: progresses, isLoading: loadingProgress } = useGetUserProgress(traineeId, {
    query: { enabled: !!traineeId, queryKey: getGetUserProgressQueryKey(traineeId) }
  });

  const { data: courses, isLoading: loadingCourses } = useListCourses();

  const upsertProgress = useUpsertProgress();
  const deleteProgress = useDeleteProgress();
  const updateUser = useUpdateUser();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getGetUserProgressQueryKey(traineeId) });
    queryClient.invalidateQueries({ queryKey: getGetUserQueryKey(traineeId) });
  };

  const t = trainee as any;

  useEffect(() => {
    if (trainee) {
      setEditForm({
        name: trainee.name ?? "",
        email: trainee.email ?? "",
        phone: t?.phone ?? "",
        dateOfBirth: t?.dateOfBirth ? t.dateOfBirth.substring(0, 10) : "",
        hireDate: t?.hireDate ? t.hireDate.substring(0, 10) : "",
        niNumber: t?.niNumber ?? "",
        address: t?.address ?? "",
        region: t?.region ?? "",
        managesCarers: t?.managesCarers ?? false,
      });
    }
  }, [trainee]);

  if (loadingTrainee || loadingProgress || loadingCourses) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <Skeleton className="h-8 w-24 mb-4" />
        <Card className="border-none shadow-sm">
          <CardContent className="p-8 flex gap-6">
            <Skeleton className="w-24 h-24 rounded-full shrink-0" />
            <div className="space-y-3 flex-1">
              <Skeleton className="h-8 w-1/3" />
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-4 w-1/4" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!trainee) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-2xl font-serif mb-2">Team member not found</h2>
        <Button variant="outline" asChild>
          <Link href="/trainees">Back to Team</Link>
        </Button>
      </div>
    );
  }

  const enrichedProgress = (progresses ?? []).map(p => ({
    ...p,
    course: courses?.find(c => c.id === p.courseId),
  }));

  const assignedCourseIds = new Set(enrichedProgress.map(p => p.courseId));

  const unassignedPublishedCourses = (courses ?? [])
    .filter(c => c.status === "published" && !assignedCourseIds.has(c.id) && (c.audience === "all" || trainee.role === "admin" || trainee.managesCarers))
    .filter(c =>
      !courseSearch ||
      c.title.toLowerCase().includes(courseSearch.toLowerCase()) ||
      c.category.toLowerCase().includes(courseSearch.toLowerCase())
    );

  const completedCount = enrichedProgress.filter(p => { const r = requirementOf(p); return r === "verified" || r === "knowledge_only"; }).length;
  const inProgressCount = enrichedProgress.filter(p => p.status === "in_progress").length;

  const toggleCourse = (id: number) => {
    setSelectedCourseIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleAssign = async () => {
    if (selectedCourseIds.length === 0) return;
    setAssigning(true);
    try {
      await Promise.all(
        selectedCourseIds.map(courseId =>
          upsertProgress.mutateAsync({
            data: { userId: traineeId, courseId, progressPercent: 0, status: "not_started" }
          })
        )
      );
      invalidate();
      setAssignOpen(false);
      setSelectedCourseIds([]);
      setCourseSearch("");
      toast({
        title: `${selectedCourseIds.length} course${selectedCourseIds.length > 1 ? "s" : ""} assigned`,
        description: `Training has been added to ${trainee.name}'s record.`,
      });
    } catch {
      toast({ title: "Could not assign training", variant: "destructive" });
    } finally {
      setAssigning(false);
    }
  };

  const handleRemove = async () => {
    if (!removeTarget) return;
    try {
      await deleteProgress.mutateAsync({ id: removeTarget.id });
      invalidate();
      toast({ title: `"${removeTarget.title}" removed from training record` });
    } catch {
      toast({ title: "Could not remove course", variant: "destructive" });
    } finally {
      setRemoveTarget(null);
    }
  };

  const handleEditSave = async () => {
    setEditSaving(true);
    try {
      await updateUser.mutateAsync({
        id: traineeId,
        data: {
          name: editForm.name,
          email: editForm.email,
          phone: editForm.phone || undefined,
          dateOfBirth: editForm.dateOfBirth || undefined,
          hireDate: editForm.hireDate || undefined,
          niNumber: editForm.niNumber || undefined,
          address: editForm.address || undefined,
          region: editForm.region || undefined,
          managesCarers: editForm.managesCarers,
        } as any,
      });
      invalidate();
      setEditOpen(false);
      toast({ title: "Profile updated", description: `${editForm.name}'s details have been saved.` });
    } catch {
      toast({ title: "Could not save profile", variant: "destructive" });
    } finally {
      setEditSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Link href="/trainees" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft size={16} className="mr-1" />
        Back to Team
      </Link>

      {/* Profile Header */}
      <Card className="border-none shadow-sm bg-card overflow-hidden">
        <div className="h-24 bg-primary/5 border-b border-border" />
        <CardContent className="p-8 pt-0 relative">
          <Avatar className="h-24 w-24 border-4 border-card bg-muted absolute -top-12 shadow-sm">
            <AvatarImage src={trainee.avatarUrl || ""} />
            <AvatarFallback className="text-2xl font-serif text-primary bg-primary/10">
              {trainee.name.split(" ").map(n => n[0]).join("").substring(0, 2)}
            </AvatarFallback>
          </Avatar>

          <div className="mt-14 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="text-3xl font-serif font-bold text-foreground">{trainee.name}</h1>
              <div className="flex flex-wrap gap-x-6 gap-y-1.5 mt-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5"><Mail size={16} className="text-primary/70" /> {trainee.email}</span>
                <span className="flex items-center gap-1.5"><Briefcase size={16} className="text-primary/70" /> {trainee.jobTitle || "Care Professional"}</span>
                {t?.phone && <span className="flex items-center gap-1.5"><Phone size={16} className="text-primary/70" /> {t.phone}</span>}
                {t?.region && <span className="flex items-center gap-1.5"><Building2 size={16} className="text-primary/70" /> {t.region}</span>}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <ResetPinDialog key={traineeId} userId={traineeId} name={trainee.name} />
              <Button
                variant="outline"
                size="sm"
                className="gap-2 shrink-0"
                onClick={async () => {
                  try {
                    const response = await fetch("/api/auth/invites", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ userId: traineeId }),
                    });
                    const body = await response.json() as { inviteUrl?: string; error?: string; emailStatus?: string };
                    if (!response.ok || !body.inviteUrl) throw new Error(body.error ?? "Could not create invite");
                    await navigator.clipboard.writeText(body.inviteUrl).catch(() => undefined);
                    toast({
                      title: "Password invite created",
                      description: body.emailStatus === "sent"
                        ? "The invite was emailed and copied to the clipboard."
                        : `Invite link copied: ${body.inviteUrl}`,
                    });
                  } catch (err) {
                    toast({
                      title: "Could not create invite",
                      description: err instanceof Error ? err.message : "Please try again.",
                      variant: "destructive",
                    });
                  }
                }}
              >
                Invite to set password
              </Button>
              <Button variant="outline" size="sm" className="gap-2 shrink-0" onClick={() => setEditOpen(true)}>
                <Pencil size={14} />
                Edit Profile
              </Button>
              <div className="bg-muted px-4 py-2 rounded-xl text-center">
                <div className="text-2xl font-bold text-foreground leading-none">{completedCount}</div>
                <div className="text-xs text-muted-foreground font-medium mt-1 uppercase tracking-wider">Completed</div>
              </div>
              <div className="bg-muted px-4 py-2 rounded-xl text-center">
                <div className="text-2xl font-bold text-foreground leading-none">{inProgressCount}</div>
                <div className="text-xs text-muted-foreground font-medium mt-1 uppercase tracking-wider">In Progress</div>
              </div>
              <div className="bg-muted px-4 py-2 rounded-xl text-center">
                <div className="text-2xl font-bold text-foreground leading-none">{enrichedProgress.length}</div>
                <div className="text-xs text-muted-foreground font-medium mt-1 uppercase tracking-wider">Assigned</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <AccountLoginLock key={traineeId} userId={traineeId} name={trainee.name} />

      {/* Profile Details */}
      {(t?.dateOfBirth || t?.address || t?.hireDate || t?.niNumber) && (
        <Card className="border border-border shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Profile Details</h2>
              <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={() => setEditOpen(true)}>
                <Pencil size={13} /> Edit
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {t?.dateOfBirth && (
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Calendar size={15} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Date of Birth</p>
                    <p className="text-sm font-medium text-foreground mt-0.5">
                      {new Date(t.dateOfBirth).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                    </p>
                  </div>
                </div>
              )}
              {t?.hireDate && (
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Briefcase size={15} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Start Date</p>
                    <p className="text-sm font-medium text-foreground mt-0.5">
                      {new Date(t.hireDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                    </p>
                  </div>
                </div>
              )}
              {t?.niNumber && (
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <CreditCard size={15} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">NI Number</p>
                    <p className="text-sm font-medium text-foreground mt-0.5 font-mono">{t.niNumber}</p>
                  </div>
                </div>
              )}
              {t?.address && (
                <div className="flex items-start gap-3 sm:col-span-2">
                  <div className="mt-0.5 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <MapPin size={15} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Address</p>
                    <p className="text-sm font-medium text-foreground mt-0.5">{t.address}</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Training Record */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-serif font-semibold">Training Record</h2>
          <Button
            onClick={() => { setAssignOpen(true); setSelectedCourseIds([]); setCourseSearch(""); }}
            className="gap-2"
            data-testid="button-assign-training"
          >
            <PlusCircle size={16} />
            Assign Training
          </Button>
        </div>

        {enrichedProgress.length > 0 ? (
          <div className="grid gap-4">
            {enrichedProgress
              .sort((a, b) => b.progressPercent - a.progressPercent)
              .map(progress => {
                if (!progress.course) return null;

                const isCompleted = progress.status === "completed";
                const isInProgress = progress.status === "in_progress";
                const requirement = requirementOf(progress);
                const reqCopy = REQUIREMENT_COPY[requirement];
                const renewal = isCompleted && (progress as any).renewalDate
                  ? getRenewalStatus((progress as any).renewalDate)
                  : null;

                return (
                  <Card key={progress.id} className="border border-border shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center gap-6">
                      <div className={`w-12 h-12 rounded-full shrink-0 flex items-center justify-center ${
                        isCompleted ? "bg-primary/10 text-primary" :
                        isInProgress ? "bg-secondary/10 text-secondary" : "bg-muted text-muted-foreground"
                      }`}>
                        {isCompleted ? <CheckCircle2 size={24} /> :
                         isInProgress ? <Clock size={24} /> : <CircleDashed size={24} />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-foreground truncate">{progress.course.title}</h3>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge variant="outline" data-testid={`status-requirement-${progress.id}`} className={
                              isCompleted ? reqCopy.tone :
                              isInProgress ? "border-secondary/50 text-secondary bg-secondary/5" : ""
                            }>
                              {isCompleted ? reqCopy.label : isInProgress ? "In Progress" : "Not Started"}
                            </Badge>
                            <Button
                              variant={isCompleted ? "outline" : "default"}
                              size="sm"
                              className={isCompleted ? "" : isInProgress ? "bg-secondary text-secondary-foreground hover:bg-secondary/90" : ""}
                              data-testid={`start-course-${progress.id}`}
                              asChild
                            >
                              <Link href={`/courses/${progress.courseId}?userId=${traineeId}`}>
                                {isCompleted ? (
                                  "Review"
                                ) : isInProgress ? (
                                  <><PlayCircle size={14} className="mr-1" />Continue</>
                                ) : (
                                  <><PlayCircle size={14} className="mr-1" />Start</>
                                )}
                              </Link>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                              onClick={() => setRemoveTarget({ id: progress.id, title: progress.course!.title })}
                              data-testid={`remove-course-${progress.id}`}
                              title="Remove from training record"
                            >
                              <Trash2 size={15} />
                            </Button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground mb-2">
                          <span className="truncate">{progress.course.category}</span>
                          {isCompleted && progress.completedAt && (
                            <span className="flex items-center gap-1.5">
                              <Award size={14} className="text-primary" />
                              {requirement === "evidence_required" ? "Knowledge completed" : "Completed"} {new Date(progress.completedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                            </span>
                          )}
                          {isCompleted && progress.completionSource === "external" && (
                            <span className="text-xs font-medium text-foreground">Completed elsewhere</span>
                          )}
                          {isCompleted && progress.quizScore != null && progress.completionSource !== "external" && (
                            <span className="flex items-center gap-1.5 font-medium text-foreground">
                              Score: {progress.quizScore}%
                            </span>
                          )}
                        </div>

                        {isCompleted && requirement === "evidence_required" && (
                          <p className="text-xs text-amber-800 mb-2">Knowledge only. Not yet signed off as competent; record assessed competence or the official certificate in the Training Matrix.</p>
                        )}
                        {requirement === "verified" && progress.competencyConfirmedAt && (
                          <p className="text-xs text-muted-foreground mb-2">
                            Competence confirmed {fmtDate(progress.competencyConfirmedAt)}{progress.competencyExpiresAt ? ` · review by ${fmtDate(progress.competencyExpiresAt)}` : ""}{progress.competencyEvidence ? ` · ${progress.competencyEvidence}` : ""}
                          </p>
                        )}
                        {/* Renewal date */}
                        {renewal && (
                          <div className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${renewal.color}`}>
                            {renewal.label.startsWith("Overdue") ? (
                              <AlertTriangle size={12} />
                            ) : renewal.label.startsWith("Due") ? (
                              <Clock size={12} />
                            ) : (
                              <RefreshCw size={12} />
                            )}
                            {renewal.label.startsWith("Renew") ? (
                              <span>Renewal due: {renewal.label.replace("Renew ", "")}</span>
                            ) : (
                              <span>{renewal.label}</span>
                            )}
                          </div>
                        )}

                        {!isCompleted && (
                          <div className="flex items-center gap-3 mt-2">
                            <Progress value={progress.progressPercent} className="h-2 bg-border [&>div]:bg-secondary flex-1" />
                            <span className="text-xs font-medium font-mono text-muted-foreground w-8 text-right">
                              {progress.progressPercent}%
                            </span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
          </div>
        ) : (
          <Card className="border-dashed bg-card/50">
            <CardContent className="p-12 text-center text-muted-foreground">
              <BookOpen className="mx-auto h-12 w-12 text-muted mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-1">No training assigned yet</h3>
              <p className="text-sm mb-6">Use the button above to assign courses to this team member.</p>
              <Button
                onClick={() => { setAssignOpen(true); setSelectedCourseIds([]); setCourseSearch(""); }}
                className="gap-2"
              >
                <PlusCircle size={16} />
                Assign Training
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Edit Profile Dialog ──────────────────────────────────────────── */}
      <Dialog open={editOpen} onOpenChange={open => { if (!open) setEditOpen(false); }}>
        <DialogContent className="sm:max-w-[560px] max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl flex items-center gap-2">
              <Pencil size={18} className="text-primary" />
              Edit Profile
            </DialogTitle>
          </DialogHeader>

          <div className="overflow-y-auto flex-1 -mx-6 px-6 space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="edit-name">Full Name</Label>
                <Input id="edit-name" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>

              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="edit-email">Email</Label>
                <Input id="edit-email" type="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <label className="col-span-2 flex items-center gap-2 text-sm">
                <Checkbox checked={editForm.managesCarers} onCheckedChange={checked => setEditForm(f => ({ ...f, managesCarers: checked === true }))} />
                Responsible for managing carers (manager training access)
              </label>

              <div className="space-y-1.5">
                <Label htmlFor="edit-phone">Phone</Label>
                <Input id="edit-phone" type="tel" value={editForm.phone} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-region">Region</Label>
                <Input id="edit-region" value={editForm.region} placeholder="e.g. Garstang, Lancaster" onChange={e => setEditForm(f => ({ ...f, region: e.target.value }))} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-dob">Date of Birth</Label>
                <Input id="edit-dob" type="date" value={editForm.dateOfBirth} onChange={e => setEditForm(f => ({ ...f, dateOfBirth: e.target.value }))} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-hire">Start Date</Label>
                <Input id="edit-hire" type="date" value={editForm.hireDate} onChange={e => setEditForm(f => ({ ...f, hireDate: e.target.value }))} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-ni">NI Number</Label>
                <Input id="edit-ni" value={editForm.niNumber} placeholder="e.g. AB123456C" onChange={e => setEditForm(f => ({ ...f, niNumber: e.target.value }))} className="font-mono" />
              </div>

              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="edit-address">Home Address</Label>
                <Input id="edit-address" value={editForm.address} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} />
              </div>
            </div>
          </div>

          <DialogFooter className="mt-4 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleEditSave} disabled={editSaving || !editForm.name || !editForm.email}>
              {editSaving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Assign Training Dialog ──────────────────────────────────────── */}
      <Dialog
        open={assignOpen}
        onOpenChange={open => {
          setAssignOpen(open);
          if (!open) { setSelectedCourseIds([]); setCourseSearch(""); }
        }}
      >
        <DialogContent className="sm:max-w-[520px] max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl flex items-center gap-2">
              <GraduationCap size={20} className="text-primary" />
              Assign Training to {trainee.name}
            </DialogTitle>
          </DialogHeader>

          <div className="relative mt-1 mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
            <Input
              placeholder="Search courses..."
              className="pl-9"
              value={courseSearch}
              onChange={e => setCourseSearch(e.target.value)}
            />
          </div>

          <div className="overflow-y-auto flex-1 -mx-6 px-6">
            {unassignedPublishedCourses.length === 0 ? (
              <div className="py-10 text-center text-muted-foreground">
                <BookOpen className="mx-auto h-10 w-10 text-muted mb-3" />
                <p className="text-sm font-medium">
                  {courseSearch
                    ? "No courses match your search"
                    : "All published courses are already assigned"}
                </p>
              </div>
            ) : (
              <div className="space-y-2 pb-2">
                {unassignedPublishedCourses.map(course => {
                  const checked = selectedCourseIds.includes(course.id);
                  return (
                    <label
                      key={course.id}
                      htmlFor={`course-${course.id}`}
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                        checked
                          ? "border-primary/50 bg-primary/5"
                          : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <Checkbox
                        id={`course-${course.id}`}
                        checked={checked}
                        onCheckedChange={() => toggleCourse(course.id)}
                        className="mt-0.5 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground leading-snug">{course.title}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          <span>{course.category}</span>
                          <span>·</span>
                          <span>{course.durationMinutes} min</span>
                          {course.lessonCount != null && (
                            <>
                              <span>·</span>
                              <span>{course.lessonCount} lessons</span>
                            </>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <DialogFooter className="mt-4 border-t border-border pt-4 flex-row justify-between items-center">
            <span className="text-sm text-muted-foreground">
              {selectedCourseIds.length > 0
                ? `${selectedCourseIds.length} course${selectedCourseIds.length > 1 ? "s" : ""} selected`
                : "Select courses to assign"}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setAssignOpen(false)}>Cancel</Button>
              <Button
                onClick={handleAssign}
                disabled={selectedCourseIds.length === 0 || assigning}
                data-testid="button-confirm-assign"
              >
                {assigning ? "Assigning..." : `Assign${selectedCourseIds.length > 0 ? ` (${selectedCourseIds.length})` : ""}`}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Remove Confirmation ─────────────────────────────────────────── */}
      <AlertDialog open={!!removeTarget} onOpenChange={open => { if (!open) setRemoveTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this course?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove <strong>"{removeTarget?.title}"</strong> from {trainee.name}'s training record, including any progress they've made. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemove}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

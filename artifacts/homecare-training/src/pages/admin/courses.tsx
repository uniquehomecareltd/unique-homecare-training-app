import React, { useEffect, useState } from "react";
import { 
  useListCourses,
  useCreateCourse,
  useUpdateCourse,
  useDeleteCourse,
  useGetDocumentVersionRetention,
  useUpdateDocumentVersionRetention,
  getGetDocumentVersionRetentionQueryKey,
  useGetExpiryReminderWindow,
  useUpdateExpiryReminderWindow,
  getGetExpiryReminderWindowQueryKey,
  useListTrainingTopics,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Settings, Plus, Edit2, Trash2, CheckCircle2, AlertCircle, Save, ShieldCheck, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { WorkbookEditor } from "./workbook-editor";
import { Link } from "wouter";
import { ListChecks } from "lucide-react";
import { LEGACY_CATEGORIES } from "@/lib/training-requirements";
import { DeliveryBadge } from "@/components/topic-badges";

export default function AdminCourses() {
  const { data: courses, isLoading } = useListCourses();
  const {
    data: documentVersionRetention,
    isLoading: isDocumentVersionRetentionLoading,
    isError: isDocumentVersionRetentionError,
    refetch: refetchDocumentVersionRetention,
  } = useGetDocumentVersionRetention();
  const {
    data: expiryReminderWindow,
    isLoading: isExpiryReminderWindowLoading,
    isError: isExpiryReminderWindowError,
    refetch: refetchExpiryReminderWindow,
  } = useGetExpiryReminderWindow();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: topics } = useListTrainingTopics();
  const officialCategories = Array.from(new Set((topics ?? []).map(t => t.category)));
  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse();
  const deleteCourse = useDeleteCourse();
  const updateDocumentVersionRetention = useUpdateDocumentVersionRetention();
  const updateExpiryReminderWindow = useUpdateExpiryReminderWindow();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<any>(null);
  const [workbookCourse, setWorkbookCourse] = useState<{ id: number; title: string } | null>(null);
  
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "Safety",
    audience: "all" as "all" | "managers",
    status: "draft" as any,
    durationMinutes: 30,
    renewalMonths: "" as string,
  });
  const [quizIntegrityLoading, setQuizIntegrityLoading] = useState(false);
  const [quizIntegrityResult, setQuizIntegrityResult] = useState<{
    checkedAt: string;
    totalCoursesScanned: number;
    flaggedCourseCount: number;
    findings: Array<{
      courseId: number;
      courseTitle: string;
      courseStatus: string;
      deliveryMode: string;
      questionCount: number;
      issues: Array<{ code: string; message: string }>;
    }>;
  } | null>(null);
  const [maxDocumentVersions, setMaxDocumentVersions] = useState("");
  const [expiryReminderDays, setExpiryReminderDays] = useState("");

  useEffect(() => {
    if (documentVersionRetention) {
      setMaxDocumentVersions(String(documentVersionRetention.maxDocumentVersions));
    }
  }, [documentVersionRetention]);

  useEffect(() => {
    if (expiryReminderWindow) {
      setExpiryReminderDays(String(expiryReminderWindow.expiryReminderDays));
    }
  }, [expiryReminderWindow]);

  const handleDocumentVersionRetentionSave = (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(maxDocumentVersions);
    if (!Number.isSafeInteger(value) || value < 1 || value > 2_147_483_647) {
      toast({
        title: "Enter a whole number between 1 and 2147483647",
        variant: "destructive",
      });
      return;
    }

    updateDocumentVersionRetention.mutate(
      { data: { maxDocumentVersions: value } },
      {
        onSuccess: (updatedSetting) => {
          queryClient.setQueryData(
            getGetDocumentVersionRetentionQueryKey(),
            updatedSetting,
          );
          setMaxDocumentVersions(String(updatedSetting.maxDocumentVersions));
          toast({ title: "Document version limit updated" });
        },
        onError: () => {
          toast({
            title: "Could not update the document version limit",
            variant: "destructive",
          });
        },
      },
    );
  };

  const handleExpiryReminderWindowSave = (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(expiryReminderDays);
    if (!Number.isSafeInteger(value) || value < 1 || value > 365) {
      toast({
        title: "Enter a whole number between 1 and 365",
        variant: "destructive",
      });
      return;
    }

    updateExpiryReminderWindow.mutate(
      { data: { expiryReminderDays: value } },
      {
        onSuccess: (updatedSetting) => {
          queryClient.setQueryData(
            getGetExpiryReminderWindowQueryKey(),
            updatedSetting,
          );
          setExpiryReminderDays(String(updatedSetting.expiryReminderDays));
          toast({ title: "Expiry reminder lead time updated" });
        },
        onError: () => {
          toast({
            title: "Could not update the expiry reminder lead time",
            variant: "destructive",
          });
        },
      },
    );
  };

  const handleRunQuizIntegrityCheck = async () => {
    setQuizIntegrityLoading(true);
    try {
      const res = await fetch("/api/governance/quiz-integrity-check", { credentials: "include" });
      if (!res.ok) throw new Error("Quiz integrity check failed");
      const data = await res.json();
      setQuizIntegrityResult(data);
    } catch {
      toast({
        title: "Could not run Quiz Integrity Check",
        variant: "destructive",
      });
    } finally {
      setQuizIntegrityLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingCourse(null);
    setFormData({
      title: "",
      description: "",
      category: "Safety",
      audience: "all",
      status: "draft",
      durationMinutes: 30,
      renewalMonths: "",
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (course: any) => {
    setEditingCourse(course);
    setFormData({
      title: course.title,
      description: course.description || "",
      category: course.category,
      audience: course.audience,
      status: course.status,
      durationMinutes: course.durationMinutes,
      renewalMonths: course.renewalMonths ? String(course.renewalMonths) : "",
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedRenewal = formData.renewalMonths.trim();
    let parsedRenewal: number | null = null;
    if (trimmedRenewal !== "") {
      const num = Number(trimmedRenewal);
      if (!Number.isInteger(num) || num < 1 || num > 120) {
        toast({
          title: "Renewal period must be a whole number of months between 1 and 120 (or left blank)",
          variant: "destructive",
        });
        return;
      }
      parsedRenewal = num;
    }
    const payload = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      audience: formData.audience,
      status: formData.status,
      durationMinutes: formData.durationMinutes,
      renewalMonths: parsedRenewal,
    };

    if (editingCourse) {
      updateCourse.mutate({
        id: editingCourse.id,
        data: payload
      }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
          queryClient.invalidateQueries({ queryKey: [`/api/courses/${editingCourse.id}`] });
          queryClient.invalidateQueries({ queryKey: ["/api/training-topics"] });
          setIsFormOpen(false);
          toast({ title: "Course updated successfully" });
        },
        onError: (error) => {
          toast({
            title: "Could not save course",
            description: (error instanceof Error ? error.message : "") + (formData.status === "published" ? " Mapped drafts publish only when every mapping is reviewed against the current content and marked substantive. Partial mappings cannot count as full coverage, so remove or upgrade them first." : ""),
            variant: "destructive",
          });
        }
      });
    } else {
      createCourse.mutate({
        data: payload
      }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
          setIsFormOpen(false);
          toast({ title: "Course created successfully" });
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this course? This action cannot be undone.")) {
      deleteCourse.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
          toast({ title: "Course deleted" });
        }
      });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-foreground mb-2 flex items-center gap-3">
            <Settings className="text-primary" /> Admin Settings
          </h1>
          <p className="text-muted-foreground">Manage the course catalog, content, and system settings.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href="/admin/training-coverage" data-testid="link-training-coverage"><ListChecks size={16} className="mr-2" /> Training coverage</Link>
          </Button>
          <Button onClick={handleOpenCreate} data-testid="button-create-course">
            <Plus size={16} className="mr-2" /> New Course
          </Button>
        </div>
      </div>

      <Card className="border-none shadow-sm" data-testid="panel-quiz-integrity-check">
        <CardHeader className="bg-muted/30 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-primary" />
              Quiz Integrity Check (Read-Only)
            </CardTitle>
            <CardDescription>
              Scans all published and draft courses for missing quizzes, low question counts (fewer than 5), or outdated UK care terminology. Does not modify any course or quiz.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleRunQuizIntegrityCheck}
            disabled={quizIntegrityLoading}
            data-testid="button-run-quiz-integrity-check"
          >
            <RefreshCw size={15} className={`mr-2 ${quizIntegrityLoading ? "animate-spin" : ""}`} />
            {quizIntegrityLoading ? "Scanning…" : "Run Quiz Integrity Check"}
          </Button>
        </CardHeader>
        {quizIntegrityResult && (
          <CardContent className="pt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="outline">
                Scanned {quizIntegrityResult.totalCoursesScanned} courses ({quizIntegrityResult.checkedAt})
              </Badge>
              {quizIntegrityResult.flaggedCourseCount === 0 ? (
                <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">
                  All quizzes passed checks
                </Badge>
              ) : (
                <Badge variant="destructive">
                  {quizIntegrityResult.flaggedCourseCount} course{quizIntegrityResult.flaggedCourseCount === 1 ? "" : "s"} flagged
                </Badge>
              )}
            </div>
            {quizIntegrityResult.findings.length > 0 && (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {quizIntegrityResult.findings.map((finding) => (
                  <div key={finding.courseId} className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-foreground">{finding.courseTitle}</span>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="text-[11px] capitalize">{finding.courseStatus}</Badge>
                        <Badge variant="secondary" className="text-[11px]">{finding.questionCount} questions</Badge>
                      </div>
                    </div>
                    <ul className="list-disc pl-5 text-xs text-amber-950 space-y-0.5">
                      {finding.issues.map((issue, idx) => (
                        <li key={idx}>{issue.message}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        )}
      </Card>

      <Card className="border-none shadow-sm">
        <CardHeader className="bg-muted/30 border-b border-border">
          <CardTitle>Document version history</CardTitle>
          <CardDescription>
            Choose how many saved snapshots to keep for each client document.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {isDocumentVersionRetentionLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : isDocumentVersionRetentionError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <p className="text-sm font-medium text-foreground">
                We could not load the document version setting.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => refetchDocumentVersionRetention()}
              >
                Try again
              </Button>
            </div>
          ) : (
            <form
              className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
              onSubmit={handleDocumentVersionRetentionSave}
            >
              <div className="max-w-sm space-y-2">
                <Label htmlFor="max-document-versions">Versions to keep per document</Label>
                <Input
                  id="max-document-versions"
                  data-testid="input-max-document-versions"
                  type="number"
                  min="1"
                  max="2147483647"
                  step="1"
                  inputMode="numeric"
                  value={maxDocumentVersions}
                  onChange={(event) => setMaxDocumentVersions(event.target.value)}
                  disabled={updateDocumentVersionRetention.isPending}
                  required
                />
                <p className="text-sm text-muted-foreground">
                  This applies to snapshots saved from now on. Existing history is unchanged.
                </p>
              </div>
              <Button
                type="submit"
                data-testid="button-save-document-version-limit"
                disabled={updateDocumentVersionRetention.isPending}
              >
                <Save size={16} className="mr-2" />
                {updateDocumentVersionRetention.isPending ? "Saving..." : "Save limit"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm">
        <CardHeader className="bg-muted/30 border-b border-border">
          <CardTitle>Expiry reminders</CardTitle>
          <CardDescription>
            Choose how far in advance admins are warned about practical reviews and external certificate renewals.
            Overdue alerts remain enabled.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {isExpiryReminderWindowLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : isExpiryReminderWindowError ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <p className="text-sm font-medium text-foreground">
                We could not load the expiry reminder setting.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => refetchExpiryReminderWindow()}
              >
                Try again
              </Button>
            </div>
          ) : (
            <form
              className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
              onSubmit={handleExpiryReminderWindowSave}
            >
              <div className="max-w-sm space-y-2">
                <Label htmlFor="expiry-reminder-days">Days before expiry</Label>
                <Input
                  id="expiry-reminder-days"
                  data-testid="input-expiry-reminder-days"
                  type="number"
                  min="1"
                  max="365"
                  step="1"
                  inputMode="numeric"
                  value={expiryReminderDays}
                  onChange={(event) => setExpiryReminderDays(event.target.value)}
                  disabled={updateExpiryReminderWindow.isPending}
                  required
                />
                <p className="text-sm text-muted-foreground">
                  Enter 1–365 days. This changes reminder timing only, not any recorded expiry date.
                </p>
              </div>
              <Button
                type="submit"
                data-testid="button-save-expiry-reminder-days"
                disabled={updateExpiryReminderWindow.isPending}
              >
                <Save size={16} className="mr-2" />
                {updateExpiryReminderWindow.isPending ? "Saving..." : "Save timing"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm">
        <CardHeader className="bg-muted/30 border-b border-border">
          <CardTitle>Course Catalog</CardTitle>
          <CardDescription>All courses currently in the system</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="divide-y divide-border">
              {[1, 2, 3].map(i => (
                <div key={i} className="p-4 flex items-center justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          ) : courses && courses.length > 0 ? (
            <div className="divide-y divide-border">
              {courses.map(course => (
                <div key={course.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group hover:bg-muted/20 transition-colors">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-semibold text-foreground">{course.title}</h3>
                      <Badge variant={course.status === 'published' ? 'default' : 'outline'} className={course.status === 'published' ? 'bg-primary/10 text-primary border-primary/20' : ''}>
                        {course.status}
                      </Badge>
                      {course.category === 'Client Briefing' && (
                        <Badge variant="secondary" className="text-xs">Client Briefing</Badge>
                      )}
                      {course.audience === 'managers' && <Badge variant="secondary">Managers only</Badge>}
                      <DeliveryBadge mode={course.deliveryMode} />
                    </div>
                    <p className="text-sm text-muted-foreground flex items-center gap-3">
                      <span>{course.category}</span>
                      <span>•</span>
                      <span>{course.durationMinutes} mins</span>
                      <span>•</span>
                      <span>{course.lessonCount || 0} lessons</span>
                      <span>•</span>
                      <span>{course.topicIds?.length ? `${course.topicIds.length} topic${course.topicIds.length === 1 ? "" : "s"}` : "No topics"}</span>
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {course.clientId == null && (
                      <Button variant="outline" size="sm" onClick={() => setWorkbookCourse({ id: course.id, title: course.title })}>
                        Edit workbooks
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(course)} data-testid={`button-edit-course-${course.id}`}>
                      <Edit2 size={16} className="text-muted-foreground hover:text-foreground" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(course.id)} data-testid={`button-delete-course-${course.id}`}>
                      <Trash2 size={16} className="text-destructive hover:text-destructive/80" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-muted-foreground">
              <AlertCircle className="mx-auto h-12 w-12 text-muted mb-3" />
              <p>No courses found. Create your first course to get started.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">{editingCourse ? "Edit Course" : "Create New Course"}</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Course Title</Label>
              <Input 
                id="title" 
                value={formData.title} 
                onChange={(e) => setFormData({...formData, title: e.target.value})} 
                required 
                placeholder="e.g., Advanced Patient Mobility"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea 
                id="description" 
                value={formData.description} 
                onChange={(e) => setFormData({...formData, description: e.target.value})} 
                rows={3}
                placeholder="Brief overview of what trainees will learn..."
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select value={formData.category} onValueChange={(val) => setFormData({...formData, category: val})}>
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from(new Set([...officialCategories, ...LEGACY_CATEGORIES, formData.category].filter(Boolean))).map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}{officialCategories.includes(cat) ? "" : LEGACY_CATEGORIES.includes(cat) ? " (legacy)" : ""}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="duration">Estimated Duration (mins)</Label>
                <Input 
                  id="duration" 
                  type="number" 
                  min="5" 
                  value={formData.durationMinutes} 
                  onChange={(e) => setFormData({...formData, durationMinutes: parseInt(e.target.value) || 0})} 
                  required 
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="renewalMonths">Renewal period (months, optional)</Label>
              <Input
                id="renewalMonths"
                type="number"
                min="1"
                max="120"
                placeholder="e.g. 12 for annual mandatory (leave blank for none)"
                value={formData.renewalMonths}
                onChange={(e) => setFormData({ ...formData, renewalMonths: e.target.value })}
                data-testid="input-course-renewal-months"
              />
              <p className="text-xs text-muted-foreground">
                Applies to future completions and display where no saved renewal date exists. Existing saved renewal dates are never overwritten.
              </p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="audience">Who can take this course?</Label>
              <Select value={formData.audience} onValueChange={(val: "all" | "managers") => setFormData({ ...formData, audience: val })}>
                <SelectTrigger id="audience"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All staff</SelectItem>
                  <SelectItem value="managers">People managing carers (and admins)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(val: any) => setFormData({...formData, status: val})}>
                <SelectTrigger id="status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft (Hidden)</SelectItem>
                  <SelectItem value="published">Published (Visible)</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              Curriculum topics are mapped separately after content review.{" "}
              <Link href={editingCourse ? `/admin/training-coverage?courseId=${editingCourse.id}` : "/admin/training-coverage"} className="text-primary underline" onClick={() => setIsFormOpen(false)}>Open training coverage{editingCourse ? " for this course" : ""}</Link>
              {editingCourse?.topicIds?.length ? ` · currently mapped to ${editingCourse.topicIds.length} topic(s). Mapped drafts can only be published once their current content is approved.` : ""}
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createCourse.isPending || updateCourse.isPending} data-testid="button-save-course">
                {createCourse.isPending || updateCourse.isPending ? 'Saving...' : 'Save Course'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {workbookCourse && <WorkbookEditor key={workbookCourse.id} course={workbookCourse} onClose={() => setWorkbookCourse(null)} />}
    </div>
  );
}

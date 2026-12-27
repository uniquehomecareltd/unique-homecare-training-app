import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  useGetClient,
  useUpdateClient,
  useCreateClientDocument,
  useUpdateClientDocument,
  useDeleteClientDocument,
  useGenerateClientTraining,
  useListUsers,
  useGetClientAssignments,
  useSetClientAssignments,
  useListDocumentVersions,
  useRestoreDocumentVersion,
  useGetDocumentVersion,
  useUpdateDocumentVersion,
  getGetClientQueryKey,
  getGetClientAssignmentsQueryKey,
  getListDocumentVersionsQueryKey,
  getGetDocumentVersionQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Save,
  Wand2,
  FileText,
  AlertCircle,
  AlertTriangle,
  Loader2,
  Users,
  UserCheck,
  History,
  RotateCcw,
  Eye,
  Pencil,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface DocDraft {
  content: string;
  label: string;
  versionLabel?: string;
  savedAt: number;
}

interface DiffRow {
  left: string | null;
  right: string | null;
  type: "unchanged" | "removed" | "added";
}

function getContentLines(content: string): string[] {
  return content.split(/\r?\n/);
}

function createSideBySideDiff(previousContent: string, currentContent: string): DiffRow[] {
  const previousLines = getContentLines(previousContent);
  const currentLines = getContentLines(currentContent);
  const lcs = Array.from(
    { length: previousLines.length + 1 },
    () => new Uint32Array(currentLines.length + 1),
  );

  for (let previousIndex = previousLines.length - 1; previousIndex >= 0; previousIndex -= 1) {
    for (let currentIndex = currentLines.length - 1; currentIndex >= 0; currentIndex -= 1) {
      lcs[previousIndex][currentIndex] = previousLines[previousIndex] === currentLines[currentIndex]
        ? lcs[previousIndex + 1][currentIndex + 1] + 1
        : Math.max(lcs[previousIndex + 1][currentIndex], lcs[previousIndex][currentIndex + 1]);
    }
  }

  const rows: DiffRow[] = [];
  let previousIndex = 0;
  let currentIndex = 0;

  while (previousIndex < previousLines.length || currentIndex < currentLines.length) {
    if (
      previousIndex < previousLines.length &&
      currentIndex < currentLines.length &&
      previousLines[previousIndex] === currentLines[currentIndex]
    ) {
      rows.push({ left: previousLines[previousIndex], right: currentLines[currentIndex], type: "unchanged" });
      previousIndex += 1;
      currentIndex += 1;
    } else if (
      previousIndex < previousLines.length &&
      (currentIndex >= currentLines.length || lcs[previousIndex + 1][currentIndex] >= lcs[previousIndex][currentIndex + 1])
    ) {
      rows.push({ left: previousLines[previousIndex], right: null, type: "removed" });
      previousIndex += 1;
    } else {
      rows.push({ left: null, right: currentLines[currentIndex], type: "added" });
      currentIndex += 1;
    }
  }

  return rows;
}

function getDraftKey(clientId: number, docId: number) {
  return `doc-draft-${clientId}-${docId}`;
}

function saveDraft(clientId: number, docId: number, content: string, label: string, versionLabel?: string) {
  try {
    localStorage.setItem(getDraftKey(clientId, docId), JSON.stringify({
      content,
      label,
      versionLabel,
      savedAt: Date.now(),
    } satisfies DocDraft));
  } catch {
    // localStorage unavailable or quota exceeded
  }
}

function clearDraft(clientId: number, docId: number) {
  try {
    localStorage.removeItem(getDraftKey(clientId, docId));
  } catch {
    // ignore
  }
}

function readDraft(clientId: number, docId: number): DocDraft | null {
  try {
    const raw = localStorage.getItem(getDraftKey(clientId, docId));
    return raw ? (JSON.parse(raw) as DocDraft) : null;
  } catch {
    return null;
  }
}

function formatRelativeTime(dateStr: string | Date): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  const diffWeeks = Math.floor(diffDays / 7);
  const diffMonths = Math.floor(diffDays / 30);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins} minute${diffMins === 1 ? "" : "s"} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
  if (diffWeeks < 5) return `${diffWeeks} week${diffWeeks === 1 ? "" : "s"} ago`;
  if (diffMonths < 12) return `${diffMonths} month${diffMonths === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

const DEFAULT_STALENESS_THRESHOLD_DAYS = 90;
const STALENESS_THRESHOLD_OPTIONS = [30, 60, 90, 180] as const;

function isDocumentStale(dateStr: string | Date, thresholdDays: number): boolean {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffDays = diffMs / 86400000;
  return diffDays >= thresholdDays;
}

interface Props {
  params: { id: string };
}

export default function AdminClientDetail({ params }: Props) {
  const clientId = Number(params.id);
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: client, isLoading } = useGetClient(clientId);
  const updateClient = useUpdateClient();
  const createDoc = useCreateClientDocument();
  const updateDoc = useUpdateClientDocument();
  const deleteDoc = useDeleteClientDocument();
  const generateTraining = useGenerateClientTraining();
  const [aiEnabled, setAiEnabled] = useState(false);

  useEffect(() => {
    fetch("/api/features", { credentials: "include" })
      .then((res) => res.ok ? res.json() as Promise<{ ai?: boolean }> : { ai: false })
      .then((data) => setAiEnabled(data.ai === true))
      .catch(() => setAiEnabled(false));
  }, []);
  const { data: allUsers } = useListUsers();
  const { data: currentAssignments } = useGetClientAssignments(clientId);
  const setAssignments = useSetClientAssignments();

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    dateOfBirth: "",
    notes: "",
    stalenessThresholdDays: "default",
  });

  const [editingAssignments, setEditingAssignments] = useState(false);
  const [assignmentUserIds, setAssignmentUserIds] = useState<Set<number>>(new Set());

  const staff = (allUsers ?? []).filter(u => u.role === "trainee" || u.role === "admin").sort((a, b) => a.name.localeCompare(b.name));
  const assignedIds = new Set((currentAssignments ?? []).map(u => u.id));

  const handleOpenAssignments = () => {
    setAssignmentUserIds(new Set(assignedIds));
    setEditingAssignments(true);
  };

  const handleToggleUser = (userId: number) => {
    setAssignmentUserIds(prev => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const handleSaveAssignments = () => {
    setAssignments.mutate(
      { id: clientId, data: { userIds: Array.from(assignmentUserIds) } },
      {
        onSuccess: (result) => {
          queryClient.invalidateQueries({ queryKey: getGetClientAssignmentsQueryKey(clientId) });
          setEditingAssignments(false);
          const notifiedCount = result.notifiedCount ?? 0;
          toast({
            title: "Staff assignments updated",
            description: notifiedCount > 0
              ? `${notifiedCount} staff member${notifiedCount === 1 ? "" : "s"} notified of their new assignment.`
              : undefined,
          });
        },
        onError: () => toast({ title: "Failed to update assignments", variant: "destructive" }),
      }
    );
  };

  const [showAddDoc, setShowAddDoc] = useState(false);
  const [newDoc, setNewDoc] = useState({
    documentType: "care_plan" as "care_plan" | "risk_assessment",
    label: "",
    content: "",
  });

  const [editingDocId, setEditingDocId] = useState<number | null>(null);
  const [editingDocContent, setEditingDocContent] = useState("");
  const [editingDocLabel, setEditingDocLabel] = useState("");
  const [editingVersionLabel, setEditingVersionLabel] = useState("");
  const [docHasUnsavedChanges, setDocHasUnsavedChanges] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editVersionRef = useRef(0);
  const docHasUnsavedChangesRef = useRef(false);

  const [pendingDrafts, setPendingDrafts] = useState<Map<number, DocDraft>>(new Map());

  const [historyDocId, setHistoryDocId] = useState<number | null>(null);
  const [previewVersionId, setPreviewVersionId] = useState<number | null>(null);
  const [showChanges, setShowChanges] = useState(false);
  const restoreVersion = useRestoreDocumentVersion();
  const updateVersion = useUpdateDocumentVersion();
  const [editingVersionNoteId, setEditingVersionNoteId] = useState<number | null>(null);
  const [editingVersionNote, setEditingVersionNote] = useState("");

  const { data: documentVersions, isLoading: versionsLoading } = useListDocumentVersions(
    clientId,
    historyDocId ?? 0,
    { query: { enabled: historyDocId !== null, queryKey: getListDocumentVersionsQueryKey(clientId, historyDocId ?? 0) } }
  );

  const { data: previewVersion, isLoading: previewLoading } = useGetDocumentVersion(
    clientId,
    historyDocId ?? 0,
    previewVersionId ?? 0,
    { query: { enabled: historyDocId !== null && previewVersionId !== null, queryKey: getGetDocumentVersionQueryKey(clientId, historyDocId ?? 0, previewVersionId ?? 0) } }
  );

  const currentDocumentContent = client?.documents?.find(
    (document) => document.id === historyDocId,
  )?.content ?? "";
  const diffRows = useMemo(
    () => previewVersion
      ? createSideBySideDiff(previewVersion.content, currentDocumentContent)
      : [],
    [previewVersion, currentDocumentContent],
  );

  const invalidateClient = () => queryClient.invalidateQueries({ queryKey: getGetClientQueryKey(clientId) });

  useEffect(() => {
    if (!client?.documents) return;
    const drafts = new Map<number, DocDraft>();
    for (const doc of client.documents) {
      const draft = readDraft(clientId, doc.id);
      if (draft && (draft.content !== doc.content || draft.label !== doc.label || draft.versionLabel?.trim())) {
        drafts.set(doc.id, draft);
      }
    }
    setPendingDrafts(drafts);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client?.documents]);

  useEffect(() => {
    docHasUnsavedChangesRef.current = docHasUnsavedChanges;
  }, [docHasUnsavedChanges]);

  useEffect(() => {
    const CONFIRM_MSG = "You have unsaved changes. Leave without saving?";

    const beforeUnloadHandler = (e: BeforeUnloadEvent) => {
      if (docHasUnsavedChangesRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    const originalPushState = window.history.pushState.bind(window.history);
    window.history.pushState = function(...args: Parameters<typeof window.history.pushState>) {
      if (!docHasUnsavedChangesRef.current) return originalPushState(...args);
      if (!confirm(CONFIRM_MSG)) return;
      setDocHasUnsavedChanges(false);
      return originalPushState(...args);
    };

    let handlingPopState = false;
    const handlePopState = () => {
      if (handlingPopState) return;
      if (!docHasUnsavedChangesRef.current) return;
      if (!confirm(CONFIRM_MSG)) {
        handlingPopState = true;
        window.history.go(1);
        setTimeout(() => { handlingPopState = false; }, 200);
      } else {
        setDocHasUnsavedChanges(false);
      }
    };

    window.addEventListener("beforeunload", beforeUnloadHandler);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("beforeunload", beforeUnloadHandler);
      window.history.pushState = originalPushState;
      window.removeEventListener("popstate", handlePopState);
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scheduleAutoSave = useCallback((docId: number, label: string, content: string, versionLabel?: string) => {
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      const versionAtSend = editVersionRef.current;
      setAutoSaveStatus("saving");
      updateDoc.mutate(
        { id: clientId, docId, data: { label, content, versionLabel: versionLabel?.trim() || undefined } },
        {
          onSuccess: () => {
            invalidateClient();
            if (editVersionRef.current === versionAtSend) {
              clearDraft(clientId, docId);
              setPendingDrafts(prev => { const next = new Map(prev); next.delete(docId); return next; });
              setDocHasUnsavedChanges(false);
              setEditingVersionLabel("");
              setAutoSaveStatus("saved");
              setTimeout(() => setAutoSaveStatus("idle"), 2500);
            } else {
              setAutoSaveStatus("idle");
            }
          },
          onError: () => {
            setAutoSaveStatus("idle");
          },
        }
      );
    }, 2000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  const clearAutoSave = () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  };

  const handleEditProfile = () => {
    if (!client) return;
    setProfileForm({
      name: client.name,
      dateOfBirth: client.dateOfBirth ?? "",
      notes: client.notes ?? "",
      stalenessThresholdDays: client.stalenessThresholdDays?.toString() ?? "default",
    });
    setEditingProfile(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedThreshold = STALENESS_THRESHOLD_OPTIONS.find(
      (days) => days.toString() === profileForm.stalenessThresholdDays,
    );
    updateClient.mutate(
      {
        id: clientId,
        data: {
          name: profileForm.name,
          dateOfBirth: profileForm.dateOfBirth || undefined,
          notes: profileForm.notes || undefined,
          stalenessThresholdDays: selectedThreshold ?? null,
        },
      },
      {
        onSuccess: () => {
          invalidateClient();
          setEditingProfile(false);
          toast({ title: "Profile updated" });
        },
        onError: () => toast({ title: "Failed to update profile", variant: "destructive" }),
      }
    );
  };

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newDoc.documentType === "care_plan" && !newDoc.label ? "Care Plan" : newDoc.label;
    createDoc.mutate(
      {
        id: clientId,
        data: {
          documentType: newDoc.documentType,
          label,
          content: newDoc.content,
          orderIndex: (client?.documents?.length ?? 0),
        },
      },
      {
        onSuccess: () => {
          invalidateClient();
          setShowAddDoc(false);
          setNewDoc({ documentType: "care_plan", label: "", content: "" });
          toast({ title: "Document added" });
        },
        onError: () => toast({ title: "Failed to add document", variant: "destructive" }),
      }
    );
  };

  const handleSaveDocContent = (docId: number) => {
    clearAutoSave();
    const versionAtSend = editVersionRef.current;
    updateDoc.mutate(
      {
        id: clientId,
        docId,
        data: {
          label: editingDocLabel,
          content: editingDocContent,
          versionLabel: editingVersionLabel.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          if (editVersionRef.current === versionAtSend) {
            clearDraft(clientId, docId);
            setPendingDrafts(prev => { const next = new Map(prev); next.delete(docId); return next; });
          }
          invalidateClient();
          setEditingDocId(null);
          setDocHasUnsavedChanges(false);
          setAutoSaveStatus("idle");
          toast({ title: "Document saved" });
        },
        onError: () => toast({ title: "Failed to save document", variant: "destructive" }),
      }
    );
  };

  const handleCancelEditDoc = () => {
    if (docHasUnsavedChanges && !confirm("Discard unsaved changes?")) return;
    clearAutoSave();
    setEditingDocId(null);
    setDocHasUnsavedChanges(false);
    setAutoSaveStatus("idle");
  };

  const handleOpenEditDoc = (
    docId: number,
    content: string,
    label: string,
    fromDraft = false,
    versionLabel = "",
  ) => {
    setEditingDocId(docId);
    setEditingDocContent(content);
    setEditingDocLabel(label);
    setEditingVersionLabel(versionLabel);
    setDocHasUnsavedChanges(fromDraft);
    setAutoSaveStatus("idle");
    editVersionRef.current = 0;
  };

  const handleRestoreDraft = (docId: number) => {
    const draft = pendingDrafts.get(docId);
    if (!draft) return;
    handleOpenEditDoc(docId, draft.content, draft.label, true, draft.versionLabel);
  };

  const handleDiscardDraft = (docId: number) => {
    clearDraft(clientId, docId);
    setPendingDrafts(prev => { const next = new Map(prev); next.delete(docId); return next; });
  };

  const wordCount = (text: string) =>
    text.trim() ? text.trim().split(/\s+/).length : 0;

  const handleDeleteDoc = (docId: number, label: string) => {
    if (!confirm(`Delete "${label}"? This cannot be undone.`)) return;
    deleteDoc.mutate(
      { id: clientId, docId },
      {
        onSuccess: () => {
          invalidateClient();
          toast({ title: "Document deleted" });
        },
        onError: () => toast({ title: "Failed to delete document", variant: "destructive" }),
      }
    );
  };

  const handleRestoreVersion = (versionId: number, docId: number) => {
    if (!confirm("Restore this version? The current content will be saved to history first.")) return;
    restoreVersion.mutate(
      { id: clientId, docId, versionId },
      {
        onSuccess: () => {
          invalidateClient();
          queryClient.invalidateQueries({ queryKey: getListDocumentVersionsQueryKey(clientId, docId) });
          setHistoryDocId(null);
          toast({ title: "Version restored" });
        },
        onError: () => toast({ title: "Failed to restore version", variant: "destructive" }),
      }
    );
  };

  const handleOpenVersionPreview = (versionId: number) => {
    setPreviewVersionId(versionId);
    setShowChanges(false);
  };

  const handleStartEditVersionNote = (versionId: number, label: string) => {
    setEditingVersionNoteId(versionId);
    setEditingVersionNote(label);
  };

  const handleSaveVersionNote = (versionId: number, docId: number) => {
    const label = editingVersionNote.trim();
    if (!label) {
      toast({ title: "Enter a version note", variant: "destructive" });
      return;
    }

    updateVersion.mutate(
      { id: clientId, docId, versionId, data: { label } },
      {
        onSuccess: (updatedVersion) => {
          queryClient.setQueryData(
            getListDocumentVersionsQueryKey(clientId, docId),
            (versions: typeof documentVersions) => versions?.map(
              (version) => version.id === updatedVersion.id
                ? { ...version, label: updatedVersion.label }
                : version,
            ),
          );
          queryClient.setQueryData(
            getGetDocumentVersionQueryKey(clientId, docId, versionId),
            updatedVersion,
          );
          setEditingVersionNoteId(null);
          toast({ title: "Version note updated" });
        },
        onError: () => toast({ title: "Failed to update version note", variant: "destructive" }),
      },
    );
  };

  const handleGenerateTraining = () => {
    if (!client?.documents?.length) {
      toast({ title: "Add documents first", description: "Please add a care plan or risk assessment before generating training.", variant: "destructive" });
      return;
    }
    if (!confirm("This will call AI to generate a draft training course. This may take up to 30 seconds. Continue?")) return;

    generateTraining.mutate(
      { id: clientId },
      {
        onSuccess: (data) => {
          toast({ title: "Training draft generated!", description: "Redirecting to the course editor..." });
          queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
          navigate(`/admin/courses`);
        },
        onError: (err: any) => {
          const message = err?.response?.data?.error ?? "Failed to generate training. Please try again.";
          toast({ title: "Generation failed", description: message, variant: "destructive" });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!client) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <AlertCircle className="mx-auto h-12 w-12 mb-3" />
        <p>Client not found.</p>
      </div>
    );
  }

  const carePlan = client.documents?.find((d) => d.documentType === "care_plan");
  const riskAssessments = client.documents?.filter((d) => d.documentType === "risk_assessment") ?? [];
  const stalenessThresholdDays = client.stalenessThresholdDays ?? DEFAULT_STALENESS_THRESHOLD_DAYS;
  const usesDefaultStalenessThreshold = client.stalenessThresholdDays == null;
  const removedLineCount = diffRows.filter((row) => row.type === "removed").length;
  const addedLineCount = diffRows.filter((row) => row.type === "added").length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/admin/clients")}
        >
          <ArrowLeft size={16} className="mr-1" /> Back to Clients
        </Button>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-foreground mb-2">{client.name}</h1>
          {client.dateOfBirth && <p className="text-muted-foreground">DOB: {client.dateOfBirth}</p>}
        </div>
        {aiEnabled && (
        <Button
          onClick={handleGenerateTraining}
          disabled={generateTraining.isPending}
          className="bg-primary hover:bg-primary/90"
          data-testid="button-generate-training"
        >
          {generateTraining.isPending ? (
            <><Loader2 size={16} className="mr-2 animate-spin" /> Generating…</>
          ) : (
            <><Wand2 size={16} className="mr-2" /> Generate Training Draft</>
          )}
        </Button>
        )}
      </div>

      {aiEnabled && generateTraining.isPending && (
        <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 flex items-center gap-3">
          <Loader2 size={20} className="animate-spin text-primary" />
          <div>
            <p className="font-medium text-foreground">Generating training course with AI…</p>
            <p className="text-sm text-muted-foreground">This may take up to 30 seconds. Please wait.</p>
          </div>
        </div>
      )}

      <Card className="border-none shadow-sm">
        <CardHeader className="bg-muted/30 border-b border-border flex-row items-start justify-between">
          <div>
            <CardTitle>Client Profile</CardTitle>
            <CardDescription>Basic information about this service user</CardDescription>
          </div>
          {!editingProfile && (
            <Button variant="ghost" size="sm" onClick={handleEditProfile}>Edit</Button>
          )}
        </CardHeader>
        <CardContent className="p-6">
          {editingProfile ? (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Full Name</Label>
                <Input
                  id="edit-name"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-dob">Date of Birth</Label>
                <Input
                  id="edit-dob"
                  type="date"
                  value={profileForm.dateOfBirth}
                  onChange={(e) => setProfileForm({ ...profileForm, dateOfBirth: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea
                  id="edit-notes"
                  value={profileForm.notes}
                  onChange={(e) => setProfileForm({ ...profileForm, notes: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-staleness-threshold">Document review cycle</Label>
                <Select
                  value={profileForm.stalenessThresholdDays}
                  onValueChange={(value) => setProfileForm({ ...profileForm, stalenessThresholdDays: value })}
                >
                  <SelectTrigger id="edit-staleness-threshold">
                    <SelectValue placeholder="Select a review cycle" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Use default (90 days)</SelectItem>
                    {STALENESS_THRESHOLD_OPTIONS.map((days) => (
                      <SelectItem key={days} value={days.toString()}>
                        Every {days} days
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Documents are marked as possibly stale after this many days without an update.
                </p>
              </div>
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={updateClient.isPending}>
                  <Save size={14} className="mr-1" /> {updateClient.isPending ? "Saving..." : "Save"}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setEditingProfile(false)}>Cancel</Button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Full Name</p>
                <p className="font-medium">{client.name}</p>
              </div>
              {client.dateOfBirth && (
                <div>
                  <p className="text-sm text-muted-foreground">Date of Birth</p>
                  <p className="font-medium">{client.dateOfBirth}</p>
                </div>
              )}
              {client.notes && (
                <div>
                  <p className="text-sm text-muted-foreground">Notes</p>
                  <p className="font-medium whitespace-pre-line">{client.notes}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Document review cycle</p>
                <p className="font-medium">
                  Every {stalenessThresholdDays} days
                  {usesDefaultStalenessThreshold ? " (default)" : ""}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm">
        <CardHeader className="bg-muted/30 border-b border-border">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>Care Plan</CardTitle>
              <CardDescription>Paste the client's care plan here</CardDescription>
            </div>
            {!carePlan && !showAddDoc && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setNewDoc({ documentType: "care_plan", label: "Care Plan", content: "" });
                  setShowAddDoc(true);
                }}
              >
                <Plus size={14} className="mr-1" /> Add Care Plan
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {carePlan ? (
            editingDocId === carePlan.id ? (
              <div className="space-y-3">
                <Textarea
                  value={editingDocContent}
                  onChange={(e) => {
                    editVersionRef.current += 1;
                    setEditingDocContent(e.target.value);
                    setDocHasUnsavedChanges(true);
                    setAutoSaveStatus("idle");
                    saveDraft(clientId, carePlan.id, e.target.value, editingDocLabel, editingVersionLabel);
                    scheduleAutoSave(carePlan.id, editingDocLabel, e.target.value, editingVersionLabel);
                  }}
                  rows={14}
                  className="font-mono text-sm"
                  placeholder="Paste the care plan content here..."
                />
                <div className="space-y-1">
                  <Label htmlFor={`version-label-${carePlan.id}`}>Version note (optional)</Label>
                  <Input
                    id={`version-label-${carePlan.id}`}
                    value={editingVersionLabel}
                    onChange={(e) => {
                      editVersionRef.current += 1;
                      setEditingVersionLabel(e.target.value);
                      setDocHasUnsavedChanges(true);
                      setAutoSaveStatus("idle");
                      saveDraft(clientId, carePlan.id, editingDocContent, editingDocLabel, e.target.value);
                      scheduleAutoSave(carePlan.id, editingDocLabel, editingDocContent, e.target.value);
                    }}
                    maxLength={200}
                    placeholder="e.g., Updated after MDT review"
                  />
                  <p className="text-xs text-muted-foreground">
                    This note appears in version history and previews.
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    {editingDocContent.length.toLocaleString()} characters · {wordCount(editingDocContent).toLocaleString()} words
                  </p>
                  {autoSaveStatus === "saving" && (
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Loader2 size={11} className="animate-spin" /> Auto-saving…
                    </span>
                  )}
                  {autoSaveStatus === "saved" && (
                    <span className="text-xs text-muted-foreground">Saved automatically</span>
                  )}
                  {autoSaveStatus === "idle" && docHasUnsavedChanges && (
                    <span className="text-xs text-amber-600 font-medium">Unsaved changes</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleSaveDocContent(carePlan.id)} disabled={updateDoc.isPending}>
                    <Save size={14} className="mr-1" /> {updateDoc.isPending ? "Saving..." : "Save"}
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleCancelEditDoc}>Cancel</Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingDrafts.has(carePlan.id) && (
                  <div className="flex items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                    <span className="font-medium">Unsaved draft found — your last edits were not saved to the server.</span>
                    <div className="flex shrink-0 gap-2">
                      <Button size="sm" variant="outline" className="h-7 border-amber-400 bg-transparent text-amber-800 hover:bg-amber-100 dark:border-amber-600 dark:text-amber-300 dark:hover:bg-amber-900/40" onClick={() => handleRestoreDraft(carePlan.id)}>
                        Restore draft
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 text-amber-700 hover:bg-amber-100 dark:text-amber-400 dark:hover:bg-amber-900/40" onClick={() => handleDiscardDraft(carePlan.id)}>
                        Discard
                      </Button>
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-wrap">
                    <Badge variant="outline" className="text-xs">
                      <FileText size={10} className="mr-1" /> Care Plan
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      Last updated {formatRelativeTime(carePlan.updatedAt)}
                    </span>
                    {isDocumentStale(carePlan.updatedAt, stalenessThresholdDays) && (
                      <Badge className="text-xs gap-1 bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700">
                        <AlertTriangle size={10} /> Possibly stale
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setHistoryDocId(carePlan.id)}
                    >
                      <History size={14} className="mr-1" /> History
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleOpenEditDoc(carePlan.id, carePlan.content, carePlan.label)}
                    >
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDeleteDoc(carePlan.id, carePlan.label)}>
                      <Trash2 size={14} className="text-destructive" />
                    </Button>
                  </div>
                </div>
                {carePlan.content ? (
                  <pre className="text-sm text-foreground whitespace-pre-wrap bg-muted/30 rounded-md p-4 max-h-64 overflow-y-auto font-sans">
                    {carePlan.content}
                  </pre>
                ) : (
                  <p className="text-muted-foreground text-sm italic">No content yet. Click Edit to add the care plan.</p>
                )}
              </div>
            )
          ) : showAddDoc && newDoc.documentType === "care_plan" ? (
            <form onSubmit={handleAddDocument} className="space-y-3">
              <Textarea
                value={newDoc.content}
                onChange={(e) => setNewDoc({ ...newDoc, content: e.target.value })}
                rows={14}
                className="font-mono text-sm"
                placeholder="Paste the care plan content here..."
              />
              <p className="text-xs text-muted-foreground">
                {newDoc.content.length.toLocaleString()} characters · {wordCount(newDoc.content).toLocaleString()} words
              </p>
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={createDoc.isPending}>
                  {createDoc.isPending ? "Adding..." : "Add Care Plan"}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAddDoc(false)}>Cancel</Button>
              </div>
            </form>
          ) : (
            <p className="text-muted-foreground text-sm">No care plan added yet.</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm">
        <CardHeader className="bg-muted/30 border-b border-border">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle>Specialist Risk Assessments</CardTitle>
              <CardDescription>Each assessment will become its own lesson in the generated training</CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setNewDoc({ documentType: "risk_assessment", label: "", content: "" });
                setShowAddDoc(true);
              }}
            >
              <Plus size={14} className="mr-1" /> Add Assessment
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          {riskAssessments.length === 0 && !(showAddDoc && newDoc.documentType === "risk_assessment") && (
            <p className="text-muted-foreground text-sm">No risk assessments added yet.</p>
          )}

          {riskAssessments.map((doc) => (
            <div key={doc.id} className="border border-border rounded-lg p-4 space-y-3">
              {editingDocId === doc.id ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <Label>Assessment Label</Label>
                    <Input
                      value={editingDocLabel}
                      onChange={(e) => {
                        editVersionRef.current += 1;
                        setEditingDocLabel(e.target.value);
                        setDocHasUnsavedChanges(true);
                        setAutoSaveStatus("idle");
                        saveDraft(clientId, doc.id, editingDocContent, e.target.value, editingVersionLabel);
                        scheduleAutoSave(doc.id, e.target.value, editingDocContent, editingVersionLabel);
                      }}
                      placeholder="e.g., Falls Risk Assessment"
                    />
                  </div>
                  <Textarea
                    value={editingDocContent}
                    onChange={(e) => {
                      editVersionRef.current += 1;
                      setEditingDocContent(e.target.value);
                      setDocHasUnsavedChanges(true);
                      setAutoSaveStatus("idle");
                      saveDraft(clientId, doc.id, e.target.value, editingDocLabel, editingVersionLabel);
                      scheduleAutoSave(doc.id, editingDocLabel, e.target.value, editingVersionLabel);
                    }}
                    rows={12}
                    className="font-mono text-sm"
                    placeholder="Paste the risk assessment content here..."
                  />
                  <div className="space-y-1">
                    <Label htmlFor={`version-label-${doc.id}`}>Version note (optional)</Label>
                    <Input
                      id={`version-label-${doc.id}`}
                      value={editingVersionLabel}
                      onChange={(e) => {
                        editVersionRef.current += 1;
                        setEditingVersionLabel(e.target.value);
                        setDocHasUnsavedChanges(true);
                        setAutoSaveStatus("idle");
                        saveDraft(clientId, doc.id, editingDocContent, editingDocLabel, e.target.value);
                        scheduleAutoSave(doc.id, editingDocLabel, editingDocContent, e.target.value);
                      }}
                      maxLength={200}
                      placeholder="e.g., Updated after MDT review"
                    />
                    <p className="text-xs text-muted-foreground">
                      This note appears in version history and previews.
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      {editingDocContent.length.toLocaleString()} characters · {wordCount(editingDocContent).toLocaleString()} words
                    </p>
                    {autoSaveStatus === "saving" && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Loader2 size={11} className="animate-spin" /> Auto-saving…
                      </span>
                    )}
                    {autoSaveStatus === "saved" && (
                      <span className="text-xs text-muted-foreground">Saved automatically</span>
                    )}
                    {autoSaveStatus === "idle" && docHasUnsavedChanges && (
                      <span className="text-xs text-amber-600 font-medium">Unsaved changes</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleSaveDocContent(doc.id)} disabled={updateDoc.isPending}>
                      <Save size={14} className="mr-1" /> {updateDoc.isPending ? "Saving..." : "Save"}
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleCancelEditDoc}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <>
                  {pendingDrafts.has(doc.id) && (
                    <div className="flex items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                      <span className="font-medium">Unsaved draft found — your last edits were not saved to the server.</span>
                      <div className="flex shrink-0 gap-2">
                        <Button size="sm" variant="outline" className="h-7 border-amber-400 bg-transparent text-amber-800 hover:bg-amber-100 dark:border-amber-600 dark:text-amber-300 dark:hover:bg-amber-900/40" onClick={() => handleRestoreDraft(doc.id)}>
                          Restore draft
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 text-amber-700 hover:bg-amber-100 dark:text-amber-400 dark:hover:bg-amber-900/40" onClick={() => handleDiscardDraft(doc.id)}>
                          Discard
                        </Button>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary" className="text-xs">Risk Assessment</Badge>
                      <span className="font-medium text-sm">{doc.label}</span>
                      <span className="text-xs text-muted-foreground">
                        Last updated {formatRelativeTime(doc.updatedAt)}
                      </span>
                      {isDocumentStale(doc.updatedAt, stalenessThresholdDays) && (
                        <Badge className="text-xs gap-1 bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700">
                          <AlertTriangle size={10} /> Possibly stale
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setHistoryDocId(doc.id)}
                      >
                        <History size={14} className="mr-1" /> History
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenEditDoc(doc.id, doc.content, doc.label)}
                      >
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDeleteDoc(doc.id, doc.label)}>
                        <Trash2 size={14} className="text-destructive" />
                      </Button>
                    </div>
                  </div>
                  {doc.content ? (
                    <pre className="text-sm text-foreground whitespace-pre-wrap bg-muted/30 rounded-md p-3 max-h-48 overflow-y-auto font-sans">
                      {doc.content}
                    </pre>
                  ) : (
                    <p className="text-muted-foreground text-sm italic">No content yet. Click Edit to add the assessment.</p>
                  )}
                </>
              )}
            </div>
          ))}

          {showAddDoc && newDoc.documentType === "risk_assessment" && (
            <form onSubmit={handleAddDocument} className="border border-dashed border-border rounded-lg p-4 space-y-3">
              <div className="space-y-1">
                <Label>Assessment Label</Label>
                <Input
                  value={newDoc.label}
                  onChange={(e) => setNewDoc({ ...newDoc, label: e.target.value })}
                  required
                  placeholder="e.g., Falls Risk Assessment, Epilepsy Risk Assessment"
                />
              </div>
              <div className="space-y-1">
                <Label>Assessment Content</Label>
                <Textarea
                  value={newDoc.content}
                  onChange={(e) => setNewDoc({ ...newDoc, content: e.target.value })}
                  rows={12}
                  className="font-mono text-sm"
                  placeholder="Paste the risk assessment content here..."
                />
                <p className="text-xs text-muted-foreground pt-1">
                  {newDoc.content.length.toLocaleString()} characters · {wordCount(newDoc.content).toLocaleString()} words
                </p>
              </div>
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={createDoc.isPending}>
                  {createDoc.isPending ? "Adding..." : "Add Assessment"}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAddDoc(false)}>Cancel</Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm">
        <CardHeader className="bg-muted/30 border-b border-border flex-row items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users size={18} /> Assigned Staff
            </CardTitle>
            <CardDescription>
              Only assigned staff see this client's courses in their training dashboard
            </CardDescription>
          </div>
          {!editingAssignments && (
            <Button variant="ghost" size="sm" onClick={handleOpenAssignments}>
              <UserCheck size={14} className="mr-1" /> Manage
            </Button>
          )}
        </CardHeader>
        <CardContent className="p-6">
          {editingAssignments ? (
            <div className="space-y-4">
              {staff.length === 0 ? (
                <p className="text-sm text-muted-foreground">No staff members found. Add team members under My Team first.</p>
              ) : (
                <div className="grid gap-2 max-h-72 overflow-y-auto pr-1">
                  {staff.map(user => (
                    <label
                      key={user.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/40 cursor-pointer select-none"
                    >
                      <Checkbox
                        checked={assignmentUserIds.has(user.id)}
                        onCheckedChange={() => handleToggleUser(user.id)}
                      />
                      <Avatar className="h-7 w-7">
                        {user.avatarUrl && <AvatarImage src={user.avatarUrl} />}
                        <AvatarFallback className="text-[10px]">{user.name.split(" ").map(n => n[0]).join("").slice(0, 2)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{user.jobTitle ?? (user.role === "admin" ? "Admin" : "Care Professional")}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <Button size="sm" onClick={handleSaveAssignments} disabled={setAssignments.isPending}>
                  <Save size={14} className="mr-1" /> {setAssignments.isPending ? "Saving..." : "Save"}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setEditingAssignments(false)}>Cancel</Button>
              </div>
            </div>
          ) : assignedIds.size === 0 ? (
            <p className="text-sm text-muted-foreground italic">No staff assigned yet. Click Manage to assign carers to this client.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {(currentAssignments ?? []).map(user => (
                <div key={user.id} className="flex items-center gap-2 bg-muted/40 rounded-full px-3 py-1.5">
                  <Avatar className="h-5 w-5">
                    {user.avatarUrl && <AvatarImage src={user.avatarUrl} />}
                    <AvatarFallback className="text-[9px]">{user.name.split(" ").map(n => n[0]).join("").slice(0, 2)}</AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium text-foreground">{user.name}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {aiEnabled && (
      <Card className="border-none shadow-sm bg-primary/5 border-primary/20">
        <CardContent className="p-6 flex items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-foreground">Ready to generate training?</p>
            <p className="text-sm text-muted-foreground mt-1">
              AI will create a draft course with one lesson per document. You can review and edit before publishing.
            </p>
          </div>
          <Button
            onClick={handleGenerateTraining}
            disabled={generateTraining.isPending || !client.documents?.length}
            className="shrink-0"
          >
            {generateTraining.isPending ? (
              <><Loader2 size={16} className="mr-2 animate-spin" /> Generating…</>
            ) : (
              <><Wand2 size={16} className="mr-2" /> Generate Training Draft</>
            )}
          </Button>
        </CardContent>
      </Card>
      )}

      <Sheet
        open={historyDocId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setHistoryDocId(null);
            setEditingVersionNoteId(null);
          }
        }}
      >
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle className="flex items-center gap-2">
              <History size={18} /> Version History
            </SheetTitle>
            <SheetDescription>
              Each save creates a snapshot. Select a version to restore it.
            </SheetDescription>
          </SheetHeader>

          {versionsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={20} className="animate-spin text-muted-foreground" />
            </div>
          ) : !documentVersions || documentVersions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <History size={32} className="mx-auto mb-3 opacity-40" />
              <p className="text-sm">No previous versions yet.</p>
              <p className="text-xs mt-1">Versions are created each time the document is saved.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {documentVersions.map((version, index) => (
                <div
                  key={version.id}
                  className="border border-border rounded-lg p-3 flex items-center justify-between gap-3"
                >
                  <div className={editingVersionNoteId === version.id ? "w-full" : "min-w-0"}>
                    {editingVersionNoteId === version.id ? (
                      <form
                        className="flex items-center gap-2"
                        onSubmit={(event) => {
                          event.preventDefault();
                          handleSaveVersionNote(version.id, historyDocId!);
                        }}
                      >
                        <Input
                          aria-label="Version note"
                          value={editingVersionNote}
                          onChange={(event) => setEditingVersionNote(event.target.value)}
                          maxLength={200}
                          autoFocus
                        />
                        <Button
                          type="submit"
                          size="sm"
                          disabled={updateVersion.isPending}
                        >
                          {updateVersion.isPending ? "Saving…" : "Save"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={updateVersion.isPending}
                          onClick={() => setEditingVersionNoteId(null)}
                        >
                          Cancel
                        </Button>
                      </form>
                    ) : (
                      <p className="text-sm font-medium text-foreground truncate">{version.label}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(version.savedAt).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                    {index === 0 && (
                      <span className="inline-block text-[10px] bg-primary/10 text-primary rounded px-1.5 py-0.5 mt-1 font-medium">
                        Most recent
                      </span>
                    )}
                  </div>
                  {editingVersionNoteId !== version.id && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenVersionPreview(version.id)}
                      >
                        <Eye size={13} className="mr-1" /> Preview
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={updateVersion.isPending}
                        onClick={() => handleStartEditVersionNote(version.id, version.label)}
                      >
                        <Pencil size={13} className="mr-1" /> Edit note
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={restoreVersion.isPending}
                        onClick={() => handleRestoreVersion(version.id, historyDocId!)}
                      >
                        <RotateCcw size={13} className="mr-1" /> Restore
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Dialog
        open={previewVersionId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewVersionId(null);
            setShowChanges(false);
          }
        }}
      >
        <DialogContent className="max-w-5xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {previewVersion ? previewVersion.label : "Version Preview"}
            </DialogTitle>
            <DialogDescription>
              {previewVersion
                ? `Saved ${new Date(previewVersion.savedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}`
                : "Loading version content…"}
            </DialogDescription>
          </DialogHeader>

          {previewVersion && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <Button
                type="button"
                size="sm"
                variant={showChanges ? "secondary" : "outline"}
                onClick={() => setShowChanges((visible) => !visible)}
                aria-pressed={showChanges}
              >
                {showChanges ? "Hide changes" : "Show changes"}
              </Button>
              {showChanges && (
                <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-live="polite">
                  <span className="font-medium text-red-700 dark:text-red-300">
                    {removedLineCount} removed
                  </span>
                  <span className="font-medium text-green-700 dark:text-green-300">
                    {addedLineCount} added
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex-1 overflow-y-auto min-h-0">
            {previewLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 size={20} className="animate-spin text-muted-foreground" />
              </div>
            ) : previewVersion ? (
              showChanges ? (
                <div className="overflow-hidden rounded-md border border-border bg-muted/20">
                  <div className="grid grid-cols-2 border-b border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-muted-foreground">
                    <span>Selected version</span>
                    <span>Current document</span>
                  </div>
                  <div className="divide-y divide-border/70 font-mono text-xs leading-5">
                    {diffRows.map((row, index) => (
                      <div key={`${index}-${row.type}`} className="grid grid-cols-2">
                        <div
                          className={`min-w-0 border-r border-border/70 px-3 py-1 ${
                            row.type === "removed"
                              ? "bg-red-100 text-red-950 dark:bg-red-950/50 dark:text-red-100"
                              : row.type === "unchanged"
                                ? "text-foreground/50"
                                : "bg-muted/10 text-muted-foreground/40"
                          }`}
                        >
                          <span className="mr-2 select-none text-muted-foreground/60">
                            {row.left === null ? " " : "−"}
                          </span>
                          <span className="whitespace-pre-wrap break-words">
                            {row.left ?? "\u00a0"}
                          </span>
                        </div>
                        <div
                          className={`min-w-0 px-3 py-1 ${
                            row.type === "added"
                              ? "bg-green-100 text-green-950 dark:bg-green-950/50 dark:text-green-100"
                              : row.type === "unchanged"
                                ? "text-foreground/50"
                                : "bg-muted/10 text-muted-foreground/40"
                          }`}
                        >
                          <span className="mr-2 select-none text-muted-foreground/60">
                            {row.right === null ? " " : "+"}
                          </span>
                          <span className="whitespace-pre-wrap break-words">
                            {row.right ?? "\u00a0"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : previewVersion.content.trim() ? (
                <pre className="whitespace-pre-wrap font-mono text-sm text-foreground bg-muted/30 rounded-md p-4 leading-relaxed">
                  {previewVersion.content}
                </pre>
              ) : (
                <p className="text-sm text-muted-foreground italic py-4">This version has no content.</p>
              )
            ) : null}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border mt-2">
            <Button variant="outline" onClick={() => setPreviewVersionId(null)}>
              Close
            </Button>
            {previewVersion && (
              <Button
                disabled={restoreVersion.isPending}
                onClick={() => {
                  setPreviewVersionId(null);
                  handleRestoreVersion(previewVersion.id, historyDocId!);
                }}
              >
                <RotateCcw size={14} className="mr-1.5" />
                {restoreVersion.isPending ? "Restoring…" : "Restore This Version"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

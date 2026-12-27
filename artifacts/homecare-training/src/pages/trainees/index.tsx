import React, { useState } from "react";
import { Link } from "wouter";
import {
  useListUsers,
  useCreateUser,
  useSendAnnouncement,
  useListSentAnnouncements,
  useGetAnnouncementRecipients,
  getListUsersQueryKey,
  getListSentAnnouncementsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Search, ChevronRight, ChevronDown, ChevronUp, Users, UserPlus, Archive, ArchiveRestore, AlertCircle, Megaphone, CheckSquare, Square, History, Users2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  toggleAnnouncementExpansion,
  getMessageHistoryEntryPresentation,
} from "@/lib/message-history-expansion";

const BASE = import.meta.env?.BASE_URL?.replace(/\/$/, "") || "";

const ROLES = [
  "Care Professional",
  "Hub Team Manager",
];

const emptyForm = {
  name: "",
  email: "",
  jobTitle: "",
  role: "trainee" as "trainee" | "admin",
  managesCarers: false,
};

const emptyAnnouncement = {
  title: "",
  message: "",
};

/** Fetches and displays the resolved recipient list for one announcement. */
function AnnouncementRecipientList({ announcementId }: { announcementId: number }) {
  const { data, isLoading, isError } = useGetAnnouncementRecipients(announcementId);

  if (isLoading) {
    return (
      <div className="space-y-1.5 pt-1">
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-4 w-40" />)}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <p className="text-xs text-destructive pt-1">Could not load recipients.</p>
    );
  }

  return (
    <ul
      className="mt-1 space-y-1 max-h-48 overflow-y-auto"
      data-testid={`recipient-list-${announcementId}`}
    >
      {data.recipients.map(r => (
        <li key={r.id} className="flex items-center gap-1.5 text-xs">
          {r.active ? (
            <span className="text-foreground font-medium">{r.name}</span>
          ) : (
            <>
              <span className="text-muted-foreground line-through">{r.name}</span>
              <span className="text-xs text-muted-foreground/70 italic">(no longer active)</span>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

function TeamRow({ t, onArchive, onRestore }: {
  t: any;
  onArchive: (target: { id: number; name: string }) => void;
  onRestore: (target: { id: number; name: string }) => void;
}) {
  const archived = !!t.archivedAt;
  return (
    <div className="p-4 grid grid-cols-12 gap-4 items-center hover:bg-muted/30 transition-colors group">
      <div className="col-span-6 md:col-span-4 flex items-center gap-3 min-w-0">
        <Avatar className="h-10 w-10 border border-border shrink-0">
          <AvatarImage src={t.avatarUrl || ""} />
          <AvatarFallback className="bg-primary/10 text-primary font-medium text-sm">
            {t.name.split(" ").map((n: string) => n[0]).join("").substring(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">{t.name}</p>
          <p className="text-xs text-muted-foreground truncate">{t.email}</p>
          {archived && <span className="text-xs text-amber-700 dark:text-amber-300">Archived</span>}
        </div>
      </div>

      <div className="col-span-0 md:col-span-3 hidden md:block">
        <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
          {t.jobTitle || (t.role === "admin" ? "Hub Team Manager" : "Care Professional")}
        </span>
      </div>

      <div className="col-span-3 text-center">
        <span className="inline-flex items-center justify-center bg-primary/10 text-primary rounded-md px-3 py-1 font-semibold text-sm min-w-[2rem]">
          {t.coursesCompleted ?? 0}
        </span>
      </div>

      <div className="col-span-3 md:col-span-2 flex items-center justify-end gap-1">
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary hover:bg-primary/5 px-2" data-testid={`view-trainee-${t.id}`} asChild>
          <Link href={`/trainees/${t.id}`}>
            View <ChevronRight size={15} className="ml-0.5" />
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-8 w-8 shrink-0"
          onClick={() => (archived ? onRestore : onArchive)({ id: t.id, name: t.name })}
          aria-label={archived ? `Restore ${t.name}` : `Archive ${t.name}`}
          title={archived ? "Restore staff member" : "Archive staff member"}
          data-testid={`${archived ? "restore" : "archive"}-trainee-${t.id}`}
        >
          {archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
        </Button>
      </div>
    </div>
  );
}

export default function TraineesIndex() {
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [announceOpen, setAnnounceOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [expandedAnnouncements, setExpandedAnnouncements] = useState<Set<number>>(new Set());
  const [showRecipientsFor, setShowRecipientsFor] = useState<Set<number>>(new Set());
  const [archiveTarget, setArchiveTarget] = useState<{ id: number; name: string } | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);

  const [announcement, setAnnouncement] = useState(emptyAnnouncement);
  const [selectedRecipients, setSelectedRecipients] = useState<Set<number>>(new Set());
  const [recipientSearch, setRecipientSearch] = useState("");

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: users, isLoading } = useListUsers({ includeArchived: showArchived });
  const { data: sentAnnouncements, isLoading: isLoadingHistory } = useListSentAnnouncements();
  const createUser = useCreateUser();
  const sendAnnouncement = useSendAnnouncement();

  const allFiltered = (users ?? [])
    .filter(u => u.role === "trainee" || u.role === "admin")
    .filter(u => showArchived || !u.archivedAt)
    .filter(u =>
      !search ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  const hubManagers = allFiltered.filter(u => u.role === "admin");
  const careProfessionals = allFiltered.filter(u => u.role === "trainee");
  const trainees = allFiltered;

  const allStaff = (users ?? []).filter(u => !u.archivedAt).sort((a, b) => a.name.localeCompare(b.name));
  const filteredRecipients = allStaff.filter(u =>
    !recipientSearch ||
    u.name.toLowerCase().includes(recipientSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(recipientSearch.toLowerCase()),
  );
  const allStaffIds = allStaff.map(u => u.id);
  const allStaffSelected = allStaffIds.length > 0 && allStaffIds.every(id => selectedRecipients.has(id));
  const allFilteredIds = filteredRecipients.map(u => u.id);
  const allFilteredSelected = allFilteredIds.length > 0 && allFilteredIds.every(id => selectedRecipients.has(id));

  const toggleRecipient = (id: number) => {
    setSelectedRecipients(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedRecipients(prev => {
        const next = new Set(prev);
        allFilteredIds.forEach(id => next.delete(id));
        return next;
      });
    } else {
      setSelectedRecipients(prev => {
        const next = new Set(prev);
        allFilteredIds.forEach(id => next.add(id));
        return next;
      });
    }
  };

  const toggleSelectAllStaff = () => {
    setSelectedRecipients(allStaffSelected ? new Set() : new Set(allStaffIds));
  };

  const toggleAnnouncementExpanded = (announcementId: number) => {
    setExpandedAnnouncements(previous => toggleAnnouncementExpansion(previous, announcementId));
  };

  const toggleShowRecipients = (announcementId: number) => {
    setShowRecipientsFor(prev => {
      const next = new Set(prev);
      if (next.has(announcementId)) next.delete(announcementId);
      else next.add(announcementId);
      return next;
    });
  };

  const handleResendAnnouncement = (source: { title: string; message: string; recipientIds: number[] }) => {
    const currentStaffIds = new Set(allStaffIds);
    setAnnouncement({ title: source.title, message: source.message });
    setSelectedRecipients(new Set(source.recipientIds.filter(id => currentStaffIds.has(id))));
    setRecipientSearch("");
    setHistoryOpen(false);
    setAnnounceOpen(true);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    createUser.mutate(
      { data: { name: form.name, email: form.email, role: form.role, jobTitle: form.jobTitle || undefined, managesCarers: form.managesCarers } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
          setAddOpen(false);
          setForm(emptyForm);
          setFormError(null);
          toast({ title: `${form.name} added to your team` });
        },
        onError: (err: any) => {
          const msg = err?.status === 409 || (err?.message ?? "").toLowerCase().includes("unique")
            ? "That email address is already registered. Please use a different email."
            : (err?.message ?? "Something went wrong. Please check the details and try again.");
          setFormError(msg);
        },
      },
    );
  };

  const handleArchive = async () => {
    if (!archiveTarget) return;
    setIsArchiving(true);
    try {
      const response = await fetch(`${BASE}/api/users/${archiveTarget.id}/archive`, { method: "POST" });
      if (!response.ok) throw new Error("Archive request failed");
      queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
      toast({ title: `${archiveTarget.name} archived`, description: "Their account and training history are retained." });
    } catch {
      toast({ title: "Could not archive team member", description: "The last administrator cannot be archived.", variant: "destructive" });
    } finally {
      setIsArchiving(false);
      setArchiveTarget(null);
    }
  };

  const handleRestore = async (target: { id: number; name: string }) => {
    try {
      const response = await fetch(`${BASE}/api/users/${target.id}/restore`, { method: "POST" });
      if (!response.ok) throw new Error("Restore request failed");
      queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
      toast({ title: `${target.name} restored`, description: "They can now sign in and appear in active staff lists." });
    } catch {
      toast({ title: "Could not restore team member", variant: "destructive" });
    }
  };

  const handleSendAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRecipients.size === 0) return;
    sendAnnouncement.mutate(
      {
        data: {
          title: announcement.title,
          message: announcement.message,
          recipientIds: Array.from(selectedRecipients),
        },
      },
      {
        onSuccess: (result) => {
          queryClient.invalidateQueries({ queryKey: getListSentAnnouncementsQueryKey() });
          setAnnounceOpen(false);
          setAnnouncement(emptyAnnouncement);
          setSelectedRecipients(new Set());
          setRecipientSearch("");
          toast({
            title: `${result.notifiedCount} ${result.notifiedCount === 1 ? "person" : "people"} notified`,
            description: "Your message was sent successfully.",
          });
        },
        onError: () => {
          toast({ title: "Could not send message. Please try again.", variant: "destructive" });
        },
      },
    );
  };

  const handleAnnounceClose = (open: boolean) => {
    setAnnounceOpen(open);
    if (!open) {
      setAnnouncement(emptyAnnouncement);
      setSelectedRecipients(new Set());
      setRecipientSearch("");
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-foreground mb-2">My Team</h1>
          <p className="text-muted-foreground">Add your care workers and track their training progress.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setHistoryOpen(true)} className="gap-2 text-muted-foreground" data-testid="button-message-history">
            <History size={16} />
            Message History
          </Button>
          <Button variant="outline" onClick={() => setAnnounceOpen(true)} className="gap-2" data-testid="button-send-announcement">
            <Megaphone size={16} />
            Send Message
          </Button>
          <Button onClick={() => setAddOpen(true)} className="gap-2" data-testid="button-add-member">
            <UserPlus size={16} />
            Add Team Member
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
        <Input
          placeholder="Search by name or email..."
          className="pl-10 border-border bg-card shadow-sm"
          value={search}
          onChange={e => setSearch(e.target.value)}
          data-testid="input-search-trainees"
        />
      </div>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <Checkbox checked={showArchived} onCheckedChange={checked => setShowArchived(checked === true)} data-testid="checkbox-show-archived-staff" />
        Show archived staff
      </label>

      {/* Table */}
      <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        <div className="grid grid-cols-12 gap-4 p-4 border-b border-border bg-muted/50 text-sm font-medium text-muted-foreground">
          <div className="col-span-6 md:col-span-4">Team Member</div>
          <div className="col-span-0 md:col-span-3 hidden md:block">Job Title</div>
          <div className="col-span-3 md:col-span-3 text-center">Courses Done</div>
          <div className="col-span-3 md:col-span-2 text-right">Actions</div>
        </div>

        {isLoading ? (
          <div className="divide-y divide-border">
            {[1, 2, 3].map(i => (
              <div key={i} className="p-4 grid grid-cols-12 gap-4 items-center">
                <div className="col-span-6 md:col-span-4 flex items-center gap-3">
                  <Skeleton className="w-10 h-10 rounded-full shrink-0" />
                  <div className="space-y-2 min-w-0">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                </div>
                <div className="col-span-0 md:col-span-3 hidden md:block"><Skeleton className="h-4 w-24" /></div>
                <div className="col-span-3 flex justify-center"><Skeleton className="h-7 w-10 rounded" /></div>
                <div className="col-span-3 md:col-span-2 flex justify-end gap-1">
                  <Skeleton className="h-8 w-8 rounded" /><Skeleton className="h-8 w-8 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : trainees.length > 0 ? (
          <div>
            {hubManagers.length > 0 && (
              <>
                <div className="px-4 py-2 bg-primary/5 border-b border-border flex items-center gap-2">
                  <span className="text-xs font-semibold text-primary uppercase tracking-wide">Hub Team Managers</span>
                  <span className="text-xs text-primary/60">({hubManagers.length})</span>
                </div>
                <div className="divide-y divide-border">
                  {hubManagers.map(t => <TeamRow key={t.id} t={t} onArchive={setArchiveTarget} onRestore={handleRestore} />)}
                </div>
              </>
            )}
            {careProfessionals.length > 0 && (
              <>
                <div className={`px-4 py-2 bg-muted/40 border-b border-border flex items-center gap-2 ${hubManagers.length > 0 ? "border-t" : ""}`}>
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Care Professionals</span>
                  <span className="text-xs text-muted-foreground/60">({careProfessionals.length})</span>
                </div>
                <div className="divide-y divide-border">
                  {careProfessionals.map(t => <TeamRow key={t.id} t={t} onArchive={setArchiveTarget} onRestore={handleRestore} />)}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="p-14 text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="text-primary" size={28} />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">
              {search ? "No results found" : "No team members yet"}
            </h3>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto mb-6">
              {search
                ? `No one matches "${search}". Try a different name or email.`
                : "Get started by adding your first care worker."}
            </p>
            {!search && (
              <Button onClick={() => setAddOpen(true)} className="gap-2">
                <UserPlus size={16} /> Add Team Member
              </Button>
            )}
          </div>
        )}
      </div>

      {/* ── Message History Sheet ─────────────────────────────────────── */}
      <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetContent className="sm:max-w-[480px] flex flex-col gap-0 p-0">
          <SheetHeader className="px-6 py-5 border-b border-border">
            <SheetTitle className="font-serif text-xl flex items-center gap-2">
              <History size={18} className="text-primary" />
              Message History
            </SheetTitle>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto">
            {isLoadingHistory ? (
              <div className="divide-y divide-border">
                {[1, 2, 3].map(i => (
                  <div key={i} className="px-6 py-5 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                ))}
              </div>
            ) : !sentAnnouncements || sentAnnouncements.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-20 px-6 text-center">
                <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                  <Megaphone className="text-primary" size={24} />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1">No messages sent yet</h3>
                <p className="text-sm text-muted-foreground max-w-xs">
                  Messages you send to your team will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {sentAnnouncements.map(a => {
                  const presentation = getMessageHistoryEntryPresentation(expandedAnnouncements, a.id);
                  const isExpanded = presentation.isExpanded;

                  return (
                    <div key={a.id} className="px-6 py-5 space-y-2 hover:bg-muted/20 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-foreground leading-snug">{a.title}</p>
                        <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0 pt-0.5">
                          {new Date(a.createdAt).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <p
                        id={`message-history-body-${a.id}`}
                        className={`text-sm text-muted-foreground leading-relaxed ${presentation.bodyClassName}`}
                      >
                        {a.message}
                      </p>
                      <button
                        type="button"
                        onClick={() => toggleAnnouncementExpanded(a.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                        aria-controls={`message-history-body-${a.id}`}
                        aria-expanded={presentation.ariaExpanded}
                        data-testid={`button-toggle-message-${a.id}`}
                      >
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        {presentation.toggleLabel}
                      </button>
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <Users2 size={12} className="text-primary/60" />
                        <button
                          type="button"
                          onClick={() => toggleShowRecipients(a.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary/70 hover:text-primary transition-colors"
                          aria-expanded={showRecipientsFor.has(a.id)}
                          data-testid={`button-show-recipients-${a.id}`}
                        >
                          Sent to {a.recipientCount} {a.recipientCount === 1 ? "person" : "people"}
                          {showRecipientsFor.has(a.id) ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                      </div>
                      {showRecipientsFor.has(a.id) && (
                        <AnnouncementRecipientList announcementId={a.id} />
                      )}
                       <Button
                         type="button"
                         variant="outline"
                         size="sm"
                         className="mt-1"
                         onClick={() => handleResendAnnouncement(a)}
                         data-testid={`button-resend-message-${a.id}`}
                       >
                         Resend
                       </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* ── Send Announcement Dialog ────────────────────────────────────── */}
      <Dialog open={announceOpen} onOpenChange={handleAnnounceClose}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Send Message</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSendAnnouncement} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="announce-title">Subject <span className="text-destructive">*</span></Label>
              <Input
                id="announce-title"
                required
                placeholder="e.g. Important update regarding training"
                value={announcement.title}
                onChange={e => setAnnouncement({ ...announcement, title: e.target.value })}
                maxLength={200}
                data-testid="input-announce-title"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="announce-message">Message <span className="text-destructive">*</span></Label>
              <Textarea
                id="announce-message"
                required
                placeholder="Write your message here..."
                value={announcement.message}
                onChange={e => setAnnouncement({ ...announcement, message: e.target.value })}
                maxLength={2000}
                rows={4}
                className="resize-none"
                data-testid="input-announce-message"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Recipients <span className="text-destructive">*</span></Label>
                <div className="flex items-center gap-3">
                  {selectedRecipients.size > 0 && (
                    <span className="text-xs text-primary font-medium">
                      {selectedRecipients.size} selected
                    </span>
                  )}
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors disabled:pointer-events-none disabled:opacity-50"
                    onClick={toggleSelectAllStaff}
                    disabled={allStaffIds.length === 0}
                    aria-pressed={allStaffSelected}
                    data-testid="button-send-to-all-staff"
                  >
                    <Users2 size={14} />
                    {allStaffSelected ? "Clear all staff" : "Send to all staff"}
                  </button>
                </div>
              </div>

              <div className="border border-border rounded-lg overflow-hidden">
                <div className="px-3 py-2 border-b border-border bg-muted/30">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                    <Input
                      placeholder="Search staff..."
                      className="pl-8 h-8 text-sm border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
                      value={recipientSearch}
                      onChange={e => setRecipientSearch(e.target.value)}
                      data-testid="input-recipient-search"
                    />
                  </div>
                </div>

                {filteredRecipients.length > 0 && (
                  <div className="px-3 py-2 border-b border-border bg-muted/10">
                    <button
                      type="button"
                      className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors w-full"
                      onClick={toggleSelectAllFiltered}
                      data-testid="button-select-all-recipients"
                    >
                      {allFilteredSelected ? (
                        <CheckSquare size={14} className="text-primary shrink-0" />
                      ) : (
                        <Square size={14} className="shrink-0" />
                      )}
                      <span className="font-medium">
                        {allFilteredSelected ? "Deselect all" : "Select all"}
                        {recipientSearch ? " matching" : ""}
                      </span>
                    </button>
                  </div>
                )}

                <div className="max-h-48 overflow-y-auto divide-y divide-border/50">
                  {filteredRecipients.length === 0 ? (
                    <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                      No staff found
                    </div>
                  ) : (
                    filteredRecipients.map(u => (
                      <label
                        key={u.id}
                        className="flex items-center gap-3 px-3 py-2.5 cursor-pointer hover:bg-muted/30 transition-colors"
                      >
                        <Checkbox
                          checked={selectedRecipients.has(u.id)}
                          onCheckedChange={() => toggleRecipient(u.id)}
                          data-testid={`checkbox-recipient-${u.id}`}
                        />
                        <Avatar className="h-7 w-7 border border-border shrink-0">
                          <AvatarImage src={u.avatarUrl || ""} />
                          <AvatarFallback className="bg-primary/10 text-primary font-medium text-xs">
                            {u.name.split(" ").map((n: string) => n[0]).join("").substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">{u.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{u.jobTitle || (u.role === "admin" ? "Hub Team Manager" : "Care Professional")}</p>
                        </div>
                      </label>
                    ))
                  )}
                </div>
              </div>

              {selectedRecipients.size === 0 && (
                <p className="text-xs text-muted-foreground">Select at least one recipient.</p>
              )}
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => handleAnnounceClose(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={sendAnnouncement.isPending || selectedRecipients.size === 0 || !announcement.title.trim() || !announcement.message.trim()}
                className="gap-2"
                data-testid="button-confirm-send-announcement"
              >
                <Megaphone size={15} />
                {sendAnnouncement.isPending ? "Sending..." : `Send to ${selectedRecipients.size || "…"}`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Add Team Member Dialog ─────────────────────────────────────── */}
      <Dialog open={addOpen} onOpenChange={open => { setAddOpen(open); if (!open) { setForm(emptyForm); setFormError(null); } }}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">Add Team Member</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4 pt-2">
            {formError && (
              <div className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full Name <span className="text-destructive">*</span></Label>
                <Input
                  id="name"
                  required
                  placeholder="e.g. Jane Smith"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address <span className="text-destructive">*</span></Label>
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="e.g. jane@uniquehomecare.com"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="jobTitle">Job Title</Label>
                  <Select value={form.jobTitle} onValueChange={v => setForm({ ...form, jobTitle: v })}>
                    <SelectTrigger id="jobTitle">
                      <SelectValue placeholder="Select role..." />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role">Account Type</Label>
                <Select value={form.role} onValueChange={v => setForm({ ...form, role: v as "trainee" | "admin" })}>
                  <SelectTrigger id="role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="trainee">Care Professional</SelectItem>
                    <SelectItem value="admin">Hub Team Manager</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={form.managesCarers} onCheckedChange={checked => setForm({ ...form, managesCarers: checked === true })} />
                Responsible for managing carers (manager training access)
              </label>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createUser.isPending} data-testid="button-save-member">
                {createUser.isPending ? "Adding..." : "Add Member"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Archive Confirmation ───────────────────────────────────────── */}
      <AlertDialog open={!!archiveTarget} onOpenChange={open => { if (!open) setArchiveTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {archiveTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They will no longer be able to sign in or appear in active staff lists. Their account and training history will be kept, and you can restore them later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleArchive}
              disabled={isArchiving}
            >
              {isArchiving ? "Archiving..." : "Archive"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

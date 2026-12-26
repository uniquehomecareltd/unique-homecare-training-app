import React, { useMemo, useState } from "react";
import {
  useListClients,
  useCreateClient,
  useDeleteClient,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Users, Plus, Trash2, ChevronRight, AlertCircle, AlertTriangle, ArrowDownUp, ArrowDown, ArrowUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  getNextClientDocumentSortDirection,
  sortClientsByDocumentUpdate,
  type ClientDocumentSortDirection,
} from "@/lib/client-document-sort";

const DEFAULT_STALENESS_THRESHOLD_DAYS = 90;

function isDocumentStale(lastUpdatedAt: string | null | undefined, thresholdDays: number): boolean {
  if (!lastUpdatedAt) return false;

  const lastUpdatedMs = new Date(lastUpdatedAt).getTime();
  if (Number.isNaN(lastUpdatedMs)) return false;

  return Date.now() - lastUpdatedMs >= thresholdDays * 86_400_000;
}

export default function AdminClients() {
  const { data: clients, isLoading } = useListClients();
  type ClientWithDocumentStatus = NonNullable<typeof clients>[number] & {
    lastDocumentUpdatedAt: string | null;
    stalenessThresholdDays?: number | null;
  };
  const clientsWithDocumentStatus = clients as ClientWithDocumentStatus[] | undefined;

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createClient = useCreateClient();
  const deleteClient = useDeleteClient();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", dateOfBirth: "", notes: "" });
  const [documentSortDirection, setDocumentSortDirection] = useState<ClientDocumentSortDirection>(null);

  const sortedClients = useMemo(
    () => sortClientsByDocumentUpdate(clientsWithDocumentStatus, documentSortDirection),
    [clientsWithDocumentStatus, documentSortDirection],
  );

  const toggleDocumentSort = () => {
    setDocumentSortDirection(getNextClientDocumentSortDirection);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createClient.mutate(
      { data: { name: formData.name, dateOfBirth: formData.dateOfBirth || undefined, notes: formData.notes || undefined } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
          setIsFormOpen(false);
          setFormData({ name: "", dateOfBirth: "", notes: "" });
          toast({ title: "Client profile created" });
        },
        onError: () => toast({ title: "Failed to create client", variant: "destructive" }),
      }
    );
  };

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Delete client profile for "${name}"? This cannot be undone.`)) return;
    deleteClient.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
          toast({ title: "Client profile deleted" });
        },
        onError: () => toast({ title: "Failed to delete client", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif text-foreground mb-2 flex items-center gap-3">
            <Users className="text-primary" /> Service Users
          </h1>
          <p className="text-muted-foreground">Manage client profiles and generate tailored training courses for care staff.</p>
        </div>
        <Button onClick={() => setIsFormOpen(true)} data-testid="button-create-client">
          <Plus size={16} className="mr-2" /> New Client Profile
        </Button>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader className="bg-muted/30 border-b border-border">
          <CardTitle>Client Profiles</CardTitle>
          <CardDescription>Each profile can hold a care plan and risk assessments for AI-generated training</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="divide-y divide-border">
              {[1, 2, 3].map((i) => (
                <div key={i} className="p-4 flex items-center justify-between">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          ) : sortedClients && sortedClients.length > 0 ? (
            <div className="divide-y divide-border">
              <div className="px-4 py-2 grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_minmax(210px,auto)_auto] items-center gap-3 bg-muted/20 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <span>Client</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-auto px-2 py-1 justify-self-end md:justify-self-start text-xs font-medium uppercase tracking-wide text-muted-foreground hover:text-foreground"
                  onClick={toggleDocumentSort}
                  aria-label={
                    documentSortDirection === "asc"
                      ? "Last document update, oldest first. Activate to sort newest first."
                      : documentSortDirection === "desc"
                        ? "Last document update, newest first. Activate to sort oldest first."
                        : "Sort by last document update, oldest first."
                  }
                  data-testid="button-sort-last-document-update"
                >
                  Last document update
                  {documentSortDirection === "asc" ? (
                    <ArrowUp size={14} className="ml-1.5" aria-hidden="true" />
                  ) : documentSortDirection === "desc" ? (
                    <ArrowDown size={14} className="ml-1.5" aria-hidden="true" />
                  ) : (
                    <ArrowDownUp size={14} className="ml-1.5" aria-hidden="true" />
                  )}
                </Button>
                <span className="hidden md:block w-[116px]" aria-hidden="true" />
              </div>
              {sortedClients.map((client) => {
                const stalenessThresholdDays = client.stalenessThresholdDays ?? DEFAULT_STALENESS_THRESHOLD_DAYS;
                const documentsAreStale = isDocumentStale(client.lastDocumentUpdatedAt, stalenessThresholdDays);

                return (
                  <div
                    key={client.id}
                    className={`p-4 grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_minmax(210px,auto)_auto] items-center gap-x-3 gap-y-1 group transition-colors ${
                      documentsAreStale
                        ? "bg-amber-50/70 hover:bg-amber-50 dark:bg-amber-950/20 dark:hover:bg-amber-950/30"
                        : "hover:bg-muted/20"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-foreground">{client.name}</p>
                        {documentsAreStale && (
                          <Link
                            href={`/admin/clients/${client.id}`}
                            aria-label={`Review stale documents for ${client.name}`}
                          >
                            <Badge className="cursor-pointer gap-1 bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700 dark:hover:bg-amber-900/60">
                              <AlertTriangle size={11} /> Stale
                            </Badge>
                          </Link>
                        )}
                      </div>
                      {client.dateOfBirth && (
                        <p className="text-sm text-muted-foreground">DOB: {client.dateOfBirth}</p>
                      )}
                    </div>
                    <p className="col-start-1 md:col-start-2 text-sm text-muted-foreground">
                      {client.lastDocumentUpdatedAt
                        ? new Date(client.lastDocumentUpdatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
                        : "No documents yet"}
                    </p>
                    <div className="col-start-2 row-start-1 row-span-2 md:col-start-3 md:row-span-1 flex items-center gap-2">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/admin/clients/${client.id}`}>
                          Manage <ChevronRight size={14} className="ml-1" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(client.id, client.name)}
                        data-testid={`button-delete-client-${client.id}`}
                      >
                        <Trash2 size={16} className="text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-12 text-center text-muted-foreground">
              <AlertCircle className="mx-auto h-12 w-12 text-muted mb-3" />
              <p>No client profiles yet. Create a profile to get started.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">New Client Profile</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="e.g., Margaret Thompson"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dob">Date of Birth</Label>
              <Input
                id="dob"
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                placeholder="Any key notes about this client..."
              />
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createClient.isPending}>
                {createClient.isPending ? "Creating..." : "Create Profile"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileCheck2, Upload, Download, Search, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useListUsers, useListCourses } from "@workspace/api-client-react";

interface CertificateAuditRow {
  id: number;
  staffUserId: number;
  staffName: string;
  courseId: number;
  courseTitle: string;
  issuedByUserId: number;
  issuedByName: string;
  certificateType: string;
  quizScore: number | null;
  completedAtFormatted: string;
  issuedAtFormatted: string;
}

interface ExternalCertFileRow {
  id: number;
  progressId: number;
  userId: number;
  staffName: string;
  courseId: number;
  courseTitle: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedByName: string;
  uploadedAtFormatted: string;
  downloadUrl: string;
}

export default function CertificateAuditPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const { data: users } = useListUsers();
  const { data: courses } = useListCourses();

  const { data: auditLogs, isLoading: loadingLogs } = useQuery<CertificateAuditRow[]>({
    queryKey: ["governance", "certificate-logs"],
    queryFn: async () => {
      const res = await fetch("/api/governance/certificates/log", { credentials: "include" });
      if (!res.ok) throw new Error("Could not load certificate audit log");
      return res.json();
    },
  });

  const { data: externalFiles, isLoading: loadingFiles } = useQuery<ExternalCertFileRow[]>({
    queryKey: ["governance", "external-certificates"],
    queryFn: async () => {
      const res = await fetch("/api/governance/external-certificates", { credentials: "include" });
      if (!res.ok) throw new Error("Could not load external certificate files");
      return res.json();
    },
  });

  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return auditLogs ?? [];
    return (auditLogs ?? []).filter(
      (r) =>
        r.staffName.toLowerCase().includes(q) ||
        r.courseTitle.toLowerCase().includes(q) ||
        r.issuedByName.toLowerCase().includes(q),
    );
  }, [auditLogs, search]);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return externalFiles ?? [];
    return (externalFiles ?? []).filter(
      (r) =>
        r.staffName.toLowerCase().includes(q) ||
        r.courseTitle.toLowerCase().includes(q) ||
        r.fileName.toLowerCase().includes(q),
    );
  }, [externalFiles, search]);

  const handleUploadExternalCert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !selectedCourseId || !file) return;

    const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowedTypes.includes(file.type)) {
      toast({ title: "Only PDF, JPG, and PNG files are allowed", variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File must be 10 MB or smaller", variant: "destructive" });
      return;
    }

    setUploading(true);
    try {
      const urlRes = await fetch("/api/governance/external-certificates/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          sizeBytes: file.size,
        }),
      });
      if (!urlRes.ok) {
        const err = await urlRes.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to start upload");
      }
      const { uploadURL, objectPath } = await urlRes.json() as { uploadURL: string; objectPath: string };

      const putRes = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error("Failed to transfer certificate file to private storage");
      }

      const saveRes = await fetch("/api/governance/external-certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          userId: Number(selectedUserId),
          courseId: Number(selectedCourseId),
          fileName: file.name,
          contentType: file.type,
          sizeBytes: file.size,
          objectPath,
        }),
      });
      if (!saveRes.ok) {
        const err = await saveRes.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to save certificate attachment");
      }

      setFile(null);
      queryClient.invalidateQueries({ queryKey: ["governance", "external-certificates"] });
      toast({ title: "External certificate attached securely" });
    } catch (err: any) {
      toast({
        title: "Upload failed",
        description: err?.message ?? "Could not upload certificate file",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-serif text-foreground mb-1 flex items-center gap-2.5">
            <ShieldCheck className="text-primary" size={28} />
            Certificate Audit &amp; External Evidence
          </h1>
          <p className="text-muted-foreground">
            Manager-only CQC audit trail of issued knowledge PDF certificates and securely stored external training certificates.
          </p>
        </div>
        <div className="relative sm:w-64">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search staff or course…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-certificate-audit-search"
          />
        </div>
      </div>

      <Tabs defaultValue="audit" className="space-y-4">
        <TabsList>
          <TabsTrigger value="audit" data-testid="tab-certificate-audit">
            Issued Knowledge Certificates ({auditLogs?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="external" data-testid="tab-external-evidence">
            External Certificate Evidence ({externalFiles?.length ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="audit">
          <Card className="border-none shadow-md">
            <CardHeader>
              <CardTitle className="font-serif flex items-center gap-2">
                <FileCheck2 size={18} className="text-primary" />
                Issued Certificate Audit Log
              </CardTitle>
              <CardDescription>
                Every local knowledge PDF certificate download is recorded here with staff member, course, timestamp, and who downloaded/issued it.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingLogs ? (
                <Skeleton className="h-48 w-full rounded-xl" />
              ) : filteredLogs.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground border border-dashed rounded-xl">
                  No certificate downloads have been logged yet.
                </div>
              ) : (
                <div className="overflow-x-auto border rounded-lg">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="py-2.5 px-3">Issued Date</th>
                        <th className="py-2.5 px-3">Staff Member</th>
                        <th className="py-2.5 px-3">Course</th>
                        <th className="py-2.5 px-3">Score</th>
                        <th className="py-2.5 px-3">Completion Date</th>
                        <th className="py-2.5 px-3">Issued / Downloaded By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-muted/30">
                          <td className="py-2.5 px-3 font-mono text-xs">{log.issuedAtFormatted}</td>
                          <td className="py-2.5 px-3 font-medium">{log.staffName}</td>
                          <td className="py-2.5 px-3">{log.courseTitle}</td>
                          <td className="py-2.5 px-3">
                            {log.quizScore !== null ? `${log.quizScore}%` : "—"}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-xs">{log.completedAtFormatted || "—"}</td>
                          <td className="py-2.5 px-3 text-muted-foreground">{log.issuedByName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="external" className="space-y-4">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="font-serif text-lg flex items-center gap-2">
                <Upload size={18} className="text-primary" />
                Attach External Training Certificate
              </CardTitle>
              <CardDescription>
                Upload a PDF, JPG, or PNG certificate (max 10 MB, e.g. Oliver McGowan or external First Aid) to an existing staff course record. Stored privately and accessible to managers only; existing evidence notes are never overwritten.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUploadExternalCert} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div className="space-y-1.5">
                  <Label>Staff Member</Label>
                  <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                    <SelectTrigger data-testid="select-ext-cert-user">
                      <SelectValue placeholder="Choose staff…" />
                    </SelectTrigger>
                    <SelectContent>
                      {(users ?? []).map((u) => (
                        <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Course</Label>
                  <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
                    <SelectTrigger data-testid="select-ext-cert-course">
                      <SelectValue placeholder="Choose course…" />
                    </SelectTrigger>
                    <SelectContent>
                      {(courses ?? [])
                        .filter((c) => c.status === "published")
                        .map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>{c.title}</SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ext-cert-file">Certificate File (PDF/JPG/PNG)</Label>
                  <Input
                    id="ext-cert-file"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    data-testid="input-ext-cert-file"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={!selectedUserId || !selectedCourseId || !file || uploading}
                  data-testid="button-upload-ext-cert"
                >
                  {uploading ? "Uploading…" : "Upload Certificate"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="border-none shadow-md">
            <CardHeader>
              <CardTitle className="font-serif">Stored External Certificate Files</CardTitle>
              <CardDescription>Private storage — viewable and downloadable by managers only.</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingFiles ? (
                <Skeleton className="h-40 w-full rounded-xl" />
              ) : filteredFiles.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground border border-dashed rounded-xl">
                  No external certificate files uploaded yet.
                </div>
              ) : (
                <div className="overflow-x-auto border rounded-lg">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="py-2.5 px-3">Uploaded Date</th>
                        <th className="py-2.5 px-3">Staff Member</th>
                        <th className="py-2.5 px-3">Course</th>
                        <th className="py-2.5 px-3">File</th>
                        <th className="py-2.5 px-3">Uploaded By</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredFiles.map((item) => (
                        <tr key={item.id} className="hover:bg-muted/30">
                          <td className="py-2.5 px-3 font-mono text-xs">{item.uploadedAtFormatted}</td>
                          <td className="py-2.5 px-3 font-medium">{item.staffName}</td>
                          <td className="py-2.5 px-3">{item.courseTitle}</td>
                          <td className="py-2.5 px-3">
                            <span className="font-medium">{item.fileName}</span>{" "}
                            <Badge variant="outline" className="text-[10px]">
                              {Math.max(1, Math.round(item.sizeBytes / 1024))} KB
                            </Badge>
                          </td>
                          <td className="py-2.5 px-3 text-muted-foreground">{item.uploadedByName}</td>
                          <td className="py-2.5 px-3 text-right">
                            <a
                              href={item.downloadUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-primary hover:underline font-medium text-xs"
                              data-testid={`link-download-ext-cert-${item.id}`}
                            >
                              <Download size={14} />
                              View / Download
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

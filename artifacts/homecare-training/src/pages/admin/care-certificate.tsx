import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, Clock, AlertTriangle, Search, Award } from "lucide-react";

interface CareCertStandard {
  standardNumber: number;
  label: string;
  courseId: number | null;
  courseTitle: string | null;
  courseStatus: "published" | "draft" | "archived" | "missing";
  requiresCompetency: boolean;
}

interface TraineeStandardProgress {
  standardNumber: number;
  courseId: number | null;
  courseStatus: string;
  knowledgeComplete: boolean;
  knowledgeCompletedAt: string | null;
  practicalComplete: boolean;
  practicalSignedOffAt: string | null;
  retakeRequired: boolean;
  fullyComplete: boolean;
}

interface CareCertTrainee {
  userId: number;
  name: string;
  jobTitle: string;
  completedCount: number;
  knowledgeCompletedCount: number;
  practicalSignedOffCount: number;
  percentCompleteOf16: number;
  percentCompleteOfPublished: number;
  standards: TraineeStandardProgress[];
}

interface CareCertResponse {
  standards: CareCertStandard[];
  publishedStandardsCount: number;
  totalStandardsCount: number;
  trainees: CareCertTrainee[];
}

export default function CareCertificateTrackerPage() {
  const [search, setSearch] = useState("");
  const { data, isLoading, isError } = useQuery<CareCertResponse>({
    queryKey: ["governance", "care-certificate"],
    queryFn: async () => {
      const res = await fetch("/api/governance/care-certificate", { credentials: "include" });
      if (!res.ok) throw new Error("Could not load Care Certificate tracker");
      return res.json();
    },
  });

  const filteredTrainees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data?.trainees ?? [];
    return (data?.trainees ?? []).filter((t) => t.name.toLowerCase().includes(q));
  }, [data, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif text-foreground mb-1 flex items-center gap-2.5">
          <Award className="text-primary" size={28} />
          Care Certificate Standards 1–16 Tracker
        </h1>
        <p className="text-muted-foreground">
          Manager-only overview of active trainees' knowledge completion and practical competency sign-off across all 16 Care Certificate Standards.
        </p>
      </div>

      {/* Standards Catalogue Legend */}
      <Card className="border-none shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-serif">Standards 1–16 Catalogue Status</CardTitle>
          <CardDescription>
            {data
              ? `${data.publishedStandardsCount} of ${data.totalStandardsCount} standards are currently published. Any draft or missing standard is shown clearly without invented data.`
              : "Loading standards catalogue…"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              {(data?.standards ?? []).map((std) => (
                <div
                  key={std.standardNumber}
                  className="flex items-start justify-between gap-2 p-2.5 rounded-lg border bg-card"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">Standard {std.standardNumber}</p>
                    <p className="text-muted-foreground truncate" title={std.courseTitle ?? std.label}>
                      {std.label}
                    </p>
                  </div>
                  {std.courseStatus === "published" ? (
                    <Badge variant="outline" className="shrink-0 bg-emerald-50 text-emerald-800 border-emerald-200">
                      Published
                    </Badge>
                  ) : std.courseStatus === "draft" ? (
                    <Badge variant="secondary" className="shrink-0 bg-amber-100 text-amber-900 border-amber-200">
                      Draft
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="shrink-0 text-muted-foreground">
                      Missing
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Trainee Matrix */}
      <Card className="border-none shadow-md">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="font-serif">Active Trainees Progress</CardTitle>
            <CardDescription>
              Each cell shows Knowledge (K) and Practical Competency (P) status where required.
            </CardDescription>
          </div>
          <div className="relative sm:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Filter trainee by name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-care-cert-search"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-64 w-full rounded-xl" />
          ) : isError ? (
            <div className="p-6 text-center text-destructive text-sm">
              Could not load Care Certificate progress. Please refresh the page.
            </div>
          ) : filteredTrainees.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm border border-dashed rounded-xl">
              No active trainees match your search.
            </div>
          ) : (
            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 text-left text-muted-foreground">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold sticky left-0 bg-muted/80 backdrop-blur-sm min-w-[160px]">
                      Trainee
                    </th>
                    <th className="py-2.5 px-2 font-semibold text-center min-w-[85px]">
                      % of 16
                    </th>
                    {(data?.standards ?? []).map((std) => (
                      <th
                        key={std.standardNumber}
                        className="py-2.5 px-1.5 font-semibold text-center min-w-[46px]"
                        title={`Standard ${std.standardNumber}: ${std.label} (${std.courseStatus})`}
                      >
                        <div>S{std.standardNumber}</div>
                        {std.courseStatus !== "published" && (
                          <div className="text-[10px] font-normal text-amber-700 capitalize">
                            {std.courseStatus}
                          </div>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredTrainees.map((trainee) => (
                    <tr key={trainee.userId} className="hover:bg-muted/20">
                      <td className="py-2.5 px-3 sticky left-0 bg-card font-medium text-foreground">
                        <Link href={`/trainees/${trainee.userId}`} className="hover:underline text-primary">
                          {trainee.name}
                        </Link>
                        <div className="text-[11px] text-muted-foreground">{trainee.jobTitle}</div>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <div className="font-semibold text-foreground">{trainee.percentCompleteOf16}%</div>
                        <div className="text-[10px] text-muted-foreground">
                          {trainee.completedCount}/16
                        </div>
                      </td>
                      {trainee.standards.map((st) => {
                        if (st.courseStatus !== "published") {
                          return (
                            <td
                              key={st.standardNumber}
                              className="py-2 px-1 text-center text-muted-foreground bg-muted/20"
                              title={`Standard ${st.standardNumber} is ${st.courseStatus}`}
                            >
                              —
                            </td>
                          );
                        }
                        const tooltip = [
                          `Standard ${st.standardNumber}`,
                          st.retakeRequired
                            ? "Retake required (quiz corrected)"
                            : st.knowledgeComplete
                              ? `Knowledge complete (${st.knowledgeCompletedAt ?? "recorded"})`
                              : "Knowledge not complete",
                          st.practicalComplete
                            ? `Practical signed off (${st.practicalSignedOffAt ?? "recorded"})`
                            : "No practical sign-off recorded",
                        ].join(" · ");
                        return (
                          <td key={st.standardNumber} className="py-2 px-1 text-center" title={tooltip}>
                            {st.retakeRequired ? (
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-orange-100 text-orange-700">
                                <AlertTriangle size={13} />
                              </span>
                            ) : st.fullyComplete ? (
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-100 text-emerald-700">
                                <CheckCircle2 size={13} />
                              </span>
                            ) : st.knowledgeComplete ? (
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-800">
                                <Clock size={13} />
                              </span>
                            ) : (
                              <span className="text-muted-foreground/50">·</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

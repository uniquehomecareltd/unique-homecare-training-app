import { Badge } from "@/components/ui/badge";
import { DELIVERY_COPY } from "@/lib/training-requirements";

export const COVERAGE_COPY: Record<string, { label: string; tone: string }> = {
  reviewed: { label: "Reviewed coverage", tone: "border-emerald-300 bg-emerald-50 text-emerald-800" },
  pending_review: { label: "Review pending", tone: "border-amber-300 bg-amber-50 text-amber-800" },
  partial: { label: "Partial coverage", tone: "border-sky-300 bg-sky-50 text-sky-800" },
  gap: { label: "No course yet", tone: "border-red-200 bg-red-50 text-red-700" },
  external: { label: "Official external route", tone: "border-violet-200 bg-violet-50 text-violet-800" },
};

export const REVIEW_COPY: Record<string, { label: string; tone: string }> = {
  reviewed: { label: "Content reviewed", tone: "border-emerald-300 bg-emerald-50 text-emerald-800" },
  pending: { label: "Review pending", tone: "border-amber-300 bg-amber-50 text-amber-800" },
  changed: { label: "Changed since review", tone: "border-red-200 bg-red-50 text-red-700" },
};

export function CoverageBadge({ status }: { status: string }) {
  const c = COVERAGE_COPY[status] ?? { label: status, tone: "" };
  return <Badge variant="outline" className={`text-xs font-medium ${c.tone}`} data-testid="status-coverage">{c.label}</Badge>;
}

export function ReviewBadge({ status }: { status: string }) {
  const c = REVIEW_COPY[status] ?? { label: status, tone: "" };
  return <Badge variant="outline" className={`text-xs font-medium ${c.tone}`}>{c.label}</Badge>;
}

export function DeliveryBadge({ mode }: { mode?: string | null }) {
  const m = mode ?? "online";
  const tone = m === "external" ? "border-violet-200 text-violet-800" : m === "blended" ? "border-secondary/40 text-secondary" : "border-primary/30 text-primary";
  return <Badge variant="outline" className={`text-xs ${tone}`}>{DELIVERY_COPY[m]?.short ?? m}</Badge>;
}

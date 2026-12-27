import type { Progress, Course } from "@workspace/api-client-react";

export const LEGACY_CATEGORIES = ["Safety", "Patient Care", "Compliance", "Soft Skills", "Client Briefing"];

export type RequirementStatus = "not_completed" | "knowledge_only" | "evidence_required" | "verified";

export function requirementOf(p: Pick<Progress, "status" | "requirementStatus" | "requirementsMet"> | undefined | null): RequirementStatus {
  if (!p) return "not_completed";
  if (p.requirementStatus) return p.requirementStatus;
  if (p.status !== "completed") return "not_completed";
  return p.requirementsMet === false ? "evidence_required" : "knowledge_only";
}

export const REQUIREMENT_COPY: Record<RequirementStatus, { label: string; detail: string; tone: string }> = {
  not_completed: {
    label: "Not completed",
    detail: "Online learning has not been finished yet.",
    tone: "border-border bg-muted text-muted-foreground",
  },
  knowledge_only: {
    label: "Knowledge completed",
    detail: "Online knowledge is complete. This course does not need separate practical sign-off.",
    tone: "border-primary/30 bg-primary/10 text-primary",
  },
  evidence_required: {
    label: "Evidence pending",
    detail: "Knowledge is complete, but required evidence or a review is outstanding. Check the course requirements with your manager; an online pass is not practical sign-off.",
    tone: "border-amber-300 bg-amber-50 text-amber-800",
  },
  verified: {
    label: "Competence verified",
    detail: "Knowledge complete and practical competence or official certificate evidence recorded by a manager.",
    tone: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
};

export function deliveryOf(c: Pick<Course, "deliveryMode"> | undefined | null) {
  return c?.deliveryMode ?? "online";
}

export const DELIVERY_COPY: Record<string, { label: string; short: string }> = {
  online: { label: "Online knowledge", short: "Online" },
  blended: { label: "Blended: online theory plus assessed practice", short: "Blended" },
  external: { label: "External: official provider certificate", short: "External" },
};

export function canDownloadKnowledgeCertificate(
  course: Pick<Course, "deliveryMode"> | undefined | null,
  progress: Pick<Progress, "status" | "completionSource"> | undefined | null,
) {
  if (!course || !progress) return false;
  if (deliveryOf(course) === "external") return false;
  return progress.status === "completed" && progress.completionSource !== "external";
}

export function fmtDate(d: string | null | undefined) {
  if (!d) return null;
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

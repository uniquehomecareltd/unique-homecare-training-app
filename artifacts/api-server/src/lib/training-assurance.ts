import { db, coursesTable, type Progress, type Course } from "@workspace/db";

export function assuranceFor(record: Pick<Progress, "status" | "completionSource" | "competencyConfirmedAt" | "competencyExpiresAt" | "renewalDate">, course: Pick<Course, "requiresCompetency" | "deliveryMode"> | undefined, now = new Date()) {
  const completed = record.status === "completed";
  const notExpired = !record.renewalDate || record.renewalDate > now;
  const externalMet = course?.deliveryMode !== "external" || record.completionSource === "external";
  const practicalRequired = !!course?.requiresCompetency || course?.deliveryMode === "blended";
  const practicalMet = !practicalRequired || (!!record.competencyConfirmedAt && (!record.competencyExpiresAt || record.competencyExpiresAt > now));
  const requirementsMet = !!course && completed && notExpired && externalMet && practicalMet;
  const requirementStatus = !completed ? "not_completed" as const : !externalMet || !practicalMet || !notExpired ? "evidence_required" as const
    : practicalRequired || course?.deliveryMode === "external" ? "verified" as const : "knowledge_only" as const;
  return { requirementsMet, requirementStatus };
}
export async function withAssurance<T extends Pick<Progress, "courseId" | "status" | "completionSource" | "competencyConfirmedAt" | "competencyExpiresAt" | "renewalDate"> & Partial<Progress>>(records: T[], admin: boolean) {
  const courses = await db.select().from(coursesTable);
  return records.map(record => {
    const decorated = { ...record, ...assuranceFor(record, courses.find(c => c.id === record.courseId)) };
    if (admin) return decorated;
    const { competencyEvidence: _e, competencyRecordedBy: _by, externalEvidence: _ee, externalRecordedBy: _eb,
      externalRecordedAt: _ea, ...publicRecord } = decorated;
    return publicRecord;
  });
}

import type { Request } from "express";
import { db, clientStaffAssignmentsTable, usersTable, type Course } from "@workspace/db";
import { and, eq } from "drizzle-orm";

/** The same delivery rules apply to every course resource, including submissions. */
export async function canAccessCourse(req: Request, course: Course | undefined): Promise<boolean> {
  if (!course || !req.session.userId) return false;
  if (req.session.role === "admin") return true;
  if (course.status !== "published") return false;
  if (course.audience !== "all" && course.audience !== "managers") return false;
  if (course.audience === "managers") {
    const [user] = await db.select({ managesCarers: usersTable.managesCarers })
      .from(usersTable).where(eq(usersTable.id, req.session.userId));
    if (!user?.managesCarers) return false;
  }
  if (course.clientId != null) {
    const [assignment] = await db.select({ id: clientStaffAssignmentsTable.id })
      .from(clientStaffAssignmentsTable)
      .where(and(
        eq(clientStaffAssignmentsTable.clientId, course.clientId),
        eq(clientStaffAssignmentsTable.userId, req.session.userId),
      ));
    if (!assignment) return false;
  }
  return true;
}
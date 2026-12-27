import { Request, Response, NextFunction } from "express";
import { and, eq, isNull } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.session.userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  const [user] = await db.select({ id: usersTable.id, role: usersTable.role })
    .from(usersTable)
    .where(and(eq(usersTable.id, req.session.userId), isNull(usersTable.archivedAt)));
  if (!user) {
    req.session.destroy(() => {});
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  req.session.role = user.role;
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.session.userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  const [user] = await db.select({ role: usersTable.role })
    .from(usersTable)
    .where(and(eq(usersTable.id, req.session.userId), isNull(usersTable.archivedAt)));
  if (!user) {
    req.session.destroy(() => {});
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  req.session.role = user.role;
  if (user.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  next();
}

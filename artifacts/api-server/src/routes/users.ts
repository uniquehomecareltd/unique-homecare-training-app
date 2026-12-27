import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable, progressTable } from "@workspace/db";
import { and, eq, isNull } from "drizzle-orm";
import {
  CreateUserBody,
  GetUserParams,
  UpdateUserParams,
  UpdateUserBody,
  UpdateEmailNotificationPreferenceBody,
  UpdateEmailNotificationPreferenceResponse,
  GetUserLoginLockParams,
  GetUserLoginLockResponse,
  UnlockUserAccountParams,
  UnlockUserAccountResponse,
} from "@workspace/api-zod";
import { requireAuth, requireAdmin } from "../middleware/auth";

const router = Router();

router.get("/", requireAdmin, async (req, res) => {
  const includeArchived = req.query.includeArchived === "true";
  const users = includeArchived
    ? await db.select().from(usersTable)
    : await db.select().from(usersTable).where(isNull(usersTable.archivedAt));
  const withStats = await Promise.all(
    users.map(async (user) => {
      const progress = await db
        .select()
        .from(progressTable)
        .where(eq(progressTable.userId, user.id));
      const coursesCompleted = progress.filter(p => p.status === "completed").length;
      const {
        pinHash: _pinHash,
        phone: _phone,
        dateOfBirth: _dateOfBirth,
        address: _address,
        hireDate: _hireDate,
        niNumber: _niNumber,
        region: _region,
        requiresPinChange: _requiresPinChange,
        emailNotifications: _emailNotifications,
        loginFailedAttempts: _attempts,
        loginLockedUntil: _lockedUntil,
        ...summaryUser
      } = user;
      return { ...summaryUser, coursesCompleted };
    })
  );
  res.json(withStats);
});

router.post("/", requireAdmin, async (req, res) => {
  const body = CreateUserBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const { pin, ...userData } = body.data as typeof body.data & { pin?: string };
  const pinHash = pin ? await bcrypt.hash(pin, 10) : null;
  try {
    const [user] = await db
      .insert(usersTable)
      .values({ ...userData, ...(pinHash ? { pinHash } : {}) })
      .returning();
    const { pinHash: _stripped, loginFailedAttempts: _attempts, loginLockedUntil: _lockedUntil, ...safeUser } = user;
    res.status(201).json({ ...safeUser, coursesCompleted: 0 });
  } catch (err: any) {
    const pgCode = err?.code ?? err?.cause?.code ?? err?.parent?.code;
    const pgDetail = err?.detail ?? err?.cause?.detail ?? err?.message ?? "";
    req.log.error({ pgCode, pgDetail }, "create user error");
    const isDuplicate = pgCode === "23505" || pgDetail.toLowerCase().includes("unique") || pgDetail.toLowerCase().includes("duplicate");
    if (isDuplicate) {
      res.status(409).json({ error: "That email address is already registered. Please use a different email." });
    } else {
      res.status(500).json({ error: `Failed to create team member. Please try again. (${pgCode ?? "unknown"})` });
    }
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  const params = GetUserParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  if (req.session.role !== "admin" && req.session.userId !== params.data.id) {
    res.status(403).json({ error: "Access denied" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, params.data.id));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const progress = await db.select().from(progressTable).where(eq(progressTable.userId, user.id));
  const coursesCompleted = progress.filter(p => p.status === "completed").length;
  const { pinHash: _stripped, requiresPinChange: _rpc, loginFailedAttempts: _attempts, loginLockedUntil: _lockedUntil, ...safeUser } = user;

  if (req.session.role !== "admin") {
    // Staff viewing their own profile do not need sensitive employment details.
    const {
      niNumber: _ni,
      dateOfBirth: _dob,
      address: _addr,
      hireDate: _hd,
      phone: _ph,
      ...traineeView
    } = safeUser;
    res.json({ ...traineeView, coursesCompleted });
    return;
  }

  res.json({ ...safeUser, coursesCompleted });
});

router.patch("/me/email-notifications", requireAuth, async (req, res): Promise<void> => {
  const body = UpdateEmailNotificationPreferenceBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set({ emailNotifications: body.data.emailNotifications })
    .where(eq(usersTable.id, req.session.userId!))
    .returning({ emailNotifications: usersTable.emailNotifications });

  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json(UpdateEmailNotificationPreferenceResponse.parse(updated));
});

router.patch("/:id", requireAdmin, async (req, res) => {
  const params = UpdateUserParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const body = UpdateUserBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const { pin, ...updateData } = body.data as typeof body.data & { pin?: string };
  const pinHash = pin ? await bcrypt.hash(pin, 10) : undefined;
  const [updated] = await db
    .update(usersTable)
    .set({ ...updateData, ...(pinHash ? { pinHash } : {}) })
    .where(eq(usersTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const progress = await db.select().from(progressTable).where(eq(progressTable.userId, updated.id));
  const coursesCompleted = progress.filter(p => p.status === "completed").length;
  const { pinHash: _stripped, loginFailedAttempts: _attempts, loginLockedUntil: _lockedUntil, ...safeUser } = updated;
  res.json({ ...safeUser, coursesCompleted });
});

router.get("/:id/login-lock", requireAdmin, async (req, res): Promise<void> => {
  const params = GetUserLoginLockParams.safeParse({ id: Number(req.params.id) });
  if (!params.success || !Number.isInteger(params.data.id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [user] = await db.select({ lockedUntil: usersTable.loginLockedUntil })
    .from(usersTable).where(eq(usersTable.id, params.data.id));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const isLocked = user.lockedUntil !== null && user.lockedUntil > new Date();
  res.set("Cache-Control", "no-store");
  res.json(GetUserLoginLockResponse.parse({
    isLocked,
    lockedUntil: isLocked ? user.lockedUntil!.toISOString() : null,
  }));
});

router.post("/:id/unlock", requireAdmin, async (req, res): Promise<void> => {
  const params = UnlockUserAccountParams.safeParse({ id: Number(req.params.id) });
  if (!params.success || !Number.isInteger(params.data.id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [updated] = await db.update(usersTable)
    .set({ loginFailedAttempts: 0, loginLockedUntil: null })
    .where(eq(usersTable.id, params.data.id))
    .returning({ id: usersTable.id });
  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  req.log.info({ targetUserId: updated.id, adminUserId: req.session.userId }, "Admin cleared account login lock without changing PIN");
  res.json(UnlockUserAccountResponse.parse({ isLocked: false, lockedUntil: null }));
});

router.post("/:id/reset-pin", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const { newPin } = (req.body ?? {}) as { newPin?: unknown };
  if (typeof newPin !== "string" || newPin.length < 4 || newPin.length > 20 || !newPin.trim()) {
    res.status(400).json({ error: "Temporary PIN must be between 4 and 20 characters" });
    return;
  }
  const pinHash = await bcrypt.hash(newPin, 10);
  const [updated] = await db
    .update(usersTable)
    .set({ pinHash, loginFailedAttempts: 0, loginLockedUntil: null, requiresPinChange: true })
    .where(eq(usersTable.id, id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  req.log.info({ targetUserId: id, adminUserId: req.session.userId }, "Admin reset staff PIN and cleared login lock");
  res.status(204).send();
});

async function archiveAccount(req: Parameters<typeof requireAdmin>[0], res: Parameters<typeof requireAdmin>[1], id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const result = await db.transaction(async tx => {
    const activeAdmins = await tx.select({ id: usersTable.id }).from(usersTable)
      .where(and(eq(usersTable.role, "admin"), isNull(usersTable.archivedAt)))
      .orderBy(usersTable.id).for("update");
    const [user] = await tx.select({ id: usersTable.id, role: usersTable.role, archivedAt: usersTable.archivedAt })
      .from(usersTable).where(eq(usersTable.id, id)).for("update");
    if (!user) return "not-found" as const;
    if (user.archivedAt) return "archived" as const;
    if (user.role === "admin") {
      if (id === req.session.userId) return "self" as const;
      if (activeAdmins.length <= 1) return "last-admin" as const;
    }
    await tx.update(usersTable).set({ archivedAt: new Date() }).where(eq(usersTable.id, id));
    return "archived" as const;
  });
  if (result === "not-found") {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (result === "self") {
    res.status(400).json({ error: "You cannot archive your own administrator account." });
    return;
  }
  if (result === "last-admin") {
    res.status(409).json({ error: "The last active administrator cannot be archived." });
    return;
  }
  if (result === "archived") {
    req.log.info({ targetUserId: id, adminUserId: req.session.userId }, "Staff account archived or already archived; training history retained");
    res.status(204).send();
  }
}

router.post("/:id/archive", requireAdmin, async (req, res) => {
  await archiveAccount(req, res, Number(req.params.id));
});

router.post("/:id/restore", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [restored] = await db.update(usersTable).set({ archivedAt: null })
    .where(eq(usersTable.id, id)).returning({ id: usersTable.id });
  if (!restored) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.status(204).send();
});

// Keep old clients safe: user removal now archives and preserves training history.
router.delete("/:id", requireAdmin, async (req, res) => {
  await archiveAccount(req, res, Number(req.params.id));
});

export default router;

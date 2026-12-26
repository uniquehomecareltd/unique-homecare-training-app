import { Router } from "express";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { and, eq, isNull, or, sql } from "drizzle-orm";
import { requireAdmin, requireAuth } from "../middleware/auth";

const router = Router();

const GENERIC_LOGIN_ERROR = "Name or PIN not recognised";

function normalizeName(input: string): string {
  return input.trim().replace(/\s+/g, " ").toLowerCase();
}

const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many login attempts from this network. Please try again later. Unlocking an account does not clear this network limit." },
  skipSuccessfulRequests: true,
});

const usersListRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests." },
});

const ACCOUNT_LOCKOUT_THRESHOLD = 5;
const ACCOUNT_LOCKOUT_MINUTES = 15;

router.get("/users", requireAdmin, usersListRateLimit, async (_req, res) => {
  const users = await db.select({
    id: usersTable.id,
    name: usersTable.name,
  }).from(usersTable).where(and(
    isNull(usersTable.archivedAt),
    or(eq(usersTable.role, "trainee"), eq(usersTable.role, "admin")),
  ));
  res.json(users);
});

router.post("/login", loginRateLimit, async (req, res) => {
  const { userId, name, pin } = req.body as { userId?: unknown; name?: unknown; pin?: unknown };

  if (!pin || typeof pin !== "string" || pin.length === 0) {
    res.status(400).json({ error: "PIN is required" });
    return;
  }

  let user: typeof usersTable.$inferSelect | undefined;

  if (typeof name === "string" && name.trim().length > 0) {
    const normalizedInput = normalizeName(name);
    const activeStaff = await db
      .select()
      .from(usersTable)
      .where(
        and(
          isNull(usersTable.archivedAt),
          or(eq(usersTable.role, "trainee"), eq(usersTable.role, "admin")),
        ),
      );
    const matches = activeStaff.filter((candidate) => normalizeName(candidate.name) === normalizedInput);
    if (matches.length !== 1) {
      res.status(401).json({ error: GENERIC_LOGIN_ERROR });
      return;
    }
    user = matches[0];
  } else if (typeof userId === "number" && Number.isFinite(userId) && userId > 0) {
    const [found] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
    user = found;
  } else {
    res.status(400).json({ error: "Full name and PIN are required" });
    return;
  }

  if (!user || !user.pinHash || user.archivedAt) {
    res.status(401).json({ error: GENERIC_LOGIN_ERROR });
    return;
  }

  if (user.loginLockedUntil !== null && user.loginLockedUntil > new Date()) {
    res.status(429).json({ error: "Account temporarily locked. Please try again later." });
    return;
  }

  const pinValid = await bcrypt.compare(pin, user.pinHash);
  if (!pinValid) {
    const newCount = (user.loginFailedAttempts ?? 0) + 1;
    if (newCount >= ACCOUNT_LOCKOUT_THRESHOLD) {
      const lockedUntil = new Date(Date.now() + ACCOUNT_LOCKOUT_MINUTES * 60 * 1000);
      await db
        .update(usersTable)
        .set({ loginFailedAttempts: 0, loginLockedUntil: lockedUntil })
        .where(eq(usersTable.id, user.id));
    } else {
      await db
        .update(usersTable)
        .set({ loginFailedAttempts: sql`${usersTable.loginFailedAttempts} + 1` })
        .where(eq(usersTable.id, user.id));
    }
    res.status(401).json({ error: GENERIC_LOGIN_ERROR });
    return;
  }

  await db
    .update(usersTable)
    .set({ loginFailedAttempts: 0, loginLockedUntil: null })
    .where(eq(usersTable.id, user.id));

  await new Promise<void>((resolve, reject) =>
    req.session.regenerate((err) => (err ? reject(err) : resolve()))
  );

  req.session.userId = user.id;
  req.session.role = user.role;
  req.session.requiresPinChange = user.requiresPinChange;

  await new Promise<void>((resolve, reject) =>
    req.session.save((err) => (err ? reject(err) : resolve()))
  );

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    jobTitle: user.jobTitle,
    avatarUrl: user.avatarUrl,
    department: user.department,
    region: user.region,
    requiresPinChange: user.requiresPinChange,
  });
});

router.get("/me", async (req, res) => {
  if (!req.session.userId) {
    res.json(null);
    return;
  }
  const [user] = await db.select({ id: usersTable.id, role: usersTable.role, requiresPinChange: usersTable.requiresPinChange })
    .from(usersTable).where(and(eq(usersTable.id, req.session.userId), isNull(usersTable.archivedAt)));
  if (!user) {
    req.session.destroy(() => {});
    res.json(null);
    return;
  }
  res.json({
    userId: user.id,
    role: user.role,
    requiresPinChange: user.requiresPinChange,
  });
});

router.post("/logout", requireAuth, (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      res.status(500).json({ error: "Failed to logout" });
      return;
    }
    res.status(204).send();
  });
});

router.post("/change-pin", requireAuth, async (req, res) => {
  const { currentPin, newPin } = req.body as { currentPin?: unknown; newPin?: unknown };

  if (!currentPin || typeof currentPin !== "string") {
    res.status(400).json({ error: "currentPin is required" });
    return;
  }
  if (!newPin || typeof newPin !== "string" || newPin.length < 4) {
    res.status(400).json({ error: "newPin must be at least 4 characters" });
    return;
  }
  if (newPin === currentPin) {
    res.status(400).json({ error: "Choose a different PIN from your temporary or current PIN" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.session.userId!));
  if (!user || !user.pinHash) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const currentValid = await bcrypt.compare(currentPin, user.pinHash);
  if (!currentValid) {
    res.status(401).json({ error: "Current PIN is incorrect" });
    return;
  }

  const newHash = await bcrypt.hash(newPin, 10);
  await db
    .update(usersTable)
    .set({ pinHash: newHash, requiresPinChange: false })
    .where(eq(usersTable.id, user.id));

  req.session.requiresPinChange = false;

  res.status(204).send();
});

export default router;

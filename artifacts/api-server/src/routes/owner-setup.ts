import { Router } from "express";
import bcrypt from "bcryptjs";
import { and, isNull, sql } from "drizzle-orm";
import { db, pool, usersTable } from "@workspace/db";
import { getIdentity, type Identity } from "../../../../cursor/identity";
import { isAppOwner } from "../lib/owner-setup-auth";
import { logger } from "../lib/logger";

const router = Router();
const OWNER_NAME = "Michelle Thompson";
const OWNER_EMAILS = ["michelle29.mt@googlemail.com", "michelle.thompson@unique-homecare.co.uk"];
const EXPIRES_AT = new Date("2027-01-03T23:59:59Z");

function expired(): boolean {
  return Date.now() > EXPIRES_AT.getTime();
}

async function writeAudit(viewerSub: string | null, outcome: string, ownerUserId: number | null): Promise<void> {
  await pool.query(
    "insert into owner_setup_audit (viewer_sub, outcome, owner_user_id) values ($1, $2, $3)",
    [viewerSub, outcome, ownerUserId],
  );
}

function viewerSub(identity: Identity): string | null {
  return identity.verified ? identity.sub : null;
}

function noStore(res: { setHeader: (name: string, value: string) => void }): void {
  res.setHeader("Cache-Control", "no-store");
}

async function requireAppOwner(
  identity: Identity,
  res: { status: (code: number) => { json: (body: unknown) => void } },
): Promise<boolean> {
  if (!identity.verified || identity.kind !== "person") {
    await writeAudit(viewerSub(identity), "unauthenticated", null);
    res.status(401).json({ error: "Sign in to Grok Build to continue." });
    return false;
  }
  if (!isAppOwner(identity)) {
    await writeAudit(identity.sub, "forbidden_not_owner", null);
    res.status(403).json({ error: "Only the app owner can use owner setup." });
    return false;
  }
  return true;
}

async function findOwnerRecord() {
  const byName = await db
    .select()
    .from(usersTable)
    .where(and(sql`lower(${usersTable.name}) = ${OWNER_NAME.toLowerCase()}`, isNull(usersTable.archivedAt)));
  if (byName.length === 1) {
    return byName[0];
  }
  const byEmail = await pool.query<{ id: number }>(
    `select id from users
     where archived_at is null
       and lower(email) = any($1::text[])`,
    [OWNER_EMAILS],
  );
  if (byEmail.rows.length !== 1) {
    return null;
  }
  const [owner] = await db
    .select()
    .from(usersTable)
    .where(and(sql`${usersTable.id} = ${byEmail.rows[0].id}`, isNull(usersTable.archivedAt)));
  return owner ?? null;
}

async function invalidateUserSessions(userId: number): Promise<void> {
  await pool.query(
    "delete from sessions where (sess->>'userId')::int = $1",
    [userId],
  );
}

router.get("/status", async (req, res) => {
  noStore(res);
  const identity = await getIdentity(req);
  if (!(await requireAppOwner(identity, res))) {
    return;
  }
  const isExpired = expired();
  await writeAudit(
    identity.verified ? identity.sub : null,
    isExpired ? "status_expired" : "status_available",
    null,
  );
  res.json({
    available: !isExpired,
    completed: false,
    expired: isExpired,
    ownerName: OWNER_NAME,
  });
});

router.post("/", async (req, res) => {
  noStore(res);
  const identity = await getIdentity(req);
  if (!(await requireAppOwner(identity, res))) {
    return;
  }
  if (!identity.verified || identity.kind !== "person") {
    return;
  }
  if (identity.stage === "preview") {
    await writeAudit(identity.sub, "preview_blocked", null);
    res.status(403).json({ error: "Owner setup can only be completed on the live app." });
    return;
  }

  const pin = (req.body as { pin?: unknown }).pin;
  if (typeof pin !== "string" || !/^\d{6}$/.test(pin)) {
    await writeAudit(identity.sub, "invalid_pin", null);
    res.status(400).json({ error: "Enter a 6-digit PIN." });
    return;
  }

  if (expired()) {
    await writeAudit(identity.sub, "expired", null);
    res.status(410).json({ error: "Owner setup has expired." });
    return;
  }

  const owner = await findOwnerRecord();
  if (!owner) {
    await writeAudit(identity.sub, "owner_not_found", null);
    res.status(409).json({ error: "Michelle Thompson's manager account could not be identified uniquely." });
    return;
  }

  const pinHash = await bcrypt.hash(pin, 10);
  try {
    await pool.query(
      `update users
       set name = $1, pin_hash = $2, role = 'admin', requires_pin_change = false,
           login_failed_attempts = 0, login_locked_until = null
       where id = $3`,
      [OWNER_NAME, pinHash, owner.id],
    );
    await invalidateUserSessions(owner.id);
    await writeAudit(identity.sub, "pin_saved", owner.id);
  } catch (error) {
    logger.error({ err: error }, "Owner setup failed");
    res.status(500).json({ error: "Could not save the manager PIN." });
    return;
  }

  logger.info({ ownerUserId: owner.id, viewerSub: identity.sub }, "Owner PIN saved");
  res.json({ ok: true, ownerName: OWNER_NAME });
});

export default router;

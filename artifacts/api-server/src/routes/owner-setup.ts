import { Router } from "express";
import bcrypt from "bcryptjs";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db, pool, usersTable } from "@workspace/db";
import { getIdentity, type Identity } from "../../../../cursor/identity";
import { isAppOwner } from "../lib/owner-setup-auth";
import { readOwnerSetupSnapshot } from "../lib/owner-setup-recovery";
import { logger } from "../lib/logger";

const router = Router();
const OWNER_NAME = "Michelle Thompson";
const EXPIRES_AT = new Date("2027-01-03T23:59:59Z");

async function setupState(): Promise<{ completed: boolean; expired: boolean }> {
  const result = await pool.query<{ completed_at: Date | null }>(
    "select completed_at from owner_setup_state where id = 1",
  );
  return {
    completed: Boolean(result.rows[0]?.completed_at),
    expired: Date.now() > EXPIRES_AT.getTime(),
  };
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

router.get("/status", async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  const identity = await getIdentity(req);
  if (!(await requireAppOwner(identity, res))) {
    return;
  }
  const state = await setupState();
  await writeAudit(
    identity.verified ? identity.sub : null,
    state.completed ? "status_completed" : state.expired ? "status_expired" : "status_available",
    null,
  );
  const snapshot = await readOwnerSetupSnapshot();
  res.json({
    available: !state.completed && !state.expired,
    completed: state.completed,
    expired: state.expired,
    ownerName: OWNER_NAME,
    lastCompleted: snapshot.completedAt
      ? {
          at: snapshot.completedAt,
          viewerSub: snapshot.completedBy,
          userId: snapshot.completedOwnerUserId,
          userName: snapshot.michelle?.name ?? OWNER_NAME,
        }
      : null,
  });
});

router.get("/audit", async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  const identity = await getIdentity(req);
  if (!(await requireAppOwner(identity, res))) {
    return;
  }
  const snapshot = await readOwnerSetupSnapshot();
  await writeAudit(identity.verified ? identity.sub : null, "audit_read", snapshot.completedOwnerUserId);
  res.json({
    completedAt: snapshot.completedAt,
    completedBy: snapshot.completedBy,
    completedOwnerUserId: snapshot.completedOwnerUserId,
    michelle: snapshot.michelle,
    audit: snapshot.audit.map((row) => ({
      id: row.id,
      calledAt: row.called_at,
      viewerSub: row.viewer_sub,
      outcome: row.outcome,
      ownerUserId: row.owner_user_id,
    })),
  });
});

router.post("/", async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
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

  const state = await setupState();
  if (state.expired || state.completed) {
    await writeAudit(identity.sub, state.expired ? "expired" : "already_completed", null);
    res.status(410).json({ error: state.expired ? "Owner setup has expired." : "Owner setup has already been used." });
    return;
  }

  const owners = await db
    .select()
    .from(usersTable)
    .where(and(sql`lower(${usersTable.name}) = ${OWNER_NAME.toLowerCase()}`, isNull(usersTable.archivedAt)));
  if (owners.length !== 1) {
    await writeAudit(identity.sub, "owner_not_found", null);
    res.status(409).json({ error: "Michelle Thompson's manager account could not be identified uniquely." });
    return;
  }

  const owner = owners[0];
  const pinHash = await bcrypt.hash(pin, 10);
  const client = await pool.connect();
  try {
    await client.query("begin");
    const locked = await client.query<{ completed_at: Date | null }>(
      "select completed_at from owner_setup_state where id = 1 for update",
    );
    if (locked.rows[0]?.completed_at || Date.now() > EXPIRES_AT.getTime()) {
      await client.query("rollback");
      await writeAudit(identity.sub, "already_completed", owner.id);
      res.status(410).json({ error: "Owner setup has already been used." });
      return;
    }
    await client.query(
      `update users
       set pin_hash = $1, role = 'admin', requires_pin_change = false, login_failed_attempts = 0, login_locked_until = null
       where id = $2`,
      [pinHash, owner.id],
    );
    await client.query(
      "update owner_setup_state set completed_at = now() where id = 1",
    );
    await client.query(
      "insert into owner_setup_audit (viewer_sub, outcome, owner_user_id) values ($1, $2, $3)",
      [identity.sub, "completed", owner.id],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    logger.error({ err: error }, "Owner setup failed");
    res.status(500).json({ error: "Could not save the manager PIN." });
    return;
  } finally {
    client.release();
  }

  logger.info({ ownerUserId: owner.id, viewerSub: identity.sub }, "Owner setup completed");
  res.json({ ok: true, ownerName: OWNER_NAME });
});

export default router;

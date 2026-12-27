import { pool } from "@workspace/db";
import { APP_OWNER_USER_ID } from "./owner-setup-auth";
import { logger } from "./logger";

const OWNER_SUB = `user:${APP_OWNER_USER_ID}`;
const OWNER_NAME = "Michelle Thompson";

export type OwnerSetupAuditRow = {
  id: number;
  called_at: Date;
  viewer_sub: string | null;
  outcome: string;
  owner_user_id: number | null;
};

export type OwnerSetupSnapshot = {
  completedAt: Date | null;
  completedBy: string | null;
  completedOwnerUserId: number | null;
  michelle: {
    id: number;
    name: string;
    role: string;
    requiresPinChange: boolean;
    hasPin: boolean;
  } | null;
  audit: OwnerSetupAuditRow[];
};

export async function readOwnerSetupSnapshot(): Promise<OwnerSetupSnapshot> {
  const state = await pool.query<{ completed_at: Date | null }>(
    "select completed_at from owner_setup_state where id = 1",
  );
  const completed = await pool.query<OwnerSetupAuditRow>(
    `select id, called_at, viewer_sub, outcome, owner_user_id
     from owner_setup_audit
     where outcome = 'completed'
     order by id desc
     limit 1`,
  );
  const audit = await pool.query<OwnerSetupAuditRow>(
    `select id, called_at, viewer_sub, outcome, owner_user_id
     from owner_setup_audit
     order by id`,
  );
  const michelle = await pool.query<{
    id: number;
    name: string;
    role: string;
    requires_pin_change: boolean;
    has_pin: boolean;
  }>(
    `select id, name, role, requires_pin_change, (pin_hash is not null) as has_pin
     from users
     where lower(name) = lower($1) and archived_at is null`,
    [OWNER_NAME],
  );

  const completedRow = completed.rows[0];
  const michelleRow = michelle.rows.length === 1 ? michelle.rows[0] : null;
  return {
    completedAt: state.rows[0]?.completed_at ?? null,
    completedBy: completedRow?.viewer_sub ?? null,
    completedOwnerUserId: completedRow?.owner_user_id ?? null,
    michelle: michelleRow
      ? {
          id: michelleRow.id,
          name: michelleRow.name,
          role: michelleRow.role,
          requiresPinChange: michelleRow.requires_pin_change,
          hasPin: michelleRow.has_pin,
        }
      : null,
    audit: audit.rows,
  };
}

function snapshotForLog(snapshot: OwnerSetupSnapshot) {
  return {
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
  };
}

/**
 * Reopen the one-time lock only when setup was marked complete by someone
 * other than the app owner's Grok identity, or with no matching completed audit.
 * Never reads or writes PIN hashes. Keeps every existing audit row.
 */
export async function recoverOwnerSetupIfUnusedByOwner(): Promise<OwnerSetupSnapshot> {
  const before = await readOwnerSetupSnapshot();
  logger.info(snapshotForLog(before), "Owner setup audit snapshot");

  if (!before.completedAt) {
    return before;
  }

  const alreadyReopened = before.audit.some((row) => row.outcome === "reopened_unused_by_owner");
  const completedByOwner = before.completedBy === OWNER_SUB;
  const pinWasSetByOwnerSetup = before.michelle?.requiresPinChange === false;
  if ((completedByOwner && pinWasSetByOwnerSetup) || alreadyReopened) {
    return before;
  }

  const client = await pool.connect();
  try {
    await client.query("begin");
    const locked = await client.query<{ completed_at: Date | null }>(
      "select completed_at from owner_setup_state where id = 1 for update",
    );
    if (!locked.rows[0]?.completed_at) {
      await client.query("rollback");
      return readOwnerSetupSnapshot();
    }
    const latest = await client.query<{ viewer_sub: string | null }>(
      `select viewer_sub from owner_setup_audit
       where outcome = 'completed'
       order by id desc
       limit 1`,
    );
    const michelle = await client.query<{ requires_pin_change: boolean }>(
      `select requires_pin_change from users
       where lower(name) = lower($1) and archived_at is null`,
      [OWNER_NAME],
    );
    if (latest.rows[0]?.viewer_sub === OWNER_SUB && michelle.rows[0]?.requires_pin_change === false) {
      await client.query("rollback");
      return readOwnerSetupSnapshot();
    }
    await client.query("update owner_setup_state set completed_at = null where id = 1");
    await client.query(
      "insert into owner_setup_audit (viewer_sub, outcome, owner_user_id) values ($1, $2, $3)",
      [before.completedBy, "reopened_unused_by_owner", before.completedOwnerUserId],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }

  const after = await readOwnerSetupSnapshot();
  logger.info(snapshotForLog(after), "Owner setup lock reopened");
  return after;
}

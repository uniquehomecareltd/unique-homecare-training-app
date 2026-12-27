import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { pool } from "@workspace/db";
import { ensureAppSchema } from "../src/lib/ensure-schema";
import { recoverOwnerSetupIfUnusedByOwner } from "../src/lib/owner-setup-recovery";

const marker = `recovery-test-${process.pid}-${Date.now()}`;

before(async () => {
  await ensureAppSchema();
});

after(async () => {
  await pool.query("delete from owner_setup_audit where viewer_sub = $1", [marker]);
  await pool.query("update owner_setup_state set completed_at = null where id = 1 and completed_at is not null");
});

test("reopens the lock when completion was not the app owner, and keeps the audit", async () => {
  await pool.query("update owner_setup_state set completed_at = now() where id = 1");
  await pool.query(
    "insert into owner_setup_audit (viewer_sub, outcome, owner_user_id) values ($1, 'completed', 18)",
    [marker],
  );

  const snapshot = await recoverOwnerSetupIfUnusedByOwner();
  assert.equal(snapshot.completedAt, null);

  const state = await pool.query<{ completed_at: Date | null }>(
    "select completed_at from owner_setup_state where id = 1",
  );
  assert.equal(state.rows[0]?.completed_at ?? null, null);

  const kept = await pool.query<{ n: string }>(
    "select count(*)::text as n from owner_setup_audit where viewer_sub = $1 and outcome = 'completed'",
    [marker],
  );
  assert.equal(kept.rows[0]?.n, "1");

  const reopened = await pool.query<{ n: string }>(
    "select count(*)::text as n from owner_setup_audit where outcome = 'reopened_unused_by_owner' and viewer_sub = $1",
    [marker],
  );
  assert.equal(reopened.rows[0]?.n, "1");
});

test("does not reopen the lock when the app owner completed setup and her PIN no longer requires a change", async () => {
  await pool.query("update users set requires_pin_change = false where id = 18");
  await pool.query("update owner_setup_state set completed_at = now() where id = 1");
  await pool.query(
    "insert into owner_setup_audit (viewer_sub, outcome, owner_user_id) values ('user:586227656', 'completed', 18)",
  );

  const snapshot = await recoverOwnerSetupIfUnusedByOwner();
  assert.ok(snapshot.completedAt);

  await pool.query("delete from owner_setup_audit where viewer_sub = 'user:586227656' and outcome = 'completed'");
  await pool.query("update owner_setup_state set completed_at = null where id = 1");
  await pool.query("update users set requires_pin_change = true where id = 18");
});

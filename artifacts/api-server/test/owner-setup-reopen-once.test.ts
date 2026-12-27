import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { after, before, test } from "node:test";
import { pool } from "@workspace/db";
import { ensureAppSchema } from "../src/lib/ensure-schema";

async function applyReopenMigration(): Promise<void> {
  const sql = await readFile(path.resolve(process.cwd(), "../../migrations/005_owner_setup_reopen_once.sql"), "utf8").catch(() =>
    readFile(path.resolve(process.cwd(), "migrations/005_owner_setup_reopen_once.sql"), "utf8"),
  );
  await pool.query(sql);
}

before(async () => {
  await ensureAppSchema();
});

after(async () => {
  await pool.query("update owner_setup_state set completed_at = null where id = 1");
});

test("clears the owner-setup lock once, audit-logs it, and does not clear a later PIN set", async () => {
  await pool.query("update owner_setup_state set completed_at = now(), reopen_once_at = null where id = 1");
  const before = await pool.query<{ n: string }>(
    "select count(*)::text as n from owner_setup_audit where outcome = 'reopened_once_for_owner'",
  );

  await applyReopenMigration();

  const cleared = await pool.query<{ completed_at: Date | null; reopen_once_at: Date | null }>(
    "select completed_at, reopen_once_at from owner_setup_state where id = 1",
  );
  assert.equal(cleared.rows[0]?.completed_at ?? null, null);
  assert.ok(cleared.rows[0]?.reopen_once_at);

  const afterFirst = await pool.query<{ n: string }>(
    "select count(*)::text as n from owner_setup_audit where outcome = 'reopened_once_for_owner'",
  );
  assert.equal(Number(afterFirst.rows[0]?.n), Number(before.rows[0]?.n) + 1);

  await pool.query("update owner_setup_state set completed_at = now() where id = 1");
  await applyReopenMigration();

  const stillLocked = await pool.query<{ completed_at: Date | null }>(
    "select completed_at from owner_setup_state where id = 1",
  );
  assert.ok(stillLocked.rows[0]?.completed_at);

  const afterSecond = await pool.query<{ n: string }>(
    "select count(*)::text as n from owner_setup_audit where outcome = 'reopened_once_for_owner'",
  );
  assert.equal(afterSecond.rows[0]?.n, afterFirst.rows[0]?.n);
});

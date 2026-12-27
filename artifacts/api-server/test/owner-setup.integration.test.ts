import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { pool } from "@workspace/db";
import { createApp } from "../src/app";
import { ensureAppSchema } from "../src/lib/ensure-schema";

let server: Server;
let url: string;

before(async () => {
  await ensureAppSchema();
  const app = createApp("owner-setup-test-secret");
  server = app.listen(0);
  await once(server, "listening");
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("owner setup refuses the local simulated viewer and logs the attempt", async () => {
  const before = await pool.query<{ n: string }>(
    "select count(*)::text as n from owner_setup_audit where outcome = 'forbidden_not_owner'",
  );
  const status = await fetch(`${url}/api/owner-setup/status`);
  assert.equal(status.status, 403);
  const statusBody = await status.json() as { error?: string };
  assert.equal(statusBody.error, "Only the app owner can use owner setup.");

  const save = await fetch(`${url}/api/owner-setup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ pin: "123456" }),
  });
  assert.equal(save.status, 403);

  const afterCount = await pool.query<{ n: string }>(
    "select count(*)::text as n from owner_setup_audit where outcome = 'forbidden_not_owner'",
  );
  assert.equal(Number(afterCount.rows[0]?.n), Number(before.rows[0]?.n) + 2);

  const state = await pool.query<{ completed_at: Date | null }>(
    "select completed_at from owner_setup_state where id = 1",
  );
  assert.equal(state.rows[0]?.completed_at ?? null, null);
});

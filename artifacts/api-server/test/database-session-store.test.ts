import assert from "node:assert/strict";
import { after, test } from "node:test";
import { randomUUID } from "node:crypto";
import type { SessionData } from "express-session";
import { db, pool, sessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { DatabaseSessionStore } from "../src/lib/database-session-store";

function set(store: DatabaseSessionStore, sid: string, value: SessionData) {
  return new Promise<void>((resolve, reject) => store.set(sid, value, error => error ? reject(error) : resolve()));
}

function get(store: DatabaseSessionStore, sid: string) {
  return new Promise<SessionData | null>((resolve, reject) =>
    store.get(sid, (error, value) => error ? reject(error) : resolve(value ?? null))
  );
}

function touch(store: DatabaseSessionStore, sid: string, value: SessionData) {
  return new Promise<void>((resolve, reject) => store.touch(sid, value, error => error ? reject(error) : resolve()));
}

function destroy(store: DatabaseSessionStore, sid: string) {
  return new Promise<void>((resolve, reject) => store.destroy(sid, error => error ? reject(error) : resolve()));
}

after(async () => {
  await pool.end();
});

test("session data is shared across store instances, renewed on activity, and expired sessions are rejected", async () => {
  const sid = `test-${randomUUID()}`;
  const first = new DatabaseSessionStore();
  const second = new DatabaseSessionStore();
  const originalExpiry = new Date(Date.now() + 60_000);
  const value = { cookie: { expires: originalExpiry, originalMaxAge: 60_000, httpOnly: true, path: "/" }, userId: 42, role: "trainee" } as unknown as SessionData;

  try {
    await set(first, sid, value);
    const restored = await get(second, sid);
    assert.equal(restored?.userId, 42);
    assert.equal(restored?.role, "trainee");
    assert.equal(new Date(restored!.cookie.expires!).getTime(), originalExpiry.getTime());

    const renewed = { ...value, cookie: { ...value.cookie, expires: new Date(Date.now() + 120_000) } };
    await touch(second, sid, renewed);
    const [stored] = await db.select().from(sessionsTable).where(eq(sessionsTable.sid, sid));
    assert.ok(stored.expire.getTime() > originalExpiry.getTime());

    const expiredSid = `${sid}-expired`;
    await set(first, expiredSid, {
      ...value,
      cookie: { ...value.cookie, expires: new Date(Date.now() - 1_000) },
    });
    assert.equal(await get(second, expiredSid), null);

    await destroy(second, sid);
    assert.equal(await get(first, sid), null);
  } finally {
    await destroy(first, sid);
    await destroy(first, `${sid}-expired`);
  }
});

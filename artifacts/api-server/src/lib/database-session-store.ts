import session, { type SessionData } from "express-session";
import { db, sessionsTable } from "@workspace/db";
import { eq, lt } from "drizzle-orm";

const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000;

function sessionExpiry(value: SessionData): Date {
  return value.cookie?.expires
    ? new Date(value.cookie.expires)
    : new Date(Date.now() + SESSION_MAX_AGE_MS);
}

/** Shared session storage so requests can move between API instances safely. */
export class DatabaseSessionStore extends session.Store {
  get(
    sid: string,
    callback: (err: unknown, session?: SessionData | null) => void,
  ): void {
    void (async () => {
      const [row] = await db.select().from(sessionsTable).where(eq(sessionsTable.sid, sid));
      if (!row) {
        callback(null, null);
        return;
      }
      if (row.expire <= new Date()) {
        await db.delete(sessionsTable).where(eq(sessionsTable.sid, sid));
        callback(null, null);
        return;
      }
      callback(null, row.sess as SessionData);
    })().catch((error: unknown) => callback(error));
  }

  set(sid: string, value: SessionData, callback?: (err?: unknown) => void): void {
    void db.insert(sessionsTable).values({
      sid,
      sess: value as unknown as Record<string, unknown>,
      expire: sessionExpiry(value),
    }).onConflictDoUpdate({
      target: sessionsTable.sid,
      set: {
        sess: value as unknown as Record<string, unknown>,
        expire: sessionExpiry(value),
      },
    }).then(() => callback?.()).catch((error: unknown) => callback?.(error));
  }

  touch(sid: string, value: SessionData, callback?: (err?: unknown) => void): void {
    void db.update(sessionsTable).set({
      sess: value as unknown as Record<string, unknown>,
      expire: sessionExpiry(value),
    }).where(eq(sessionsTable.sid, sid))
      .then(() => callback?.()).catch((error: unknown) => callback?.(error));
  }

  destroy(sid: string, callback?: (err?: unknown) => void): void {
    void db.delete(sessionsTable).where(eq(sessionsTable.sid, sid))
      .then(() => callback?.()).catch((error: unknown) => callback?.(error));
  }

  async pruneExpired(): Promise<void> {
    await db.delete(sessionsTable).where(lt(sessionsTable.expire, new Date()));
  }
}

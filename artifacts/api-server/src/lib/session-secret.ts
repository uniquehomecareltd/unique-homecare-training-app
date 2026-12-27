import crypto from "node:crypto";
import { pool } from "@workspace/db";
import { logger } from "./logger";

const SECRET_KEY = "SESSION_SECRET";

export async function loadSessionSecret(): Promise<string> {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;

  const existing = await pool.query<{ value: string }>(
    "select value from app_secrets where key = $1",
    [SECRET_KEY],
  );
  if (existing.rows[0]?.value) {
    return existing.rows[0].value;
  }

  const generated = crypto.randomBytes(48).toString("hex");
  await pool.query(
    `insert into app_secrets (key, value) values ($1, $2)
     on conflict (key) do nothing`,
    [SECRET_KEY, generated],
  );
  const stored = await pool.query<{ value: string }>(
    "select value from app_secrets where key = $1",
    [SECRET_KEY],
  );
  const value = stored.rows[0]?.value;
  if (!value) {
    throw new Error("Could not persist SESSION_SECRET");
  }
  logger.info("Generated and stored SESSION_SECRET in Postgres");
  return value;
}

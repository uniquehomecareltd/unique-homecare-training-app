import type { Request } from "express";
import { pool } from "@workspace/db";
import { importTokenMatches } from "./replit-import";

export const IMPORT_EXPIRES_AT = new Date("2027-01-03T23:59:59Z");
const FAILURE_LIMIT = 5;
const FAILURE_WINDOW_MS = 60 * 60 * 1000;

export function importExpired(now = new Date()): boolean {
  return now.getTime() > IMPORT_EXPIRES_AT.getTime();
}

function clientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

export async function importAlreadyCompleted(): Promise<boolean> {
  const result = await pool.query<{ completed_at: Date | null }>(
    "select completed_at from import_replit_state where id = 1",
  );
  return Boolean(result.rows[0]?.completed_at);
}

export async function markImportCompleted(): Promise<void> {
  await pool.query(
    "update import_replit_state set completed_at = now() where id = 1 and completed_at is null",
  );
}

export async function tooManyImportFailures(req: Request): Promise<boolean> {
  const since = new Date(Date.now() - FAILURE_WINDOW_MS);
  const result = await pool.query<{ count: number }>(
    "select count(*)::int as count from import_replit_failures where ip = $1 and failed_at >= $2",
    [clientIp(req), since],
  );
  return (result.rows[0]?.count ?? 0) >= FAILURE_LIMIT;
}

export async function recordImportFailure(req: Request): Promise<void> {
  await pool.query(
    "insert into import_replit_failures (ip) values ($1)",
    [clientIp(req)],
  );
}

export async function writeImportAudit(options: {
  req: Request;
  dryRun: boolean | null;
  statusCode: number;
  outcome: string;
  counts?: unknown;
}): Promise<void> {
  await pool.query(
    `insert into import_replit_audit (method, path, dry_run, status_code, outcome, counts)
     values ($1, $2, $3, $4, $5, $6::jsonb)`,
    [
      options.req.method,
      options.req.originalUrl.split("?")[0],
      options.dryRun,
      options.statusCode,
      options.outcome,
      options.counts === undefined ? null : JSON.stringify(options.counts),
    ],
  );
}

export async function authorizeImportRequest(req: Request): Promise<
  | { ok: true }
  | { ok: false; status: 401 | 410 | 429; error: string }
> {
  if (importExpired()) {
    return { ok: false, status: 410, error: "This import route has expired." };
  }
  if (await tooManyImportFailures(req)) {
    return { ok: false, status: 429, error: "Too many failed import attempts. Try again later." };
  }
  return authorizeImportToken(req, req.header("x-import-token") ?? undefined);
}

export async function authorizeImportToken(req: Request, token: string | undefined): Promise<
  | { ok: true }
  | { ok: false; status: 401 | 410 | 429; error: string }
> {
  if (importExpired()) {
    return { ok: false, status: 410, error: "This import route has expired." };
  }
  if (await tooManyImportFailures(req)) {
    return { ok: false, status: 429, error: "Too many failed import attempts. Try again later." };
  }
  if (!importTokenMatches(token)) {
    await recordImportFailure(req);
    return { ok: false, status: 401, error: "Unauthorized" };
  }
  return { ok: true };
}

import crypto from "node:crypto";
import { pool } from "@workspace/db";

type QueryClient = {
  query: (text: string, params?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>> }>;
};

export const IMPORT_TOKEN_SHA256 = "ab9a8f8672b05da93476e527b8971cf50390b5282e09ce9fea66e88394e35f32";

const SKIPPED_TABLES = new Set([
  "sessions",
  "password_invites",
  "app_secrets",
  "schema_migrations",
  "rate_limit_buckets",
  "account_recovery_tokens",
]);

type ColumnKind = "int" | "text" | "bool" | "json" | "timestamp" | "date" | "int_array";

interface TableSpec {
  name: string;
  primaryKey: string[];
  columns: Record<string, ColumnKind>;
  serial?: string;
}

const TABLES: TableSpec[] = [
  {
    name: "users",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", name: "text", email: "text", role: "text", archived_at: "timestamp",
      manages_carers: "bool", job_title: "text", department: "text", avatar_url: "text",
      phone: "text", date_of_birth: "date", address: "text", hire_date: "date", ni_number: "text",
      region: "text", repl_id: "text", pin_hash: "text", requires_pin_change: "bool",
      email_notifications: "bool", login_failed_attempts: "int", login_locked_until: "timestamp",
      created_at: "timestamp",
    },
  },
  {
    name: "clients",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", name: "text", date_of_birth: "text", notes: "text",
      staleness_threshold_days: "int", created_at: "timestamp", updated_at: "timestamp",
    },
  },
  {
    name: "courses",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", title: "text", description: "text", category: "text", status: "text",
      audience: "text", seed_key: "text", delivery_mode: "text", requires_competency: "bool",
      external_url: "text", duration_minutes: "int", renewal_months: "int", thumbnail_url: "text",
      due_date: "timestamp", client_id: "int", created_at: "timestamp",
    },
  },
  {
    name: "lessons",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", course_id: "int", title: "text", content: "text", content_type: "text",
      video_url: "text", order_index: "int", duration_minutes: "int", workbook: "text",
      lesson_questions: "json", created_at: "timestamp",
    },
  },
  {
    name: "quizzes",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", course_id: "int", passing_score: "int", questions: "json", created_at: "timestamp",
    },
  },
  {
    name: "progress",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", user_id: "int", course_id: "int", status: "text", progress_percent: "int",
      last_lesson_id: "int", quiz_score: "int", completed_at: "timestamp", renewal_date: "timestamp",
      completion_source: "text", external_evidence: "text", external_recorded_by: "int",
      external_recorded_at: "timestamp", competency_confirmed_at: "timestamp",
      competency_expires_at: "timestamp", competency_evidence: "text", competency_recorded_by: "int",
      completed_workbook_lessons: "json", completed_lesson_checks: "json", updated_at: "timestamp",
    },
  },
  {
    name: "competency_assessment_history",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", progress_id: "int", user_id: "int", course_id: "int", action: "text",
      assessed_at: "timestamp", review_date: "timestamp", evidence: "text",
      withdrawal_reason: "text", recorded_by: "int", recorded_at: "timestamp",
    },
  },
  {
    name: "quiz_retake_flags",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", progress_id: "int", user_id: "int", course_id: "int", reason: "text",
      flagged_at: "timestamp", original_quiz_score: "int", original_completed_at: "timestamp",
      original_renewal_date: "timestamp", original_completion_source: "text", cleared_at: "timestamp",
      retake_quiz_score: "int", signed_off_by: "text", signed_off_by_user_id: "int", sign_off_note: "text",
    },
  },
  {
    name: "quiz_repair_runs",
    primaryKey: ["course_title"],
    columns: { course_title: "text", course_id: "int", repaired_at: "timestamp" },
  },
  {
    name: "client_documents",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", client_id: "int", document_type: "text", label: "text", content: "text",
      order_index: "int", created_at: "timestamp", updated_at: "timestamp",
    },
  },
  {
    name: "document_versions",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", document_id: "int", client_id: "int", content: "text", label: "text", saved_at: "timestamp",
    },
  },
  {
    name: "client_staff_assignments",
    primaryKey: ["id"],
    serial: "id",
    columns: { id: "int", client_id: "int", user_id: "int", created_at: "timestamp" },
  },
  {
    name: "notifications",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", user_id: "int", type: "text", title: "text", message: "text", read: "bool",
      metadata: "json", created_at: "timestamp",
    },
  },
  {
    name: "announcements",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", sender_id: "int", title: "text", message: "text", recipient_count: "int",
      recipient_ids: "int_array", created_at: "timestamp",
    },
  },
  {
    name: "organization_settings",
    primaryKey: ["id"],
    columns: {
      id: "int", max_document_versions: "int", expiry_reminder_days: "int",
      real_staff_seeded_at: "timestamp", created_at: "timestamp", updated_at: "timestamp",
    },
  },
  {
    name: "course_topic_mappings",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", course_id: "int", topic_id: "text", coverage: "text", evidence: "text",
      active: "bool", reviewed_hash: "text", reviewed_by: "int", reviewed_at: "timestamp",
    },
  },
  {
    name: "bulk_completion_declarations",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", user_id: "int", completed_on: "text", note: "text", recorded_by: "int",
      recorded_at: "timestamp", entries: "json", reversed_at: "timestamp", reversed_by: "int",
      reversal_reason: "text", reversed_course_ids: "json",
    },
  },
  {
    name: "certificate_issue_logs",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", staff_user_id: "int", course_id: "int", issued_by_user_id: "int",
      certificate_type: "text", quiz_score: "int", completed_at: "timestamp", issued_at: "timestamp",
    },
  },
  {
    name: "external_certificate_files",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", progress_id: "int", user_id: "int", course_id: "int", file_name: "text",
      content_type: "text", size_bytes: "int", object_path: "text", uploaded_by_user_id: "int",
      uploaded_at: "timestamp",
    },
  },
  {
    name: "conversations",
    primaryKey: ["id"],
    serial: "id",
    columns: { id: "int", title: "text", created_at: "timestamp" },
  },
  {
    name: "messages",
    primaryKey: ["id"],
    serial: "id",
    columns: {
      id: "int", conversation_id: "int", role: "text", content: "text", created_at: "timestamp",
    },
  },
  {
    name: "user_credentials",
    primaryKey: ["user_id"],
    columns: { user_id: "int", password_hash: "text", updated_at: "timestamp" },
  },
];

const TABLE_BY_NAME = new Map(TABLES.map((table) => [table.name, table]));

export const IMPORT_TABLES = TABLES.map((table) => table.name);

export interface TableImportSummary {
  table: string;
  rowsReceived: number;
  wouldInsert: number;
  wouldUpdate: number;
  inserted: number;
  updated: number;
  unknownColumnsDropped: string[];
  skipped: boolean;
  errors: string[];
}

export interface ImportResult {
  dryRun: boolean;
  tables: TableImportSummary[];
  unknownTables: string[];
  skippedTables: string[];
  errors: string[];
}

export function importTokenMatches(headerValue: string | undefined): boolean {
  if (!headerValue) return false;
  const digest = crypto.createHash("sha256").update(headerValue, "utf8").digest();
  const expected = Buffer.from(IMPORT_TOKEN_SHA256, "hex");
  return digest.length === expected.length && crypto.timingSafeEqual(digest, expected);
}

function snakeCase(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[-\s]+/g, "_")
    .toLowerCase();
}

function parseJsonValue(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

function coerce(kind: ColumnKind, value: unknown): unknown {
  if (value === undefined) return undefined;
  if (value === null) return null;
  switch (kind) {
    case "int": {
      const n = typeof value === "number" ? value : Number(value);
      if (!Number.isFinite(n)) throw new Error(`Invalid integer: ${String(value)}`);
      return Math.trunc(n);
    }
    case "bool": {
      if (typeof value === "boolean") return value;
      if (value === 1 || value === "1" || value === "t" || value === "true") return true;
      if (value === 0 || value === "0" || value === "f" || value === "false") return false;
      throw new Error(`Invalid boolean: ${String(value)}`);
    }
    case "json":
      return parseJsonValue(value);
    case "int_array": {
      const parsed = parseJsonValue(value);
      if (!Array.isArray(parsed)) throw new Error("Expected an integer array");
      return parsed.map((item) => {
        const n = Number(item);
        if (!Number.isFinite(n)) throw new Error("Expected an integer array");
        return Math.trunc(n);
      });
    }
    case "timestamp":
    case "date":
    case "text":
      return typeof value === "string" ? value : String(value);
    default:
      return value;
  }
}

function normalizeRow(spec: TableSpec, row: Record<string, unknown>): {
  values: Record<string, unknown>;
  dropped: string[];
  errors: string[];
} {
  const values: Record<string, unknown> = {};
  const dropped: string[] = [];
  const errors: string[] = [];
  for (const [rawKey, rawValue] of Object.entries(row)) {
    const key = snakeCase(rawKey);
    const kind = spec.columns[key];
    if (!kind) {
      dropped.push(rawKey);
      continue;
    }
    try {
      values[key] = coerce(kind, rawValue);
    } catch (error) {
      errors.push(`${key}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  for (const key of spec.primaryKey) {
    if (values[key] === undefined || values[key] === null) {
      errors.push(`Missing primary key ${key}`);
    }
  }
  return { values, dropped, errors };
}

async function existingKeys(spec: TableSpec, rows: Record<string, unknown>[]): Promise<Set<string>> {
  const keys = new Set<string>();
  if (rows.length === 0) return keys;
  const pk = spec.primaryKey[0];
  const ids = rows.map((row) => row[pk]).filter((value) => value !== undefined && value !== null);
  if (ids.length === 0) return keys;
  const result = await pool.query(
    `select ${pk} as key from ${spec.name} where ${pk} = any($1)`,
    [ids],
  );
  for (const row of result.rows as Array<{ key: string | number }>) {
    keys.add(String(row.key));
  }
  return keys;
}

function quoteIdent(name: string): string {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) {
    throw new Error(`Unsafe identifier ${name}`);
  }
  return `"${name}"`;
}

async function upsertRow(client: QueryClient, spec: TableSpec, values: Record<string, unknown>): Promise<void> {
  const columns = Object.keys(values);
  const placeholders = columns.map((column, index) => {
    const kind = spec.columns[column];
    if (kind === "json") return `$${index + 1}::jsonb`;
    if (kind === "int_array") return `$${index + 1}::integer[]`;
    return `$${index + 1}`;
  });
  const updates = columns
    .filter((column) => !spec.primaryKey.includes(column))
    .map((column) => `${quoteIdent(column)} = excluded.${quoteIdent(column)}`);
  const conflict = spec.primaryKey.map(quoteIdent).join(", ");
  const sql = updates.length > 0
    ? `insert into ${quoteIdent(spec.name)} (${columns.map(quoteIdent).join(", ")})
       values (${placeholders.join(", ")})
       on conflict (${conflict}) do update set ${updates.join(", ")}`
    : `insert into ${quoteIdent(spec.name)} (${columns.map(quoteIdent).join(", ")})
       values (${placeholders.join(", ")})
       on conflict (${conflict}) do nothing`;
  const params = columns.map((column) => {
    const kind = spec.columns[column];
    const value = values[column];
    if (kind === "json") return value === null || value === undefined ? null : JSON.stringify(value);
    return value ?? null;
  });
  await client.query(sql, params);
}

async function resetSequence(client: QueryClient, spec: TableSpec): Promise<void> {
  if (!spec.serial) return;
  await client.query(
    `select setval(pg_get_serial_sequence($1, $2), coalesce((select max(${quoteIdent(spec.serial)}) from ${quoteIdent(spec.name)}), 1), true)`,
    [spec.name, spec.serial],
  );
}

export async function importReplitTables(
  tables: Record<string, unknown>,
  dryRun: boolean,
): Promise<ImportResult> {
  const result: ImportResult = {
    dryRun,
    tables: [],
    unknownTables: [],
    skippedTables: [],
    errors: [],
  };

  const incoming = tables && typeof tables === "object" ? tables : {};
  for (const tableName of Object.keys(incoming)) {
    if (SKIPPED_TABLES.has(tableName)) {
      result.skippedTables.push(tableName);
      continue;
    }
    if (!TABLE_BY_NAME.has(tableName)) {
      result.unknownTables.push(tableName);
    }
  }

  const prepared: Array<{ spec: TableSpec; rows: Record<string, unknown>[]; summary: TableImportSummary }> = [];

  for (const spec of TABLES) {
    const rawRows = incoming[spec.name];
    if (rawRows === undefined) continue;
    const summary: TableImportSummary = {
      table: spec.name,
      rowsReceived: Array.isArray(rawRows) ? rawRows.length : 0,
      wouldInsert: 0,
      wouldUpdate: 0,
      inserted: 0,
      updated: 0,
      unknownColumnsDropped: [],
      skipped: false,
      errors: [],
    };
    if (!Array.isArray(rawRows)) {
      summary.errors.push("Table payload must be an array of rows");
      result.tables.push(summary);
      result.errors.push(`${spec.name}: payload must be an array`);
      continue;
    }

    const normalized: Record<string, unknown>[] = [];
    const dropped = new Set<string>();
    rawRows.forEach((row, index) => {
      if (!row || typeof row !== "object" || Array.isArray(row)) {
        summary.errors.push(`Row ${index} is not an object`);
        return;
      }
      const parsed = normalizeRow(spec, row as Record<string, unknown>);
      parsed.dropped.forEach((column) => dropped.add(column));
      if (parsed.errors.length > 0) {
        summary.errors.push(`Row ${index}: ${parsed.errors.join("; ")}`);
        return;
      }
      normalized.push(parsed.values);
    });
    summary.unknownColumnsDropped = [...dropped].sort();
    summary.rowsReceived = rawRows.length;

    const present = await existingKeys(spec, normalized);
    for (const row of normalized) {
      if (present.has(String(row[spec.primaryKey[0]]))) summary.wouldUpdate += 1;
      else summary.wouldInsert += 1;
    }
    if (summary.errors.length > 0) {
      result.errors.push(`${spec.name}: ${summary.errors.length} row error(s)`);
    }
    result.tables.push(summary);
    prepared.push({ spec, rows: normalized, summary });
  }

  if (dryRun || result.errors.length > 0) {
    return result;
  }

  const client = await pool.connect();
  try {
    await client.query("begin");
    for (const item of prepared) {
      for (const row of item.rows) {
        await upsertRow(client, item.spec, row);
      }
      item.summary.inserted = item.summary.wouldInsert;
      item.summary.updated = item.summary.wouldUpdate;
      await resetSequence(client, item.spec);
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    const message = error instanceof Error ? error.message : String(error);
    result.errors.push(message);
  } finally {
    client.release();
  }

  return result;
}

export async function importTableCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const spec of TABLES) {
    const result = await pool.query(`select count(*)::int as count from ${quoteIdent(spec.name)}`);
    counts[spec.name] = result.rows[0]?.count ?? 0;
  }
  return counts;
}

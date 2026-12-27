import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "@workspace/db";
import { logger } from "./logger";

async function readMigration(file: string): Promise<string> {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.cwd(), "migrations", file),
    path.resolve(process.cwd(), "../../migrations", file),
    path.resolve(here, "../../../../migrations", file),
    path.resolve(here, "../../../migrations", file),
    path.resolve(here, "../../migrations", file),
  ];
  for (const candidate of candidates) {
    try {
      return await readFile(candidate, "utf8");
    } catch {
      // try the next candidate
    }
  }
  throw new Error(`Could not find migration ${file}`);
}

export async function ensureAppSchema(): Promise<void> {
  const files = ["001_original_schema.sql", "002_runtime_tables.sql", "003_import_guard.sql", "004_owner_setup.sql", "005_owner_setup_reopen_once.sql", "006_owner_setup_name.sql"];
  for (const file of files) {
    await pool.query(await readMigration(file));
  }
  logger.info("Database schema is ready");
}

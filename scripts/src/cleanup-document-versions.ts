import pg, { type PoolClient } from "pg";

const { Pool } = pg;

const DEFAULT_RETENTION_LIMIT = 50;
const ORGANIZATION_SETTINGS_ID = 1;
const DEFAULT_BATCH_SIZE = 500;
const MAX_BATCH_SIZE = 10_000;
const LOCK_TIMEOUT = "2s";
const STATEMENT_TIMEOUT = "30s";

type CleanupSummary = {
  excessVersions: string;
  affectedDocuments: string;
};

type CleanupOptions = {
  execute: boolean;
  batchSize: number;
};

function printUsage(): void {
  console.log(`Usage:
  pnpm --filter @workspace/scripts cleanup-document-versions
  pnpm --filter @workspace/scripts cleanup-document-versions -- --execute
  pnpm --filter @workspace/scripts cleanup-document-versions -- --execute --batch-size 1000

The default mode is read-only and reports how many versions exceed the current
administrator-configured retention limit (50 by default). Pass --execute to
delete those versions.
Deletes are committed in small batches so normal document saves can continue.
`);
}

function parseOptions(args: string[]): CleanupOptions | null {
  let execute = false;
  let batchSize = DEFAULT_BATCH_SIZE;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === "--") continue;

    if (arg === "--help" || arg === "-h") {
      printUsage();
      return null;
    }

    if (arg === "--execute") {
      execute = true;
      continue;
    }

    if (arg === "--batch-size") {
      const value = args[index + 1];
      index += 1;
      if (!value) {
        throw new Error("--batch-size requires a positive integer");
      }
      batchSize = Number(value);
    } else if (arg.startsWith("--batch-size=")) {
      batchSize = Number(arg.slice("--batch-size=".length));
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }

    if (
      !Number.isInteger(batchSize) ||
      batchSize < 1 ||
      batchSize > MAX_BATCH_SIZE
    ) {
      throw new Error(
        `--batch-size must be an integer from 1 to ${MAX_BATCH_SIZE}`,
      );
    }
  }

  return { execute, batchSize };
}

async function getRetentionLimit(client: PoolClient): Promise<number> {
  const result = await client.query<{ max_document_versions: number | null }>(
    `SELECT max_document_versions
     FROM organization_settings
     WHERE id = $1
     LIMIT 1`,
    [ORGANIZATION_SETTINGS_ID],
  );

  return result.rows[0]?.max_document_versions ?? DEFAULT_RETENTION_LIMIT;
}

async function getCleanupSummary(
  client: PoolClient,
  retentionLimit: number,
): Promise<CleanupSummary> {
  const result = await client.query<{
    excess_versions: string;
    affected_documents: string;
  }>(
    `WITH ranked_versions AS (
       SELECT
         document_id,
         ROW_NUMBER() OVER (
           PARTITION BY document_id
           ORDER BY saved_at DESC, id DESC
         ) AS version_rank
       FROM document_versions
     )
     SELECT
       COUNT(*) FILTER (WHERE version_rank > $1)::text AS excess_versions,
       COUNT(DISTINCT document_id) FILTER (WHERE version_rank > $1)::text AS affected_documents
     FROM ranked_versions`,
    [retentionLimit],
  );

  const summary = result.rows[0];
  return {
    excessVersions: summary?.excess_versions ?? "0",
    affectedDocuments: summary?.affected_documents ?? "0",
  };
}

async function deleteExcessVersions(
  client: PoolClient,
  retentionLimit: number,
  batchSize: number,
): Promise<number> {
  const result = await client.query(
    `WITH ranked_versions AS MATERIALIZED (
       SELECT
         id,
         ROW_NUMBER() OVER (
           PARTITION BY document_id
           ORDER BY saved_at DESC, id DESC
         ) AS version_rank
       FROM document_versions
     ),
     excess_versions AS (
       SELECT id
       FROM ranked_versions
       WHERE version_rank > $1
       ORDER BY id
       LIMIT $2
     )
     DELETE FROM document_versions
     WHERE id IN (SELECT id FROM excess_versions)`,
    [retentionLimit, batchSize],
  );

  return result.rowCount ?? 0;
}

async function main(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));
  if (!options) return;

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set before running the cleanup");
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();

  try {
    await client.query(`SET lock_timeout = '${LOCK_TIMEOUT}'`);
    await client.query(`SET statement_timeout = '${STATEMENT_TIMEOUT}'`);

    const retentionLimit = await getRetentionLimit(client);
    console.log(
      `Using a retention limit of ${retentionLimit} version(s) per document.`,
    );

    const before = await getCleanupSummary(client, retentionLimit);
    console.log(
      `Found ${before.excessVersions} excess version(s) across ${before.affectedDocuments} document(s).`,
    );

    if (!options.execute || before.excessVersions === "0") {
      if (!options.execute) {
        console.log(
          "Dry run only; no versions were deleted. Re-run with --execute to apply the cleanup.",
        );
      }
      return;
    }

    let deleted = 0;
    let batchNumber = 0;

    while (true) {
      const deletedThisBatch = await deleteExcessVersions(
        client,
        retentionLimit,
        options.batchSize,
      );
      if (deletedThisBatch === 0) break;

      deleted += deletedThisBatch;
      batchNumber += 1;
      console.log(
        `Deleted batch ${batchNumber} (${deletedThisBatch} version(s); ${deleted} total).`,
      );
    }

    const after = await getCleanupSummary(client, retentionLimit);
    console.log(
      `Cleanup complete: deleted ${deleted} version(s). ${after.excessVersions} excess version(s) remain across ${after.affectedDocuments} document(s).`,
    );
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error("Document version cleanup failed:", error);
  process.exitCode = 1;
});

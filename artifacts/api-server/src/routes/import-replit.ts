import { Router, type Request, type Response, type NextFunction } from "express";
import {
  importReplitTables,
  importTableCounts,
  IMPORT_TABLES,
} from "../lib/replit-import";
import {
  authorizeImportRequest,
  importAlreadyCompleted,
  markImportCompleted,
  writeImportAudit,
} from "../lib/import-guard";

const router = Router();

async function requireImportAccess(req: Request, res: Response, next: NextFunction): Promise<void> {
  const auth = await authorizeImportRequest(req);
  if (!auth.ok) {
    await writeImportAudit({
      req,
      dryRun: null,
      statusCode: auth.status,
      outcome: auth.error,
    });
    res.status(auth.status).json({ error: auth.error });
    return;
  }
  next();
}

router.get("/status", requireImportAccess, async (req, res) => {
  const counts = await importTableCounts();
  await writeImportAudit({
    req,
    dryRun: null,
    statusCode: 200,
    outcome: "status",
    counts,
  });
  res.json({ tables: counts, understoodTables: IMPORT_TABLES });
});

router.post("/", requireImportAccess, async (req, res) => {
  const body = req.body as { tables?: unknown; dryRun?: unknown };
  if (!body || typeof body !== "object" || !body.tables || typeof body.tables !== "object" || Array.isArray(body.tables)) {
    await writeImportAudit({ req, dryRun: null, statusCode: 400, outcome: "invalid_body" });
    res.status(400).json({ error: "Body must be { tables: { [tableName]: rows[] }, dryRun: boolean }" });
    return;
  }
  if (typeof body.dryRun !== "boolean") {
    await writeImportAudit({ req, dryRun: null, statusCode: 400, outcome: "invalid_dry_run" });
    res.status(400).json({ error: "dryRun must be true or false" });
    return;
  }
  const dryRun = body.dryRun;
  if (!dryRun && await importAlreadyCompleted()) {
    await writeImportAudit({ req, dryRun, statusCode: 410, outcome: "already_completed" });
    res.status(410).json({ error: "A real import has already completed." });
    return;
  }
  try {
    const result = await importReplitTables(body.tables as Record<string, unknown>, dryRun);
    const status = result.errors.length > 0 ? 400 : 200;
    if (!dryRun && status === 200) {
      await markImportCompleted();
    }
    await writeImportAudit({
      req,
      dryRun,
      statusCode: status,
      outcome: status === 200 ? (dryRun ? "dry_run" : "imported") : "import_errors",
      counts: result.tables.map((table) => ({
        table: table.table,
        rowsReceived: table.rowsReceived,
        inserted: table.inserted,
        updated: table.updated,
        wouldInsert: table.wouldInsert,
        wouldUpdate: table.wouldUpdate,
      })),
    });
    res.status(status).json(result);
  } catch (error) {
    req.log.error({ err: error }, "Replit import failed");
    await writeImportAudit({ req, dryRun, statusCode: 500, outcome: "import_failed" });
    res.status(500).json({ error: "Import failed" });
  }
});

export default router;

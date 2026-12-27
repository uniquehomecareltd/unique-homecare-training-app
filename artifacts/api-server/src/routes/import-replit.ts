import { Router, type Request, type Response, type NextFunction } from "express";
import crypto from "node:crypto";
import multer from "multer";
import {
  importReplitTables,
  importTableCounts,
  IMPORT_TABLES,
} from "../lib/replit-import";
import {
  authorizeImportRequest,
  authorizeImportToken,
  importAlreadyCompleted,
  markImportCompleted,
  writeImportAudit,
} from "../lib/import-guard";
import { and, eq, isNull } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

const router = Router();

async function requireImportAccess(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.session.userId) {
    await writeImportAudit({
      req,
      dryRun: null,
      statusCode: 401,
      outcome: "Authentication required",
    });
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  const [user] = await db.select({ role: usersTable.role })
    .from(usersTable)
    .where(and(eq(usersTable.id, req.session.userId), isNull(usersTable.archivedAt)));
  if (!user || user.role !== "admin") {
    await writeImportAudit({
      req,
      dryRun: null,
      statusCode: 401,
      outcome: "Manager session required",
    });
    res.status(401).json({ error: "Manager session required" });
    return;
  }
  const contentType = req.header("content-type") ?? "";
  if (!req.header("x-import-token") && contentType.includes("multipart/form-data")) {
    next();
    return;
  }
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

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 32 * 1024 * 1024, files: 2 },
});

function tokenFromFile(file: Express.Multer.File | undefined): string | undefined {
  if (!file) return undefined;
  return file.buffer.toString("utf8").trim();
}

async function requireUploadedToken(req: Request, res: Response): Promise<boolean> {
  const files = req.files as { tokenFile?: Express.Multer.File[] } | undefined;
  const token = tokenFromFile(files?.tokenFile?.[0]);
  const auth = await authorizeImportToken(req, token);
  if (!auth.ok) {
    await writeImportAudit({
      req,
      dryRun: null,
      statusCode: auth.status,
      outcome: auth.error,
    });
    res.status(auth.status).json({ error: auth.error });
    return false;
  }
  return true;
}

router.post("/status-file", requireImportAccess, upload.fields([{ name: "tokenFile", maxCount: 1 }]), async (req, res) => {
  if (!(await requireUploadedToken(req, res))) return;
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

router.post(
  "/upload",
  requireImportAccess,
  upload.fields([
    { name: "tokenFile", maxCount: 1 },
    { name: "dataFile", maxCount: 1 },
  ]),
  async (req, res) => {
    if (!(await requireUploadedToken(req, res))) return;
    const files = req.files as { dataFile?: Express.Multer.File[] } | undefined;
    const dataFile = files?.dataFile?.[0];
    if (!dataFile) {
      await writeImportAudit({ req, dryRun: null, statusCode: 400, outcome: "missing_data_file" });
      res.status(400).json({ error: "Choose a JSON data file." });
      return;
    }
    const dryRun = req.body?.dryRun === "true" || req.body?.dryRun === true;
    if (req.body?.dryRun !== "true" && req.body?.dryRun !== "false" && req.body?.dryRun !== true && req.body?.dryRun !== false) {
      await writeImportAudit({ req, dryRun: null, statusCode: 400, outcome: "invalid_dry_run" });
      res.status(400).json({ error: "dryRun must be true or false" });
      return;
    }
    let parsed: { tables?: unknown };
    try {
      parsed = JSON.parse(dataFile.buffer.toString("utf8")) as { tables?: unknown };
    } catch {
      await writeImportAudit({ req, dryRun, statusCode: 400, outcome: "invalid_json" });
      res.status(400).json({ error: "The data file must be valid JSON." });
      return;
    }
    if (!parsed || typeof parsed !== "object" || !parsed.tables || typeof parsed.tables !== "object" || Array.isArray(parsed.tables)) {
      await writeImportAudit({ req, dryRun, statusCode: 400, outcome: "invalid_body" });
      res.status(400).json({ error: "The data file must contain { tables: { [tableName]: rows[] } }." });
      return;
    }
    if (!dryRun && await importAlreadyCompleted()) {
      await writeImportAudit({ req, dryRun, statusCode: 410, outcome: "already_completed" });
      res.status(410).json({ error: "A real import has already completed." });
      return;
    }
    try {
      const result = await importReplitTables(parsed.tables as Record<string, unknown>, dryRun);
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
      res.status(status).json({
        ...result,
        dataFileSha256: crypto.createHash("sha256").update(dataFile.buffer).digest("hex"),
      });
    } catch (error) {
      req.log.error({ err: error }, "Replit import failed");
      await writeImportAudit({ req, dryRun, statusCode: 500, outcome: "import_failed" });
      res.status(500).json({ error: "Import failed" });
    }
  },
);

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

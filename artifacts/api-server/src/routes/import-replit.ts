import { Router, type Request, type Response, type NextFunction } from "express";
import {
  importReplitTables,
  importTableCounts,
  importTokenMatches,
  IMPORT_TABLES,
} from "../lib/replit-import";

const router = Router();

function requireImportToken(req: Request, res: Response, next: NextFunction): void {
  const header = req.header("x-import-token") ?? undefined;
  if (!importTokenMatches(header)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

router.get("/status", requireImportToken, async (_req, res) => {
  const counts = await importTableCounts();
  res.json({ tables: counts, understoodTables: IMPORT_TABLES });
});

router.post("/", requireImportToken, async (req, res) => {
  const body = req.body as { tables?: unknown; dryRun?: unknown };
  if (!body || typeof body !== "object" || !body.tables || typeof body.tables !== "object" || Array.isArray(body.tables)) {
    res.status(400).json({ error: "Body must be { tables: { [tableName]: rows[] }, dryRun: boolean }" });
    return;
  }
  if (typeof body.dryRun !== "boolean") {
    res.status(400).json({ error: "dryRun must be true or false" });
    return;
  }
  const dryRun = body.dryRun;
  try {
    const result = await importReplitTables(body.tables as Record<string, unknown>, dryRun);
    const status = result.errors.length > 0 ? 400 : 200;
    res.status(status).json(result);
  } catch (error) {
    req.log.error({ err: error }, "Replit import failed");
    res.status(500).json({ error: "Import failed" });
  }
});

export default router;

import { Router } from "express";
import { UpdateDocumentVersionRetentionBody } from "@workspace/api-zod";
import { requireAdmin } from "../middleware/auth";
import {
  getMaxDocumentVersions,
  isValidMaxDocumentVersions,
  setMaxDocumentVersions,
} from "../lib/document-version-retention";
import { UpdateExpiryReminderWindowBody } from "@workspace/api-zod";
import {
  getExpiryReminderDays,
  isValidExpiryReminderDays,
  setExpiryReminderDays,
} from "../lib/training-expiry-reminder-settings";

const router = Router();

router.get("/document-version-retention", requireAdmin, async (_req, res) => {
  res.json({ maxDocumentVersions: await getMaxDocumentVersions() });
});

router.patch("/document-version-retention", requireAdmin, async (req, res) => {
  const body = UpdateDocumentVersionRetentionBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  if (!isValidMaxDocumentVersions(body.data.maxDocumentVersions)) {
    res.status(400).json({
      error: "maxDocumentVersions must be a whole number between 1 and 2147483647",
    });
    return;
  }

  const maxDocumentVersions = await setMaxDocumentVersions(body.data.maxDocumentVersions);
  res.json({ maxDocumentVersions });
});

router.get("/expiry-reminder-window", requireAdmin, async (_req, res) => {
  res.json({ expiryReminderDays: await getExpiryReminderDays() });
});

router.patch("/expiry-reminder-window", requireAdmin, async (req, res) => {
  const body = UpdateExpiryReminderWindowBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  if (!isValidExpiryReminderDays(body.data.expiryReminderDays)) {
    res.status(400).json({
      error: "expiryReminderDays must be a whole number between 1 and 365",
    });
    return;
  }

  const expiryReminderDays = await setExpiryReminderDays(body.data.expiryReminderDays);
  res.json({ expiryReminderDays });
});

export default router;

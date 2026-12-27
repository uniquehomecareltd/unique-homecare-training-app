import { Router, raw } from "express";
import { requireAdmin } from "../middleware/auth";
import {
  consumePendingUpload,
  persistUploadedObject,
} from "../lib/objectStorage";

const router = Router();

router.put(
  "/uploads/:token",
  requireAdmin,
  raw({ type: "*/*", limit: "10mb" }),
  async (req, res) => {
    const token = String(req.params.token ?? "");
    const objectPath = consumePendingUpload(token);
    if (!objectPath) {
      res.status(404).json({ error: "Upload link is invalid or has expired." });
      return;
    }

    const body = Buffer.isBuffer(req.body) ? req.body : Buffer.from([]);
    if (body.length === 0) {
      res.status(400).json({ error: "File is empty." });
      return;
    }
    if (body.length > 10 * 1024 * 1024) {
      res.status(400).json({ error: "File must be 10 MB or smaller." });
      return;
    }

    const contentType = typeof req.headers["content-type"] === "string"
      ? req.headers["content-type"]
      : "application/octet-stream";

    try {
      await persistUploadedObject({ objectPath, data: body, contentType });
      res.status(200).json({ objectPath });
    } catch (err) {
      req.log.error({ err }, "Failed to store uploaded object");
      res.status(500).json({ error: "Could not store the uploaded file." });
    }
  },
);

export default router;

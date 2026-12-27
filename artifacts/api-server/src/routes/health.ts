import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";
import { isAnthropicConfigured } from "@workspace/integrations-anthropic-ai";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

router.get("/features", (_req, res) => {
  res.json({
    ai: isAnthropicConfigured(),
    email: Boolean(process.env.RESEND_API_KEY?.trim()),
  });
});

export default router;

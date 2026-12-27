import express, { type Express } from "express";
import pinoHttp from "pino-http";
import session from "express-session";
import path from "node:path";
import { existsSync } from "node:fs";
import router from "./routes";
import { logger } from "./lib/logger";
import { DatabaseSessionStore } from "./lib/database-session-store";
import importReplitRouter from "./routes/import-replit";
import { authorizeImportRequest, writeImportAudit } from "./lib/import-guard";
import { and, eq, isNull } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

function frontendDistDir(): string | null {
  const candidates = [
    process.env.FRONTEND_DIST?.trim(),
    path.resolve(process.cwd(), "public"),
    path.resolve(process.cwd(), "artifacts/homecare-training/dist/public"),
    path.resolve(process.cwd(), "../homecare-training/dist/public"),
    path.resolve(process.cwd(), "../../artifacts/homecare-training/dist/public"),
    path.resolve(process.cwd(), "../../../artifacts/homecare-training/dist/public"),
  ].filter((value): value is string => Boolean(value));
  return candidates.find((dir) => existsSync(dir)) ?? null;
}

export function createApp(sessionSecret: string): Express {
  const sessionStore = new DatabaseSessionStore();
  void sessionStore.pruneExpired().catch((error: unknown) =>
    logger.warn({ err: error }, "Could not remove expired login sessions")
  );
  const sessionCleanupTimer = setInterval(() => {
    void sessionStore.pruneExpired().catch((error: unknown) =>
      logger.warn({ err: error }, "Could not remove expired login sessions")
    );
  }, 60 * 60 * 1000);
  sessionCleanupTimer.unref();

  const app: Express = express();

  app.set("trust proxy", 1);

  app.use(
    pinoHttp({
      logger,
      serializers: {
        req(req) {
          return {
            id: req.id,
            method: req.method,
            url: req.url?.split("?")[0],
          };
        },
        res(res) {
          return {
            statusCode: res.statusCode,
          };
        },
      },
    }),
  );
  app.use("/api/admin/import-replit", (req, res, next) => {
    if ((req.header("content-type") ?? "").includes("multipart/form-data")) {
      next();
      return;
    }
    express.json({ limit: "32mb" })(req, res, next);
  });
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use(
    session({
      secret: sessionSecret,
      store: sessionStore,
      resave: false,
      saveUninitialized: false,
      rolling: true,
      cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 8 * 60 * 60 * 1000,
      },
    }),
  );

  app.use("/api/admin/import-replit", (req, res, next) => {
    void (async () => {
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
    })().catch(next);
  });
  app.use("/api/admin/import-replit", importReplitRouter);

  app.use("/api", router);

  const distDir = frontendDistDir();
  if (distDir) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") {
        next();
        return;
      }
      if (req.path.startsWith("/api")) {
        next();
        return;
      }
      if (req.path.replace(/\/$/, "") === "/owner-setup") {
        res.setHeader("Cache-Control", "no-store");
      }
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  return app;
}

export default createApp;

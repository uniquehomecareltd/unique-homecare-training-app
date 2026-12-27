# Unique Homecare Training

Staff training app for Unique Homecare Services Ltd. Managers track courses, competencies, and certificates. Care staff sign in with their full name and PIN, or with email and password after a manager invite.

## Run locally

```bash
pnpm install
export DATABASE_URL=postgresql://homecare:homecare@127.0.0.1:5432/homecare
export PORT=8080
pnpm --filter @workspace/homecare-training run build
pnpm --filter @workspace/api-server run build
pnpm start
```

The API creates the original 22 tables if they are missing, then seeds courses and staff. `SESSION_SECRET` is generated and stored in Postgres when it is unset.

## Production dump

The original Drizzle tables are unchanged, so a Replit `pg_dump` can be imported directly. Extra tables (`app_secrets`, `user_credentials`, `password_invites`, `uploaded_objects`) are additive.

## Optional services

- AI client-briefing generation stays switched off unless `ANTHROPIC_API_KEY` or `AI_INTEGRATIONS_ANTHROPIC_API_KEY` is set. The rest of the app works without it.
- Email stays switched off unless `RESEND_API_KEY` is set. Notifications stay in-app and invite links are shown to the manager.
- Uploaded certificates are written to `UPLOAD_DIR` (default `./uploads`) and mirrored into `uploaded_objects`.

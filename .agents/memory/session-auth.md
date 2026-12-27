---
name: Session auth pattern
description: How authentication, cookies, API fetching, and progress seeding work — critical for any session or data-loading issues.
---

## Auth mechanism
- Server-side sessions via `express-session` backed by the shared PostgreSQL `sessions` table
- PIN hashed with `bcryptjs` (10 rounds), stored in `users.pin_hash`
- No code-level PIN fallback — login always requires a stored hash (pin_hash NOT NULL enforced in practice by startup backfill)
- Startup backfill (`backfillDefaultPins`): hashes "0000" for users without pin_hash, sets `requires_pin_change=true`
- `SESSION_SECRET` is a Replit secret (already set)
- Session is regenerated on login (`session.regenerate`) to prevent fixation
- Cookie: `secure: true`, `sameSite: "lax"`, refreshed on activity, with an 8-hour inactivity timeout
- `app.set('trust proxy', 1)` required so Express reads X-Forwarded-Proto: https from Replit's proxy

**Why:** In-memory sessions are lost on restarts and are not shared by autoscale instances, which causes intermittent `401 Authentication required` failures on submissions.

## customFetch credentials — CRITICAL
- All generated React Query hooks (`useListUsers`, `useListCourses`, etc.) use `customFetch` in `lib/api-client-react/src/custom-fetch.ts`
- **Must have `credentials: "include"`** on the fetch call (line ~363) — without it, session cookies are never sent and all authenticated endpoints silently return 401/empty
- Manual `fetch()` calls in hooks/pages must also include `credentials: "include"`

**Why:** Browsers don't send cookies cross-origin by default; Replit's proxy means the fetch origin can differ.

## Progress record seeding
- `seedProgressRecords()` in `artifacts/api-server/src/lib/seed.ts` runs on startup (after seedRealStaff, seedCourses, backfillDefaultPins)
- Creates `not_started` progress records for every user × published course that doesn't already exist
- Without this, users show as "Unassigned" in the training matrix instead of "Not Started"
- Idempotent — safe on every restart; skips existing records

## Auth routes (all under /api/auth)
- `GET /users` — public; returns only id/name/role/jobTitle/avatarUrl/department (no PII, no pinHash)
- `POST /login` — public; body: `{userId, pin}` → creates session; returns `requiresPinChange`
- `GET /me` — public; returns `{userId, role, requiresPinChange}` or null
- `POST /logout` — requireAuth
- `POST /change-pin` — requireAuth; body: `{currentPin, newPin}`; clears requiresPinChange

## Middleware
- `requireAuth` — checks `req.session.userId`, returns 401 if missing
- `requireAdmin` — checks `req.session.userId` + `req.session.role === "admin"`, returns 403

## First-login PIN change enforcement
- `requires_pin_change` boolean column (DB) + `req.session.requiresPinChange`
- Frontend `ChangePinPage` shown immediately after login when `requiresPinChange=true`
- After successful change-pin, DB sets `requires_pin_change=false`, session updated

## Authorization rules
- `GET /api/auth/users` → public (display-safe fields only)
- `GET /api/users` → requireAdmin (full list with stats)
- `GET /api/users/:id` → requireAuth + (self || admin)
- All user/course/lesson/quiz write operations → requireAdmin
- `GET /api/users/:userId/progress` → requireAuth + self-or-admin
- `POST /progress` → requireAuth + body.userId must match session (or admin)
- Dashboard → requireAdmin; Course/lesson/quiz reads → requireAuth

**How to apply:** Keep API sessions in shared database storage; never replace it with Express's default MemoryStore. When adding routes, use requireAuth for reads and requireAdmin for admin writes. For self-scoped mutations, verify the record belongs to the signed-in user.

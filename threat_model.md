# Threat Model

## Project Overview

This project is a private-deployed home-care staff training application built as a pnpm monorepo with a React/Vite frontend (`artifacts/homecare-training`), an Express 5 API (`artifacts/api-server`), PostgreSQL via Drizzle (`lib/db`), and generated OpenAPI/Zod client-contract packages. Users are care staff and managers who view training progress, complete lessons and quizzes, and administer courses and trainees.

Production authentication is cookie-backed and session-based: users select their account from a staff chooser, submit a PIN, and the server stores `userId`, `role`, and `requiresPinChange` in an `express-session` session. Under the scan assumptions, the current deployment visibility is `private`, so internet-wide unauthenticated attacks are out of scope. The relevant production threat model is therefore focused on any deployment viewer or other actor who can reach the private app, plus server-side trust boundaries behind that deployment gate.

## Assets

- **User accounts and role assignments** — session-bound identities plus the `admin`/`trainee` role determine access to management views and privileged API actions. Compromise allows impersonation and privilege escalation.
- **Employee personal data** — the `users` schema includes email, phone, date of birth, postal address, hire date, national insurance number, avatar URL, department, and region. This is sensitive workforce PII.
- **Training records and compliance status** — progress state, quiz scores, completion dates, renewal dates, recent activity, and certificate eligibility reveal employee performance and compliance posture.
- **Course content and assessment material** — course drafts, lessons, workbooks, quizzes, and passing rules are business data that should not be arbitrarily changed or disclosed before publication.
- **Application secrets and database access** — the API server has direct access to PostgreSQL through `DATABASE_URL`, and session integrity depends on `SESSION_SECRET`.

## Trust Boundaries

- **Browser to API** — all user actions cross from an untrusted client into the Express API. The server must authenticate the caller and enforce authorization for every data read and write.
- **Cross-origin website to API via browser session** — the browser may carry an authenticated session cookie while visiting unrelated origins. State-changing and sensitive read endpoints must not trust any cross-origin request solely because a valid session cookie is present.
- **API to PostgreSQL** — the API can read and mutate all application data. Missing server-side access control at the API layer directly exposes the database-backed assets above.
- **Authenticated staff to privileged admin actions** — the app distinguishes trainee and admin experiences, and that separation must be enforced by the API rather than by frontend route structure alone.
- **Published training content to hidden drafts** — the system contains both published material meant for normal staff consumption and draft or archived content intended only for admins or other privileged workflows.
- **Production vs dev-only artifacts** — `artifacts/mockup-sandbox` is a development-only preview surface and should usually be ignored unless production reachability is demonstrated. `scripts/` are operational/development helpers, not normal production entry points.

## Scan Anchors

- Production backend entry point: `artifacts/api-server/src/index.ts` -> `artifacts/api-server/src/app.ts` -> `artifacts/api-server/src/routes/*`
- Production frontend entry point: `artifacts/homecare-training/src/App.tsx`
- Auth/session boundary: `artifacts/api-server/src/app.ts`, `src/routes/auth.ts`, `src/middleware/auth.ts`, `artifacts/homecare-training/src/hooks/use-current-user.ts`
- Highest-risk backend areas: `artifacts/api-server/src/routes/auth.ts`, `users.ts`, `progress.ts`, `dashboard.ts`, `courses.ts`, `lessons.ts`, `lesson-detail.ts`, `quizzes.ts`
- Usually ignore unless production-reachable: `artifacts/mockup-sandbox/**`, `scripts/**`

## Threat Categories

### Spoofing

Users authenticate by selecting an existing account and proving knowledge of a PIN, after which the server stores identity and role in the session. The system MUST protect this boundary against staff enumeration, brute-force guessing of low-entropy PINs, session fixation, and any attempt to substitute client-chosen identifiers for the server-side session identity.

### Tampering

Training progress, course definitions, lesson content, quizzes, and user records are mutable through API routes. The server MUST ensure callers can only change records they are authorized to change, and sensitive state transitions such as course completion MUST be derived from validated server-side rules rather than directly trusting client-supplied status fields. Because browser sessions are cookie-backed, state-changing endpoints MUST also reject unauthorized cross-origin requests instead of trusting any request that happens to carry a valid session cookie.

### Information Disclosure

The database stores sensitive employee PII and training/compliance records, and the course system contains hidden draft and archived material. The system MUST minimize returned fields and scope every response to the authorized caller. Pre-auth or low-privilege endpoints MUST not expose staff rosters, unpublished course content, organization-wide activity metrics, or high-sensitivity personal fields beyond what the caller genuinely needs.

### Denial of Service

The API is small and database-backed. Although internet-wide abuse is reduced by private deployment visibility, reachable callers could still trigger repeated database-heavy list and aggregation endpoints or repeatedly attack the login flow. Public or broadly reachable endpoints SHOULD have bounded input sizes and appropriate throttling, especially authentication and organization-wide analytics paths.

### Elevation of Privilege

The frontend has separate trainee and admin experiences, but privilege boundaries must be enforced by the API. The system MUST prevent a trainee or any reachable caller from becoming an admin by guessing another user's credentials, invoking admin-only endpoints directly, accessing hidden draft content through unfiltered read APIs, or forging privileged state such as training completion through client-controlled request bodies. Server-side authorization checks are required on every privileged route and object access path.

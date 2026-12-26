---
name: OpenAPI path and query parameters
description: Orval naming behavior for endpoints that combine path parameters with query parameters.
---

When an endpoint has both path and query parameters, Orval may generate the same `OperationParams` name for the path Zod schema and the query TypeScript interface. Explicitly export the Zod schema from `lib/api-zod/src/index.ts` so it takes precedence over the wildcard type export. For calendar-date query values, prefer an ISO-date pattern over `format: date` when generated callers must send strings; the workspace's `useDates` setting turns formatted query values into `Date` objects, which the generated URL builder does not serialize as `YYYY-MM-DD`.

**Why:** A generated client would otherwise fail typechecking on the duplicate export, and a `Date` query value would stringify to a non-ISO date string that the server correctly rejects.

**How to apply:** Check generated Zod and client files whenever adding query parameters to a route that already has path parameters. Keep URL-facing date values as strings and validate their actual calendar validity at the route boundary.

---
name: OpenAPI body naming
description: Request body schema naming with the project's Orval Zod and TypeScript exports
---

Prefer a named component schema referenced by the request body over an inline object schema when adding endpoints.

**Why:** This project's Orval configuration can generate the same operation-derived body name in both its Zod module and TypeScript types module. Re-exporting both then produces a duplicate export error, despite generation itself reporting success.

**How to apply:** If code generation succeeds but the library typecheck reports a duplicate operation body export, give the input a distinct component schema name, reference it from OpenAPI, and regenerate. Do not manually edit generated output to resolve the collision.

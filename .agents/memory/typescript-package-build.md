---
name: Shared TypeScript package checks
description: Diagnosing missing exports from referenced workspace packages during API-server typechecks.
---

When the API server reports missing exports from shared TypeScript packages, rebuild the referenced libraries before changing imports or source exports.

**Why:** Composite package declarations can be stale even when source exports exist and runtime tests pass; a project-reference build refreshes the declarations used by the server typecheck.

**How to apply:** Run the workspace library typecheck/build step before diagnosing missing workspace-package symbols as code defects.

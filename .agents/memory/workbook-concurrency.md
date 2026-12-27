---
name: Workbook concurrency
description: Why workbook saves use content-based conditional updates instead of a separate edit counter.
---

Workbook editing uses exact, nullable workbook content as the save precondition. Do not normalize null to an empty string before a conditional write.

**Why:** Background seed/refresh processes may update workbook text without passing through the admin API. A separate admin-only version counter would miss those writes unless every writer was changed in lockstep. An atomic comparison against the stored text detects changes from either source without a schema migration.

**How to apply:** If adding another workbook writer or changing the editor's load path, preserve the opened raw value for conditional saves. A different versioning approach needs to cover background writers too. Content-based comparison does not detect an intermediate change that is later reverted to exactly the original content.
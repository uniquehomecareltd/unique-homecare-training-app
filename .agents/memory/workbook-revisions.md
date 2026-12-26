---
name: Workbook revisions
description: Why workbook completion uses a content fingerprint and how older completion records are preserved.
---

Workbook completion is tied to the exact workbook text, not lesson metadata or a counter on the admin edit route. Existing lesson-ID-only completions are assigned the workbook's current fingerprint before startup refreshes run.

**Why:** Background seed and refresh writers can change workbook text without going through the admin route, while unrelated guide, title, or quiz edits should not invalidate a learner's review. Legacy rows cannot reveal which historical workbook was read, so the workbook present at the transition is the only defensible baseline.

**How to apply:** Keep fingerprints consistent across database backfills and server checks, and run any legacy conversion before background workbook writers. A different revision model must account for every writer and preserve old completions without reopening changed content.
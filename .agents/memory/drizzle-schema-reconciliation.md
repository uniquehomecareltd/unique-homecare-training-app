---
name: Drizzle schema reconciliation
description: Avoiding destructive schema synchronization prompts
---

When a Drizzle schema push proposes truncating existing rows for an additive change, do not force past the prompt. Inspect the actual difference first and choose a non-destructive approach. A unique index may already exist while its matching SQL constraint does not; Drizzle can still ask to truncate the table. In this environment, Drizzle has also printed a non-TTY interactive-prompt error while the surrounding package command returned success.

**Why:** Schema reconciliation prompts can propose destroying existing data even when the intended change is additive, and the setup process can falsely report success after a failed interactive prompt.

**How to apply:** Compare the source schema with the target database before applying a change; inspect both constraints and indexes, check duplicates before adding uniqueness, avoid destructive flags, and confirm any existing data will remain intact. Treat prompt text in non-interactive setup logs as a failure even if the command's exit status is zero.
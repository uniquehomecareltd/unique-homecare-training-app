#!/bin/bash
set -euo pipefail

pnpm install --frozen-lockfile

# Drizzle can exit successfully after an interactive prompt fails without a TTY.
# Never report setup as complete when a proposed schema change needs review.
push_log=$(mktemp)
trap 'rm -f "$push_log"' EXIT
pnpm --filter @workspace/db run push 2>&1 | tee "$push_log"
if grep -Eq 'Interactive prompts require a TTY|Do you want to truncate' "$push_log"; then
  echo "Database push needs manual, non-destructive schema review." >&2
  exit 1
fi

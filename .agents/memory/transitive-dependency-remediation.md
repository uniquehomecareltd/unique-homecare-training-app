---
name: Transitive dependency remediation
description: Why a parent dependency update alone may not replace a vulnerable transitive package in this workspace.
---

When a transitive package is vulnerable but the parent already accepts a patched release, do not assume updating the parent will repair the lockfile. Check the resolved tree. A narrowly scoped override can enforce the safe version if ordinary resolution keeps the old one.

**Why:** A lockfile-only install after updating the rate-limiting parent retained the vulnerable IP parser, and a targeted update command did not replace it either. Enforcing the patched transitive version removed it from the resolved tree.

**How to apply:** For future transitive security fixes, verify the lockfile and installed tree after resolution, then prefer the narrowest durable constraint that prevents reintroducing the vulnerable version.

When upgrading API generation tooling, explicitly select the installed validator and query-client major versions instead of relying on package-version auto-detection.

**Why:** Workspace catalog references can prevent the generator from detecting the installed query-client version. It then silently targets an older major, even though dependency installation succeeds.

**How to apply:** Regenerate API clients and validation schemas together after security upgrades, and check the generator's warnings and the whole workspace's types before accepting the result.
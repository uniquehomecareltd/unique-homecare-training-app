---
name: External training recognition
description: Distinguish externally evidenced training from completion of this platform's assessment
---

An administrator may recognise training completed elsewhere for matrix readiness, but that recognition must not imply the worker passed this platform's quiz or grant an app-generated certificate. Preserve the provider/evidence reference and completion/renewal dates separately from quiz progress.

**Why:** Matrix readiness must reflect valid external training without manufacturing an assessment score or a certificate issued by this app for teaching it did not provide.

**How to apply:** In reports, certificates, quizzes, and future completion flows, branch on the recorded source. Display the external evidence to admins, keep learners' progress/status visible, and do not let ordinary lesson or quiz updates silently erase an external recognition.

Administrators may record self-declared prior course completions without a supplied certificate, provided the declaration is explicitly identified as such and attributed to the administrator with the actual completion date. This is not evidence of an in-app assessment pass.

**Why:** The user approved bulk recording of previously completed training based on the staff member's confirmation, while retaining honest assessment and competence records.

**How to apply:** Keep official external programmes out of declaration-only bulk actions. Do not create scores, app-issued certificates or practical sign-offs, and preserve existing completed records rather than replacing them with declarations.

Bulk-declaration corrections must restore the saved prior completion state, not delete progress. Automatically correct only records unchanged since that declaration; preserve any subsequently modified record and reject stale confirmation lists. Never reconstruct a legacy declaration's prior state from its evidence note.

**Why:** A mistaken declaration must be correctable without erasing study progress or later passes, renewals and practical assessments. Earlier declarations without attributable prior-state history cannot be safely reconstructed.

**How to apply:** Treat any later progress change conservatively as superseding the declaration. Keep both the declaration and the attributed correction, and use row locking shared with lesson/quiz updates so a stale learner request cannot resurrect a reversed declaration.
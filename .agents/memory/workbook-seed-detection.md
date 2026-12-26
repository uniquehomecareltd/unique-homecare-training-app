---
name: Workbook seed detection
description: Preserve administrator workbook changes through startup seeding.
---

Treat workbook text as administrator-owned once a global course has been richly seeded, including empty or short text. Do not infer seed completion from the workbook content or its length.

**Why:** A blank or shortened first lesson workbook previously caused startup seeders to rewrite every lesson in the course, erasing unrelated administrator edits.

**How to apply:** When changing startup seeding for global courses, use seed state independent of editable workbook text and exercise restart behavior with a blank first workbook and another edited lesson.
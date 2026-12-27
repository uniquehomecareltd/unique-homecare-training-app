---
name: Quiz catalogue integrity
description: Durable identity, targeting, and validation rules for final-assessment questions stored as JSON arrays.
---

## Positional question identity

Final-assessment questions are ordered JSON-array elements, not rows with stable question IDs. Use their array position consistently for answer state, ordered submission, React keys, and radio/label identifiers.

**Why:** Treating a missing JSON property as an ID collapses every answer onto the same key, prevents completion, and creates duplicate DOM identifiers.

**How to apply:** Keep frontend answer tracking positional and require the API to receive exactly one valid option index for every persisted question before scoring.

## Stable catalogue targeting

Built-in quiz corrections must not target numeric course IDs. Match the global course by its catalogue identity, require exactly one match, and fail rather than updating an arbitrary duplicate.

**Why:** Numeric IDs can drift as courses are added or reseeded, silently assigning complete but unrelated question sets to the wrong subjects.

**How to apply:** Scope corrections to global catalogue courses, compare JSON semantically rather than by object-key insertion order, and validate every quiz for non-empty questions/options, unique question text, and in-range correct-answer indices.

## Delivery-aware integrity

External delivery routes must not acquire fake local quizzes merely to satisfy catalogue integrity. Unfinished drafts are legitimate authoring state, not learner-ready assessments.

**Why:** Assuming every catalogue entry has a final assessment prevents the service starting when legitimate official training routes are present and encourages falsely representing externally delivered learning as an in-app certification.

**How to apply:** Keep integrity checks strict for actual published local assessments. Distinguish external routes, unfinished drafts and legitimate custom read-and-review courses from built-in curricula that require a final assessment.

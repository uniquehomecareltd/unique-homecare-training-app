import assert from "node:assert/strict";
import { test } from "node:test";
import { isUneditedBathingWorkbook } from "../src/lib/bathing-workbook-choices.js";

// Exact snapshots of the two original Bathing workbook seed texts. A change
// to either snapshot should require an explicit decision about migration.
const baseSeedWorkbook = `## Learner Workbook — Bathing, Washing and Grooming

### Activity 1 — Dignity in Personal Care

**1.1** List FOUR ways you promote dignity and privacy during a bath or shower.

1. __________________________________________
2. __________________________________________
3. __________________________________________
4. __________________________________________

### Activity 2 — Safe Practice

**2.1** What temperature should bath water be, and how do you check it safely?

Temperature: __________________________________________
How to check: __________________________________________

**2.2** Why should you never leave a person unattended in the bath?

__________________________________________

### Activity 3 — Person-Centred Grooming

**3.1** A new service user tells you they always styled their hair in a particular way and wore specific makeup. How does this information affect your approach?

__________________________________________
__________________________________________

### Reflection

How does the way you provide personal care — your tone, pace, and attitude — affect a person's dignity and sense of self?

__________________________________________
__________________________________________`;

const richSeedWorkbook = `## Learner Workbook — Bathing, Washing and Grooming

**Learning outcome:** You can safely and respectfully support personal hygiene tasks, promote independence, and recognise and report skin changes.

---

### Activity 1 — Scenario reflection

Mrs K is a 78-year-old woman with mild dementia. When you arrive for her morning call she is already distressed and says she doesn't want a bath. Her care plan says she prefers showers. What do you do?

Write your response below, referencing dignity, consent, and person-centred care:

*Your answer:*

---

### Activity 2 — Skin observation

During a strip wash you notice a small area of persistent redness on Mr T's left heel that does not blanch when you press it. List three actions you should take immediately and explain the significance of a non-blanching area:

1.
2.
3.

*Significance of non-blanching:*

---

### Activity 3 — True or False

Mark each statement T (true) or F (false):

| Statement | T/F |
|---|---|
| You should test bath water with your hand before the person enters | |
| A person's preference for morning showers must be followed even if it is inconvenient | |
| Toenails can be cut by care workers with a DBS check | |
| Bathing is an opportunity to observe skin condition | |
| Exposing the whole body during a strip wash is acceptable to save time | |

---

### Reflection

Write one thing you will do differently after this lesson, and why it matters for the service user you are thinking of:`;

test("recognises both historically shipped, unedited Bathing workbooks", () => {
  assert.equal(isUneditedBathingWorkbook(baseSeedWorkbook), true);
  assert.equal(isUneditedBathingWorkbook(richSeedWorkbook), true);
});

test("does not overwrite customised Bathing workbooks", () => {
  assert.equal(isUneditedBathingWorkbook(baseSeedWorkbook + "\nManager note"), false);
  assert.equal(isUneditedBathingWorkbook(richSeedWorkbook.replace("Mrs K", "Mrs X")), false);
  assert.equal(isUneditedBathingWorkbook(null), false);
});
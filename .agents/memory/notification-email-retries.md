---
name: Notification email retries
description: How renewal reminder email retry state stays aligned with the in-app reminder.
---

Renewal email attempts belong to the reminder notification, and every retry reuses that notification's provider idempotency key.

**Why:** The reminder record is already the durable deduplication identity. Independent retry records can drift from the in-app alert and cause duplicate messages.

**How to apply:** Keep retry claims, delivery state, and provider retries tied to the same reminder identity when adding admin visibility or manual retry controls. Use separate storage only if it preserves equivalent identity and claim guarantees.

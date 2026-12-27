---
name: Frontend DOM test runtime
description: DOM interaction tests of Vite components under the Node tsx runner need special setup.
---

Direct Node/tsx interaction tests of Vite React components use a different JSX transform from Vite's automatic runtime; components rendered this way need React in scope unless the test runner is configured for automatic JSX. Browser-dependent libraries such as Radix must be imported only after installing DOM globals from jsdom, including Event and NodeFilter. Defer removal of those globals briefly after unmounting to allow Radix focus-scope timers to finish.

**Why:** The first attempt failed at JSX evaluation; subsequent attempts failed on missing DOM constructors and delayed focus events even though the app itself worked in Vite.

**How to apply:** When extending the direct Node/tsx UI suite, initialize the DOM before dynamic component imports and keep the browser globals through cleanup. Alternatively use a runner configured for the Vite JSX runtime.

Use boolean assertions for DOM disappearance, rather than passing a live DOM node to Node's equality assertions.

**Why:** Formatting a failed equality assertion against a live jsdom node can traverse a large object graph and stall the test process instead of allowing the polling assertion to retry.

**How to apply:** In polling checks, assert that a query result is falsy (`assert.ok(!queryResult)`) rather than comparing the DOM node directly to null. Radix modals also hide background content from accessibility queries while open; inspect it with `hidden: true` only when deliberately checking background state.
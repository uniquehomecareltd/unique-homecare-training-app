import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { JSDOM } from "jsdom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

test("admin lock panel shows expiry, confirms unlock, handles errors, and refreshes the result", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
  const originalFetch = globalThis.fetch;
  const globals = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "Element", "Node", "NodeFilter", "Event", "CustomEvent", "MouseEvent", "FocusEvent", "KeyboardEvent", "MutationObserver", "getComputedStyle"] as const;
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const name of globals) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {
      configurable: true,
      value: name === "getComputedStyle" ? dom.window.getComputedStyle.bind(dom.window) : dom.window[name],
    });
  }
  previous.set("IS_REACT_ACT_ENVIRONMENT", Object.getOwnPropertyDescriptor(globalThis, "IS_REACT_ACT_ENVIRONMENT"));
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, writable: true, value: true });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  let cleanup: (() => void) | undefined;
  try {
    const { render, within, fireEvent, waitFor, cleanup: cleanupRender } = await import("@testing-library/react");
    cleanup = cleanupRender;
    const { AccountLoginLock } = await import("../src/components/account-login-lock");
    const lockedUntil = new Date(Date.now() + 15 * 60_000).toISOString();
    let locked = true;
    let fail = true;
    let writes = 0;
    globalThis.fetch = async (input, init) => {
      if (String(input) === "/api/users/7/login-lock" && init?.method === "GET") {
        return Response.json({ isLocked: locked, lockedUntil: locked ? lockedUntil : null });
      }
      if (String(input) === "/api/users/7/unlock" && init?.method === "POST") {
        writes++;
        assert.ok(!init.body, "unlock must not send any PIN or user fields");
        if (fail) return Response.json({ error: "Admin access required" }, { status: 403 });
        locked = false;
        return Response.json({ isLocked: false, lockedUntil: null });
      }
      throw new Error(`Unexpected request: ${input}`);
    };
    const view = render(React.createElement(
      QueryClientProvider, { client },
      React.createElement(AccountLoginLock, { userId: 7, name: "Test carer" }),
    ));
    await waitFor(() => assert.match(view.getByRole("status").textContent!, /Locked until/));
    assert.ok(view.getByRole("status").textContent!.includes(
      new Date(lockedUntil).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }),
    ));
    assert.match(view.container.textContent!, /network \(IP\).*not cleared/);
    fireEvent.click(view.getByRole("button", { name: "Unlock account" }));
    let dialog = within(document.body).getByRole("dialog");
    assert.match(dialog.textContent!, /Keep their current PIN and training records/);
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    assert.equal(writes, 0);
    fireEvent.click(view.getByRole("button", { name: "Unlock account" }));
    dialog = within(document.body).getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Unlock account" }));
    await waitFor(() => assert.match(within(dialog).getByRole("alert").textContent!, /Could not unlock/));
    assert.match(view.getByRole("status", { hidden: true }).textContent!, /Locked until/);
    fail = false;
    fireEvent.click(within(dialog).getByRole("button", { name: "Unlock account" }));
    await waitFor(() => assert.ok(!within(document.body).queryByRole("dialog")));
    await waitFor(() => assert.match(view.getByRole("status").textContent!, /Not locked/));
    assert.equal(writes, 2);
    locked = true;
    fireEvent.click(view.getByRole("button", { name: "Refresh status" }));
    await waitFor(() => assert.match(view.getByRole("status").textContent!, /Locked until/));
  } finally {
    cleanup?.();
    client.clear();
    globalThis.fetch = originalFetch;
    await new Promise(resolve => setTimeout(resolve, 20));
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
    dom.window.close();
  }
});

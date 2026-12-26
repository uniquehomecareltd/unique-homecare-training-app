import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { JSDOM } from "jsdom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

test("staff page archives without deleting, hides archived accounts, and allows restore", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/trainees" });
  const originalFetch = globalThis.fetch;
  const previous = new Map<string, PropertyDescriptor | undefined>();
  const names = [
    "window", "document", "navigator", "location", "history", "addEventListener", "removeEventListener", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement",
    "Element", "Node", "NodeFilter", "Event", "CustomEvent", "MouseEvent", "FocusEvent",
    "KeyboardEvent", "MutationObserver", "getComputedStyle", "IS_REACT_ACT_ENVIRONMENT", "React",
  ] as const;
  for (const name of names) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value: name === "React" ? React : name === "addEventListener" || name === "removeEventListener"
        ? dom.window[name].bind(dom.window) : name === "getComputedStyle"
        ? dom.window.getComputedStyle.bind(dom.window) : name === "IS_REACT_ACT_ENVIRONMENT" ? true : dom.window[name],
    });
  }
  const admin = { id: 1, name: "Current Admin", email: "admin@example.test", role: "admin", archivedAt: null, createdAt: "2026-01-01T00:00:00.000Z", coursesCompleted: 0 };
  const worker = { id: 2, name: "Martin Test", email: "martin@example.test", role: "trainee", archivedAt: null, createdAt: "2026-01-02T00:00:00.000Z", coursesCompleted: 3 };
  let archivedAt: string | null = null;
  const requests: Array<{ url: string; method: string }> = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    requests.push({ url, method });
    if (url.startsWith("/api/users?")) {
      const includeArchived = new URL(url, "http://localhost").searchParams.get("includeArchived") === "true";
      const currentWorker = { ...worker, archivedAt };
      return Response.json(includeArchived || !archivedAt ? [admin, currentWorker] : [admin]);
    }
    if (url === "/api/notifications/announcements") return Response.json([]);
    if (url.endsWith("/api/users/2/archive") && method === "POST") {
      archivedAt = "2026-12-19T00:00:00.000Z";
      return new Response(null, { status: 204 });
    }
    if (url.endsWith("/api/users/2/restore") && method === "POST") {
      archivedAt = null;
      return new Response(null, { status: 204 });
    }
    throw new Error(`Unexpected request: ${method} ${url}`);
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  let cleanup: (() => void) | undefined;
  try {
    const { render, within, fireEvent, waitFor, cleanup: cleanupRender } = await import("@testing-library/react");
    cleanup = cleanupRender;
    const { default: TraineesIndex } = await import("../src/pages/trainees/index");
    const view = render(React.createElement(QueryClientProvider, { client }, React.createElement(TraineesIndex)));
    const page = within(document.body);
    await page.findByTestId("archive-trainee-2");
    assert.match(document.body.textContent ?? "", /Martin Test/);

    fireEvent.click(page.getByTestId("archive-trainee-2"));
    const archiveDialog = await page.findByRole("alertdialog");
    assert.match(archiveDialog.textContent ?? "", /training history will be kept/);
    fireEvent.click(within(archiveDialog).getByRole("button", { name: "Archive" }));
    await waitFor(() => assert.ok(requests.some(request => request.url.endsWith("/api/users/2/archive") && request.method === "POST")));
    await waitFor(() => assert.doesNotMatch(document.body.textContent ?? "", /Martin Test/));

    fireEvent.click(page.getByTestId("checkbox-show-archived-staff"));
    await page.findByTestId("restore-trainee-2");
    assert.match(document.body.textContent ?? "", /Archived/);
    fireEvent.click(page.getByTestId("restore-trainee-2"));
    await waitFor(() => assert.ok(requests.some(request => request.url.endsWith("/api/users/2/restore") && request.method === "POST")));
    await waitFor(() => assert.ok(page.getByTestId("archive-trainee-2")));
    view.unmount();
  } finally {
    cleanup?.();
    client.clear();
    globalThis.fetch = originalFetch;
    await new Promise(resolve => setTimeout(resolve, 20));
    dom.window.close();
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});

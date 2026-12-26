import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { JSDOM } from "jsdom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

test("two workbook editors keep the losing draft after a 409 until the admin explicitly reloads", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
  const originalFetch = globalThis.fetch;
  const originalConfirm = globalThis.window?.confirm;
  const globals = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "Element", "Node", "NodeFilter", "Event", "CustomEvent", "MouseEvent", "FocusEvent", "KeyboardEvent", "MutationObserver", "getComputedStyle"] as const;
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

  let cleanup: (() => void) | undefined;
  try {
    // Import after installing the DOM: Radix and React DOM read browser globals on import.
    const { render, within, fireEvent, waitFor, cleanup: cleanupRender } = await import("@testing-library/react");
    cleanup = cleanupRender;
    const { WorkbookEditor } = await import("../src/pages/admin/workbook-editor");

    let savedWorkbook = "Original workbook";
    const writes: Array<{ workbook: string; expectedWorkbook: string | null }> = [];
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      if (url === "/api/courses/7/lessons" && init?.method === "GET") {
        return Response.json([{ id: 11, title: "Safe practice", workbook: savedWorkbook }]);
      }
      if (url === "/api/lessons/11" && init?.method === "PATCH") {
        const body = JSON.parse(String(init.body)) as { workbook: string; expectedWorkbook: string | null };
        writes.push(body);
        if (body.expectedWorkbook !== savedWorkbook) {
          return Response.json({ message: "Workbook changed" }, { status: 409 });
        }
        savedWorkbook = body.workbook;
        return Response.json({ id: 11, title: "Safe practice", workbook: savedWorkbook });
      }
      throw new Error(`Unexpected request: ${init?.method} ${url}`);
    };

    const makeEditor = (name: string) => {
      const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false }, mutations: { retry: false } } });
      const view = render(
        React.createElement(QueryClientProvider, { client },
          React.createElement(WorkbookEditor, { course: { id: 7, title: name }, onClose: () => {} })),
      );
      return { view, client };
    };
    const first = makeEditor("Admin A");
    const second = makeEditor("Admin B");
    try {
      const dialog = async (name: string) => {
        const title = await within(document.body).findByText(`Workbooks · ${name}`);
        const element = title.closest('[role="dialog"]');
        assert.ok(element, `dialog for ${name} is present`);
        return within(element as HTMLElement);
      };
      const a = await dialog("Admin A");
      const b = await dialog("Admin B");
      fireEvent.click(a.getByRole("button", { name: "Safe practice", hidden: true }));
      fireEvent.click(b.getByRole("button", { name: "Safe practice", hidden: true }));
      const firstDraft = a.getByTestId("input-admin-workbook") as HTMLTextAreaElement;
      const secondDraft = b.getByTestId("input-admin-workbook") as HTMLTextAreaElement;
      assert.equal(firstDraft.value, "Original workbook");
      assert.equal(secondDraft.value, "Original workbook");

      fireEvent.change(firstDraft, { target: { value: "Admin A saved this" } });
      fireEvent.change(secondDraft, { target: { value: "Admin B unsaved draft" } });
      fireEvent.click(a.getByTestId("button-save-workbook"));
      await waitFor(() => assert.equal(savedWorkbook, "Admin A saved this"));
      fireEvent.click(b.getByTestId("button-save-workbook"));
      await waitFor(() => assert.ok(b.getByRole("alert").textContent?.includes("Your draft is still here")));

      assert.equal(secondDraft.value, "Admin B unsaved draft");
      assert.equal(savedWorkbook, "Admin A saved this");
      assert.deepEqual(writes, [
        { workbook: "Admin A saved this", expectedWorkbook: "Original workbook" },
        { workbook: "Admin B unsaved draft", expectedWorkbook: "Original workbook" },
      ]);
      const save = b.getByTestId("button-save-workbook") as HTMLButtonElement;
      assert.equal(save.disabled, true, "a conflicting draft cannot be saved again without an explicit choice");
      fireEvent.click(save);
      assert.equal(writes.length, 2, "disabled save cannot silently overwrite the winner");

      let confirmed = false;
      dom.window.confirm = () => confirmed;
      fireEvent.click(b.getByTestId("button-reload-workbook"));
      assert.equal(secondDraft.value, "Admin B unsaved draft", "cancelling reload preserves the draft");
      confirmed = true;
      fireEvent.click(b.getByTestId("button-reload-workbook"));
      await waitFor(() => assert.equal(secondDraft.value, "Admin A saved this"));
      assert.equal(b.queryByRole("alert"), null);
      assert.equal(save.disabled, true, "latest saved text is now the editor's clean baseline");
      assert.equal(writes.length, 2);
    } finally {
      first.view.unmount();
      second.view.unmount();
      first.client.clear();
      second.client.clear();
    }
  } finally {
    cleanup?.();
    globalThis.fetch = originalFetch;
    if (originalConfirm && globalThis.window) globalThis.window.confirm = originalConfirm;
    // FocusScope defers its unmount focus event; let it finish before removing the DOM globals.
    await new Promise((resolve) => setTimeout(resolve, 10));
    dom.window.close();
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
});
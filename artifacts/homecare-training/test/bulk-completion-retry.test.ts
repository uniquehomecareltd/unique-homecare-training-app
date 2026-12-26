import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { JSDOM } from "jsdom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

test("bulk completion retries keep the form intact and show recorded or preserved results", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
  const originalFetch = globalThis.fetch;
  const globals = ["window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement",
    "Element", "Node", "NodeFilter", "Event", "CustomEvent", "MouseEvent", "FocusEvent",
    "KeyboardEvent", "MutationObserver", "getComputedStyle"] as const;
  const previous = new Map<string, PropertyDescriptor | undefined>();
  for (const name of globals) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true,
      value: name === "getComputedStyle" ? dom.window.getComputedStyle.bind(dom.window) : dom.window[name] });
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  let cleanup: (() => void) | undefined;
  try {
    const { render, within, fireEvent, waitFor, cleanup: cleanupRender } = await import("@testing-library/react");
    cleanup = cleanupRender;
    const { BulkCompletionDialog } = await import("../src/components/bulk-completion-dialog");
    const requests: Array<{ url: string; body: unknown }> = [];
    let onCloseCount = 0;
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      assert.equal(url, "/api/progress/bulk-completion");
      requests.push({ url, body: JSON.parse(String(init?.body)) });
      if (requests.length === 1 || requests.length === 3) {
        return Response.json({ error: "Database details must not reach the admin." }, { status: 500 });
      }
      if (requests.length === 2) {
        return Response.json({ recorded: 1, preserved: 0, courses: [
          { courseId: 81, title: "Safe moving", outcome: "recorded" },
        ] });
      }
      return Response.json({ recorded: 0, preserved: 2, courses: [
        { courseId: 81, title: "Safe moving", outcome: "preserved" },
        { courseId: 82, title: "Medication support", outcome: "preserved" },
      ] });
    };

    render(React.createElement(QueryClientProvider, { client },
      React.createElement(BulkCompletionDialog, {
        user: { id: 7, name: "Test carer" },
        courses: [{ id: 81, title: "Safe moving" }],
        onClose() { onCloseCount++; },
      })));
    const ui = within(document.body);
    const date = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const dateInput = ui.getByLabelText("Actual date completed") as HTMLInputElement;
    const noteInput = ui.getByLabelText("Completion note") as HTMLTextAreaElement;
    const confirmInput = ui.getByTestId("checkbox-bulk-confirm") as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: date } });
    fireEvent.change(noteInput, { target: { value: "Staff confirmed prior completion." } });
    fireEvent.click(confirmInput);
    fireEvent.click(ui.getByRole("button", { name: "Record 1 completion" }));

    const alert = await ui.findByRole("alert");
    assert.match(alert.textContent ?? "", /Nothing was saved/);
    assert.match(alert.textContent ?? "", /please retry/i);
    assert.doesNotMatch(alert.textContent ?? "", /database details/i);
    assert.equal(dateInput.value, date);
    assert.equal(noteInput.value, "Staff confirmed prior completion.");
    assert.equal(confirmInput.checked, true);
    assert.equal((ui.getByTestId("checkbox-bulk-course-81") as HTMLInputElement).checked, true);

    const retry = ui.getByRole("button", { name: "Retry recording 1 completion" });
    assert.equal((retry as HTMLButtonElement).disabled, false);
    fireEvent.click(retry);
    const results = await ui.findByTestId("bulk-completion-results");
    assert.match(results.textContent ?? "", /Safe moving — recorded/);
    assert.match(results.textContent ?? "", /1 course recorded/);
    assert.equal(onCloseCount, 0, "successful save keeps the result visible until the admin closes it");
    assert.equal(requests.length, 2);
    assert.deepEqual(requests[1].body, requests[0].body, "retry resends the same preserved form values");
    fireEvent.click(ui.getByTestId("button-bulk-results-done"));
    await waitFor(() => assert.equal(onCloseCount, 1));

    cleanupRender();
    let preservedCloseCount = 0;
    render(React.createElement(QueryClientProvider, { client },
      React.createElement(BulkCompletionDialog, {
        user: { id: 7, name: "Test carer" },
        courses: [
          { id: 81, title: "Safe moving" },
          { id: 82, title: "Medication support", alreadyCompleted: true },
        ],
        onClose() { preservedCloseCount++; },
      })));
    const preservedUi = within(document.body);
    const preSaveReview = await preservedUi.findByTestId("bulk-completed-review");
    assert.match(preSaveReview.textContent ?? "", /1 selected course is already marked complete/);
    assert.match(preSaveReview.textContent ?? "", /preserved rather than overwritten/i);
    assert.match(preSaveReview.textContent ?? "", /The server checks each course at save time/);
    assert.match(preSaveReview.textContent ?? "", /Medication support/);
    fireEvent.change(preservedUi.getByLabelText("Actual date completed"), { target: { value: date } });
    fireEvent.change(preservedUi.getByLabelText("Completion note"), { target: { value: "Staff confirmed prior completion." } });
    fireEvent.click(preservedUi.getByTestId("checkbox-bulk-confirm"));
    fireEvent.click(preservedUi.getByRole("button", { name: "Record 2 completions" }));
    await preservedUi.findByRole("alert");
    fireEvent.click(preservedUi.getByRole("button", { name: "Retry recording 2 completions" }));

    const preservedResults = await preservedUi.findByTestId("bulk-completion-results");
    assert.match(preservedResults.textContent ?? "", /No new completions were recorded; 2 existing completions preserved\./);
    assert.match(preservedResults.textContent ?? "", /Safe moving — existing completion preserved/);
    assert.match(preservedResults.textContent ?? "", /Medication support — existing completion preserved/);
    assert.equal(preservedCloseCount, 0, "all-preserved result remains visible until the admin closes it");
    assert.equal(requests.length, 4);
    assert.deepEqual(requests[3].body, requests[2].body, "retry resends the same values when all completions already exist");
    fireEvent.click(preservedUi.getByTestId("button-bulk-results-done"));
    await waitFor(() => assert.equal(preservedCloseCount, 1));
  } finally {
    cleanup?.();
    client.clear();
    globalThis.fetch = originalFetch;
    await new Promise(resolve => setTimeout(resolve, 50));
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
    dom.window.close();
  }
});

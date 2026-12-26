import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { JSDOM } from "jsdom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

test("bulk practical sign-off preserves active assessments and retries without losing input", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/training-matrix" });
  const originalFetch = globalThis.fetch;
  const previous = new Map<string, PropertyDescriptor | undefined>();
  const names = [
    "window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement",
    "Element", "Node", "NodeFilter", "Event", "CustomEvent", "MouseEvent", "FocusEvent",
    "KeyboardEvent", "MutationObserver", "getComputedStyle", "IS_REACT_ACT_ENVIRONMENT", "React",
  ] as const;
  for (const name of names) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value: name === "React" ? React : name === "getComputedStyle"
        ? dom.window.getComputedStyle.bind(dom.window) : name === "IS_REACT_ACT_ENVIRONMENT" ? true : dom.window[name],
    });
  }
  const requests: Array<{ url: string; body: Record<string, unknown> }> = [];
  let failureStatus = 200;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    requests.push({ url, body: JSON.parse(String(init?.body)) });
    if (failureStatus !== 200) return Response.json({ error: "Eligibility changed; refresh the Matrix and review your selection." }, { status: failureStatus });
    return Response.json({ recorded: 1, preserved: 1 });
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  let cleanup: (() => void) | undefined;
  try {
    const { render, within, fireEvent, waitFor, cleanup: cleanupRender } = await import("@testing-library/react");
    cleanup = cleanupRender;
    const { BulkCompetencyDialog } = await import("../src/components/bulk-competency-dialog");
    let closedAfterSuccess = false;
    const view = render(React.createElement(QueryClientProvider, { client },
      React.createElement(BulkCompetencyDialog, {
        courses: [{ id: 42, title: "Safe Transfers", candidates: [
          { id: 17, name: "Alex Practical", alreadyAssessed: false },
          { id: 29, name: "Sam Competent", alreadyAssessed: true },
        ] }],
        onClose: () => { closedAfterSuccess = true; },
      }),
    ));
    const page = within(document.body);
    const dialog = await page.findByRole("dialog");
    assert.match(dialog.textContent ?? "", /individually observed and assessed/);
    assert.equal((page.getByTestId("checkbox-bulk-competency-17") as HTMLInputElement).checked, true);
    assert.equal((page.getByTestId("checkbox-bulk-competency-29") as HTMLInputElement).checked, true);
    assert.equal((page.getByTestId("checkbox-bulk-competency-29") as HTMLInputElement).disabled, true);
    fireEvent.change(page.getByLabelText("Date assessed"), { target: { value: "2026-11-01" } });
    fireEvent.change(page.getByLabelText("What you observed"), { target: { value: "Observed safe transfer with the person following the agreed plan." } });
    fireEvent.click(page.getByTestId("checkbox-bulk-competency-confirm"));
    fireEvent.click(page.getByTestId("button-bulk-competency-save"));
    await waitFor(() => assert.equal(requests.length, 1));
    assert.equal(requests[0].url, "/api/progress/competency/bulk");
    assert.deepEqual(requests[0].body, {
      courseId: 42, userIds: [17], confirmedAt: "2026-11-01", expiresAt: null,
      evidence: "Observed safe transfer with the person following the agreed plan.", confirmed: true,
    });
    await waitFor(() => assert.equal(requests.length, 1));
    assert.equal(closedAfterSuccess, true, "the parent callback is asked to close after a successful save");
    view.unmount();

    failureStatus = 409;
    const retryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const retryView = render(React.createElement(QueryClientProvider, { client: retryClient },
      React.createElement(BulkCompetencyDialog, {
        courses: [{ id: 42, title: "Safe Transfers", candidates: [{ id: 17, name: "Alex Practical", alreadyAssessed: false }] }],
        onClose: () => {},
      }),
    ));
    const retryPage = within(document.body);
    await retryPage.findByRole("dialog");
    fireEvent.change(retryPage.getByLabelText("Date assessed"), { target: { value: "2026-11-02" } });
    fireEvent.change(retryPage.getByLabelText("What you observed"), { target: { value: "Observed safe transfer with a mobility aid and agreed plan." } });
    fireEvent.click(retryPage.getByTestId("checkbox-bulk-competency-confirm"));
    fireEvent.click(retryPage.getByTestId("button-bulk-competency-save"));
    assert.match((await retryPage.findByRole("alert")).textContent ?? "", /Eligibility changed/);
    assert.ok(retryPage.queryByRole("dialog"), "the dialog remains open after the save error");
    assert.equal((retryPage.getByLabelText("What you observed") as HTMLTextAreaElement).value,
      "Observed safe transfer with a mobility aid and agreed plan.");
    assert.equal((retryPage.getByTestId("checkbox-bulk-competency-17") as HTMLInputElement).checked, true);
    retryView.unmount();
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

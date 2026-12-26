import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { JSDOM } from "jsdom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

test("admins review exact affected courses and reconfirm after a stale preview before correction", async () => {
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
    const { BulkCompletionHistoryDialog } = await import("../src/components/bulk-completion-history-dialog");
    let corrected = false;
    let reads = 0;
    const writes: Array<{ courseIds: number[]; reason: string; confirmed: boolean }> = [];
    globalThis.fetch = async (input, init) => {
      const path = String(input);
      if (path === "/api/users/7/bulk-completions" && init?.method === "GET") {
        reads++;
        return Response.json([{
          id: 12, userId: 7, completedOn: "2026-11-01", note: "Staff confirmed previous training.",
          recordedBy: 1, recordedByName: "Test administrator", recordedAt: "2026-11-02T12:00:00Z",
          reversedAt: corrected ? "2026-11-03T12:00:00Z" : null,
          reversedByName: corrected ? "Test administrator" : null,
          reversalReason: corrected ? "This declaration was saved by mistake." : null,
          courses: [
            { courseId: 81, title: "Safe moving", eligible: !corrected, outcome: corrected ? "reversed" : "eligible", previousStatus: "in_progress", previousPercent: 30 },
            { courseId: 82, title: "Practical care", eligible: false, outcome: corrected ? "preserved" : "changed", previousStatus: "not_started", previousPercent: 0 },
          ],
        }]);
      }
      if (path === "/api/users/7/bulk-completions/12/reverse" && init?.method === "POST") {
        writes.push(JSON.parse(String(init.body)));
        if (writes.length === 1) return Response.json({ error: "Records changed after review." }, { status: 409 });
        corrected = true;
        return Response.json({ reversed: 1, preserved: 1 });
      }
      throw new Error(`Unexpected request ${init?.method} ${path}`);
    };
    client.setQueryData(["matrix-evidence"], { status: "completed" });
    render(React.createElement(QueryClientProvider, { client },
      React.createElement(BulkCompletionHistoryDialog, { user: { id: 7, name: "Test carer" }, onClose() {} })));
    const ui = within(document.body);
    await ui.findByText(/Staff confirmed previous training/);
    assert.ok(ui.getByText(/Practical care — preserved/));
    const download = ui.getByTestId("download-declaration-12") as HTMLAnchorElement;
    assert.equal(download.getAttribute("href"), "/api/users/7/bulk-completions/12/export");
    assert.equal(download.getAttribute("download"), "prior-completion-declaration-12.csv");
    const downloadAll = ui.getByTestId("download-all-declarations") as HTMLAnchorElement;
    assert.equal(downloadAll.getAttribute("href"), "/api/users/7/bulk-completions/export");
    assert.equal(downloadAll.getAttribute("download"), "prior-completion-declarations-7.csv");
    fireEvent.change(ui.getByLabelText("Start date"), { target: { value: "2026-11-02" } });
    fireEvent.change(ui.getByLabelText("End date"), { target: { value: "2026-11-04" } });
    assert.equal((ui.getByTestId("download-all-declarations") as HTMLAnchorElement).getAttribute("href"),
      "/api/users/7/bulk-completions/export?startDate=2026-11-02&endDate=2026-11-04");
    fireEvent.change(ui.getByLabelText("End date"), { target: { value: "2026-11-01" } });
    assert.match(ui.getByRole("alert").textContent ?? "", /on or after the start date/i);
    assert.equal((ui.getByTestId("download-all-declarations") as HTMLButtonElement).disabled, true);
    fireEvent.change(ui.getByLabelText("End date"), { target: { value: "2026-11-04" } });
    fireEvent.click(ui.getByRole("button", { name: "Review correction" }));
    assert.equal(writes.length, 0);
    assert.match(ui.getByRole("list", { name: "Courses to restore" }).textContent!, /Safe moving → in progress \(30%\)/);
    assert.doesNotMatch(ui.getByRole("list", { name: "Courses to restore" }).textContent!, /Practical care/);
    assert.ok((ui.getByRole("button", { name: "Confirm correction of 1 courses" }) as HTMLButtonElement).disabled);
    fireEvent.change(ui.getByLabelText("Reason for correction"), { target: { value: "This declaration was saved by mistake." } });
    fireEvent.click(ui.getByRole("checkbox"));
    fireEvent.click(ui.getByRole("button", { name: "Confirm correction of 1 courses" }));
    await ui.findByRole("alert");
    await waitFor(() => assert.ok(reads >= 2));
    assert.ok(!ui.queryByRole("button", { name: "Confirm correction of 1 courses" }), "stale review must be reopened");
    fireEvent.click(ui.getByRole("button", { name: "Review correction" }));
    assert.equal((ui.getByLabelText("Reason for correction") as HTMLTextAreaElement).value, "");
    assert.equal((ui.getByRole("checkbox") as HTMLInputElement).checked, false);
    fireEvent.change(ui.getByLabelText("Reason for correction"), { target: { value: "This declaration was saved by mistake." } });
    fireEvent.click(ui.getByRole("checkbox"));
    fireEvent.click(ui.getByRole("button", { name: "Confirm correction of 1 courses" }));
    await ui.findByText(/Corrected by Test administrator/);
    assert.deepEqual(writes, [1, 2].map(() => ({
      confirmed: true, reason: "This declaration was saved by mistake.", courseIds: [81],
    })));
    assert.ok(client.getQueryState(["matrix-evidence"])?.isInvalidated, "matrix and learner caches are invalidated");
    assert.ok(!ui.queryByRole("button", { name: "Review correction" }));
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

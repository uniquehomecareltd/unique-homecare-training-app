import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { JSDOM } from "jsdom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

test("training matrix shows pending practical sign-offs with future renewal dates and opens sign-off from the staff row and external-source blended cells", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost/training-matrix",
  });
  const originalFetch = globalThis.fetch;
  const globals = [
    "window", "document", "navigator", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement",
    "Element", "Node", "NodeFilter", "Event", "CustomEvent", "MouseEvent", "FocusEvent",
    "KeyboardEvent", "MutationObserver", "getComputedStyle",
  ] as const;
  const previous = new Map<string, PropertyDescriptor | undefined>();
  previous.set("React", Object.getOwnPropertyDescriptor(globalThis, "React"));
  Object.defineProperty(globalThis, "React", { configurable: true, value: React });
  for (const name of globals) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, {
      configurable: true,
      value: name === "getComputedStyle" ? dom.window.getComputedStyle.bind(dom.window) : dom.window[name],
    });
  }
  previous.set("IS_REACT_ACT_ENVIRONMENT", Object.getOwnPropertyDescriptor(globalThis, "IS_REACT_ACT_ENVIRONMENT"));
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", {
    configurable: true,
    writable: true,
    value: true,
  });

  let cleanup: (() => void) | undefined;
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
  try {
    const { render, within, waitFor, fireEvent, cleanup: cleanupRender } = await import("@testing-library/react");
    cleanup = cleanupRender;
    const { default: TrainingMatrix } = await import("../src/pages/training-matrix");
    const { TooltipProvider } = await import("../src/components/ui/tooltip");

    const users = [
      { id: 29, name: "Michelle Thompson", email: "michelle@example.test", role: "admin", createdAt: "2025-01-01T00:00:00.000Z" },
    ];
    const courses = [
      {
        id: 11, title: "Moving & Handling", category: "Care", status: "published", audience: "all",
        durationMinutes: 30, deliveryMode: "blended", requiresCompetency: true, createdAt: "2025-01-01T00:00:00.000Z",
      },
      {
        id: 12, title: "Medication Safety", category: "Care", status: "published", audience: "all",
        durationMinutes: 30, deliveryMode: "blended", requiresCompetency: true, createdAt: "2025-01-01T00:00:00.000Z",
      },
    ];
    const progress = [
      {
        id: 101, userId: 29, courseId: 11, status: "completed", progressPercent: 100,
        completedAt: "2026-11-04T10:00:00.000Z", renewalDate: "2027-11-04T10:00:00.000Z",
        requirementStatus: "evidence_required", requirementsMet: false,
        competencyConfirmedAt: null, competencyExpiresAt: null,
        updatedAt: "2026-11-04T10:00:00.000Z",
      },
      {
        id: 102, userId: 29, courseId: 12, status: "completed", progressPercent: 100,
        completionSource: "external", completedAt: "2026-11-01T00:00:00.000Z",
        externalEvidence: "Self-declared prior completion; no in-app quiz pass recorded.",
        requirementStatus: "evidence_required", requirementsMet: false,
        competencyConfirmedAt: null, competencyExpiresAt: null,
        updatedAt: "2026-11-01T00:00:00.000Z",
      },
    ];

    const posts: { url: string; body: Record<string, unknown> }[] = [];
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      if (init?.method === "POST") {
        posts.push({ url, body: JSON.parse(String(init.body)) });
        return new Response(null, { status: 204 });
      }
      if (url === "/api/users") return Response.json(users);
      if (url === "/api/courses") return Response.json(courses);
      if (url === "/api/progress/all") return Response.json(progress);
      if (url === "/api/clients/assignments/all") return Response.json([]);
      throw new Error(`Unexpected request: ${url}`);
    };

    const view = render(
      React.createElement(
        QueryClientProvider,
        { client },
        React.createElement(TooltipProvider, null, React.createElement(TrainingMatrix)),
      ),
    );
    const page = within(document.body);

    // 1. Future renewal date must NOT mask evidence-pending status.
    const movingCell = await page.findByRole("button", {
      name: "Michelle Thompson, Moving & Handling: evidence-pending",
    });
    assert.ok(movingCell);

    // 2. External prior-completion blended cell opens practical competence dialog, not external completion.
    const medCell = page.getByRole("button", {
      name: "Michelle Thompson, Medication Safety: evidence-pending, completed elsewhere",
    });
    fireEvent.click(medCell);
    const medDialog = await page.findByRole("dialog");
    assert.match(within(medDialog).getByRole("heading").textContent ?? "", /Record assessed competence/);
    fireEvent.click(within(medDialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => assert.equal(page.queryByRole("dialog"), null));

    // 3. Staff row shows direct "Sign off practical (2)" button and opens the course list + sign-off form.
    const rowButton = page.getByTestId("button-signoff-practical-29");
    assert.match(rowButton.textContent ?? "", /Sign off practical \(2\)/);
    fireEvent.click(rowButton);
    const listDialog = await page.findByRole("dialog");
    assert.match(within(listDialog).getByRole("heading").textContent ?? "", /Practical sign-off — Michelle Thompson/);
    fireEvent.click(within(listDialog).getByTestId("button-open-practical-signoff-11"));

    const compDialog = await page.findByRole("dialog");
    assert.match(within(compDialog).getByRole("heading").textContent ?? "", /Record assessed competence/);
    assert.match(compDialog.textContent ?? "", /Michelle Thompson\s*·\s*Moving & Handling/);
    fireEvent.change(within(compDialog).getByLabelText("Date competence observed"), { target: { value: "2026-11-10" } });
    fireEvent.change(within(compDialog).getByLabelText("Assessment evidence"), { target: { value: "Observed safe moving and handling in practice; signed form filed." } });
    fireEvent.click(within(compDialog).getByRole("button", { name: "Save competence" }));
    await waitFor(() => assert.equal(posts.length, 1));
    assert.equal(posts[0].url, "/api/progress/competency");
    assert.equal(posts[0].body.userId, 29);
    assert.equal(posts[0].body.courseId, 11);

    view.unmount();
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

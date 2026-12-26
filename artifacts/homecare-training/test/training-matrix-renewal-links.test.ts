import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { JSDOM } from "jsdom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

test("renewal links open the matching record after matrix data loads", async (t) => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "http://localhost/training-matrix?userId=17&courseId=42&evidence=competency",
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
  const clients: QueryClient[] = [];
  try {
    const { render, within, waitFor, fireEvent, act, cleanup: cleanupRender } = await import("@testing-library/react");
    cleanup = cleanupRender;
    const { default: TrainingMatrix } = await import("../src/pages/training-matrix");
    const { TooltipProvider } = await import("../src/components/ui/tooltip");

    const users = [
      { id: 17, name: "Alex Practical", email: "alex@example.test", role: "trainee", createdAt: "2025-01-01T00:00:00.000Z" },
      { id: 29, name: "Sam Certificate", email: "sam@example.test", role: "trainee", createdAt: "2025-01-01T00:00:00.000Z" },
    ];
    const courses = [
      {
        id: 42, title: "Safe Transfers", category: "Care", status: "published", audience: "all",
        durationMinutes: 30, deliveryMode: "blended", requiresCompetency: true, createdAt: "2025-01-01T00:00:00.000Z",
      },
      {
        id: 73, title: "Medication Certificate", category: "Care", status: "published", audience: "all",
        durationMinutes: 30, deliveryMode: "external", requiresCompetency: false, createdAt: "2025-01-01T00:00:00.000Z",
      },
    ];
    const progress = [
      {
        id: 101, userId: 17, courseId: 42, status: "completed", progressPercent: 100,
        completedAt: "2025-01-01T00:00:00.000Z", competencyConfirmedAt: "2025-01-02T00:00:00.000Z",
        competencyExpiresAt: "2027-01-02T00:00:00.000Z",
        competencyEvidence: "Observed safe transfer with gait belt; signed assessment filed.",
        updatedAt: "2025-01-02T00:00:00.000Z",
      },
      {
        id: 102, userId: 29, courseId: 73, status: "completed", progressPercent: 100,
        completionSource: "external", completedAt: "2025-01-01T00:00:00.000Z",
        renewalDate: "2027-01-01T00:00:00.000Z", externalEvidence: "Provider certificate",
        updatedAt: "2025-01-02T00:00:00.000Z",
      },
    ];

    const baseData = { users, courses, progress, assignments: [] as { clientId: number; userId: number }[] };
    let responseData = baseData;
    let saveStatus = 204;
    const requestCounts = new Map<string, number>();
    let failNextRequestFor: string | null = null;
    const saveRequests: { url: string; body: Record<string, unknown> }[] = [];
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      if (init?.method === "POST") {
        saveRequests.push({ url, body: JSON.parse(String(init.body)) });
        if (saveStatus >= 400) {
          return Response.json({ error: "Test save rejected." }, { status: saveStatus });
        }
        return new Response(null, { status: 204 });
      }
      requestCounts.set(url, (requestCounts.get(url) ?? 0) + 1);
      if (url === failNextRequestFor) {
        failNextRequestFor = null;
        return Response.json({ error: "Temporary matrix data failure." }, { status: 503 });
      }
      if (url === "/api/users") return Response.json(responseData.users);
      if (url === "/api/courses") return Response.json(responseData.courses);
      if (url === "/api/progress/all") return Response.json(responseData.progress);
      if (url === "/api/clients/assignments/all") return Response.json(responseData.assignments);
      throw new Error(`Unexpected request: ${url}`);
    };

    const openMatrix = async (query: string) => {
      window.history.replaceState({}, "", `/training-matrix?${query}`);
      const client = new QueryClient({
        defaultOptions: {
          queries: { retry: false, refetchOnWindowFocus: false },
          mutations: { retry: false },
        },
      });
      clients.push(client);
      const view = render(
        React.createElement(
          QueryClientProvider,
          { client },
          React.createElement(
            TooltipProvider,
            null,
            React.createElement(TrainingMatrix),
          ),
        ),
      );
      return { view, page: within(document.body), client };
    };

    const practical = await openMatrix("userId=17&courseId=42&evidence=competency");
    const practicalDialog = await practical.page.findByRole("dialog");
    await waitFor(() => assert.ok(practicalDialog.textContent?.trim()));
    assert.match(within(practicalDialog).getByRole("heading").textContent!, /Practical competence recorded/);
    assert.match(practicalDialog.textContent!, /Alex Practical\s*·\s*Safe Transfers/);
    assert.equal(
      (within(practicalDialog).getByLabelText("Date competence observed") as HTMLInputElement).value,
      "2025-01-02",
    );
    assert.equal(
      (within(practicalDialog).getByLabelText("Reassessment date (optional)") as HTMLInputElement).value,
      "2027-01-02",
    );
    assert.equal(
      (within(practicalDialog).getByLabelText("Assessment evidence") as HTMLTextAreaElement).value,
      "Observed safe transfer with gait belt; signed assessment filed.",
    );

    fireEvent.change(within(practicalDialog).getByLabelText("Date competence observed"), { target: { value: "2025-01-03" } });
    fireEvent.change(within(practicalDialog).getByLabelText("Reassessment date (optional)"), { target: { value: "2028-01-03" } });
    fireEvent.change(within(practicalDialog).getByLabelText("Assessment evidence"), { target: { value: "Updated practical assessment evidence." } });
    fireEvent.click(within(practicalDialog).getByRole("button", { name: "Save competence" }));
    await waitFor(() => assert.equal(saveRequests.length, 1));
    assert.equal(saveRequests[0].url, "/api/progress/competency");
    assert.deepEqual(saveRequests[0].body, {
      userId: 17,
      courseId: 42,
      revoke: false,
      confirmedAt: "2025-01-03T00:00:00.000Z",
      expiresAt: "2028-01-03T23:59:59.999Z",
      evidence: "Updated practical assessment evidence.",
    });
    await waitFor(() => assert.equal(practical.page.queryByRole("dialog"), null));
    practical.view.unmount();

    const bulk = await openMatrix("");
    fireEvent.click(await bulk.page.findByRole("button", { name: "Record prior completions for Alex Practical" }));
    const completedCourseReview = await bulk.page.findByTestId("bulk-completed-review");
    assert.match(completedCourseReview.textContent ?? "", /1 selected course is already marked complete/);
    assert.match(completedCourseReview.textContent ?? "", /Safe Transfers/);
    assert.equal((bulk.page.getByTestId("checkbox-bulk-course-42") as HTMLInputElement).checked, true);
    fireEvent.click(bulk.page.getByTestId("button-bulk-cancel"));
    bulk.view.unmount();

    saveStatus = 500;
    const practicalFailure = await openMatrix("userId=17&courseId=42&evidence=competency");
    const practicalFailureDialog = await practicalFailure.page.findByRole("dialog");
    fireEvent.change(within(practicalFailureDialog).getByLabelText("Date competence observed"), { target: { value: "2025-01-04" } });
    fireEvent.change(within(practicalFailureDialog).getByLabelText("Assessment evidence"), { target: { value: "A sufficiently detailed assessment note." } });
    fireEvent.click(within(practicalFailureDialog).getByRole("button", { name: "Save competence" }));
    const practicalError = await within(practicalFailureDialog).findByRole("alert");
    assert.match(practicalError.textContent!, /Test save rejected/);
    assert.ok(practicalFailure.page.queryByRole("dialog"));
    practicalFailure.view.unmount();

    saveStatus = 204;
    const external = await openMatrix("userId=29&courseId=73&evidence=external");
    const externalDialog = await external.page.findByRole("dialog");
    assert.match(within(externalDialog).getByRole("heading").textContent!, /Edit external completion/);
    assert.match(externalDialog.textContent!, /Sam Certificate\s*·\s*Medication Certificate/);
    assert.equal(
      (within(externalDialog).getByLabelText("Date completed elsewhere") as HTMLInputElement).value,
      "2025-01-01",
    );
    assert.equal(
      (within(externalDialog).getByLabelText("Renewal / expiry date (optional)") as HTMLInputElement).value,
      "2027-01-01",
    );
    assert.equal(
      (within(externalDialog).getByLabelText("Evidence or provider") as HTMLTextAreaElement).value,
      "Provider certificate",
    );

    fireEvent.change(within(externalDialog).getByLabelText("Date completed elsewhere"), { target: { value: "2025-02-01" } });
    fireEvent.change(within(externalDialog).getByLabelText("Renewal / expiry date (optional)"), { target: { value: "2028-02-01" } });
    fireEvent.change(within(externalDialog).getByLabelText("Evidence or provider"), { target: { value: "Updated certificate from provider." } });
    fireEvent.click(within(externalDialog).getByRole("button", { name: "Save external completion" }));
    await waitFor(() => assert.equal(saveRequests.length, 3));
    assert.equal(saveRequests[2].url, "/api/progress/external-completion");
    assert.deepEqual(saveRequests[2].body, {
      userId: 29,
      courseId: 73,
      completedOn: "2025-02-01",
      renewOn: "2028-02-01",
      evidence: "Updated certificate from provider.",
    });
    await waitFor(() => assert.equal(external.page.queryByRole("dialog"), null));
    external.view.unmount();

    saveStatus = 500;
    const externalFailure = await openMatrix("userId=29&courseId=73&evidence=external");
    const externalFailureDialog = await externalFailure.page.findByRole("dialog");
    fireEvent.change(within(externalFailureDialog).getByLabelText("Date completed elsewhere"), { target: { value: "2025-03-01" } });
    fireEvent.change(within(externalFailureDialog).getByLabelText("Evidence or provider"), { target: { value: "Another valid certificate note." } });
    fireEvent.click(within(externalFailureDialog).getByRole("button", { name: "Save external completion" }));
    const externalError = await within(externalFailureDialog).findByRole("alert");
    assert.match(externalError.textContent!, /Test save rejected/);
    assert.ok(externalFailure.page.queryByRole("dialog"));
    externalFailure.view.unmount();

    saveStatus = 204;
    const auditMatrix = await openMatrix("");
    const auditAlex = await auditMatrix.page.findByTestId("select-audit-staff-17") as HTMLInputElement;
    const auditSam = await auditMatrix.page.findByTestId("select-audit-staff-29") as HTMLInputElement;
    fireEvent.click(auditAlex);
    fireEvent.click(auditSam);
    const selectedAudit = await auditMatrix.page.findByTestId("download-selected-audit") as HTMLAnchorElement;
    assert.equal(selectedAudit.getAttribute("href"), "/api/bulk-completions/export?userIds=17&userIds=29");
    assert.equal(selectedAudit.getAttribute("download"), "prior-completion-audit.csv");
    assert.match(auditMatrix.page.getByRole("status").textContent ?? "", /2 staff members selected/);
    fireEvent.click(auditMatrix.page.getByRole("button", { name: "Clear selection" }));
    assert.equal(auditMatrix.page.queryByTestId("download-selected-audit"), null);
    auditMatrix.view.unmount();

    const matrixEndpoints = [
      "/api/users",
      "/api/courses",
      "/api/progress/all",
      "/api/clients/assignments/all",
    ];
    // A client-specific course makes assignment recovery observable: an empty
    // assignment response would reject this link rather than reopen its record.
    responseData = {
      ...baseData,
      courses: courses.map(course => course.id === 42 ? { ...course, clientId: 501 } : course),
      assignments: [{ clientId: 501, userId: 17 }],
    };
    for (const failedEndpoint of matrixEndpoints) {
      await t.test(`matrix load failure and retry recovery for ${failedEndpoint}`, async () => {
        const beforeMatrixRetry = new Map(matrixEndpoints.map(url => [url, requestCounts.get(url) ?? 0]));
        failNextRequestFor = failedEndpoint;
        const matrixFailure = await openMatrix("userId=17&courseId=42&evidence=competency");
        try {
          const matrixFailureAlert = await matrixFailure.page.findByRole("alert");
          assert.match(matrixFailureAlert.textContent!, /Training matrix data could not be loaded/);
          assert.match(matrixFailureAlert.textContent!, /No staff, courses, completions, or assignments have been marked as removed/);
          const retryButton = matrixFailure.page.getByRole("button", { name: /Retry/ }) as HTMLButtonElement;
          await waitFor(() => assert.equal(retryButton.disabled, false));
          assert.ok(!matrixFailure.page.queryByText("No staff members yet"));
          assert.ok(!matrixFailure.page.queryByText("No published courses yet"));
          assert.ok(!matrixFailure.page.queryByText(/Renewal link unavailable/));
          assert.ok(!matrixFailure.page.queryByRole("dialog"));
          assert.ok(!matrixFailure.page.queryByRole("table"));

          fireEvent.click(retryButton);
          const recoveredDialog = await matrixFailure.page.findByRole("dialog");
          assert.match(within(recoveredDialog).getByRole("heading").textContent!, /Practical competence recorded/);
          assert.match(recoveredDialog.textContent!, /Alex Practical\s*·\s*Safe Transfers/);
          assert.equal(
            (within(recoveredDialog).getByLabelText("Date competence observed") as HTMLInputElement).value,
            "2025-01-02",
          );
          assert.equal(
            (within(recoveredDialog).getByLabelText("Assessment evidence") as HTMLTextAreaElement).value,
            "Observed safe transfer with gait belt; signed assessment filed.",
          );
          for (const url of matrixEndpoints) {
            assert.equal(requestCounts.get(url), (beforeMatrixRetry.get(url) ?? 0) + 2, `${url} should load initially and refresh on retry`);
          }
          assert.ok(!matrixFailure.page.queryByText(/Training matrix data could not be loaded/));
          assert.ok(!matrixFailure.page.queryByText(/Renewal link unavailable/));
        } finally {
          matrixFailure.view.unmount();
        }
      });
    }

    for (const failedEndpoint of matrixEndpoints) {
      await t.test(`cached matrix refresh failure and retry recovery for ${failedEndpoint}`, async () => {
        const loadedData = responseData;
        const matrix = await openMatrix("");
        try {
          const initialTable = await matrix.page.findByRole("table");
          assert.ok(within(initialTable).getByText("Alex Practical"));
          assert.ok(within(initialTable).getByText("Safe Transfers"));
          assert.ok(!matrix.page.queryByRole("alert"));

          const failedQuery = matrix.client.getQueryCache().find({
            predicate: query => query.queryKey[0] === failedEndpoint,
          });
          assert.ok(failedQuery, "the required data source should already be cached");
          assert.equal(failedQuery.state.status, "success");
          const cachedData = failedQuery.state.data;
          assert.ok(cachedData);
          const beforeRefresh = new Map(matrixEndpoints.map(url => [url, requestCounts.get(url) ?? 0]));

          failNextRequestFor = failedEndpoint;
          await act(async () => {
            await matrix.client.refetchQueries({ queryKey: failedQuery.queryKey, exact: true });
          });

          const refreshAlert = await matrix.page.findByRole("alert");
          assert.match(refreshAlert.textContent!, /Training matrix data could not be loaded/);
          assert.match(refreshAlert.textContent!, /No staff, courses, completions, or assignments have been marked as removed/);
          assert.equal(failedQuery.state.status, "error");
          assert.strictEqual(failedQuery.state.data, cachedData, "the failure must retain previously successful data");
          assert.equal(requestCounts.get(failedEndpoint), (beforeRefresh.get(failedEndpoint) ?? 0) + 1);
          const retryButton = within(refreshAlert).getByRole("button", { name: "Retry" }) as HTMLButtonElement;
          await waitFor(() => assert.equal(retryButton.disabled, false));
          assert.ok(!matrix.page.queryByRole("table"), "cached records must not appear current after a failed refresh");
          assert.ok(!matrix.page.queryByText("No staff members yet"));
          assert.ok(!matrix.page.queryByText("No published courses yet"));
          assert.ok(!matrix.page.queryByText(/Renewal link unavailable/));
          assert.ok(!matrix.page.queryByRole("dialog"));

          responseData = {
            ...loadedData,
            users: loadedData.users.map(user => user.id === 17 ? { ...user, name: "Alex Refreshed" } : user),
          };
          fireEvent.click(retryButton);
          await waitFor(() => {
            const recoveredTable = matrix.page.getByRole("table");
            assert.ok(within(recoveredTable).getByText("Alex Refreshed"));
            assert.ok(within(recoveredTable).getByText("Safe Transfers"));
            assert.ok(!matrix.page.queryByRole("alert"));
          });
          assert.ok(!matrix.page.queryByRole("button", { name: /Retry/ }));
          assert.ok(!matrix.page.queryByText("Alex Practical"));
          assert.equal(failedQuery.state.status, "success");
          for (const url of matrixEndpoints) {
            const expectedRequests = url === failedEndpoint ? 2 : 1;
            assert.equal(
              requestCounts.get(url),
              (beforeRefresh.get(url) ?? 0) + expectedRequests,
              `${url} should refresh on retry, in addition to the deliberately failed request`,
            );
          }
        } finally {
          matrix.view.unmount();
          responseData = loadedData;
          failNextRequestFor = null;
        }
      });
    }

    const expectUnavailable = async (
      query: string,
      data: typeof responseData,
      expectedMessage: RegExp,
    ) => {
      responseData = data;
      const result = await openMatrix(query);
      const alert = await result.page.findByRole("alert");
      assert.match(alert.textContent!, /Renewal link unavailable/);
      assert.match(alert.textContent!, expectedMessage);
      assert.doesNotMatch(alert.textContent!, /Alex Practical|Safe Transfers|Sam Certificate|Medication Certificate|userId|courseId|\b17\b|\b42\b/);
      result.view.unmount();
    };

    await expectUnavailable(
      "userId=17&courseId=42&evidence=competency",
      { ...baseData, users: users.filter(user => user.id !== 17) },
      /staff member.*no longer available/i,
    );
    await expectUnavailable(
      "userId=17&courseId=42&evidence=competency",
      { ...baseData, courses: courses.filter(course => course.id !== 42) },
      /course.*no longer available/i,
    );
    await expectUnavailable(
      "userId=17&courseId=42&evidence=competency",
      { ...baseData, progress: progress.filter(item => item.userId !== 17 || item.courseId !== 42) },
      /completion.*no longer available/i,
    );
    await expectUnavailable(
      "userId=17&courseId=42&evidence=competency",
      {
        ...baseData,
        courses: courses.map(course => course.id === 42 ? { ...course, clientId: 501 } : course),
        assignments: [],
      },
      /no longer assigned to the staff member/i,
    );
    await expectUnavailable(
      "userId=not-a-number&courseId=42&evidence=competency",
      baseData,
      /incomplete or invalid/i,
    );
  } finally {
    cleanup?.();
    for (const client of clients) client.clear();
    globalThis.fetch = originalFetch;
    await new Promise(resolve => setTimeout(resolve, 20));
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
    dom.window.close();
  }
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

test("renewal-link paths expose the Training Matrix only in the admin router", async () => {
  const source = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
  const adminStart = source.indexOf("function AdminRouter");
  const staffStart = source.indexOf("function StaffRouter");
  const appStart = source.indexOf("function AppRouter");
  assert.ok(adminStart >= 0 && staffStart > adminStart && appStart > staffStart, "role-specific routers should remain separate");

  const adminRouter = source.slice(adminStart, staffStart);
  const staffRouter = source.slice(staffStart, appStart);
  const appRouter = source.slice(appStart);
  assert.match(adminRouter, /<Route path="\/training-matrix" component=\{TrainingMatrix\} \/>/);
  assert.doesNotMatch(staffRouter, /<Route path="\/training-matrix"/);
  assert.match(staffRouter, /<Route>\s*<MyTrainingPage userId=\{userId\}/);
  assert.match(appRouter, /if \(sessionUser\.role === "admin"\) \{\s*return <AdminRouter/);
  assert.match(appRouter, /return <StaffRouter/);
});

import assert from "node:assert/strict";
import test from "node:test";
import { submissionErrorMessage } from "../src/lib/submission-error";

test("learner submissions explain how to recover from an expired session", () => {
  assert.match(
    submissionErrorMessage({ status: 401, message: "Authentication required" }, "fallback"),
    /sign-in has expired.*Reload the page.*sign in again/,
  );
});

test("non-auth submission errors retain their server message", () => {
  assert.equal(submissionErrorMessage(new Error("Workbook changed"), "fallback"), "Workbook changed");
  assert.equal(submissionErrorMessage(null, "fallback"), "fallback");
});

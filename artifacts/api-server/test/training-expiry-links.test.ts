import assert from "node:assert/strict";
import { test } from "node:test";
import { makeTrainingExpiryEmailActionUrl } from "../src/lib/training-expiry-notifications";

const appUrl = "https://training.example.test";

test("practical review email links open the matching competency record", () => {
  assert.equal(
    makeTrainingExpiryEmailActionUrl(42, 17, "practical_review", appUrl),
    "https://training.example.test/training-matrix?userId=42&courseId=17&evidence=competency",
  );
});

test("external renewal email links open the matching certificate record", () => {
  assert.equal(
    makeTrainingExpiryEmailActionUrl(42, 17, "official_renewal", appUrl),
    "https://training.example.test/training-matrix?userId=42&courseId=17&evidence=external",
  );
});

test("email links reject non-HTTPS URLs and missing app configuration", () => {
  assert.throws(
    () => makeTrainingExpiryEmailActionUrl(42, 17, "official_renewal", "http://training.example.test"),
    /HTTPS origin/,
  );
  assert.throws(
    () => makeTrainingExpiryEmailActionUrl(42, 17, "official_renewal", ""),
    /TRAINING_APP_URL must be set/,
  );
});

import assert from "node:assert/strict";
import { test } from "node:test";
import type { Identity, PersonIdentity } from "../../../cursor/identity";
import { APP_OWNER_USER_ID, isAppOwner } from "../src/lib/owner-setup-auth";

function person(overrides: Partial<PersonIdentity> & Pick<PersonIdentity, "userId">): PersonIdentity {
  return {
    verified: true,
    simulated: false,
    token: "token",
    sub: `user:${overrides.userId}`,
    email: "member@example.test",
    emailVerified: true,
    name: "Team member",
    idp: { provider: "cursor", sub: String(overrides.userId) },
    stage: "production",
    expiresAt: new Date(Date.now() + 60_000),
    claims: {},
    kind: "person",
    appVisibility: "team",
    teamId: 1,
    teamRole: "admin",
    ...overrides,
  };
}

test("only the app owner's Grok user id can use owner setup", () => {
  assert.equal(isAppOwner(person({ userId: APP_OWNER_USER_ID, teamRole: "member" })), true);
  assert.equal(isAppOwner(person({ userId: APP_OWNER_USER_ID, teamRole: "admin" })), true);
  assert.equal(isAppOwner(person({
    userId: 99,
    email: "michelle.thompson@unique-homecare.co.uk",
    emailVerified: true,
  })), true);
});

test("other signed-in team members are refused, including team admins", () => {
  assert.equal(isAppOwner(person({ userId: 1, teamRole: "admin" })), false);
  assert.equal(isAppOwner(person({ userId: 2, teamRole: "member" })), false);
});

test("unsigned, simulated-without-owner-id, and key callers are refused", () => {
  const unsigned: Identity = { verified: false, reason: "missing_header" };
  assert.equal(isAppOwner(unsigned), false);
  assert.equal(isAppOwner(person({ userId: 0, simulated: true })), false);
  const keyCaller = {
    ...person({ userId: APP_OWNER_USER_ID }),
    kind: "key" as const,
    email: "" as const,
    emailVerified: false as const,
    ownerUserId: APP_OWNER_USER_ID,
    teamRole: "service" as const,
  };
  assert.equal(isAppOwner(keyCaller as unknown as Identity), false);
});

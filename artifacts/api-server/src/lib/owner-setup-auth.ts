import type { Identity } from "../../../../cursor/identity";

/**
 * Cursor user id of the Grok account that owns this app.
 * Taken from the signed-in owner of this run; team role is not enough.
 */
export const APP_OWNER_USER_ID = 586227656;

export function isAppOwner(identity: Identity): boolean {
  return (
    identity.verified &&
    identity.kind === "person" &&
    identity.userId === APP_OWNER_USER_ID
  );
}

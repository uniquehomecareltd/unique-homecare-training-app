import type { Identity } from "../../../../cursor/identity";

/**
 * Cursor user id of the Grok account that owns this app.
 * Taken from the signed-in owner of this run; team role is not enough.
 */
export const APP_OWNER_USER_ID = 586227656;
export const APP_OWNER_EMAIL = "michelle.thompson@unique-homecare.co.uk";

export function isAppOwner(identity: Identity): boolean {
  if (!identity.verified || identity.kind !== "person") {
    return false;
  }
  if (identity.userId === APP_OWNER_USER_ID) {
    return true;
  }
  return identity.emailVerified && identity.email.trim().toLowerCase() === APP_OWNER_EMAIL;
}

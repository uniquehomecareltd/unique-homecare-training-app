import { db, organizationSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export const DEFAULT_MAX_DOCUMENT_VERSIONS = 50;
export const MAX_DOCUMENT_VERSIONS = 2_147_483_647;
const ORGANIZATION_SETTINGS_ID = 1;

export function isValidMaxDocumentVersions(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1 && value <= MAX_DOCUMENT_VERSIONS;
}

export async function getMaxDocumentVersions(): Promise<number> {
  const [settings] = await db
    .select({ maxDocumentVersions: organizationSettingsTable.maxDocumentVersions })
    .from(organizationSettingsTable)
    .where(eq(organizationSettingsTable.id, ORGANIZATION_SETTINGS_ID))
    .limit(1);

  return settings?.maxDocumentVersions ?? DEFAULT_MAX_DOCUMENT_VERSIONS;
}

export async function setMaxDocumentVersions(maxDocumentVersions: number): Promise<number> {
  const [settings] = await db
    .insert(organizationSettingsTable)
    .values({ id: ORGANIZATION_SETTINGS_ID, maxDocumentVersions, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: organizationSettingsTable.id,
      set: { maxDocumentVersions, updatedAt: new Date() },
    })
    .returning({ maxDocumentVersions: organizationSettingsTable.maxDocumentVersions });

  return settings.maxDocumentVersions;
}
import { eq } from "drizzle-orm";
import { db, organizationSettingsTable } from "@workspace/db";

export const DEFAULT_EXPIRY_REMINDER_DAYS = 30;
export const MAX_EXPIRY_REMINDER_DAYS = 365;
const ORGANIZATION_SETTINGS_ID = 1;

export function isValidExpiryReminderDays(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1 && value <= MAX_EXPIRY_REMINDER_DAYS;
}

export async function getExpiryReminderDays(): Promise<number> {
  const [settings] = await db
    .select({ expiryReminderDays: organizationSettingsTable.expiryReminderDays })
    .from(organizationSettingsTable)
    .where(eq(organizationSettingsTable.id, ORGANIZATION_SETTINGS_ID))
    .limit(1);

  return settings?.expiryReminderDays ?? DEFAULT_EXPIRY_REMINDER_DAYS;
}

export async function setExpiryReminderDays(expiryReminderDays: number): Promise<number> {
  const [settings] = await db
    .insert(organizationSettingsTable)
    .values({ id: ORGANIZATION_SETTINGS_ID, expiryReminderDays, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: organizationSettingsTable.id,
      set: { expiryReminderDays, updatedAt: new Date() },
    })
    .returning({ expiryReminderDays: organizationSettingsTable.expiryReminderDays });

  return settings.expiryReminderDays;
}

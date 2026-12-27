import bcrypt from "bcryptjs";
import { randomInt } from "crypto";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq, isNull } from "drizzle-orm";
import { logger } from "./logger";

function generateRandomPin(): string {
  return String(randomInt(100000, 1000000));
}

export async function backfillDefaultPins(): Promise<void> {
  const usersWithoutPin = await db
    .select({ id: usersTable.id, name: usersTable.name })
    .from(usersTable)
    .where(isNull(usersTable.pinHash));

  if (usersWithoutPin.length === 0) {
    logger.info("PIN backfill: all users already have a PIN hash");
    return;
  }

  logger.info({ count: usersWithoutPin.length }, "PIN backfill: assigning per-user random PINs to accounts without one");

  for (const user of usersWithoutPin) {
    const pin = generateRandomPin();
    const pinHash = await bcrypt.hash(pin, 10);
    await db
      .update(usersTable)
      .set({ pinHash, requiresPinChange: true })
      .where(eq(usersTable.id, user.id));
  }

  logger.info({ count: usersWithoutPin.length }, "PIN backfill complete — managers can reset a PIN from the staff profile");
}

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import bcrypt from "bcryptjs";
import { desc, eq, inArray } from "drizzle-orm";
import {
  clientDocumentsTable,
  clientsTable,
  db,
  documentVersionsTable,
  organizationSettingsTable,
  pool,
  usersTable,
} from "@workspace/db";
import app from "../src/app";
import { DEFAULT_MAX_DOCUMENT_VERSIONS } from "../src/lib/document-version-retention";
import {
  DEFAULT_EXPIRY_REMINDER_DAYS,
  MAX_EXPIRY_REMINDER_DAYS,
} from "../src/lib/training-expiry-reminder-settings";

const testRunId = `${process.pid}-${Date.now()}`;
const pin = "602184";
let server: Server;
let baseUrl: string;
let adminCookie: string;
let staffCookie: string;
let clientId: number;
let documentId: number;
const createdUserIds: number[] = [];
let originalSetting: typeof organizationSettingsTable.$inferSelect | undefined;
let settingCaptured = false;

async function login(userId: number): Promise<string> {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-proto": "https",
    },
    body: JSON.stringify({ userId, pin }),
  });
  assert.equal(response.status, 200);
  const setCookie = response.headers.get("set-cookie");
  assert.ok(setCookie, "Expected login to establish a session");
  return setCookie.split(";", 1)[0];
}

async function request(path: string, cookie: string, init: RequestInit = {}) {
  return fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      cookie,
    },
  });
}

describe("document version retention", () => {
  before(async () => {
    const [admin, staff] = await db
      .insert(usersTable)
      .values([
        {
          name: "Retention Admin",
          email: `retention-admin-${testRunId}@example.test`,
          role: "admin",
          pinHash: await bcrypt.hash(pin, 4),
          requiresPinChange: false,
        },
        {
          name: "Retention Staff",
          email: `retention-staff-${testRunId}@example.test`,
          role: "trainee",
          pinHash: await bcrypt.hash(pin, 4),
          requiresPinChange: false,
        },
      ])
      .returning({ id: usersTable.id });
    assert.ok(admin);
    assert.ok(staff);
    createdUserIds.push(admin.id, staff.id);

    const [client] = await db
      .insert(clientsTable)
      .values({ name: `Retention test client ${testRunId}` })
      .returning({ id: clientsTable.id });
    assert.ok(client);
    clientId = client.id;

    const [document] = await db
      .insert(clientDocumentsTable)
      .values({
        clientId,
        documentType: "care_plan",
        label: "Care Plan",
        content: "Original content",
      })
      .returning({ id: clientDocumentsTable.id });
    assert.ok(document);
    documentId = document.id;

    [originalSetting] = await db
      .select()
      .from(organizationSettingsTable)
      .where(eq(organizationSettingsTable.id, 1));
    settingCaptured = true;
    await db.delete(organizationSettingsTable).where(eq(organizationSettingsTable.id, 1));

    server = app.listen(0);
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
    adminCookie = await login(admin.id);
    staffCookie = await login(staff.id);
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
    if (documentId) {
      await db.delete(documentVersionsTable).where(eq(documentVersionsTable.documentId, documentId));
      await db.delete(clientDocumentsTable).where(eq(clientDocumentsTable.id, documentId));
    }
    if (clientId) {
      await db.delete(clientsTable).where(eq(clientsTable.id, clientId));
    }
    if (settingCaptured) {
      await db.delete(organizationSettingsTable).where(eq(organizationSettingsTable.id, 1));
      if (originalSetting) {
        await db.insert(organizationSettingsTable).values(originalSetting);
      }
    }
    if (createdUserIds.length > 0) {
      await db.delete(usersTable).where(inArray(usersTable.id, createdUserIds));
    }
    await pool.end();
  });

  test("returns the default limit to admins and denies staff access", async () => {
    const adminResponse = await request("/api/settings/document-version-retention", adminCookie);
    assert.equal(adminResponse.status, 200);
    assert.deepEqual(await adminResponse.json(), {
      maxDocumentVersions: DEFAULT_MAX_DOCUMENT_VERSIONS,
    });

    const staffResponse = await request("/api/settings/document-version-retention", staffCookie);
    assert.equal(staffResponse.status, 403);

    const anonymousResponse = await fetch(`${baseUrl}/api/settings/document-version-retention`);
    assert.equal(anonymousResponse.status, 401);
  });

  test("only permits admins to change the limit", async () => {
    const response = await request("/api/settings/document-version-retention", staffCookie, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ maxDocumentVersions: 2 }),
    });
    assert.equal(response.status, 403);

    const anonymousResponse = await fetch(`${baseUrl}/api/settings/document-version-retention`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ maxDocumentVersions: 2 }),
    });
    assert.equal(anonymousResponse.status, 401);

    const adminResponse = await request("/api/settings/document-version-retention", adminCookie);
    assert.deepEqual(await adminResponse.json(), {
      maxDocumentVersions: DEFAULT_MAX_DOCUMENT_VERSIONS,
    });
  });

  test("rejects invalid retention limits", async () => {
    for (const maxDocumentVersions of [0, -1, 2.5, "two"]) {
      const response = await request("/api/settings/document-version-retention", adminCookie, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ maxDocumentVersions }),
      });
      assert.equal(response.status, 400, `Expected ${JSON.stringify(maxDocumentVersions)} to be rejected`);
    }
  });

  test("uses the configured limit to trim the oldest document snapshots", async () => {
    const settingResponse = await request("/api/settings/document-version-retention", adminCookie, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ maxDocumentVersions: 2 }),
    });
    assert.equal(settingResponse.status, 200);
    assert.deepEqual(await settingResponse.json(), { maxDocumentVersions: 2 });

    for (const content of ["First revision", "Second revision", "Third revision"]) {
      const response = await request(`/api/clients/${clientId}/documents/${documentId}`, adminCookie, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      });
      assert.equal(response.status, 200);
    }

    const snapshots = await db
      .select({ content: documentVersionsTable.content })
      .from(documentVersionsTable)
      .where(eq(documentVersionsTable.documentId, documentId))
      .orderBy(desc(documentVersionsTable.savedAt), desc(documentVersionsTable.id));
    assert.deepEqual(snapshots.map((snapshot) => snapshot.content), [
      "Second revision",
      "First revision",
    ]);
  });

  test("lets admins configure a validated expiry reminder lead time", async () => {
    const getResponse = await request("/api/settings/expiry-reminder-window", adminCookie);
    assert.equal(getResponse.status, 200);
    assert.deepEqual(await getResponse.json(), {
      expiryReminderDays: DEFAULT_EXPIRY_REMINDER_DAYS,
    });

    const staffResponse = await request("/api/settings/expiry-reminder-window", staffCookie);
    assert.equal(staffResponse.status, 403);

    const anonymousResponse = await fetch(`${baseUrl}/api/settings/expiry-reminder-window`);
    assert.equal(anonymousResponse.status, 401);

    for (const expiryReminderDays of [0, -1, 1.5, MAX_EXPIRY_REMINDER_DAYS + 1, "30"]) {
      const response = await request("/api/settings/expiry-reminder-window", adminCookie, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ expiryReminderDays }),
      });
      assert.equal(response.status, 400, `Expected ${JSON.stringify(expiryReminderDays)} to be rejected`);
    }

    const updateResponse = await request("/api/settings/expiry-reminder-window", adminCookie, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ expiryReminderDays: 60 }),
    });
    assert.equal(updateResponse.status, 200);
    assert.deepEqual(await updateResponse.json(), { expiryReminderDays: 60 });

    const savedResponse = await request("/api/settings/expiry-reminder-window", adminCookie);
    assert.equal(savedResponse.status, 200);
    assert.deepEqual(await savedResponse.json(), { expiryReminderDays: 60 });
  });
});

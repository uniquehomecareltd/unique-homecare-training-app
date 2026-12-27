import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import {
  clientDocumentsTable,
  clientsTable,
  db,
  documentVersionsTable,
  pool,
  usersTable,
} from "@workspace/db";
import app from "../src/app";

const testRunId = `${process.pid}-${Date.now()}`;
const pin = "602184";
const originalSavedAt = new Date("2026-04-12T09:30:00.000Z");
let server: Server;
let baseUrl: string;
let adminId: number;
let clientId: number;
let documentId: number;
let versionId: number;
let adminCookie: string;

async function request(path: string, init: RequestInit = {}) {
  return fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      cookie: adminCookie,
    },
  });
}

describe("document version note editing", () => {
  before(async () => {
    const [admin] = await db
      .insert(usersTable)
      .values({
        name: "Version Note Admin",
        email: `version-note-admin-${testRunId}@example.test`,
        role: "admin",
        pinHash: await bcrypt.hash(pin, 4),
        requiresPinChange: false,
      })
      .returning({ id: usersTable.id });
    assert.ok(admin);
    adminId = admin.id;

    const [client] = await db
      .insert(clientsTable)
      .values({ name: `Version note test ${testRunId}` })
      .returning({ id: clientsTable.id });
    assert.ok(client);
    clientId = client.id;

    const [document] = await db
      .insert(clientDocumentsTable)
      .values({
        clientId,
        documentType: "care_plan",
        label: "Care Plan",
        content: "Current document content",
      })
      .returning({ id: clientDocumentsTable.id });
    assert.ok(document);
    documentId = document.id;

    const [version] = await db
      .insert(documentVersionsTable)
      .values({
        clientId,
        documentId,
        label: "Orignal note",
        content: "Saved snapshot content",
        savedAt: originalSavedAt,
      })
      .returning({ id: documentVersionsTable.id });
    assert.ok(version);
    versionId = version.id;

    server = app.listen(0);
    await once(server, "listening");
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;

    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-proto": "https",
      },
      body: JSON.stringify({ userId: adminId, pin }),
    });
    assert.equal(loginResponse.status, 200);
    const setCookie = loginResponse.headers.get("set-cookie");
    assert.ok(setCookie);
    adminCookie = setCookie.split(";", 1)[0];
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
    if (versionId) {
      await db.delete(documentVersionsTable).where(eq(documentVersionsTable.id, versionId));
    }
    if (documentId) {
      await db.delete(clientDocumentsTable).where(eq(clientDocumentsTable.id, documentId));
    }
    if (clientId) {
      await db.delete(clientsTable).where(eq(clientsTable.id, clientId));
    }
    if (adminId) {
      await db.delete(usersTable).where(eq(usersTable.id, adminId));
    }
    await pool.end();
  });

  test("updates only the note and leaves snapshot content and timestamp unchanged", async () => {
    const response = await request(
      `/api/clients/${clientId}/documents/${documentId}/versions/${versionId}`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ label: "Corrected note" }),
      },
    );

    assert.equal(response.status, 200);
    const responseBody = await response.json();
    assert.equal(responseBody.label, "Corrected note");
    assert.equal(responseBody.content, "Saved snapshot content");
    assert.equal(new Date(responseBody.savedAt).getTime(), originalSavedAt.getTime());

    const [savedVersion] = await db
      .select()
      .from(documentVersionsTable)
      .where(eq(documentVersionsTable.id, versionId));
    assert.ok(savedVersion);
    assert.equal(savedVersion.label, "Corrected note");
    assert.equal(savedVersion.content, "Saved snapshot content");
    assert.equal(savedVersion.savedAt.getTime(), originalSavedAt.getTime());
  });

  test("rejects a whitespace-only note", async () => {
    const response = await request(
      `/api/clients/${clientId}/documents/${documentId}/versions/${versionId}`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ label: "   " }),
      },
    );

    assert.equal(response.status, 400);
  });
});
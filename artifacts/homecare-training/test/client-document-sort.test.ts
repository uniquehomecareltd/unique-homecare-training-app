import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  getNextClientDocumentSortDirection,
  sortClientsByDocumentUpdate,
  type ClientDocumentSortDirection,
} from "../src/lib/client-document-sort";

const clients = [
  { name: "Zara", lastDocumentUpdatedAt: "2026-01-05T09:00:00.000Z" },
  { name: "Amir", lastDocumentUpdatedAt: null },
  { name: "Bella", lastDocumentUpdatedAt: "2025-12-01T09:00:00.000Z" },
  { name: "Alice", lastDocumentUpdatedAt: "2026-01-05T09:00:00.000Z" },
  { name: "Noah", lastDocumentUpdatedAt: null },
];

const names = (items: typeof clients | undefined) => items?.map((client) => client.name);

describe("client document update sorting", () => {
  test("keeps the default alphabetical client order", () => {
    const alphabeticalClients = [...clients].sort((first, second) => first.name.localeCompare(second.name));

    assert.deepEqual(
      names(sortClientsByDocumentUpdate(alphabeticalClients, null)),
      ["Alice", "Amir", "Bella", "Noah", "Zara"],
    );
  });

  test("first date-header activation orders oldest documented clients first and puts no-document clients last", () => {
    const firstActivation = getNextClientDocumentSortDirection(null);

    assert.equal(firstActivation, "asc");
    assert.deepEqual(
      names(sortClientsByDocumentUpdate(clients, firstActivation)),
      ["Bella", "Alice", "Zara", "Amir", "Noah"],
    );
  });

  test("second date-header activation orders no-document clients first, then newest documented clients", () => {
    const firstActivation: ClientDocumentSortDirection = getNextClientDocumentSortDirection(null);
    const secondActivation = getNextClientDocumentSortDirection(firstActivation);

    assert.equal(secondActivation, "desc");
    assert.deepEqual(
      names(sortClientsByDocumentUpdate(clients, secondActivation)),
      ["Amir", "Noah", "Alice", "Zara", "Bella"],
    );
  });

  test("uses client name as the stable tie-breaker for equal document dates", () => {
    const equalDateClients = [
      { name: "Zara", lastDocumentUpdatedAt: "2026-01-05T09:00:00.000Z" },
      { name: "Alice", lastDocumentUpdatedAt: "2026-01-05T09:00:00.000Z" },
    ];

    assert.deepEqual(
      names(sortClientsByDocumentUpdate(equalDateClients, "asc")),
      ["Alice", "Zara"],
    );
    assert.deepEqual(
      names(sortClientsByDocumentUpdate(equalDateClients, "desc")),
      ["Alice", "Zara"],
    );
  });
});
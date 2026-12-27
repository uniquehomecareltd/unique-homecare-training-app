import { readFile } from "node:fs/promises";

const workspaceRoot = new URL("../../", import.meta.url);

async function readWorkspaceFile(relativePath: string): Promise<string> {
  return readFile(new URL(relativePath, workspaceRoot), "utf8");
}

function assertIncludes(source: string, expected: string, file: string): void {
  if (!source.includes(expected)) {
    throw new Error(`${file} must include ${JSON.stringify(expected)}.`);
  }
}

function assertMatches(source: string, expected: RegExp, file: string): void {
  if (!expected.test(source)) {
    throw new Error(`${file} does not satisfy ${expected}.`);
  }
}

async function main(): Promise<void> {
  const [route, senderHelper, bell, notificationsPage] = await Promise.all([
    readWorkspaceFile("artifacts/api-server/src/routes/notifications.ts"),
    readWorkspaceFile("artifacts/homecare-training/src/lib/notifications.ts"),
    readWorkspaceFile("artifacts/homecare-training/src/components/notifications-bell.tsx"),
    readWorkspaceFile("artifacts/homecare-training/src/pages/notifications.tsx"),
  ]);

  assertIncludes(route, "const senderId = req.session.userId!", "notifications route");
  assertIncludes(route, ".select({ name: usersTable.name })", "notifications route");
  assertMatches(
    route,
    /metadata:\s*\{\s*senderId,\s*senderName:\s*sender\.name,\s*\}/,
    "notifications route",
  );
  assertIncludes(senderHelper, 'notification.type !== "announcement"', "notification sender helper");
  assertIncludes(senderHelper, "notification.metadata.senderName", "notification sender helper");

  for (const [file, source] of [
    ["notifications bell", bell],
    ["notifications page", notificationsPage],
  ]) {
    assertIncludes(source, 'import { getAnnouncementSenderName }', file);
    assertIncludes(source, "getAnnouncementSenderName(n) &&", file);
    assertIncludes(source, "From: {getAnnouncementSenderName(n)}", file);
  }

  console.log("Announcement sender metadata and display checks passed.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

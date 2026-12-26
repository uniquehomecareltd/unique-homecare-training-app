import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pool } from "@workspace/db";

import {
  canAccessObject,
  getObjectAclPolicy,
  ObjectAclPolicy,
  ObjectPermission,
  setObjectAclPolicy,
  type StorageObject,
  type StorageObjectMetadata,
} from "./objectAcl";

export type { StorageObject, StorageObjectMetadata };

const pendingUploads = new Map<string, { objectPath: string; expiresAt: number }>();

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

export function getUploadDir(): string {
  return process.env.UPLOAD_DIR?.trim() || path.resolve(process.cwd(), "uploads");
}

function diskPathFor(objectPath: string): string {
  const relative = objectPath.replace(/^\/+/, "");
  const resolved = path.resolve(getUploadDir(), relative);
  const root = path.resolve(getUploadDir());
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new ObjectNotFoundError();
  }
  return resolved;
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function restoreUploadedObjects(): Promise<void> {
  await mkdir(getUploadDir(), { recursive: true });
  const result = await pool.query<{ object_path: string; data: Buffer }>(
    "select object_path, data from uploaded_objects",
  );
  for (const row of result.rows) {
    const dest = diskPathFor(row.object_path);
    await mkdir(path.dirname(dest), { recursive: true });
    if (!(await fileExists(dest))) {
      await writeFile(dest, row.data);
    }
  }
}

export async function persistUploadedObject(options: {
  objectPath: string;
  data: Buffer;
  contentType?: string;
}): Promise<void> {
  const dest = diskPathFor(options.objectPath);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, options.data);
  await pool.query(
    `insert into uploaded_objects (object_path, content_type, size_bytes, data, updated_at)
     values ($1, $2, $3, $4, now())
     on conflict (object_path) do update set
       content_type = excluded.content_type,
       size_bytes = excluded.size_bytes,
       data = excluded.data,
       updated_at = now()`,
    [options.objectPath, options.contentType ?? "application/octet-stream", options.data.length, options.data],
  );
}

export function consumePendingUpload(token: string): string | null {
  const pending = pendingUploads.get(token);
  if (!pending) return null;
  pendingUploads.delete(token);
  if (pending.expiresAt < Date.now()) return null;
  return pending.objectPath;
}

export function peekPendingUpload(token: string): string | null {
  const pending = pendingUploads.get(token);
  if (!pending || pending.expiresAt < Date.now()) return null;
  return pending.objectPath;
}

class LocalStorageObject implements StorageObject {
  readonly bucketName = "local";
  readonly name: string;

  constructor(readonly objectPath: string) {
    this.name = objectPath;
  }

  async exists(): Promise<boolean> {
    if (await fileExists(diskPathFor(this.objectPath))) return true;
    const result = await pool.query("select 1 from uploaded_objects where object_path = $1", [this.objectPath]);
    return (result.rowCount ?? 0) > 0;
  }

  async getMetadata(): Promise<StorageObjectMetadata> {
    const result = await pool.query<{
      content_type: string | null;
      size_bytes: number | null;
      acl_policy: Record<string, string> | null;
    }>(
      "select content_type, size_bytes, acl_policy from uploaded_objects where object_path = $1",
      [this.objectPath],
    );
    const row = result.rows[0];
    let size = row?.size_bytes ?? undefined;
    if (size === undefined && (await fileExists(diskPathFor(this.objectPath)))) {
      const data = await readFile(diskPathFor(this.objectPath));
      size = data.length;
    }
    const metadata: Record<string, string> = {};
    if (row?.acl_policy) {
      metadata["custom:aclPolicy"] = JSON.stringify(row.acl_policy);
    }
    return {
      contentType: row?.content_type ?? undefined,
      size,
      metadata,
    };
  }

  async setMetadata(metadata: Record<string, string>): Promise<void> {
    const acl = metadata["custom:aclPolicy"];
    await pool.query(
      `update uploaded_objects
       set acl_policy = $2::jsonb, updated_at = now()
       where object_path = $1`,
      [this.objectPath, acl ?? null],
    );
  }

  createReadStream(): Readable {
    return createReadStream(diskPathFor(this.objectPath));
  }
}

export class ObjectStorageService {
  getPublicObjectSearchPaths(): Array<string> {
    return [getUploadDir()];
  }

  getPrivateObjectDir(): string {
    return getUploadDir();
  }

  async searchPublicObject(filePath: string): Promise<StorageObject | null> {
    const objectPath = filePath.startsWith("/objects/") ? filePath : `/objects/${filePath.replace(/^\/+/, "")}`;
    const file = new LocalStorageObject(objectPath);
    return (await file.exists()) ? file : null;
  }

  async downloadObject(
    file: StorageObject,
    cacheTtlSec: number = 3600,
  ): Promise<Response> {
    if (!(await file.exists())) {
      throw new ObjectNotFoundError();
    }
    const local = file as LocalStorageObject;
    const disk = diskPathFor(local.objectPath ?? file.name);
    if (!(await fileExists(disk))) {
      const stored = await pool.query<{ data: Buffer }>(
        "select data from uploaded_objects where object_path = $1",
        [local.objectPath ?? file.name],
      );
      if (!stored.rows[0]) throw new ObjectNotFoundError();
      await mkdir(path.dirname(disk), { recursive: true });
      await writeFile(disk, stored.rows[0].data);
    }

    const metadata = await file.getMetadata();
    const aclPolicy = await getObjectAclPolicy(file);
    const isPublic = aclPolicy?.visibility === "public";

    const nodeStream = file.createReadStream();
    const webStream = Readable.toWeb(nodeStream) as ReadableStream;

    const headers: Record<string, string> = {
      "Content-Type": metadata.contentType || "application/octet-stream",
      "Cache-Control": `${isPublic ? "public" : "private"}, max-age=${cacheTtlSec}`,
    };
    if (metadata.size !== undefined) {
      headers["Content-Length"] = String(metadata.size);
    }

    return new Response(webStream, { headers });
  }

  async getObjectEntityUploadURL(): Promise<string> {
    const objectId = randomUUID();
    const objectPath = `/objects/uploads/${objectId}`;
    const token = randomUUID();
    pendingUploads.set(token, { objectPath, expiresAt: Date.now() + 15 * 60 * 1000 });
    return `/api/storage/uploads/${token}`;
  }

  async getObjectEntityFile(objectPath: string): Promise<StorageObject> {
    if (!objectPath.startsWith("/objects/")) {
      throw new ObjectNotFoundError();
    }
    const file = new LocalStorageObject(objectPath);
    if (!(await file.exists())) {
      throw new ObjectNotFoundError();
    }
    return file;
  }

  normalizeObjectEntityPath(rawPath: string): string {
    if (rawPath.startsWith("/objects/")) {
      return rawPath;
    }
    const uploadPrefix = "/api/storage/uploads/";
    if (rawPath.startsWith(uploadPrefix)) {
      const token = rawPath.slice(uploadPrefix.length).split("?")[0];
      return peekPendingUpload(token) ?? rawPath;
    }
    if (!rawPath.startsWith("https://storage.googleapis.com/")) {
      return rawPath;
    }
    return rawPath;
  }

  async trySetObjectEntityAclPolicy(
    rawPath: string,
    aclPolicy: ObjectAclPolicy,
  ): Promise<string> {
    const normalizedPath = this.normalizeObjectEntityPath(rawPath);
    if (!normalizedPath.startsWith("/")) {
      return normalizedPath;
    }

    const objectFile = await this.getObjectEntityFile(normalizedPath);
    await setObjectAclPolicy(objectFile, aclPolicy);
    return normalizedPath;
  }

  async canAccessObjectEntity({
    userId,
    objectFile,
    requestedPermission,
  }: {
    userId?: string;
    objectFile: StorageObject;
    requestedPermission?: ObjectPermission;
  }): Promise<boolean> {
    return canAccessObject({
      userId,
      objectFile,
      requestedPermission: requestedPermission ?? ObjectPermission.READ,
    });
  }
}

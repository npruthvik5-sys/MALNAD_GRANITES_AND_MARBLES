import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { Storage, File } from "@google-cloud/storage";
import { Readable } from "stream";
import { randomUUID } from "crypto";
import {
  ObjectAclPolicy,
  ObjectPermission,
  canAccessObject,
  getObjectAclPolicy,
  setObjectAclPolicy,
} from "./objectAcl";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

const SUPABASE_URL = process.env.SUPABASE_URL || "";
const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  "";
export const supabaseClient: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_SERVICE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    : null;

export type StorageFileRef =
  | File
  | {
      bucketName: string;
      objectName: string;
    };

function isGcsFile(file: StorageFileRef): file is File {
  return "createReadStream" in file && typeof file.createReadStream === "function";
}

export const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

export class ObjectStorageService {
  constructor() {}

  getPublicObjectSearchPaths(): Array<string> {
    const pathsStr = process.env.PUBLIC_OBJECT_SEARCH_PATHS || "";
    const paths = Array.from(
      new Set(
        pathsStr
          .split(",")
          .map((path) => path.trim())
          .filter((path) => path.length > 0)
      )
    );
    if (paths.length === 0) {
      throw new Error(
        "PUBLIC_OBJECT_SEARCH_PATHS not set. Create a bucket in 'Object Storage' " +
          "tool and set PUBLIC_OBJECT_SEARCH_PATHS env var (comma-separated paths)."
      );
    }
    return paths;
  }

  getPrivateObjectDir(): string {
    const dir =
      process.env.PRIVATE_OBJECT_DIR ||
      process.env.SUPABASE_PRIVATE_BUCKET ||
      "";
    if (!dir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }
    return dir;
  }

  async searchPublicObject(filePath: string): Promise<StorageFileRef | null> {
    for (const searchPath of this.getPublicObjectSearchPaths()) {
      const fullPath = `${searchPath}/${filePath}`;
      const { bucketName, objectName } = parseObjectPath(fullPath);

      if (this.isSupabaseStorageEnabled()) {
        const { error, data } = await supabaseClient!
          .storage.from(bucketName)
          .download(objectName);

        if (!error && data) {
          return { bucketName, objectName };
        }
      } else {
        const bucket = objectStorageClient.bucket(bucketName);
        const file = bucket.file(objectName);
        const [exists] = await file.exists();
        if (exists) {
          return file;
        }
      }
    }

    return null;
  }

  isSupabaseStorageEnabled(): boolean {
    return supabaseClient !== null;
  }

  async downloadObject(file: StorageFileRef, cacheTtlSec: number = 3600): Promise<Response> {
    if (isGcsFile(file)) {
      const gcsFile = file;
      const [metadata] = await gcsFile.getMetadata();
      const aclPolicy = await getObjectAclPolicy(gcsFile);
      const isPublic = aclPolicy?.visibility === "public";

      const nodeStream = gcsFile.createReadStream();
      const webStream = Readable.toWeb(nodeStream) as ReadableStream;

      const headers: Record<string, string> = {
        "Content-Type": (metadata.contentType as string) || "application/octet-stream",
        "Cache-Control": `${isPublic ? "public" : "private"}, max-age=${cacheTtlSec}`,
      };
      if (metadata.size) {
        headers["Content-Length"] = String(metadata.size);
      }

      return new Response(webStream, { headers });
    }

    if (!supabaseClient) {
      throw new Error("Supabase storage is not configured.");
    }

    const storage = supabaseClient.storage.from(file.bucketName);
    const downloadResult = await storage.download(file.objectName);
    if (downloadResult.error || !downloadResult.data) {
      throw new ObjectNotFoundError();
    }

    const contentType = downloadResult.data.type || "application/octet-stream";
    const size = downloadResult.data.size;
    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Cache-Control": `public, max-age=${cacheTtlSec}`,
    };
    if (typeof size === "number") {
      headers["Content-Length"] = String(size);
    }

    return new Response(downloadResult.data, { headers });
  }

  async getObjectEntityUploadURL(): Promise<string> {
    const objectId = randomUUID();
    const objectPath = `/objects/uploads/${objectId}`;
    if (this.isSupabaseStorageEnabled()) {
      return objectPath;
    }

    const privateObjectDir = this.getPrivateObjectDir();
    if (!privateObjectDir) {
      throw new Error(
        "PRIVATE_OBJECT_DIR not set. Create a bucket in 'Object Storage' " +
          "tool and set PRIVATE_OBJECT_DIR env var."
      );
    }

    const fullPath = `${privateObjectDir}/uploads/${objectId}`;
    const { bucketName, objectName } = parseObjectPath(fullPath);

    return signObjectURL({
      bucketName,
      objectName,
      method: "PUT",
      ttlSec: 900,
    });
  }

  async uploadObject(objectPath: string, body: Buffer | Uint8Array, contentType?: string): Promise<void> {
    const fullPath = this.getPrivateObjectEntityPath(objectPath);
    const { bucketName, objectName } = parseObjectPath(fullPath);

    if (this.isSupabaseStorageEnabled()) {
      const { error } = await supabaseClient!
        .storage.from(bucketName)
        .upload(objectName, body, {
          contentType,
          upsert: false,
        });
      if (error) {
        throw new Error(`Failed to upload object to Supabase: ${error.message}`);
      }
      return;
    }

    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);
    await file.save(body, { contentType });
  }

  async getObjectEntityFile(objectPath: string): Promise<StorageFileRef> {
    if (!objectPath.startsWith("/objects/")) {
      throw new ObjectNotFoundError();
    }

    const fullPath = this.getPrivateObjectEntityPath(objectPath);
    const { bucketName, objectName } = parseObjectPath(fullPath);

    if (this.isSupabaseStorageEnabled()) {
      const storage = supabaseClient!.storage.from(bucketName);
      const existsResult = await storage.exists(objectName);
      if (existsResult.error || !existsResult.data) {
        throw new ObjectNotFoundError();
      }
      return { bucketName, objectName };
    }

    const bucket = objectStorageClient.bucket(bucketName);
    const objectFile = bucket.file(objectName);
    const [exists] = await objectFile.exists();
    if (!exists) {
      throw new ObjectNotFoundError();
    }
    return objectFile;
  }

  private getPrivateObjectEntityPath(objectPath: string): string {
    if (!objectPath.startsWith("/objects/")) {
      throw new ObjectNotFoundError();
    }

    const entityId = objectPath.slice("/objects/".length);
    let entityDir = this.getPrivateObjectDir();
    if (!entityDir.endsWith("/")) {
      entityDir = `${entityDir}/`;
    }
    return `${entityDir}${entityId}`;
  }

  normalizeObjectEntityPath(rawPath: string): string {
    if (rawPath.startsWith("/objects/")) {
      return rawPath;
    }

    if (!rawPath.startsWith("https://storage.googleapis.com/")) {
      return rawPath;
    }

    const url = new URL(rawPath);
    const rawObjectPath = url.pathname;

    let objectEntityDir = this.getPrivateObjectDir();
    if (!objectEntityDir.endsWith("/")) {
      objectEntityDir = `${objectEntityDir}/`;
    }

    if (!rawObjectPath.startsWith(objectEntityDir)) {
      return rawObjectPath;
    }

    const entityId = rawObjectPath.slice(objectEntityDir.length);
    return `/objects/${entityId}`;
  }

  async trySetObjectEntityAclPolicy(
    rawPath: string,
    aclPolicy: ObjectAclPolicy
  ): Promise<string> {
    const normalizedPath = this.normalizeObjectEntityPath(rawPath);
    if (!normalizedPath.startsWith("/")) {
      return normalizedPath;
    }

    const objectFile = await this.getObjectEntityFile(normalizedPath);
    if (!isGcsFile(objectFile)) {
      // ACL metadata on Supabase storage is not handled in this implementation.
      return normalizedPath;
    }

    await setObjectAclPolicy(objectFile, aclPolicy);
    return normalizedPath;
  }

  async canAccessObjectEntity({
    userId,
    objectFile,
    requestedPermission,
  }: {
    userId?: string;
    objectFile: StorageFileRef;
    requestedPermission?: ObjectPermission;
  }): Promise<boolean> {
    if (!isGcsFile(objectFile)) {
      return false;
    }

    return canAccessObject({
      userId,
      objectFile,
      requestedPermission: requestedPermission ?? ObjectPermission.READ,
    });
  }
}

function parseObjectPath(path: string): {
  bucketName: string;
  objectName: string;
} {
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  const pathParts = path.split("/");
  if (pathParts.length < 3) {
    throw new Error("Invalid path: must contain at least a bucket name");
  }

  const bucketName = pathParts[1];
  const objectName = pathParts.slice(2).join("/");

  return {
    bucketName,
    objectName,
  };
}

async function signObjectURL({
  bucketName,
  objectName,
  method,
  ttlSec,
}: {
  bucketName: string;
  objectName: string;
  method: "GET" | "PUT" | "DELETE" | "HEAD";
  ttlSec: number;
}): Promise<string> {
  const request = {
    bucket_name: bucketName,
    object_name: objectName,
    method,
    expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
  };
  const response = await fetch(
    `${REPLIT_SIDECAR_ENDPOINT}/object-storage/signed-object-url`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(30_000),
    }
  );
  if (!response.ok) {
    throw new Error(
      `Failed to sign object URL, errorcode: ${response.status}, ` +
        `make sure you're running on Replit`
    );
  }

  const body = await response.json() as { signed_url: string };
  const signedURL = body.signed_url;
  return signedURL;
}

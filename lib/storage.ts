import { createReadStream } from "node:fs";
import { mkdir, readdir, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";

export const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

export type StoredObject = { key: string; size: number; modifiedAt: Date };

export type OpenedObject =
  | { status: "ok"; body: ReadableStream | null; size: number; contentRange?: string }
  | { status: "bad-range" }
  | { status: "not-found" };

type S3Storage = { client: S3Client; bucket: string };

let s3Storage: S3Storage | undefined;

/** S3 is used when S3_ENDPOINT is set. Otherwise files stay in UPLOAD_DIR. */
function getS3(): S3Storage | undefined {
  const endpoint = process.env.S3_ENDPOINT?.trim();
  if (!endpoint) return undefined;
  if (s3Storage) return s3Storage;

  const bucket = process.env.S3_BUCKET?.trim();
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim();
  if (!bucket || !accessKeyId || !secretAccessKey) {
    throw new Error("S3_ENDPOINT is set, but S3_BUCKET, S3_ACCESS_KEY_ID, or S3_SECRET_ACCESS_KEY is missing.");
  }

  s3Storage = {
    bucket,
    client: new S3Client({
      endpoint,
      region: process.env.S3_REGION?.trim() || "garage",
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true,
      maxAttempts: 2,
      // Without the throw option the SDK only logs a warning when a request times out.
      requestHandler: { connectionTimeout: 3000, requestTimeout: 30_000, throwOnRequestTimeout: true },
      // The newer default checksums are not supported by every S3-compatible server.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    }),
  };
  return s3Storage;
}

function localPath(key: string): string {
  const filePath = path.resolve(UPLOAD_DIR, ...key.split("/"));
  if (!filePath.startsWith(`${path.resolve(UPLOAD_DIR)}${path.sep}`)) throw new Error("Invalid upload key.");
  return filePath;
}

function isMissing(error: unknown): boolean {
  if (error instanceof S3ServiceException) return error.$metadata.httpStatusCode === 404;
  const code = (error as NodeJS.ErrnoException).code;
  return code === "ENOENT" || code === "ENOTDIR";
}

export async function putObject(key: string, data: Buffer, contentType: string): Promise<void> {
  const s3 = getS3();
  if (s3) {
    await s3.client.send(
      new PutObjectCommand({ Bucket: s3.bucket, Key: key, Body: data, ContentType: contentType, ContentLength: data.byteLength }),
    );
    return;
  }
  const filePath = localPath(key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, data);
}

/** Resolves a single-range header. Returns undefined when it should be ignored. */
function parseRange(header: string | null, size: number): { start: number; end: number } | "invalid" | undefined {
  const match = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || (!match[1] && !match[2])) return undefined;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (match[1] && match[2] && Number(match[2]) < Number(match[1])) return undefined;
  return start >= size || start > end ? "invalid" : { start, end };
}

async function openS3(s3: S3Storage, key: string, range: string | null, headOnly: boolean): Promise<OpenedObject> {
  const target = { Bucket: s3.bucket, Key: key };
  try {
    // Fail fast, so a stuck S3 server does not hold up files that have a local copy.
    const head = await s3.client.send(new HeadObjectCommand(target), { requestTimeout: 5000 });
    const total = head.ContentLength ?? 0;
    const parsed = parseRange(range, total);
    if (parsed === "invalid") return { status: "bad-range" };

    const size = parsed ? parsed.end - parsed.start + 1 : total;
    const contentRange = parsed ? `bytes ${parsed.start}-${parsed.end}/${total}` : undefined;
    if (headOnly) return { status: "ok", body: null, size, contentRange };

    const object = await s3.client.send(
      new GetObjectCommand({ ...target, Range: parsed ? `bytes=${parsed.start}-${parsed.end}` : undefined }),
    );
    return { status: "ok", body: object.Body?.transformToWebStream() ?? null, size, contentRange };
  } catch (error) {
    if (isMissing(error)) return { status: "not-found" };
    throw error;
  }
}

async function openLocal(key: string, range: string | null, headOnly: boolean): Promise<OpenedObject> {
  const filePath = localPath(key);
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return { status: "not-found" };
    const parsed = parseRange(range, info.size);
    if (parsed === "invalid") return { status: "bad-range" };

    return {
      status: "ok",
      size: parsed ? parsed.end - parsed.start + 1 : info.size,
      contentRange: parsed ? `bytes ${parsed.start}-${parsed.end}/${info.size}` : undefined,
      body: headOnly ? null : (Readable.toWeb(createReadStream(filePath, parsed)) as ReadableStream),
    };
  } catch (error) {
    if (isMissing(error)) return { status: "not-found" };
    throw error;
  }
}

export async function openObject(
  key: string,
  { range = null, headOnly = false }: { range?: string | null; headOnly?: boolean } = {},
): Promise<OpenedObject> {
  const s3 = getS3();
  if (!s3) return openLocal(key, range, headOnly);

  // The local folder still serves files that have not been migrated yet, and
  // any file it has a copy of while S3 is down.
  try {
    const object = await openS3(s3, key, range, headOnly);
    if (object.status !== "not-found") return object;
  } catch (error) {
    const local = await openLocal(key, range, headOnly);
    if (local.status === "not-found") throw error;
    return local;
  }
  return openLocal(key, range, headOnly);
}

export async function deleteObject(key: string): Promise<void> {
  const s3 = getS3();
  if (s3) await s3.client.send(new DeleteObjectCommand({ Bucket: s3.bucket, Key: key }));
  // Remove any local copy too, or the fallback in openObject would keep serving it.
  try {
    await unlink(localPath(key));
  } catch (error) {
    if (!isMissing(error)) throw error;
  }
}

async function listLocal(folder = ""): Promise<StoredObject[]> {
  const entries = await readdir(path.join(UPLOAD_DIR, folder), { withFileTypes: true }).catch((error: unknown) => {
    if (isMissing(error)) return [];
    throw error;
  });

  const nested = await Promise.all(
    entries
      .filter((entry) => !entry.name.startsWith("."))
      .map(async (entry): Promise<StoredObject[]> => {
        const key = folder ? `${folder}/${entry.name}` : entry.name;
        if (entry.isDirectory()) return listLocal(key);
        if (!entry.isFile()) return [];
        const info = await stat(localPath(key));
        return [{ key, size: info.size, modifiedAt: info.mtime }];
      }),
  );
  return nested.flat();
}

async function listS3({ client, bucket }: S3Storage): Promise<StoredObject[]> {
  const objects: StoredObject[] = [];
  let token: string | undefined;
  do {
    const page = await client.send(new ListObjectsV2Command({ Bucket: bucket, ContinuationToken: token }));
    for (const item of page.Contents ?? []) {
      if (item.Key && !item.Key.endsWith("/")) {
        objects.push({ key: item.Key, size: item.Size ?? 0, modifiedAt: item.LastModified ?? new Date(0) });
      }
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
  return objects;
}

export async function listObjects(): Promise<StoredObject[]> {
  const s3 = getS3();
  const [local, remote] = await Promise.all([listLocal(), s3 ? listS3(s3) : []]);
  // An S3 object replaces its not-yet-removed local copy.
  return [...new Map([...local, ...remote].map((object) => [object.key, object])).values()];
}

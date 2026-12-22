// Copies public/uploads into the S3 bucket. Safe to run again: files that are
// already there with the same size are skipped, and local files are never deleted.
//
// Usage: node scripts/migrate-uploads-to-s3.mjs [--dry-run]

import { readdir, readFile, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The standalone Docker image only contains the CommonJS build of the SDK.
const { HeadObjectCommand, PutObjectCommand, S3Client } = createRequire(import.meta.url)("@aws-sdk/client-s3");

const UPLOAD_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "uploads");
const dryRun = process.argv.includes("--dry-run");

const CONTENT_TYPES = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif",
  ".mp4": "video/mp4", ".webm": "video/webm", ".ogv": "video/ogg", ".ogg": "video/ogg", ".mov": "video/quicktime",
  ".pdf": "application/pdf", ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    console.error(`${name} is not set.`);
    process.exit(1);
  }
  return value;
}

const Bucket = required("S3_BUCKET");
const client = new S3Client({
  endpoint: required("S3_ENDPOINT"),
  region: process.env.S3_REGION?.trim() || "garage",
  credentials: { accessKeyId: required("S3_ACCESS_KEY_ID"), secretAccessKey: required("S3_SECRET_ACCESS_KEY") },
  forcePathStyle: true,
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});

async function remoteSize(Key) {
  try {
    return (await client.send(new HeadObjectCommand({ Bucket, Key }))).ContentLength;
  } catch (error) {
    if (error.$metadata?.httpStatusCode === 404) return undefined;
    throw error;
  }
}

const entries = await readdir(UPLOAD_DIR, { recursive: true, withFileTypes: true });
const counts = { copied: 0, skipped: 0, failed: 0 };

for (const entry of entries) {
  if (!entry.isFile()) continue;
  const filePath = path.join(entry.parentPath, entry.name);
  const Key = path.relative(UPLOAD_DIR, filePath).split(path.sep).join("/");
  if (Key.split("/").some((part) => part.startsWith("."))) continue;
  try {
    const { size } = await stat(filePath);
    if ((await remoteSize(Key)) === size) {
      counts.skipped++;
      continue;
    }
    if (!dryRun) {
      const ContentType = CONTENT_TYPES[path.extname(Key).toLowerCase()] ?? "application/octet-stream";
      await client.send(new PutObjectCommand({ Bucket, Key, Body: await readFile(filePath), ContentLength: size, ContentType }));
      if ((await remoteSize(Key)) !== size) throw new Error("size does not match after upload");
    }
    counts.copied++;
    console.log(`${dryRun ? "would copy" : "copied"} ${Key}`);
  } catch (error) {
    counts.failed++;
    console.error(`FAILED ${Key}: ${error.message}`);
  }
}

console.log(`${dryRun ? "To copy" : "Copied"}: ${counts.copied}, already there: ${counts.skipped}, failed: ${counts.failed}`);
process.exit(counts.failed ? 1 : 0);

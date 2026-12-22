import { lstat, readdir, unlink } from "node:fs/promises";
import path from "node:path";

export const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

export type UploadedFile = {
  url: string;
  name: string;
  folder: string;
  size: number;
  modifiedAt: string;
};

function resolveUploadedFile(url: string) {
  try {
    const pathname = new URL(url, "http://local-upload-host").pathname;
    if (!pathname.startsWith("/uploads/")) return null;

    const segments = pathname
      .slice("/uploads/".length)
      .split("/")
      .map((segment) => decodeURIComponent(segment));
    if (
      segments.length === 0 ||
      segments.some((segment) => !segment || segment === "." || segment === ".." || segment.includes("/") || segment.includes("\\") || segment.includes("\0"))
    ) {
      return null;
    }

    const root = path.resolve(UPLOAD_DIR);
    const candidate = path.resolve(root, ...segments);
    return candidate.startsWith(`${root}${path.sep}`) ? candidate : null;
  } catch {
    return null;
  }
}

export async function deleteUploadedFile(url: string | undefined | null): Promise<void> {
  if (!url) return;
  const filePath = resolveUploadedFile(url);
  if (!filePath) return;

  try {
    await unlink(filePath);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") {
      console.error("[uploads] Failed to delete file:", url, error);
    }
  }
}

export async function deleteUploadedFiles(urls: Array<string | undefined | null>): Promise<void> {
  await Promise.all(urls.map((url) => deleteUploadedFile(url)));
}

type CollectedUpload = {
  file: UploadedFile;
  mtimeMs: number;
};

async function collectUploadedFiles(
  dir: string,
  folderSegments: string[],
  collected: CollectedUpload[],
): Promise<void> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") return;
    throw error;
  }

  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.isSymbolicLink()) continue;

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await collectUploadedFiles(fullPath, [...folderSegments, entry.name], collected);
      continue;
    }

    if (!entry.isFile()) continue;

    try {
      const stats = await lstat(fullPath);
      if (stats.isSymbolicLink() || !stats.isFile()) continue;

      const relativeSegments = [...folderSegments, entry.name];
      collected.push({
        file: {
          url: `/uploads/${relativeSegments.map((segment) => encodeURIComponent(segment)).join("/")}`,
          name: entry.name,
          folder: folderSegments.join("/"),
          size: stats.size,
          modifiedAt: stats.mtime.toISOString(),
        },
        mtimeMs: stats.mtimeMs,
      });
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== "ENOENT") throw error;
    }
  }
}

export async function listUploadedFiles(): Promise<UploadedFile[]> {
  const collected: CollectedUpload[] = [];
  await collectUploadedFiles(path.resolve(UPLOAD_DIR), [], collected);
  collected.sort((a, b) => b.mtimeMs - a.mtimeMs || a.file.url.localeCompare(b.file.url));
  return collected.map((item) => item.file);
}

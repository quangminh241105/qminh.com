import { deleteObject, listObjects, openObject, putObject, type OpenedObject } from "@/lib/storage";

export type UploadedFile = { url: string; name: string; folder: string; size: number; modifiedAt: string };

function toKey(segments: string[]): string | null {
  const isUnsafe = (segment: string) =>
    !segment || segment === "." || segment === ".." || /[/\\\0]/.test(segment);
  return segments.length === 0 || segments.some(isUnsafe) ? null : segments.join("/");
}

function toUrl(key: string): string {
  return `/uploads/${key.split("/").map(encodeURIComponent).join("/")}`;
}

function keyFromUrl(url: string): string | null {
  try {
    const { origin, pathname } = new URL(url, "http://local-upload-host");
    if (origin !== "http://local-upload-host" || !pathname.startsWith("/uploads/")) return null;
    return toKey(pathname.slice("/uploads/".length).split("/").map(decodeURIComponent));
  } catch {
    return null;
  }
}

/** Stores a file and returns its public URL. */
export async function saveUploadedFile(segments: string[], data: Buffer, contentType: string): Promise<string> {
  const key = toKey(segments);
  if (!key) throw new Error("Invalid upload path.");
  await putObject(key, data, contentType);
  return toUrl(key);
}

/** Opens a file by its decoded path segments. Returns null when the path itself is invalid. */
export async function openUploadedFile(
  segments: string[],
  options?: { range?: string | null; headOnly?: boolean },
): Promise<OpenedObject | null> {
  const key = toKey(segments);
  return key ? openObject(key, options) : null;
}

/** Lists every uploaded file, newest first. */
export async function listUploadedFiles(): Promise<UploadedFile[]> {
  const objects = await listObjects();
  return objects
    .sort((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime())
    .map(({ key, size, modifiedAt }) => {
      const slash = key.lastIndexOf("/");
      return {
        url: toUrl(key),
        name: key.slice(slash + 1),
        folder: slash === -1 ? "" : key.slice(0, slash),
        size,
        modifiedAt: modifiedAt.toISOString(),
      };
    });
}

export async function deleteUploadedFile(url: string | undefined | null): Promise<void> {
  const key = url ? keyFromUrl(url) : null;
  if (!key) return;

  try {
    await deleteObject(key);
  } catch (error) {
    console.error("[uploads] Failed to delete file:", url, error);
  }
}

export async function deleteUploadedFiles(urls: Array<string | undefined | null>): Promise<void> {
  await Promise.all(urls.map((url) => deleteUploadedFile(url)));
}

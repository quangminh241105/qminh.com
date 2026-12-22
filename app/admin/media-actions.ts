"use server";

import { revalidatePath } from "next/cache";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { getMediaLibrary, type MediaLibrary } from "@/lib/media-library";
import { deleteUploadedFiles, listUploadedFiles } from "@/lib/uploads";

export type MediaLibraryActionResult =
  | ({ ok: true } & MediaLibrary)
  | { ok: false; error: string };

export type DeleteMediaActionResult =
  | { ok: true; deletedCount: number }
  | { ok: false; error: string };

export async function getMediaLibraryAction(): Promise<MediaLibraryActionResult> {
  if (!(await isAuthenticatedAdmin())) {
    return { ok: false, error: "Admin session expired. Sign in again." };
  }

  try {
    const library = await getMediaLibrary();
    return { ok: true, ...library };
  } catch (error) {
    console.error("[media-actions] Failed to load media library:", error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to load media library.",
    };
  }
}

export async function deleteMediaAction(urls: string[]): Promise<DeleteMediaActionResult> {
  if (!(await isAuthenticatedAdmin())) {
    return { ok: false, error: "Admin session expired. Sign in again." };
  }

  if (!Array.isArray(urls)) {
    return { ok: false, error: "Invalid file selection." };
  }

  const uniqueUrls = Array.from(new Set(urls.filter((url): url is string => typeof url === "string" && url.length > 0)));
  if (uniqueUrls.length === 0) {
    return { ok: false, error: "Select at least one unused file to delete." };
  }

  try {
    const library = await getMediaLibrary();
    if (!library.usageKnown) {
      return {
        ok: false,
        error: "Database unavailable. Deletion is disabled until file usage can be verified.",
      };
    }

    const filesByUrl = new Map(library.files.map((file) => [file.url, file]));
    const selectedFiles = [];

    for (const url of uniqueUrls) {
      const file = filesByUrl.get(url);
      if (!file) {
        return {
          ok: false,
          error: "One or more selected files were not found in the current media library. Reload and try again.",
        };
      }
      selectedFiles.push(file);
    }

    const inUse = selectedFiles.filter((file) => file.usedIn.length > 0);
    if (inUse.length > 0) {
      return {
        ok: false,
        error: `Cannot delete files currently in use: ${inUse.map((file) => file.name).join(", ")}.`,
      };
    }

    await deleteUploadedFiles(uniqueUrls);
    revalidatePath("/admin");

    // deleteUploadedFiles only logs failures, so check what is really gone.
    const remaining = new Set((await listUploadedFiles()).map((file) => file.url));
    const failed = selectedFiles.filter((file) => remaining.has(file.url));
    if (failed.length > 0) {
      return { ok: false, error: `Could not delete: ${failed.map((file) => file.name).join(", ")}.` };
    }
    return { ok: true, deletedCount: uniqueUrls.length };
  } catch (error) {
    console.error("[media-actions] Failed to delete media files:", error);
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to delete selected files.",
    };
  }
}

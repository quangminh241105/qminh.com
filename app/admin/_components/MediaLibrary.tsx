"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, FileText, RefreshCw, Search } from "lucide-react";
import { deleteMediaAction, getMediaLibraryAction } from "@/app/admin/media-actions";
import { TrashIcon } from "@/components/icons";
import type { MediaLibraryFile } from "@/lib/media-library";

type MediaTypeFilter = "all" | "images" | "videos" | "documents";
type MediaKind = "images" | "videos" | "documents";

type MediaLibraryProps = {
  showStatus: (text: string, type?: "success" | "error") => void;
  refreshKey: number;
};

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".avif", ".bmp", ".ico"]);
const VIDEO_EXTENSIONS = new Set([".mp4", ".webm", ".ogv", ".ogg", ".mov", ".m4v", ".avi", ".mkv"]);

function getExtension(name: string): string {
  const dotIndex = name.lastIndexOf(".");
  return dotIndex >= 0 ? name.slice(dotIndex).toLowerCase() : "";
}

function getMediaKind(file: MediaLibraryFile): MediaKind {
  const ext = getExtension(file.name);
  if (IMAGE_EXTENSIONS.has(ext)) return "images";
  if (VIDEO_EXTENSIONS.has(ext)) return "videos";
  return "documents";
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(value >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}

function formatDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

async function fetchLibrary() {
  try {
    return await getMediaLibraryAction();
  } catch {
    return { ok: false as const, error: "Could not reach the server. Try again." };
  }
}

const TYPE_FILTERS: Array<{ id: MediaTypeFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "images", label: "Images" },
  { id: "videos", label: "Videos" },
  { id: "documents", label: "Documents" },
];

export default function MediaLibrary({ showStatus, refreshKey }: MediaLibraryProps) {
  const [files, setFiles] = useState<MediaLibraryFile[]>([]);
  const [usageKnown, setUsageKnown] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<MediaTypeFilter>("all");
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      const result = await fetchLibrary();
      if (!active) return;

      if (result.ok) {
        setFiles(result.files);
        setUsageKnown(result.usageKnown);
        setError(null);
        const validUnused = new Set(
          result.files.filter((file) => result.usageKnown && file.usedIn.length === 0).map((file) => file.url),
        );
        setSelectedUrls((prev) => prev.filter((url) => validUnused.has(url)));
      } else {
        setError(result.error);
      }
      setIsLoading(false);
      setIsRefreshing(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  async function reloadLibrary() {
    setIsRefreshing(true);
    setError(null);
    const result = await fetchLibrary();
    if (result.ok) {
      setFiles(result.files);
      setUsageKnown(result.usageKnown);
      const validUnused = new Set(
        result.files.filter((file) => result.usageKnown && file.usedIn.length === 0).map((file) => file.url),
      );
      setSelectedUrls((prev) => prev.filter((url) => validUnused.has(url)));
    } else {
      setError(result.error);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }

  const filteredFiles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return files.filter((file) => {
      if (typeFilter !== "all" && getMediaKind(file) !== typeFilter) return false;
      if (unusedOnly && (!usageKnown || file.usedIn.length > 0)) return false;
      if (query) {
        const matchesName = file.name.toLowerCase().includes(query);
        const matchesFolder = file.folder.toLowerCase().includes(query);
        if (!matchesName && !matchesFolder) return false;
      }
      return true;
    });
  }, [files, searchQuery, typeFilter, unusedOnly, usageKnown]);

  const totalSize = useMemo(() => files.reduce((sum, file) => sum + file.size, 0), [files]);
  const filteredSize = useMemo(() => filteredFiles.reduce((sum, file) => sum + file.size, 0), [filteredFiles]);

  const selectedSet = useMemo(() => new Set(selectedUrls), [selectedUrls]);
  const visibleUnusedUrls = useMemo(
    () => (usageKnown ? filteredFiles.filter((file) => file.usedIn.length === 0).map((file) => file.url) : []),
    [filteredFiles, usageKnown],
  );
  const deletableUrlsSet = useMemo(
    () => new Set(usageKnown ? files.filter((file) => file.usedIn.length === 0).map((file) => file.url) : []),
    [files, usageKnown],
  );
  const activeSelectedUrls = useMemo(
    () => selectedUrls.filter((url) => deletableUrlsSet.has(url)),
    [selectedUrls, deletableUrlsSet],
  );

  function toggleSelect(url: string) {
    setSelectedUrls((prev) => (prev.includes(url) ? prev.filter((item) => item !== url) : [...prev, url]));
  }

  async function handleCopyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      showStatus("Copied URL to clipboard!");
      window.setTimeout(() => {
        setCopiedUrl((current) => (current === url ? null : current));
      }, 2000);
    } catch {
      showStatus("Failed to copy URL to clipboard", "error");
    }
  }

  async function runDelete(urls: string[], confirmMessage: string) {
    if (!usageKnown || urls.length === 0 || isDeleting) return;
    if (!confirm(confirmMessage)) return;

    setIsDeleting(true);
    try {
      const result = await deleteMediaAction(urls);
      if (!result.ok) {
        showStatus(result.error, "error");
        await reloadLibrary();
        return;
      }

      const deletedSet = new Set(urls);
      setFiles((prev) => prev.filter((file) => !deletedSet.has(file.url)));
      setSelectedUrls((prev) => prev.filter((url) => !deletedSet.has(url)));
      showStatus(`Deleted ${result.deletedCount} file${result.deletedCount === 1 ? "" : "s"}.`);
    } catch (err) {
      showStatus(err instanceof Error ? err.message : "Failed to delete media files", "error");
    } finally {
      setIsDeleting(false);
    }
  }

  const isFiltered = searchQuery.trim() !== "" || typeFilter !== "all" || unusedOnly;

  return (
    <section
      aria-label="Media Library"
      className="mt-6 space-y-6 border-2 border-black bg-white p-6 shadow-[5px_5px_0px_#000000] dark:border-[#ffe600] dark:bg-zinc-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-black pb-4 dark:border-zinc-700">
        <div>
          <h2 className="font-mono text-base font-black uppercase tracking-wider text-black dark:text-white">
            Media Library
          </h2>
          <p className="mt-1 font-mono text-xs text-zinc-600 dark:text-zinc-400">
            Browse, filter, and clean up files in <code className="font-bold">/public/uploads/</code>.
          </p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            Note: A file uploaded into a form that has not been saved yet shows as unused until you save that item.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="border-2 border-black bg-zinc-50 px-3 py-1.5 font-mono text-xs font-bold text-black dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
            <span>
              {files.length} file{files.length === 1 ? "" : "s"} · {formatBytes(totalSize)}
            </span>
            {isFiltered ? (
              <span className="ml-2 text-zinc-500 dark:text-zinc-400">
                (Showing {filteredFiles.length} · {formatBytes(filteredSize)})
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => void reloadLibrary()}
            disabled={isLoading || isRefreshing}
            aria-label="Refresh media library"
            className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-black bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase text-black shadow-[2px_2px_0px_#000000] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[#ffe600] disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:hover:text-black"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {!isLoading && !usageKnown ? (
        <div
          role="alert"
          className="flex items-start gap-3 border-2 border-amber-600 bg-amber-50 p-4 font-mono text-xs text-amber-950 shadow-[3px_3px_0px_#000000] dark:bg-amber-950/40 dark:text-amber-100"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-black uppercase tracking-wider">Deletion disabled — database unavailable</p>
            <p className="mt-1 leading-relaxed">
              Portfolio content could not be loaded from MongoDB, so file usage cannot be verified. Restore the database
              connection before deleting files.
            </p>
          </div>
        </div>
      ) : null}

      {/* Controls: Search, Type Filter, Unused Toggle, Multi-select */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <label htmlFor="media-library-search" className="sr-only">
              Search media by name or folder
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              id="media-library-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by file name or folder..."
              className="w-full border-2 border-black bg-white py-2 pr-3 pl-9 font-mono text-sm text-black dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Filter by file type" className="flex flex-wrap gap-1.5">
              {TYPE_FILTERS.map((filter) => {
                const active = typeFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTypeFilter(filter.id)}
                    className={`cursor-pointer border-2 border-black px-3 py-1.5 font-mono text-xs font-bold uppercase transition-colors ${
                      active
                        ? "bg-[#ffe600] text-black shadow-[2px_2px_0px_#000000]"
                        : "bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 border-2 border-black bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase text-black dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              <input
                type="checkbox"
                checked={unusedOnly}
                onChange={(event) => setUnusedOnly(event.target.checked)}
                className="h-3.5 w-3.5 accent-[#ffe600]"
              />
              <span>Unused only</span>
            </label>
          </div>
        </div>

        {/* Multi-select Bar */}
        {!isLoading && !error && files.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-zinc-50 px-4 py-2.5 dark:border-zinc-700 dark:bg-zinc-950">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <button
                type="button"
                disabled={!usageKnown || visibleUnusedUrls.length === 0 || isDeleting}
                onClick={() => setSelectedUrls((prev) => Array.from(new Set([...prev, ...visibleUnusedUrls])))}
                className="cursor-pointer border border-black bg-white px-2.5 py-1 font-bold uppercase text-black hover:bg-[#ffe600] disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:text-black"
              >
                Select visible unused ({visibleUnusedUrls.length})
              </button>
              {activeSelectedUrls.length > 0 ? (
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setSelectedUrls([])}
                  className="cursor-pointer border border-black bg-white px-2.5 py-1 font-bold uppercase text-black hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  Clear selection
                </button>
              ) : null}
              <span className="text-zinc-600 dark:text-zinc-400">
                {activeSelectedUrls.length} selected
              </span>
            </div>

            <button
              type="button"
              disabled={!usageKnown || activeSelectedUrls.length === 0 || isDeleting}
              onClick={() =>
                void runDelete(
                  activeSelectedUrls,
                  `Delete ${activeSelectedUrls.length} selected unused file${activeSelectedUrls.length === 1 ? "" : "s"}? This cannot be undone.`,
                )
              }
              aria-label={`Delete ${activeSelectedUrls.length} selected unused files`}
              className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-black bg-red-100 px-3 py-1 font-mono text-xs font-black uppercase text-red-700 shadow-[2px_2px_0px_#000000] hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <TrashIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isDeleting ? "Deleting..." : `Delete selected (${activeSelectedUrls.length})`}</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div
          role="status"
          aria-live="polite"
          className="border-2 border-dashed border-black p-10 text-center font-mono text-xs font-bold uppercase text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
        >
          Loading media files...
        </div>
      ) : null}

      {/* Error State */}
      {!isLoading && error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 border-2 border-red-600 bg-red-100 p-4 font-mono text-xs text-red-900"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void reloadLibrary()}
            className="cursor-pointer border-2 border-black bg-white px-3 py-1 font-bold uppercase text-black hover:bg-[#ffe600]"
          >
            Try again
          </button>
        </div>
      ) : null}

      {/* Empty State */}
      {!isLoading && !error && files.length === 0 ? (
        <div className="border-2 border-dashed border-black p-10 text-center font-mono text-xs text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          No uploaded files found in <code className="font-bold">/public/uploads/</code>.
        </div>
      ) : null}

      {/* Filtered Empty State */}
      {!isLoading && !error && files.length > 0 && filteredFiles.length === 0 ? (
        <div className="space-y-3 border-2 border-dashed border-black p-10 text-center font-mono text-xs text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          <p>No media files match your current search or filters.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setTypeFilter("all");
              setUnusedOnly(false);
            }}
            className="cursor-pointer border-2 border-black bg-[#ffe600] px-3 py-1.5 font-bold uppercase text-black"
          >
            Clear filters
          </button>
        </div>
      ) : null}

      {/* Media Grid */}
      {!isLoading && !error && filteredFiles.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredFiles.map((file) => {
            const kind = getMediaKind(file);
            const isUnused = usageKnown && file.usedIn.length === 0;
            const isSelected = selectedSet.has(file.url);
            const extLabel = getExtension(file.name).slice(1).toUpperCase() || "FILE";

            return (
              <article
                key={file.url}
                className={`flex flex-col justify-between border-2 border-black bg-white shadow-[3px_3px_0px_#000000] dark:border-zinc-700 dark:bg-zinc-950 ${
                  isSelected ? "ring-2 ring-[#ffe600]" : ""
                }`}
              >
                <div>
                  {/* Preview */}
                  <div className="relative flex h-44 items-center justify-center overflow-hidden border-b-2 border-black bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900">
                    {kind === "images" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={file.url}
                        alt={file.name}
                        loading="lazy"
                        className="h-full w-full object-contain"
                      />
                    ) : kind === "videos" ? (
                      <video
                        src={file.url}
                        muted
                        preload="metadata"
                        controls
                        aria-label={`Video preview for ${file.name}`}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-zinc-700 dark:text-zinc-300">
                        <FileText className="h-10 w-10" aria-hidden="true" />
                        <span className="border border-black bg-white px-2 py-0.5 font-mono text-[10px] font-black uppercase text-black dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200">
                          {extLabel}
                        </span>
                      </div>
                    )}

                    {/* Multi-select checkbox */}
                    <label
                      className={`absolute top-2 left-2 inline-flex items-center gap-1 border border-black bg-white/95 px-1.5 py-1 font-mono text-[10px] font-bold text-black ${
                        isUnused && !isDeleting ? "cursor-pointer" : "cursor-not-allowed opacity-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={!isUnused || isDeleting}
                        onChange={() => toggleSelect(file.url)}
                        aria-label={`Select ${file.name}`}
                        className="h-3.5 w-3.5 accent-[#ffe600]"
                      />
                      <span className="sr-only">Select</span>
                    </label>

                    {/* Usage Badge */}
                    <div className="absolute top-2 right-2">
                      {!usageKnown ? (
                        <span className="border border-amber-700 bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-black uppercase text-amber-900">
                          Usage unknown
                        </span>
                      ) : file.usedIn.length > 0 ? (
                        <span className="border border-black bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-black uppercase text-white">
                          In use ({file.usedIn.length})
                        </span>
                      ) : (
                        <span className="border border-black bg-[#ffe600] px-2 py-0.5 font-mono text-[10px] font-black uppercase text-black">
                          Unused
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="space-y-2 p-4">
                    <p
                      title={file.name}
                      className="truncate font-mono text-xs font-black text-black dark:text-white"
                    >
                      {file.name}
                    </p>

                    <dl className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                      <div className="col-span-2 flex items-center justify-between gap-2">
                        <dt className="font-bold uppercase text-zinc-500">Folder</dt>
                        <dd className="truncate text-right">{file.folder || "root"}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <dt className="font-bold uppercase text-zinc-500">Size</dt>
                        <dd>{formatBytes(file.size)}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <dt className="font-bold uppercase text-zinc-500">Date</dt>
                        <dd>{formatDate(file.modifiedAt)}</dd>
                      </div>
                    </dl>

                    {usageKnown && file.usedIn.length > 0 ? (
                      <p className="border border-black/20 bg-zinc-50 p-2 font-mono text-[11px] leading-snug text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                        <span className="font-bold">Used in </span>
                        {file.usedIn.join(", ")}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between gap-2 border-t-2 border-black px-4 py-2.5 dark:border-zinc-700">
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl(file.url)}
                    aria-label={`Copy URL for ${file.name}`}
                    className="inline-flex cursor-pointer items-center gap-1.5 border border-black bg-white px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-black hover:bg-[#ffe600] dark:border-zinc-600 dark:bg-zinc-800 dark:text-white dark:hover:text-black"
                  >
                    {copiedUrl === file.url ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedUrl === file.url ? "Copied" : "Copy URL"}</span>
                  </button>

                  {isUnused ? (
                    <button
                      type="button"
                      disabled={!usageKnown || isDeleting}
                      onClick={() =>
                        void runDelete(
                          [file.url],
                          `Delete "${file.name}"? This cannot be undone.`,
                        )
                      }
                      aria-label={`Delete ${file.name}`}
                      className="inline-flex cursor-pointer items-center gap-1 border border-black bg-red-100 px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-red-700 hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <TrashIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  ) : (
                    <span
                      className="font-mono text-[10px] font-bold uppercase text-zinc-400"
                      title={
                        usageKnown
                          ? "Remove all references before deleting this file."
                          : "Deletion is disabled while the database is unavailable."
                      }
                    >
                      {usageKnown ? "Protected" : "Locked"}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}

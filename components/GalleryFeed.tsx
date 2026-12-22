"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { formatGalleryDate, type GalleryGroup } from "@/lib/portfolio";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/icons";

type GalleryFeedProps = {
  posts: GalleryGroup[];
  authorName: string;
  authorAvatar?: string;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function MultiPhotoIcon() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="7" y="7" width="14" height="14" rx="1.5" fill="currentColor" fillOpacity="0.15" />
      <path d="M17 7V4.5A1.5 1.5 0 0 0 15.5 3h-11A1.5 1.5 0 0 0 3 4.5v11A1.5 1.5 0 0 0 4.5 17H7" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export default function GalleryFeed({ posts, authorName, authorAvatar }: GalleryFeedProps) {
  const visiblePosts = posts.filter((post) => post.images.length > 0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const targetImageIndexRef = useRef<number | null>(null);
  const titleId = useId();

  const [activePostIndex, setActivePostIndex] = useState<number | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const activePost = activePostIndex === null ? undefined : visiblePosts[activePostIndex];
  const activeImages = activePost?.images ?? [];
  const activeImage = activeImages[activeImageIndex];
  const isOpen = activePost !== undefined;
  const formattedDate = formatGalleryDate(activePost?.date);
  const initials = getInitials(authorName);

  useEffect(() => {
    if (!isOpen) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, [isOpen]);

  function openPost(postIndex: number) {
    targetImageIndexRef.current = null;
    setActivePostIndex(postIndex);
    setActiveImageIndex(0);
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }

  function closeModal() {
    dialogRef.current?.close();
  }

  function handleDialogClose() {
    targetImageIndexRef.current = null;
    setActivePostIndex(null);
    setActiveImageIndex(0);
  }

  function goToImage(index: number) {
    if (activeImages.length === 0) return;
    const clamped = Math.max(0, Math.min(activeImages.length - 1, index));
    setActiveImageIndex(clamped);
    const container = carouselRef.current;
    if (!container) return;
    targetImageIndexRef.current = clamped;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    container.scrollTo({
      left: clamped * container.clientWidth,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  function handleCarouselScroll() {
    const container = carouselRef.current;
    if (!container || container.clientWidth === 0 || activeImages.length === 0) return;
    if (targetImageIndexRef.current !== null) {
      const targetLeft = targetImageIndexRef.current * container.clientWidth;
      if (Math.abs(container.scrollLeft - targetLeft) <= 2) {
        targetImageIndexRef.current = null;
      }
      return;
    }
    const index = Math.round(container.scrollLeft / container.clientWidth);
    const clamped = Math.max(0, Math.min(activeImages.length - 1, index));
    setActiveImageIndex((prev) => (prev === clamped ? prev : clamped));
  }

  function goToPost(nextIndex: number) {
    if (nextIndex < 0 || nextIndex >= visiblePosts.length) return;
    targetImageIndexRef.current = null;
    setActivePostIndex(nextIndex);
    setActiveImageIndex(0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (!activePost) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (activeImageIndex > 0) goToImage(activeImageIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      if (activeImageIndex < activeImages.length - 1) goToImage(activeImageIndex + 1);
    }
  }

  const hasPrevPost = activePostIndex !== null && activePostIndex > 0;
  const hasNextPost = activePostIndex !== null && activePostIndex < visiblePosts.length - 1;

  return (
    <>
      <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
        {visiblePosts.map((post, postIndex) => {
          const cover = post.images[0];
          const hasMultiple = post.images.length > 1;
          return (
            <button
              key={post.slug}
              type="button"
              onClick={() => openPost(postIndex)}
              aria-label={`Open post: ${post.title} (${post.images.length} photo${post.images.length === 1 ? "" : "s"})`}
              className="group relative aspect-square w-full cursor-pointer overflow-hidden border-2 border-black bg-zinc-200 text-left focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-[#ffe600] dark:border-zinc-700 dark:bg-zinc-900"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cover.url}
                alt={cover.alt || post.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 group-focus-visible:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100"
              />
              {hasMultiple ? (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center border border-black bg-[#ffe600] text-black shadow-[2px_2px_0px_#000000] sm:right-2 sm:top-2 sm:h-7 sm:w-7"
                >
                  <MultiPhotoIcon />
                </span>
              ) : null}
              <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end bg-black/85 px-2 py-1.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none sm:px-3 sm:py-2">
                <span className="line-clamp-2 font-mono text-[10px] font-black uppercase leading-tight text-white sm:text-xs">
                  {post.title}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={activePost ? titleId : undefined}
        aria-label={activePost ? undefined : "Post viewer"}
        onClose={handleDialogClose}
        onKeyDown={handleKeyDown}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}
        className="fixed inset-0 m-0 hidden h-dvh w-screen max-h-none max-w-none items-center justify-center bg-transparent p-2 open:flex sm:p-6 backdrop:bg-black/85"
      >
        {activePost && activePostIndex !== null ? (
          <div className="relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-y-auto border-2 border-black bg-white shadow-[6px_6px_0px_#000000] dark:border-[#ffe600] dark:bg-zinc-950 dark:shadow-[6px_6px_0px_#000000] md:grid md:h-[min(85vh,760px)] md:grid-cols-[minmax(0,1.45fr)_minmax(320px,380px)] md:overflow-hidden">
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close post viewer"
              className="absolute right-3 top-3 z-30 flex h-8 w-8 cursor-pointer items-center justify-center border-2 border-black bg-[#ffe600] text-black shadow-[2px_2px_0px_#000000] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-x-0 motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <CloseIcon />
            </button>

            <div className="relative aspect-square max-h-[55dvh] w-full shrink-0 bg-black md:aspect-auto md:h-full md:max-h-none md:min-h-0">
              <div
                key={activePost.slug}
                ref={carouselRef}
                onScroll={handleCarouselScroll}
                onTouchStart={() => {
                  targetImageIndexRef.current = null;
                }}
                onPointerDown={() => {
                  targetImageIndexRef.current = null;
                }}
                onWheel={() => {
                  targetImageIndexRef.current = null;
                }}
                className="flex h-full w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {activeImages.map((image, index) => (
                  <div
                    key={`${image.url}-${index}`}
                    className="flex h-full w-full shrink-0 snap-center snap-always items-center justify-center bg-black"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.url}
                      alt={image.alt || `${activePost.title} photo ${index + 1}`}
                      className="max-h-full max-w-full select-none object-contain"
                    />
                  </div>
                ))}
              </div>

              {activeImages.length > 1 && activeImageIndex > 0 ? (
                <button
                  type="button"
                  onClick={() => goToImage(activeImageIndex - 1)}
                  aria-label="Previous photo"
                  className="absolute left-2.5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center border-2 border-black bg-[#ffe600] text-black shadow-[2px_2px_0px_#000000] transition-transform hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <ArrowLeftIcon className="h-4 w-4" />
                </button>
              ) : null}

              {activeImages.length > 1 && activeImageIndex < activeImages.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goToImage(activeImageIndex + 1)}
                  aria-label="Next photo"
                  className="absolute right-2.5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center border-2 border-black bg-[#ffe600] text-black shadow-[2px_2px_0px_#000000] transition-transform hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
              ) : null}

              {activeImages.length > 1 ? (
                <div className="absolute inset-x-0 bottom-3 z-20 flex flex-wrap items-center justify-center gap-1.5 px-3">
                  {activeImages.map((image, index) => {
                    const isCurrent = index === activeImageIndex;
                    return (
                      <button
                        key={`${image.url}-dot-${index}`}
                        type="button"
                        onClick={() => goToImage(index)}
                        aria-label={`Go to photo ${index + 1} of ${activeImages.length}`}
                        aria-current={isCurrent ? "true" : undefined}
                        className={`h-2.5 cursor-pointer rounded-full border border-black transition-all motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                          isCurrent ? "w-5 bg-[#ffe600]" : "w-2.5 bg-white/80 hover:bg-white"
                        }`}
                      />
                    );
                  })}
                </div>
              ) : null}

              <p className="sr-only" aria-live="polite" aria-atomic="true">
                {`Photo ${activeImageIndex + 1} of ${activeImages.length}`}
              </p>
            </div>

            <div className="flex flex-col border-t-2 border-black bg-white dark:border-zinc-700 dark:bg-zinc-950 md:min-h-0 md:border-l-2 md:border-t-0">
              <div className="flex items-center gap-3 border-b-2 border-black px-4 py-3 pr-14 dark:border-zinc-700">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-black bg-[#ffe600] font-mono text-xs font-black uppercase text-black dark:border-zinc-200">
                  {authorAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={authorAvatar} alt={authorName} className="h-full w-full object-cover" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-black uppercase tracking-wider text-black dark:text-white">
                    {authorName}
                  </p>
                  {formattedDate && activePost.date ? (
                    <time
                      dateTime={activePost.date}
                      className="block font-mono text-[11px] font-bold uppercase text-zinc-500 dark:text-zinc-400"
                    >
                      {formattedDate}
                    </time>
                  ) : null}
                </div>
              </div>

              <div className="flex-1 space-y-4 p-4 sm:p-5 md:overflow-y-auto">
                <div>
                  <h2
                    id={titleId}
                    className="font-mono text-lg font-black uppercase tracking-tight text-black dark:text-white"
                  >
                    {activePost.title}
                  </h2>
                  {activePost.description ? (
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                      {activePost.description}
                    </p>
                  ) : null}
                </div>

                {activeImage?.caption ? (
                  <div className="border-l-4 border-[#ffe600] bg-zinc-50 px-3 py-2.5 dark:bg-zinc-900">
                    <p className="font-mono text-[10px] font-black uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                      Photo {activeImageIndex + 1} of {activeImages.length}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm leading-5 text-black dark:text-zinc-100">
                      {activeImage.caption}
                    </p>
                  </div>
                ) : null}
              </div>

              {visiblePosts.length > 1 ? (
                <div className="flex items-center justify-between gap-2 border-t-2 border-black bg-zinc-50 px-4 py-3 dark:border-zinc-700 dark:bg-zinc-900">
                  <button
                    type="button"
                    disabled={!hasPrevPost}
                    onClick={() => goToPost(activePostIndex - 1)}
                    aria-label={
                      hasPrevPost
                        ? `Previous post: ${visiblePosts[activePostIndex - 1].title}`
                        : "Previous post (unavailable)"
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-black bg-white px-3 py-1.5 font-mono text-[11px] font-black uppercase text-black shadow-[2px_2px_0px_#000000] hover:bg-[#ffe600] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white dark:border-zinc-200"
                  >
                    <ArrowLeftIcon className="h-3.5 w-3.5" />
                    <span>Prev post</span>
                  </button>
                  <span className="font-mono text-[11px] font-bold uppercase text-zinc-600 dark:text-zinc-400">
                    {activePostIndex + 1} / {visiblePosts.length}
                  </span>
                  <button
                    type="button"
                    disabled={!hasNextPost}
                    onClick={() => goToPost(activePostIndex + 1)}
                    aria-label={
                      hasNextPost
                        ? `Next post: ${visiblePosts[activePostIndex + 1].title}`
                        : "Next post (unavailable)"
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-black bg-white px-3 py-1.5 font-mono text-[11px] font-black uppercase text-black shadow-[2px_2px_0px_#000000] hover:bg-[#ffe600] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white dark:border-zinc-200"
                  >
                    <span>Next post</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}

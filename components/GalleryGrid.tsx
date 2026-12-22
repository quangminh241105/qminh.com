"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import type { GalleryImage } from "@/lib/portfolio";

type GalleryGridProps = {
  title: string;
  images: GalleryImage[];
};

const controlClassName =
  "cursor-pointer border-2 border-black bg-[#ffe600] px-4 py-2 font-mono text-xs font-black uppercase text-black hover:bg-white";

export default function GalleryGrid({ title, images }: GalleryGridProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const active = activeIndex === null ? undefined : images[activeIndex];
  const altFor = (index: number) => images[index].alt || `${title} image ${index + 1}`;

  function open(index: number) {
    setActiveIndex(index);
    dialogRef.current?.showModal();
  }

  function step(offset: number) {
    setActiveIndex((current) => (current === null ? null : (current + offset + images.length) % images.length));
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  }

  return (
    <>
      <div className="columns-2 gap-3 sm:columns-3 lg:columns-4">
        {images.map((image, index) => (
          <figure
            key={`${image.url}-${index}`}
            className="group relative mb-3 break-inside-avoid overflow-hidden border-2 border-black bg-zinc-200 shadow-[3px_3px_0px_#000000] dark:border-zinc-600 dark:bg-zinc-800 dark:shadow-[3px_3px_0px_#ffffff]"
          >
            <button
              type="button"
              onClick={() => open(index)}
              className="block w-full cursor-zoom-in focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-blue-600"
              aria-label={`View ${altFor(index)} full screen`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.url}
                alt={altFor(index)}
                loading="lazy"
                className="block h-auto w-full grayscale-[15%] transition duration-300 group-hover:scale-105 group-hover:grayscale-0"
              />
            </button>
            {image.caption ? (
              <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-black/85 px-3 py-2 font-mono text-[11px] leading-4 text-white transition-transform duration-200 group-focus-within:translate-y-0 group-hover:translate-y-0">
                {image.caption}
              </figcaption>
            ) : null}
          </figure>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        aria-label={`${title} image viewer`}
        onClose={() => setActiveIndex(null)}
        onKeyDown={handleKeyDown}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-black/90"
      >
        {active && activeIndex !== null ? (
          <div className="flex w-[94vw] max-w-6xl flex-col gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={active.url} alt={altFor(activeIndex)} className="mx-auto max-h-[78vh] max-w-full object-contain" />
            <div className="flex flex-wrap items-center justify-between gap-3 text-white">
              <p className="font-mono text-sm">
                {activeIndex + 1} / {images.length}
                {active.caption ? ` · ${active.caption}` : ""}
              </p>
              <div className="flex gap-2">
                {images.length > 1 ? (
                  <>
                    <button type="button" onClick={() => step(-1)} className={controlClassName}>Previous</button>
                    <button type="button" onClick={() => step(1)} className={controlClassName}>Next</button>
                  </>
                ) : null}
                <button type="button" onClick={() => dialogRef.current?.close()} className={controlClassName}>Close</button>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}

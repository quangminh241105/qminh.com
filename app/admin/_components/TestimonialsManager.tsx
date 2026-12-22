"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { deleteTestimonialServerAction, saveTestimonialServerAction } from "@/app/admin/actions";
import MoveButtons from "@/app/admin/_components/MoveButtons";
import { EditIcon, PlusIcon, TrashIcon } from "@/components/icons";
import type { Testimonial } from "@/lib/portfolio";

type Draft = { id?: string; quote: string; author: string; role: string };

type TestimonialsManagerProps = {
  testimonials: Testimonial[];
  onMove: (from: number, to: number) => void;
  isReordering: boolean;
  showStatus: (text: string, type?: "success" | "error") => void;
};

const inputClassName =
  "mt-1 w-full border-2 border-black bg-white p-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white";
const labelClassName = "block font-mono text-xs font-bold uppercase text-black dark:text-zinc-300";

export default function TestimonialsManager({ testimonials, onMove, isReordering, showStatus }: TestimonialsManagerProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>, success: string) {
    setIsSaving(true);
    try {
      const result = await action();
      if (!result.ok) throw new Error(result.error);
      showStatus(success);
      setDraft(null);
      router.refresh();
    } catch (error) {
      showStatus(error instanceof Error ? error.message : "Something went wrong", "error");
    } finally {
      setIsSaving(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (draft) void run(() => saveTestimonialServerAction(draft), "Testimonial saved!");
  }

  function handleDelete(testimonial: Testimonial) {
    if (!confirm(`Delete the testimonial from "${testimonial.author}"?`)) return;
    void run(() => deleteTestimonialServerAction(testimonial.id), "Testimonial deleted");
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-mono text-base font-black uppercase tracking-wider">Testimonials</h2>
          <p className="mt-1 font-mono text-xs text-zinc-600 dark:text-zinc-400">
            Shown on the home page. The section is hidden while this list is empty.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDraft({ quote: "", author: "", role: "" })}
          className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-black bg-[#ffe600] px-4 py-2 font-mono text-xs font-black uppercase text-black shadow-[3px_3px_0px_#000000]"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Add Testimonial</span>
        </button>
      </div>

      {draft ? (
        <form
          onSubmit={handleSubmit}
          className="grid gap-4 border-2 border-black bg-white p-6 shadow-[5px_5px_0px_#000000] dark:border-[#ffe600] dark:bg-zinc-900 md:grid-cols-2"
        >
          <label className={`${labelClassName} md:col-span-2`}>
            Quote *
            <textarea
              required
              rows={3}
              value={draft.quote}
              onChange={(event) => setDraft({ ...draft, quote: event.target.value })}
              className={inputClassName}
            />
          </label>
          <label className={labelClassName}>
            Author *
            <input
              required
              value={draft.author}
              onChange={(event) => setDraft({ ...draft, author: event.target.value })}
              className={inputClassName}
            />
          </label>
          <label className={labelClassName}>
            Role / company
            <input
              value={draft.role}
              onChange={(event) => setDraft({ ...draft, role: event.target.value })}
              className={inputClassName}
            />
          </label>
          <div className="flex justify-end gap-3 md:col-span-2">
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="cursor-pointer border-2 border-black px-4 py-1.5 font-mono text-xs font-bold uppercase dark:border-zinc-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="cursor-pointer border-2 border-black bg-[#ffe600] px-5 py-1.5 font-mono text-xs font-black uppercase text-black disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      ) : null}

      <div className="space-y-3">
        {testimonials.map((testimonial, index) => (
          <div
            key={testimonial.id}
            className="flex items-start justify-between gap-4 border-2 border-black bg-white p-4 shadow-[3px_3px_0px_#000000] dark:border-zinc-700 dark:bg-zinc-900"
          >
            <div>
              <p className="text-sm">&ldquo;{testimonial.quote}&rdquo;</p>
              <p className="mt-2 font-mono text-xs font-bold uppercase">
                {testimonial.author}
                {testimonial.role ? <span className="text-zinc-500"> · {testimonial.role}</span> : null}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <MoveButtons
                index={index}
                count={testimonials.length}
                label={`testimonial from ${testimonial.author}`}
                disabled={isReordering}
                onMove={onMove}
              />
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    id: testimonial.id,
                    quote: testimonial.quote,
                    author: testimonial.author,
                    role: testimonial.role,
                  })
                }
                className="cursor-pointer border border-black bg-white p-1.5 text-black hover:bg-[#ffe600]"
                aria-label={`Edit testimonial from ${testimonial.author}`}
              >
                <EditIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleDelete(testimonial)}
                className="cursor-pointer border border-black bg-red-100 p-1.5 text-red-700 hover:bg-red-200"
                aria-label={`Delete testimonial from ${testimonial.author}`}
              >
                <TrashIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {testimonials.length === 0 ? (
          <p className="border-2 border-dashed border-black p-8 text-center font-mono text-xs dark:border-zinc-700">
            No testimonials yet.
          </p>
        ) : null}
      </div>
    </div>
  );
}

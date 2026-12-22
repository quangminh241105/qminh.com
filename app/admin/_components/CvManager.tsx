"use client";

import { useState, type ChangeEvent } from "react";
import { saveResumeFileServerAction } from "@/app/admin/actions";
import type { ResumeFile } from "@/lib/portfolio";

type CvManagerProps = {
  resumeFile?: ResumeFile;
  showStatus: (text: string, type?: "success" | "error") => void;
};

export default function CvManager({ resumeFile, showStatus }: CvManagerProps) {
  const [current, setCurrent] = useState(resumeFile);
  const [isUploading, setIsUploading] = useState(false);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "resume");
      formData.append("kind", "resume");
      const response = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Upload failed");

      const next: ResumeFile = {
        url: data.url,
        name: file.name,
        size: data.size,
        format: data.format,
        updatedAt: new Date().toISOString(),
      };
      const result = await saveResumeFileServerAction(next);
      if (!result.ok) throw new Error(result.error);
      setCurrent(next);
      showStatus("CV updated. The About page now links to it.");
    } catch (error) {
      showStatus(error instanceof Error ? error.message : "CV upload failed", "error");
    } finally {
      setIsUploading(false);
      input.value = "";
    }
  }

  return (
    <section className="flex flex-wrap items-center justify-between gap-4 border-2 border-black bg-white p-5 shadow-[4px_4px_0px_#000000] dark:border-zinc-700 dark:bg-zinc-900">
      <div>
        <h2 className="font-mono text-base font-black uppercase tracking-wider">Public CV</h2>
        <p className="mt-1 font-mono text-xs text-zinc-600 dark:text-zinc-400">
          {current ? (
            <a href={current.url} target="_blank" rel="noreferrer" className="underline">
              {current.name}
            </a>
          ) : (
            "No CV uploaded yet. The About page links to the plain-text resume."
          )}
        </p>
        <p className="mt-1 font-mono text-[11px] text-zinc-500">PDF, DOC, or DOCX, up to 10MB. Uploading replaces the current file.</p>
      </div>
      <label className="cursor-pointer border-2 border-black bg-[#ffe600] px-4 py-2 font-mono text-xs font-black uppercase text-black shadow-[3px_3px_0px_#000000]">
        {isUploading ? "Uploading..." : current ? "Replace CV" : "Upload CV"}
        <input type="file" accept=".pdf,.doc,.docx" disabled={isUploading} onChange={handleChange} className="sr-only" />
      </label>
    </section>
  );
}

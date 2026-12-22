"use client";

import { useState, type FormEvent } from "react";
import { saveSiteLinksServerAction } from "@/app/admin/actions";
import MoveButtons, { moveItem } from "@/app/admin/_components/MoveButtons";
import { PlusIcon, TrashIcon } from "@/components/icons";
import type { NavItem, SocialLink } from "@/lib/portfolio";

type LinkItem = { label: string; href: string };

type LinkListProps = {
  title: string;
  description: string;
  hrefPlaceholder: string;
  links: LinkItem[];
  onChange: (links: LinkItem[]) => void;
};

const inputClassName =
  "min-w-0 border-2 border-black bg-white p-2 font-mono text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white";

function LinkList({ title, description, hrefPlaceholder, links, onChange }: LinkListProps) {
  const update = (index: number, patch: Partial<LinkItem>) =>
    onChange(links.map((link, itemIndex) => (itemIndex === index ? { ...link, ...patch } : link)));

  return (
    <fieldset className="border-2 border-black p-4 dark:border-zinc-700">
      <legend className="px-2 font-mono text-sm font-black uppercase">{title}</legend>
      <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400">{description}</p>

      <div className="mt-4 space-y-3">
        {links.map((link, index) => (
          <div key={index} className="flex flex-wrap items-center gap-2">
            <input
              value={link.label}
              onChange={(event) => update(index, { label: event.target.value })}
              placeholder="Label"
              aria-label={`${title} ${index + 1} label`}
              className={`${inputClassName} w-40`}
            />
            <input
              value={link.href}
              onChange={(event) => update(index, { href: event.target.value })}
              placeholder={hrefPlaceholder}
              aria-label={`${title} ${index + 1} URL`}
              className={`${inputClassName} flex-1 basis-56`}
            />
            <MoveButtons
              index={index}
              count={links.length}
              label={link.label || "link"}
              onMove={(from, to) => onChange(moveItem(links, from, to))}
            />
            <button
              type="button"
              onClick={() => onChange(links.filter((_, itemIndex) => itemIndex !== index))}
              className="cursor-pointer border-2 border-black bg-red-100 p-1.5 text-red-700 hover:bg-red-200"
              aria-label={`Remove ${link.label || "link"}`}
            >
              <TrashIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onChange([...links, { label: "", href: "" }])}
        className="mt-4 inline-flex cursor-pointer items-center gap-1.5 border-2 border-black bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase text-black hover:bg-[#ffe600]"
      >
        <PlusIcon className="h-3.5 w-3.5" />
        <span>Add link</span>
      </button>
    </fieldset>
  );
}

type LinksManagerProps = {
  navItems: NavItem[];
  socialLinks: SocialLink[];
  showStatus: (text: string, type?: "success" | "error") => void;
};

export default function LinksManager({ navItems, socialLinks, showStatus }: LinksManagerProps) {
  const [nav, setNav] = useState<LinkItem[]>(navItems);
  const [social, setSocial] = useState<LinkItem[]>(socialLinks);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    try {
      const result = await saveSiteLinksServerAction({ navItems: nav, socialLinks: social });
      if (!result.ok) throw new Error(result.error);
      showStatus("Links saved!");
    } catch (error) {
      showStatus(error instanceof Error ? error.message : "Failed to save links", "error");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 space-y-6 border-2 border-black bg-white p-6 shadow-[5px_5px_0px_#000000] dark:border-[#ffe600] dark:bg-zinc-900"
    >
      <LinkList
        title="Navigation menu"
        description="Shown in the top bar. Use /page for pages here, or a full URL for your other sites."
        hrefPlaceholder="/projects or https://other-site.com"
        links={nav}
        onChange={setNav}
      />
      <LinkList
        title="Social links"
        description="Shown in the footer and on the Contact page. The contact form sends to the mailto: link."
        hrefPlaceholder="https://github.com/you or mailto:you@example.com"
        links={social}
        onChange={setSocial}
      />
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="cursor-pointer border-2 border-black bg-[#ffe600] px-6 py-2 font-mono text-xs font-black uppercase text-black shadow-[3px_3px_0px_#000000] disabled:opacity-50"
        >
          {isSaving ? "Saving..." : "Save Links"}
        </button>
      </div>
    </form>
  );
}

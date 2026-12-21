"use client";

import { useRouter } from "next/navigation";
import { PlusIcon, XIcon } from "@phosphor-icons/react";

export type PickerOption = {
  value: string; // "code" or "code:streamId"
  label: string;
  category: string;
};

export type PickedChip = {
  value: string;
  label: string;
  color: string;
};

const MAX = 3;

/**
 * Up to three visa/stream picks shown as removable chips, plus an "add"
 * select. Selections live in the URL (?v=600:29&v=482) so comparisons are
 * shareable links.
 */
export default function ComparePicker({
  options,
  picked,
}: {
  options: PickerOption[];
  picked: PickedChip[];
}) {
  const router = useRouter();
  const categories = [...new Set(options.map((o) => o.category))];
  const selected = picked.map((p) => p.value);

  const go = (values: string[]) => {
    const params = values.map((v) => `v=${encodeURIComponent(v)}`).join("&");
    router.replace(params ? `/compare?${params}` : "/compare", { scroll: false });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {picked.map((p) => (
        <span
          key={p.value}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-soft py-0.5 pr-1 pl-3 text-sm font-semibold"
        >
          <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: p.color }} />
          {p.label}
          <button
            type="button"
            onClick={() => go(selected.filter((v) => v !== p.value))}
            aria-label={`Remove ${p.label}`}
            className="grid size-8 place-items-center rounded-lg text-ink-3 transition-colors hover:bg-surface hover:text-ink"
          >
            <XIcon size={14} aria-hidden weight="bold" />
          </button>
        </span>
      ))}

      {picked.length < MAX && (
        <label className="relative inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-semibold text-surface transition-opacity focus-within:ring-2 focus-within:ring-gold hover:opacity-90">
          <PlusIcon size={14} aria-hidden weight="bold" />
          {picked.length ? "Add a visa" : "Choose a visa"}
          <select
            value=""
            onChange={(e) => e.target.value && go([...selected, e.target.value].slice(0, MAX))}
            className="absolute inset-0 cursor-pointer bg-surface text-ink opacity-0"
            aria-label={picked.length ? "Add a visa to the comparison" : "Choose a visa to compare"}
          >
            <option value="">Choose a visa</option>
            {categories.map((cat) => (
              <optgroup key={cat} label={cat}>
                {options
                  .filter((o) => o.category === cat && !selected.includes(o.value))
                  .map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

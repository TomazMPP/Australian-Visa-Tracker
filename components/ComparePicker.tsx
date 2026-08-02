"use client";

import { useRouter } from "next/navigation";

export type PickerOption = {
  value: string; // "code" or "code:streamId"
  label: string;
  category: string;
};

/**
 * Up to three visa/stream slots. Selections live in the URL (?v=600:29&v=482)
 * so comparisons are shareable links.
 */
export default function ComparePicker({
  options,
  selected,
}: {
  options: PickerOption[];
  selected: string[];
}) {
  const router = useRouter();
  const categories = [...new Set(options.map((o) => o.category))];
  const slots = [selected[0] ?? "", selected[1] ?? "", selected[2] ?? ""];

  const update = (index: number, value: string) => {
    const next = [...slots];
    next[index] = value;
    const params = next
      .filter(Boolean)
      .map((v) => `v=${encodeURIComponent(v)}`)
      .join("&");
    router.replace(params ? `/compare?${params}` : "/compare", { scroll: false });
  };

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {slots.map((value, i) => (
        <div key={i} className="flex flex-col gap-2">
          <label htmlFor={`compare-${i}`} className="text-sm text-ink-2">
            {i === 2 ? "Visa (optional)" : `Visa ${i + 1}`}
          </label>
          <select
            id={`compare-${i}`}
            value={value}
            onChange={(e) => update(i, e.target.value)}
            className="w-full rounded-xl border border-hairline bg-surface px-3 py-2.5 text-sm text-ink focus:border-accent focus:ring-2 focus:ring-accent/30 focus:outline-none"
          >
            <option value="">Choose a visa</option>
            {categories.map((cat) => (
              <optgroup key={cat} label={cat}>
                {options
                  .filter((o) => o.category === cat)
                  .map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
}

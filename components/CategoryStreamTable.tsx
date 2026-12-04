"use client";

import { useState } from "react";
import Link from "next/link";

export type CategoryStreamRow = {
  key: string;
  code: string;
  visaName: string;
  streamName: string | null;
  href: string;
  p50: number;
  p90: number;
  /** Change in the 90% figure since the baseline; null when there is no baseline. */
  d90: number | null;
  baseline: string | null;
  updated: string;
  stale: boolean;
};

type SortKey = "fast" | "slow" | "change" | "code";

const SORTS: [SortKey, string][] = [
  ["fast", "Fastest first"],
  ["slow", "Slowest first"],
  ["change", "Biggest change"],
  ["code", "Subclass"],
];

const COMPARE: Record<SortKey, (a: CategoryStreamRow, b: CategoryStreamRow) => number> = {
  fast: (a, b) => a.p90 - b.p90,
  slow: (a, b) => b.p90 - a.p90,
  change: (a, b) => Math.abs(b.d90 ?? 0) - Math.abs(a.d90 ?? 0),
  code: (a, b) => a.code.localeCompare(b.code) || (a.streamName ?? "").localeCompare(b.streamName ?? ""),
};

/**
 * Every stream in a category, sortable, with a log-scale bar for the time
 * to decide 90% of applications.
 */
export default function CategoryStreamTable({
  rows,
  scaleMax,
}: {
  rows: CategoryStreamRow[];
  scaleMax: number;
}) {
  const [sort, setSort] = useState<SortKey>("fast");
  const sorted = [...rows].sort(COMPARE[sort]);
  const width = (d: number) => `${(Math.log(d + 1) / Math.log(scaleMax + 1)) * 100}%`;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold">Every stream</h2>
        <div role="group" aria-label="Sort streams" className="flex flex-wrap gap-1 rounded-[13px] bg-soft p-1">
          {SORTS.map(([key, label]) => {
            const on = key === sort;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={on}
                onClick={() => setSort(key)}
                className={`min-h-9 rounded-[9px] px-3 text-[13px] font-semibold transition-colors ${
                  on ? "bg-surface text-ink shadow-[var(--shadow-1)]" : "text-ink-3 hover:text-ink"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-[13px]">
          <thead>
            <tr className="text-left text-[11px] font-semibold tracking-wider text-ink-3 uppercase">
              <th className="w-[60px] px-1.5 py-2 font-semibold">Subclass</th>
              <th className="px-1.5 py-2 font-semibold">Visa and stream</th>
              <th className="w-[70px] px-1.5 py-2 text-right font-semibold">50%</th>
              <th className="w-[220px] px-1.5 py-2 font-semibold">90% decided</th>
              <th className="w-[150px] px-1.5 py-2 text-right font-semibold">Change</th>
              <th className="w-[100px] px-1.5 py-2 text-right font-semibold">Updated</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.key} className="border-t border-hairline transition-colors hover:bg-soft/60">
                <td className="px-1.5 py-2.5 font-bold">{r.code}</td>
                <td className="max-w-0 px-1.5 py-2.5">
                  <Link href={r.href} className="group block">
                    <span className="block truncate font-semibold group-hover:text-accent-text">
                      {r.visaName}
                    </span>
                    <span className="block truncate text-ink-3">{r.streamName ?? "Single stream"}</span>
                  </Link>
                </td>
                <td className="px-1.5 py-2.5 text-right text-ink-3">{r.p50}d</td>
                <td className="px-1.5 py-2.5">
                  <span className="grid grid-cols-[1fr_52px] items-center gap-2">
                    <span className="h-2 rounded-full bg-soft" aria-hidden>
                      <span className="block h-2 rounded-full bg-accent" style={{ width: width(r.p90) }} />
                    </span>
                    <span className="text-right font-bold">{r.p90}d</span>
                  </span>
                </td>
                <td
                  className={`px-1.5 py-2.5 text-right font-semibold whitespace-nowrap ${
                    r.d90 == null || r.d90 === 0 ? "text-ink-3" : r.d90 > 0 ? "text-bad" : "text-good"
                  }`}
                  title={r.baseline && r.d90 != null ? `Compared with ${r.baseline}` : undefined}
                >
                  {r.d90 == null
                    ? ""
                    : r.d90 === 0
                      ? "no change"
                      : r.d90 > 0
                        ? `▲ ${r.d90}d slower`
                        : `▼ ${-r.d90}d faster`}
                </td>
                <td
                  className={`px-1.5 py-2.5 text-right whitespace-nowrap ${
                    r.stale ? "text-ink-3 italic" : "text-ink-3"
                  }`}
                >
                  {r.updated}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

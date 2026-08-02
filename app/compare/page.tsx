import type { Metadata } from "next";
import Link from "next/link";
import ComparePicker from "@/components/ComparePicker";
import RangeBar from "@/components/RangeBar";
import TrendsChart from "@/components/charts/TrendsChart";
import { formatDate, formatDays, isStale } from "@/lib/format";
import { getAllLatest, getHistory, type LatestCombo } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Compare visa processing times",
  description:
    "Put up to three Australian visa streams side by side: current processing times, percentile spread and history.",
  alternates: { canonical: "/compare" },
};

const SUGGESTIONS: { label: string; href: string }[] = [
  { label: "189 vs 190", href: "/compare?v=189&v=190" },
  { label: "Visitor streams", href: "/compare?v=600:10&v=600:11&v=600:12" },
  { label: "482 vs 494", href: "/compare?v=482&v=494" },
  { label: "820 vs 309", href: "/compare?v=820&v=309" },
];

function comboValue(c: LatestCombo): string {
  return c.visa_stream_id ? `${c.code}:${c.visa_stream_id}` : c.code;
}

function comboLabel(c: LatestCombo): string {
  return `${c.code} ${c.visa_name}${c.stream_name ? ` (${c.stream_name})` : ""}`;
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ v?: string | string[] }>;
}) {
  const { v } = await searchParams;
  const requested = (Array.isArray(v) ? v : v ? [v] : []).slice(0, 3);

  const all = getAllLatest();
  const byValue = new Map(all.map((c) => [comboValue(c), c]));

  // A bare code (no stream suffix) matches that visa's first stream, so
  // "?v=189" works even when 189's data lives under a named stream.
  const picked = requested
    .map((r) => byValue.get(r) ?? all.find((c) => c.code === r.split(":")[0]))
    .filter((c): c is LatestCombo => Boolean(c));
  const unique = [...new Map(picked.map((c) => [comboValue(c), c])).values()];

  const scaleMax = Math.max(...unique.map((c) => c.percent_90), 1) * 1.05;

  const histories = unique.map((c) => ({
    combo: c,
    label: comboLabel(c),
    points: getHistory(c.visa_type_id, c.visa_stream_id),
  }));

  const byTs = new Map<number, Record<string, number>>();
  for (const h of histories) {
    for (const p of h.points) {
      const ts = new Date(p.collected_at).getTime();
      const row = byTs.get(ts) ?? {};
      row[h.label] = p.percent_90;
      byTs.set(ts, row);
    }
  }
  const chartData = [...byTs.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([ts, rest]) => ({ ts, ...rest })) as ({ ts: number } & Record<
    string,
    number
  >)[];

  return (
    <div className="space-y-10">
      <header className="max-w-2xl space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-ink md:text-4xl">
          Compare visas
        </h1>
        <p className="text-lg leading-relaxed text-ink-2">
          Put up to three visa streams side by side. Selections live in the
          link, so you can share a comparison.
        </p>
      </header>

      <ComparePicker
        options={all.map((c) => ({
          value: comboValue(c),
          label: comboLabel(c),
          category: c.category_name,
        }))}
        selected={unique.map(comboValue)}
      />

      {unique.length === 0 && (
        <div className="rounded-2xl border border-hairline bg-surface px-6 py-10 text-center">
          <p className="text-ink-2">
            Choose visas above, or start from a common comparison:
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="rounded-lg border border-hairline px-3 py-1.5 text-sm text-accent-text transition-colors hover:border-accent"
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {unique.length > 0 && (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {unique.map((c) => (
            <article
              key={comboValue(c)}
              className="space-y-4 rounded-2xl border border-hairline bg-surface p-5"
            >
              <div>
                <p className="font-mono text-xs text-ink-3 tabular-nums">
                  Subclass {c.code}
                </p>
                <h2 className="mt-0.5 font-medium text-ink">
                  <Link
                    href={`/visa/${c.code}${c.visa_stream_id ? `/stream/${c.visa_stream_id}` : ""}`}
                    className="hover:text-accent-text"
                  >
                    {c.visa_name}
                    {c.stream_name && (
                      <span className="text-ink-2"> ({c.stream_name})</span>
                    )}
                  </Link>
                </h2>
              </div>
              <p className="font-mono text-2xl text-ink tabular-nums">
                {formatDays(c.percent_90)}
                <span className="ml-2 text-sm text-ink-3">for 90%</span>
              </p>
              <RangeBar
                p25={c.percent_25}
                p50={c.percent_50}
                p75={c.percent_75}
                p90={c.percent_90}
                max={scaleMax}
              />
              <p className={`text-xs ${isStale(c.collected_at) ? "italic text-ink-3" : "text-ink-3"}`}>
                Measured {formatDate(c.collected_at)}
              </p>
            </article>
          ))}
        </section>
      )}

      {unique.length > 1 && chartData.length > 1 && (
        <section className="space-y-4">
          <div className="max-w-2xl">
            <h2 className="text-xl font-semibold tracking-tight text-ink">
              History, side by side
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              Days until 90% of applications are processed, per collection
              date.
            </p>
          </div>
          <TrendsChart data={chartData} categories={histories.map((h) => h.label)} />
        </section>
      )}
    </div>
  );
}

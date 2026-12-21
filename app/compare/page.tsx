import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import ComparePicker from "@/components/ComparePicker";
import CompareHistoryChart, { type CompareHistoryDatum } from "@/components/CompareHistoryChart";
import { categoryArt } from "@/lib/categoryArt";
import { formatDate, formatDays, isStale, visaTitle } from "@/lib/format";
import { getAllLatest, getHistory, getVisaByCode, type LatestCombo } from "@/lib/queries";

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

/** One colour per slot, from the shared chart series. */
const COLORS = ["var(--series-1)", "var(--series-2)", "var(--series-4)"];

const PERCENTILES = [
  { label: "25% decided within", key: "percent_25" },
  { label: "50% decided within", key: "percent_50" },
  { label: "75% decided within", key: "percent_75" },
  { label: "90% decided within", key: "percent_90" },
] as const;

function comboValue(c: LatestCombo): string {
  return c.visa_stream_id ? `${c.code}:${c.visa_stream_id}` : c.code;
}

function comboLabel(c: LatestCombo): string {
  return `${c.code} ${c.visa_name}${c.stream_name ? ` (${c.stream_name})` : ""}`;
}

function chipLabel(c: LatestCombo): string {
  return `${c.code} ${c.stream_name ?? visaTitle(c.visa_name)}`;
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

  const chosen = unique.map((c, i) => ({
    combo: c,
    value: comboValue(c),
    color: COLORS[i],
    img: categoryArt(getVisaByCode(c.code)?.category_slug ?? "other").src,
  }));

  const scaleMax = Math.round(Math.max(...unique.map((c) => c.percent_90), 1) * 1.05);
  const pct = (d: number) => `${Math.min(100, (d / scaleMax) * 100)}%`;

  // History: one series per pick, keyed s0..s2, merged on collection time.
  const byTs = new Map<number, Record<string, number>>();
  chosen.forEach((ch, i) => {
    for (const p of getHistory(ch.combo.visa_type_id, ch.combo.visa_stream_id)) {
      const ts = new Date(p.collected_at).getTime();
      const row = byTs.get(ts) ?? {};
      row[`s${i}`] = p.percent_90;
      byTs.set(ts, row);
    }
  });
  const chartData = [...byTs.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([ts, rest]) => ({ ts, ...rest })) as CompareHistoryDatum[];

  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-3">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <CaretRightIcon size={12} aria-hidden />
        <span className="font-semibold text-ink">Compare</span>
      </nav>

      <section className="enter card-raised relative overflow-hidden p-5 sm:p-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/thiings/suitcase.webp"
          alt=""
          width={118}
          height={118}
          className="absolute top-4 right-7 hidden size-[118px] object-contain sm:block"
        />
        <div className="sm:pr-[150px]">
          <h1 className="font-display text-4xl leading-none font-bold tracking-tight sm:text-5xl">
            Compare visas
          </h1>
          <p className="mt-3 max-w-[56ch] leading-relaxed text-ink-3">
            Put up to three visa streams side by side. Selections live in the link, so you can share
            a comparison.
          </p>
        </div>
        <div className="mt-5">
          <ComparePicker
            options={all.map((c) => ({
              value: comboValue(c),
              label: comboLabel(c),
              category: c.category_name,
            }))}
            picked={chosen.map((ch) => ({
              value: ch.value,
              label: chipLabel(ch.combo),
              color: ch.color,
            }))}
          />
        </div>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-ink-3">
          Common comparisons:
          {SUGGESTIONS.map((s) => (
            <Link key={s.href} href={s.href} className="font-semibold text-accent-text hover:underline">
              {s.label}
            </Link>
          ))}
        </p>
      </section>

      {chosen.length === 0 && (
        <div className="card px-6 py-10 text-center text-ink-2">
          Choose a visa above, or start from one of the common comparisons.
        </div>
      )}

      {chosen.length > 0 && (
        <section aria-label="Selected visas" className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {chosen.map(({ combo: c, value, color, img }) => (
            <article
              key={value}
              className="relative rounded-[22px] bg-surface p-5 sm:p-[22px]"
              style={{ boxShadow: `var(--shadow-1), inset 0 3px 0 ${color}` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img}
                alt=""
                width={64}
                height={64}
                className="absolute top-3 right-3.5 size-16 object-contain"
              />
              <p className="text-xs font-bold tracking-wide text-accent-text uppercase">
                Subclass {c.code}
              </p>
              <h2 className="mt-1 pr-[70px] font-display text-[21px] leading-[1.1] font-bold tracking-tight">
                <Link
                  href={`/visa/${c.code}${c.visa_stream_id ? `/stream/${c.visa_stream_id}` : ""}`}
                  className="hover:text-accent-text"
                >
                  {visaTitle(c.visa_name)}
                </Link>
              </h2>
              <p className="mt-1 text-[13px] text-ink-3">
                {c.stream_name ? `${c.stream_name} stream` : "Single stream"}
              </p>
              <p className="mt-4 font-display text-4xl font-bold tracking-tight">
                {formatDays(c.percent_90)}
              </p>
              <p className="text-[13px] text-ink-3">until 9 in 10 are decided</p>

              <div
                className="relative mt-4 h-5"
                role="img"
                aria-label={`Half of applications within ${c.percent_50} days, 90% within ${c.percent_90} days`}
              >
                <span className="absolute inset-x-0 top-2 h-1 rounded-full bg-soft" />
                {c.percent_25 !== null && c.percent_75 !== null && (
                  <span
                    className="absolute top-[3px] h-3.5 rounded-[5px] bg-gold/55"
                    style={{
                      left: pct(c.percent_25),
                      width: `calc(${pct(c.percent_75)} - ${pct(c.percent_25)})`,
                    }}
                  />
                )}
                <span
                  className="absolute top-0 h-5 w-[3px] -translate-x-1/2 rounded-sm bg-ink"
                  style={{ left: pct(c.percent_50) }}
                />
                <span
                  className="absolute top-1 size-3 -translate-x-1/2 rounded-full ring-3 ring-surface"
                  style={{ left: pct(c.percent_90), background: color }}
                />
              </div>
              <p className="mt-1 text-[11px] text-ink-3">
                Same scale on every card, 0 to {scaleMax} days
              </p>
              <p className={`mt-3.5 text-xs text-ink-3 ${isStale(c.collected_at) ? "italic" : ""}`}>
                Measured {formatDate(c.collected_at)}
              </p>
            </article>
          ))}
        </section>
      )}

      {chosen.length > 0 && (
        <section aria-labelledby="head-to-head" className="card px-5 pt-5 pb-2.5 sm:px-[22px]">
          <h2 id="head-to-head" className="font-display text-lg font-semibold">
            Head to head{" "}
            <span className="font-sans text-xs font-medium text-ink-3">
              · gold marks the fastest at each point
            </span>
          </h2>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="text-[11px] tracking-wider text-ink-3 uppercase">
                  <th scope="col" className="w-[180px] py-2 text-left font-semibold">
                    Share decided
                  </th>
                  {chosen.map((ch) => (
                    <th key={ch.value} scope="col" className="py-2 pr-2 pl-4 text-right font-semibold">
                      {chipLabel(ch.combo)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERCENTILES.map((p) => {
                  const vals = chosen.map((ch) => ch.combo[p.key]);
                  const known = vals.filter((x): x is number => x !== null);
                  const min = known.length ? Math.min(...known) : null;
                  return (
                    <tr key={p.key} className="border-t border-hairline">
                      <th scope="row" className="py-2.5 text-left font-semibold">
                        {p.label}
                      </th>
                      {vals.map((x, i) => {
                        const best = x !== null && x === min && chosen.length > 1;
                        return (
                          <td key={chosen[i].value} className="py-2.5 text-right">
                            <span
                              className={`rounded-[7px] px-2 py-1 ${best ? "bg-gold/30 font-bold" : "font-medium"}`}
                            >
                              {x === null ? "n/a" : formatDays(x)}
                              {best && <span className="sr-only"> (fastest)</span>}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {chosen.length > 0 && chartData.length > 1 && (
        <figure className="card m-0 p-5 sm:p-[22px]">
          <figcaption>
            <span className="block font-display text-lg font-semibold">History, side by side</span>
            <span className="mt-0.5 block text-[13px] text-ink-3">
              Days until 90% of applications are decided, per collection date.
            </span>
          </figcaption>
          <CompareHistoryChart
            data={chartData}
            series={chosen.map((ch, i) => ({
              key: `s${i}`,
              label: chipLabel(ch.combo),
              color: ch.color,
            }))}
          />
        </figure>
      )}
    </div>
  );
}

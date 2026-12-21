import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import AnalyticsTrends, {
  type AnalyticsTrendCategory,
  type AnalyticsTrendDatum,
} from "@/components/AnalyticsTrends";
import { categoryArt } from "@/lib/categoryArt";
import { formatDate, formatDays } from "@/lib/format";
import {
  getCategoryComparison,
  getDistribution,
  getKpis,
  getTrends,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Analytics: trends across all Australian visas",
  description:
    "Processing time trends, category comparison and distribution across all tracked Australian visa subclasses.",
  alternates: { canonical: "/analytics" },
};

/** One line colour per category, from the shared series palette. */
const LINE_COLOR: Record<string, string> = {
  visitor: "var(--series-4)",
  study: "var(--series-2)",
  family: "var(--series-3)",
  work: "var(--series-1)",
  other: "var(--series-5)",
};

const monthYear = (iso: string) =>
  new Date(iso).toLocaleDateString("en-AU", { month: "short", year: "numeric", timeZone: "UTC" });

export default function AnalyticsPage() {
  const kpis = getKpis();
  const comparison = getCategoryComparison();
  const distribution = getDistribution();
  const trends = getTrends();

  const slugByName = new Map(comparison.map((c) => [c.category, c.slug]));

  const trendData = trends.points.map(({ date, ...rest }) => ({
    ts: new Date(date).getTime(),
    ...rest,
  })) as AnalyticsTrendDatum[];

  const lastPoint = trends.points[trends.points.length - 1];
  const trendCategories: AnalyticsTrendCategory[] = trends.categories.map((name) => {
    const slug = slugByName.get(name) ?? "other";
    const now = lastPoint?.[name];
    return {
      name,
      img: categoryArt(slug).src,
      color: LINE_COLOR[slug] ?? "var(--series-5)",
      now: typeof now === "number" ? now : null,
    };
  });

  // Say so when Home Affairs published nothing for a long stretch.
  let gapNote: string | null = null;
  let widest = 0;
  for (let i = 1; i < trends.points.length; i++) {
    const a = trends.points[i - 1].date;
    const b = trends.points[i].date;
    const days = (Date.parse(b) - Date.parse(a)) / 86_400_000;
    if (days > 90 && days > widest) {
      widest = days;
      gapNote = `No data published ${monthYear(a)} to ${monthYear(b)}`;
    }
  }

  const catMax = Math.max(...comparison.map((c) => c.median_90), 1);
  const distMax = Math.max(...distribution.map((b) => b.count), 1);
  const totalStreams = distribution.reduce((s, b) => s + b.count, 0);
  const overYear = distribution[distribution.length - 1];

  const figures = [
    {
      value: formatDays(kpis.medianDays),
      label: <>Median wait until 90% of applications are decided</>,
      strong: true,
    },
    kpis.fastest && {
      value: formatDays(kpis.fastest.days),
      label: (
        <>
          Fastest category:{" "}
          <Link href={`/categories/${kpis.fastest.slug}`} className="font-bold text-accent-text hover:underline">
            {kpis.fastest.name}
          </Link>
        </>
      ),
    },
    kpis.slowest && {
      value: formatDays(kpis.slowest.days),
      label: (
        <>
          Slowest category:{" "}
          <Link href={`/categories/${kpis.slowest.slug}`} className="font-bold text-accent-text hover:underline">
            {kpis.slowest.name}
          </Link>
        </>
      ),
    },
    {
      value: String(kpis.trackedStreams),
      label: (
        <>
          Visa streams with current data, last updated{" "}
          {kpis.lastUpdated ? formatDate(kpis.lastUpdated) : "n/a"}
        </>
      ),
    },
  ].filter(Boolean) as { value: string; label: React.ReactNode; strong?: boolean }[];

  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-3">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <CaretRightIcon size={12} aria-hidden />
        <span className="font-semibold text-ink">Analytics</span>
      </nav>

      <section className="enter card-raised p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="font-display text-4xl leading-none font-bold tracking-tight sm:text-5xl">
              Analytics
            </h1>
            <p className="mt-3 max-w-[52ch] text-base leading-normal text-ink-3">
              How processing times compare across categories and how they have moved since
              collection began in June 2025.
            </p>
          </div>
          <div aria-hidden className="flex items-end">
            {comparison.map((c) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={c.category_id}
                src={categoryArt(c.slug).src}
                alt=""
                width={62}
                height={62}
                className="-ml-1.5 size-[62px] object-contain"
              />
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {figures.map((f, i) => (
            <div
              key={i}
              className={`rounded-[14px] p-4 ${f.strong ? "bg-accent text-surface" : "bg-soft"}`}
            >
              <p className="font-display text-[28px] font-bold tracking-tight">{f.value}</p>
              <p className={`mt-1 text-[13px] ${f.strong ? "opacity-85" : "text-ink-3"}`}>{f.label}</p>
            </div>
          ))}
        </div>
      </section>

      <figure className="enter enter-2 card m-0 p-5 sm:p-6">
        <figcaption>
          <span className="block font-display text-xl font-semibold">Trend by category</span>
          <span className="mt-0.5 block text-[13px] text-ink-3">
            Median days until 90% of applications in each category are decided, per collection
            date. Tap a category to highlight it.
          </span>
        </figcaption>
        <AnalyticsTrends data={trendData} categories={trendCategories} gapNote={gapNote} />
      </figure>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section aria-labelledby="compared" className="card p-5 sm:p-6">
          <h2 id="compared" className="font-display text-xl font-semibold">
            Categories compared today
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-3">
            Median of the latest measurement for every stream in the category. Gold: 50% decided.
            Green: 90% decided.
          </p>
          <ul className="mt-1">
            {comparison.map((c) => (
              <li key={c.category_id}>
                <Link
                  href={`/categories/${c.slug}`}
                  className="group mt-2.5 grid grid-cols-[40px_1fr] items-center gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-soft"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={categoryArt(c.slug).src}
                    alt=""
                    width={40}
                    height={40}
                    className="size-10 object-contain transition-transform group-hover:-rotate-6"
                  />
                  <span>
                    <span className="flex justify-between gap-2 text-[13px] font-semibold">
                      <span>
                        {c.category}{" "}
                        <span className="font-medium text-ink-3">· {c.visa_count} streams</span>
                      </span>
                      <span className="whitespace-nowrap">
                        <span className="text-ink-3">{c.median_50}d</span> · {c.median_90}d
                      </span>
                    </span>
                    <span className="relative mt-1.5 block h-2.5 rounded-full bg-soft" aria-hidden>
                      <span
                        className="absolute inset-y-0 left-0 rounded-full bg-accent"
                        style={{ width: `${(c.median_90 / catMax) * 100}%` }}
                      />
                      <span
                        className="absolute inset-y-0 left-0 rounded-full bg-gold"
                        style={{ width: `${(c.median_50 / catMax) * 100}%` }}
                      />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer font-semibold text-ink-2 hover:text-ink">
              View as a table
            </summary>
            <div className="mt-3 overflow-x-auto rounded-xl ring-1 ring-hairline">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-ink-3">
                    <th className="px-4 py-2.5 font-semibold">Category</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Streams</th>
                    <th className="px-4 py-2.5 text-right font-semibold">50% decided</th>
                    <th className="px-4 py-2.5 text-right font-semibold">90% decided</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline border-t border-hairline">
                  {comparison.map((c) => (
                    <tr key={c.category_id}>
                      <td className="px-4 py-2.5">
                        <Link href={`/categories/${c.slug}`} className="hover:text-accent-text">
                          {c.category}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-right text-ink-2">{c.visa_count}</td>
                      <td className="px-4 py-2.5 text-right">{c.median_50}d</td>
                      <td className="px-4 py-2.5 text-right">{c.median_90}d</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>

        <section aria-labelledby="distribution" className="card p-5 sm:p-6">
          <h2 id="distribution" className="font-display text-xl font-semibold">
            Where waits fall today
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-3">
            Number of visa streams whose current 90% time falls in each range.
          </p>
          <div className="mt-4.5 grid grid-cols-6 items-end gap-2">
            {distribution.map((b, i) => {
              const longest = i === distribution.length - 1;
              return (
                <div key={b.range}>
                  <div className="flex h-[180px] flex-col justify-end">
                    <span className="text-center font-display text-lg font-bold">{b.count}</span>
                    <span
                      aria-hidden
                      className="mt-1 block rounded-t-lg rounded-b-[3px]"
                      style={{
                        height: `${Math.max((b.count / distMax) * 140, 4)}px`,
                        background: longest ? "var(--series-3)" : "var(--accent)",
                      }}
                    />
                  </div>
                  <p className="mt-2 text-center text-xs leading-tight text-ink-3">
                    {b.range.replace("-", "–").replace("1 year+", "1 year +")}
                  </p>
                </div>
              );
            })}
          </div>
          {overYear && totalStreams > 0 && (
            <p className="mt-4 text-[13px] leading-normal text-ink-3">
              {overYear.count} of {totalStreams} streams (
              {Math.round((overYear.count / totalStreams) * 100)}%) take more than a year to decide
              9 in 10 applications.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

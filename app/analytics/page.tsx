import type { Metadata } from "next";
import Link from "next/link";
import ComparisonChart from "@/components/charts/ComparisonChart";
import DistributionChart from "@/components/charts/DistributionChart";
import TrendsChart from "@/components/charts/TrendsChart";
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

export default function AnalyticsPage() {
  const kpis = getKpis();
  const comparison = getCategoryComparison();
  const distribution = getDistribution();
  const trends = getTrends();

  const trendData = trends.points.map(({ date, ...rest }) => ({
    ts: new Date(date).getTime(),
    ...rest,
  })) as ({ ts: number } & Record<string, number>)[];

  return (
    <div className="space-y-14">
      <header className="max-w-2xl space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-ink md:text-4xl">
          Analytics
        </h1>
        <p className="text-lg leading-relaxed text-ink-2">
          How processing times compare across categories and how they have
          moved since collection began in June 2025.
        </p>
      </header>

      <section
        aria-label="Key figures"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline lg:grid-cols-4"
      >
        <div className="bg-surface p-5">
          <p className="font-mono text-2xl text-ink tabular-nums">
            {formatDays(kpis.medianDays)}
          </p>
          <p className="mt-1 text-sm text-ink-2">
            Median wait until 90% of applications are processed
          </p>
        </div>
        <div className="bg-surface p-5">
          {kpis.fastest && (
            <>
              <p className="font-mono text-2xl text-ink tabular-nums">
                {formatDays(kpis.fastest.days)}
              </p>
              <p className="mt-1 text-sm text-ink-2">
                Fastest category:{" "}
                <Link
                  href={`/categories/${kpis.fastest.slug}`}
                  className="text-accent-text hover:underline"
                >
                  {kpis.fastest.name}
                </Link>
              </p>
            </>
          )}
        </div>
        <div className="bg-surface p-5">
          {kpis.slowest && (
            <>
              <p className="font-mono text-2xl text-ink tabular-nums">
                {formatDays(kpis.slowest.days)}
              </p>
              <p className="mt-1 text-sm text-ink-2">
                Slowest category:{" "}
                <Link
                  href={`/categories/${kpis.slowest.slug}`}
                  className="text-accent-text hover:underline"
                >
                  {kpis.slowest.name}
                </Link>
              </p>
            </>
          )}
        </div>
        <div className="bg-surface p-5">
          <p className="font-mono text-2xl text-ink tabular-nums">
            {kpis.trackedStreams}
          </p>
          <p className="mt-1 text-sm text-ink-2">
            Visa streams with current data, last updated{" "}
            {kpis.lastUpdated ? formatDate(kpis.lastUpdated) : "n/a"}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="max-w-2xl">
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            Trend by category
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            Median days until 90% of applications in each category are
            processed, per collection date.
          </p>
        </div>
        <TrendsChart data={trendData} categories={trends.categories} />
      </section>

      <section className="space-y-4">
        <div className="max-w-2xl">
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            Categories compared today
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            Median of the latest measurement for every visa stream in the
            category.
          </p>
        </div>
        <ComparisonChart
          data={comparison.map((c) => ({
            category: c.category,
            median_50: c.median_50,
            median_90: c.median_90,
          }))}
        />
        <details className="text-sm">
          <summary className="cursor-pointer text-ink-2 hover:text-ink">
            View as a table
          </summary>
          <div className="mt-3 overflow-x-auto rounded-xl border border-hairline bg-surface">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="px-4 py-2.5 font-medium">Category</th>
                  <th className="px-4 py-2.5 text-right font-medium">Streams</th>
                  <th className="px-4 py-2.5 text-right font-medium">
                    Median, 50% processed
                  </th>
                  <th className="px-4 py-2.5 text-right font-medium">
                    Median, 90% processed
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline border-t border-hairline">
                {comparison.map((c) => (
                  <tr key={c.category_id}>
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/categories/${c.slug}`}
                        className="text-ink hover:text-accent-text"
                      >
                        {c.category}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-ink-2 tabular-nums">
                      {c.visa_count}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-ink tabular-nums">
                      {c.median_50}d
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-ink tabular-nums">
                      {c.median_90}d
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <section className="space-y-4">
        <div className="max-w-2xl">
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            Where waits fall today
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            Number of visa streams whose current 90% processing time falls in
            each range.
          </p>
        </div>
        <DistributionChart
          data={distribution.map((d) => ({ range: d.range, count: d.count }))}
        />
      </section>
    </div>
  );
}

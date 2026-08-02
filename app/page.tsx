import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import DeltaBadge from "@/components/DeltaBadge";
import SearchBox from "@/components/SearchBox";
import { formatDate, formatDays } from "@/lib/format";
import {
  getAllVisas,
  getCategories,
  getCategoryComparison,
  getKpis,
  getLatestTimesForVisa,
  getMovers,
  getOverallTrend,
  getVisaByCode,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

const POPULAR_CODES = ["600", "500", "485", "482", "189", "190", "820", "143"];

function Sparkline({ points }: { points: { date: string; median_90: number }[] }) {
  if (points.length < 2) return null;
  const w = 480;
  const h = 180;
  const pad = 8;
  const ts = points.map((p) => new Date(p.date).getTime());
  const vals = points.map((p) => p.median_90);
  const [t0, t1] = [Math.min(...ts), Math.max(...ts)];
  const [v0, v1] = [Math.min(...vals), Math.max(...vals)];
  const x = (t: number) => pad + ((t - t0) / (t1 - t0)) * (w - pad * 2);
  const y = (v: number) => h - pad - ((v - v0) / (v1 - v0 || 1)) * (h - pad * 2);
  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(ts[i]).toFixed(1)},${y(vals[i]).toFixed(1)}`)
    .join("");
  const last = points[points.length - 1];
  const first = points[0];
  const change = last.median_90 - first.median_90;

  return (
    <figure className="enter enter-4 rounded-2xl border border-hairline bg-surface p-5">
      <figcaption className="flex items-baseline justify-between gap-2 text-sm text-ink-2">
        <span>Median time to process 90% of applications</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="mt-3 w-full"
        role="img"
        aria-label={`Median processing time trend, currently ${last.median_90} days`}
      >
        <path d={d} fill="none" stroke="var(--series-1)" strokeWidth="2" strokeLinecap="round" />
        <circle cx={x(ts[ts.length - 1])} cy={y(last.median_90)} r="4" fill="var(--series-1)" />
      </svg>
      <p className="mt-2 flex items-baseline justify-between font-mono text-sm tabular-nums">
        {change !== 0 ? (
          <DeltaBadge days={change} baselineAt={first.date} className="text-xs" />
        ) : (
          <span />
        )}
        <span className="text-ink">
          {last.median_90} days
          <span className="ml-2 text-ink-3">as of {formatDate(last.date)}</span>
        </span>
      </p>
    </figure>
  );
}

export default function Home() {
  const kpis = getKpis();
  const categories = getCategories();
  const comparison = new Map(getCategoryComparison().map((c) => [c.category_id, c]));
  const visas = getAllVisas();
  const trend = getOverallTrend();
  const movers = getMovers(5);

  const popular = POPULAR_CODES.flatMap((code) => {
    const visa = getVisaByCode(code);
    if (!visa) return [];
    const times = getLatestTimesForVisa(visa.id);
    if (!times.length) return [];
    const p90s = times.map((t) => t.percent_90);
    return [{ visa, min: Math.min(...p90s), max: Math.max(...p90s) }];
  });

  return (
    <div className="space-y-16">
      <section className="grid items-center gap-10 lg:grid-cols-[1fr_minmax(0,440px)]">
        <div className="space-y-6">
          <h1 className="enter max-w-xl text-4xl font-semibold tracking-tight text-ink md:text-5xl">
            How long will your{" "}
            <span className="text-accent-text">Australian visa</span> take?
          </h1>
          <p className="enter enter-2 max-w-lg text-lg leading-relaxed text-ink-2">
            Current and historical processing times for {kpis.trackedVisas}{" "}
            visa subclasses, collected daily from the Department of Home
            Affairs.
          </p>
          <div className="enter enter-3">
            <SearchBox
              visas={visas.map((v) => ({
                code: v.code,
                name: v.name,
                category_name: v.category_name,
              }))}
            />
          </div>
        </div>
        <Sparkline points={trend} />
      </section>

      <section aria-label="Key figures" className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline sm:grid-cols-4">
        {[
          { label: "Visas tracked", value: String(kpis.trackedVisas) },
          { label: "Streams tracked", value: String(kpis.trackedStreams) },
          {
            label: "Median wait, 90% processed",
            value: formatDays(kpis.medianDays),
          },
          {
            label: "Last updated",
            value: kpis.lastUpdated ? formatDate(kpis.lastUpdated) : "n/a",
          },
        ].map((s) => (
          <div key={s.label} className="bg-surface p-5">
            <p className="font-mono text-xl text-ink tabular-nums">{s.value}</p>
            <p className="mt-1 text-sm text-ink-2">{s.label}</p>
          </div>
        ))}
      </section>

      <section>
        <h2 className="text-2xl font-semibold tracking-tight text-ink">
          Browse by category
        </h2>
        <ul className="mt-6 divide-y divide-hairline border-y border-hairline">
          {categories.map((c) => {
            const stat = comparison.get(c.id);
            return (
              <li key={c.id}>
                <Link
                  href={`/categories/${c.slug}`}
                  className="group flex flex-col gap-1 py-5 transition-colors sm:flex-row sm:items-center sm:gap-6"
                >
                  <div className="flex-1">
                    <p className="font-medium text-ink group-hover:text-accent-text">
                      {c.name}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-2">{c.description}</p>
                  </div>
                  <div className="flex items-center gap-6 text-sm">
                    <span className="text-ink-3">{c.visa_count} visas</span>
                    {stat && (
                      <span className="font-mono text-ink-2 tabular-nums">
                        typ. {formatDays(stat.median_90)}
                      </span>
                    )}
                    <ArrowRightIcon
                      size={16}
                      aria-hidden
                      className="text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-accent-text"
                    />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {movers.length > 0 && (
        <section>
          <h2 className="text-2xl font-semibold tracking-tight text-ink">
            Moving right now
          </h2>
          <p className="mt-1 max-w-lg text-sm text-ink-2">
            Largest changes in the time to process 90% of applications since
            the previous measurement.
          </p>
          <ul className="mt-6 divide-y divide-hairline border-y border-hairline">
            {movers.map((m) => (
              <li key={`${m.visa_type_id}-${m.visa_stream_id ?? "base"}`}>
                <Link
                  href={`/visa/${m.code}${m.visa_stream_id ? `/stream/${m.visa_stream_id}` : ""}`}
                  className="group flex items-center gap-4 py-3.5 text-sm"
                >
                  <span className="w-10 shrink-0 font-mono text-ink-3 tabular-nums">
                    {m.code}
                  </span>
                  <span className="flex-1 truncate text-ink group-hover:text-accent-text">
                    {m.visa_name}
                    {m.stream_name && (
                      <span className="text-ink-3"> ({m.stream_name})</span>
                    )}
                  </span>
                  <span className="hidden font-mono text-ink-2 tabular-nums sm:inline">
                    now {m.percent_90}d
                  </span>
                  <DeltaBadge days={m.d90} baselineAt={m.baseline_at} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight text-ink">
            Frequently checked visas
          </h2>
          <Link
            href="/analytics"
            className="text-sm text-accent-text underline-offset-2 hover:underline"
          >
            See all analytics
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {popular.map(({ visa, min, max }) => (
            <Link
              key={visa.code}
              href={`/visa/${visa.code}`}
              className="group rounded-xl border border-hairline bg-surface p-4 transition-colors hover:border-accent"
            >
              <p className="font-mono text-xs text-ink-3 tabular-nums">
                Subclass {visa.code}
              </p>
              <p className="mt-1 font-medium text-ink group-hover:text-accent-text">
                {visa.name}
              </p>
              <p className="mt-3 text-sm text-ink-2">
                90% within{" "}
                <span className="font-mono tabular-nums">
                  {min === max
                    ? formatDays(max)
                    : `${formatDays(min)} to ${formatDays(max)}`}
                </span>
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

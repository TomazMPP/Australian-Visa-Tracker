import Link from "next/link";
import FeaturedVisa, { type FeaturedVisaData } from "@/components/FeaturedVisa";
import { categoryArt } from "@/lib/categoryArt";
import { formatDate, formatDays, visaTitle } from "@/lib/format";
import {
  getCategoryComparison,
  getDistribution,
  getKpis,
  getLatestTimesForVisa,
  getMovers,
  getOverallTrend,
  getVisaByCode,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

const POPULAR_CODES = ["500", "600", "485", "482", "189", "190", "820", "143"];

function TrendPanel({ points }: { points: { date: string; median_90: number }[] }) {
  if (points.length < 2) return null;
  const w = 560;
  const h = 200;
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
  const first = points[0];
  const last = points[points.length - 1];
  const month = (iso: string) =>
    new Date(iso).toLocaleDateString("en-AU", { month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <figure className="enter enter-2 card m-0 p-5 sm:p-6">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-display text-lg font-semibold">Typical 90% wait, all visas</span>
        <span className="font-display text-[22px] font-bold whitespace-nowrap">
          {last.median_90} days
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="mt-3.5 block w-full"
        role="img"
        aria-label={`Median time to process 90% of applications, ${month(first.date)} to ${month(
          last.date
        )}, now ${last.median_90} days`}
      >
        <path d={`M0,50H${w}M0,100H${w}M0,150H${w}`} stroke="var(--hairline)" />
        <path
          d={d}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle
          cx={x(ts[ts.length - 1])}
          cy={y(last.median_90)}
          r="6"
          fill="var(--gold)"
          stroke="var(--accent)"
          strokeWidth="2"
        />
      </svg>
      <p className="mt-2 flex justify-between text-xs font-semibold text-ink-3">
        <span>{month(first.date)}</span>
        <span>{month(last.date)}</span>
      </p>
    </figure>
  );
}

export default function Home() {
  const kpis = getKpis();
  const comparison = getCategoryComparison();
  const trend = getOverallTrend();
  const movers = getMovers(5);
  const distribution = getDistribution();

  const featured: FeaturedVisaData[] = POPULAR_CODES.flatMap((code) => {
    const visa = getVisaByCode(code);
    if (!visa) return [];
    const times = getLatestTimesForVisa(visa.id);
    if (!times.length) return [];
    const p90s = times.map((t) => t.percent_90);
    return [
      {
        code,
        name: visaTitle(visa.name),
        category: visa.category_name,
        img: categoryArt(visa.category_slug).src,
        streams: times.length,
        p50: Math.min(...times.map((t) => t.percent_50)),
        lo90: Math.min(...p90s),
        hi90: Math.max(...p90s),
      },
    ];
  });

  const catMax = Math.max(...comparison.map((c) => c.median_90), 1);
  const distMax = Math.max(...distribution.map((b) => b.count), 1);
  const streams = distribution.reduce((s, b) => s + b.count, 0);

  return (
    <div className="space-y-4">
      <h1 className="sr-only">
        Australian visa processing times for {kpis.trackedVisas} subclasses
      </h1>
      <FeaturedVisa
        visas={featured}
        initial={featured[0]?.code ?? ""}
        today={new Date().toISOString().slice(0, 10)}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <TrendPanel points={trend} />

        <section aria-labelledby="by-category" className="enter enter-3 card p-5 sm:p-6">
          <h2 id="by-category" className="font-display text-lg font-semibold">
            By category
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-3">Gold bar: 50% decided. Green bar: 90% decided.</p>
          <ul className="mt-1">
            {comparison.map((c) => (
              <li key={c.category_id}>
                <Link
                  href={`/categories/${c.slug}`}
                  className="group mt-3 grid grid-cols-[34px_1fr] items-center gap-2.5 rounded-xl"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={categoryArt(c.slug).src}
                    alt=""
                    width={34}
                    height={34}
                    className="size-[34px] object-contain transition-transform group-hover:-rotate-6"
                  />
                  <span>
                    <span className="flex justify-between gap-2 text-[13px] font-semibold">
                      <span className="group-hover:text-accent-text">{c.category}</span>
                      <span className="text-ink-3">
                        {c.median_50}d · <span className="text-ink">{c.median_90}d</span>
                      </span>
                    </span>
                    <span className="relative mt-1.5 block h-2 rounded-full bg-soft" aria-hidden>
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
        </section>
      </div>

      {movers.length > 0 && (
        <section aria-labelledby="movers" className="enter enter-4 card px-5 pt-5 pb-2 sm:px-6">
          <h2 id="movers" className="font-display text-lg font-semibold">
            Moving right now
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-3">
            Largest changes in the 90% figure since the previous measurement.
          </p>
          <ul className="mt-2 sm:hidden">
            {movers.map((m) => {
              const slower = m.d90 > 0;
              const href = `/visa/${m.code}${m.visa_stream_id ? `/stream/${m.visa_stream_id}` : ""}`;
              return (
                <li key={`${m.visa_type_id}-${m.visa_stream_id ?? "base"}`} className="border-t border-hairline py-3">
                  <Link href={href} className="block">
                    <span className="block text-sm font-semibold">
                      {m.code} {m.visa_name}
                    </span>
                    {m.stream_name && <span className="block text-[13px] text-ink-3">{m.stream_name}</span>}
                    <span className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 text-[13px]">
                      <span className={`font-bold ${slower ? "text-bad" : "text-good"}`}>
                        {slower ? "▲" : "▼"} {Math.abs(m.d90)} days {slower ? "slower" : "faster"}
                      </span>
                      <span className="text-ink-3">
                        now {m.percent_90} days · since {formatDate(m.baseline_at)}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[620px] border-collapse text-[13px]">
              <thead>
                <tr className="text-left text-[11px] tracking-wider text-ink-3 uppercase">
                  <th className="py-2 pr-4 font-semibold">Code</th>
                  <th className="py-2 font-semibold">Visa and stream</th>
                  <th className="py-2 text-right font-semibold">Now</th>
                  <th className="py-2 text-right font-semibold">Change</th>
                  <th className="py-2 text-right font-semibold">Since</th>
                </tr>
              </thead>
              <tbody>
                {movers.map((m) => {
                  const slower = m.d90 > 0;
                  const href = `/visa/${m.code}${m.visa_stream_id ? `/stream/${m.visa_stream_id}` : ""}`;
                  return (
                    <tr key={`${m.visa_type_id}-${m.visa_stream_id ?? "base"}`} className="border-t border-hairline">
                      <td className="py-3 pr-4 font-bold">{m.code}</td>
                      <td className="py-3 pr-3">
                        <Link href={href} className="hover:text-accent-text">
                          {m.visa_name}
                          {m.stream_name && <span className="text-ink-3"> · {m.stream_name}</span>}
                        </Link>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">{m.percent_90} days</td>
                      <td
                        className={`py-3 text-right font-bold whitespace-nowrap ${slower ? "text-bad" : "text-good"}`}
                      >
                        {slower ? "▲" : "▼"} {Math.abs(m.d90)} days {slower ? "slower" : "faster"}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap text-ink-3">
                        {formatDate(m.baseline_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section aria-labelledby="distribution" className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="distribution" className="font-display text-lg font-semibold">
            How long the {streams} streams take
          </h2>
          <Link href="/analytics" className="text-sm font-semibold whitespace-nowrap text-accent-text hover:underline">
            All analytics
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-6 items-end gap-1.5 sm:gap-2.5">
          {distribution.map((b) => (
            <div key={b.range}>
              <div className="flex h-[96px] items-end sm:h-[120px]" aria-hidden>
                <span
                  className="block w-full rounded-t-lg rounded-b-[3px] bg-accent"
                  style={{ height: `${Math.max((b.count / distMax) * 100, 3)}%` }}
                />
              </div>
              <p className="mt-2 font-display text-base font-bold sm:text-lg">{b.count}</p>
              <p className="text-[11px] leading-tight text-ink-3 sm:text-xs">{b.range.replace("-", "–")}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="pt-2 text-sm text-ink-3">
        Typical wait for 90% of applications across all {kpis.trackedVisas} visas:{" "}
        <b className="text-ink">{formatDays(kpis.medianDays)}</b>.
      </p>
    </div>
  );
}

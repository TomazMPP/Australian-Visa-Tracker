import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretRightIcon, WarningIcon } from "@phosphor-icons/react/dist/ssr";
import JsonLd from "@/components/JsonLd";
import VisaEstimator from "@/components/VisaEstimator";
import VisaHistoryChart from "@/components/VisaHistoryChart";
import { categoryArt } from "@/lib/categoryArt";
import { daysSince, formatDate, formatDays, isStale, visaTitle } from "@/lib/format";
import {
  getDeltas,
  getHistory,
  getLatestTimesForVisa,
  getVisaByCode,
  getVisasByCategory,
} from "@/lib/queries";

const SITE_URL = "https://australianvisatracker.com";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ code: string; stream?: string[] }> };

function parseStreamId(stream: string[] | undefined): number | null {
  // Legacy URLs: /visa/600/stream/10 (stream 10) or /visa/600/stream (base).
  if (!stream || stream[0] !== "stream" || !stream[1]) return null;
  const id = Number(stream[1]);
  return Number.isInteger(id) ? id : null;
}

/** "Higher Education Sector" -> "Higher Education" for compact tabs. */
function shortStream(name: string | null): string {
  if (!name) return "Standard";
  return name.replace(/\s+Sector$/i, "");
}

function monthYear(ts: number): string {
  return new Date(ts).toLocaleDateString("en-AU", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code, stream } = await params;
  const visa = getVisaByCode(code);
  if (!visa) return {};
  const streamId = parseStreamId(stream);

  const latest = getLatestTimesForVisa(visa.id);
  const selected =
    latest.find((t) => t.visa_stream_id === streamId) ??
    latest.find((t) => t.visa_stream_id === null) ??
    latest[0];

  const description = selected
    ? `${visaTitle(visa.name)} (subclass ${visa.code}) processing time${
        selected.stream_name ? `, ${selected.stream_name} stream` : ""
      }: half of applications in ${formatDays(selected.percent_50)}, 90% in ${formatDays(
        selected.percent_90
      )} as of ${formatDate(selected.collected_at)}. Full history since June 2025.`
    : `Processing times for the ${visaTitle(visa.name)} (subclass ${visa.code}), tracked daily from Department of Home Affairs data.`;

  return {
    title: `${visaTitle(visa.name)} (subclass ${visa.code}) processing time`,
    description,
    alternates: {
      canonical: `/visa/${visa.code}${streamId ? `/stream/${streamId}` : ""}`,
    },
  };
}

export default async function VisaPage({ params }: Props) {
  const { code, stream } = await params;
  const visa = getVisaByCode(code);
  if (!visa) notFound();

  const latest = getLatestTimesForVisa(visa.id);
  const requestedStreamId = parseStreamId(stream);

  const selected =
    latest.find((t) => t.visa_stream_id === requestedStreamId) ??
    latest.find((t) => t.visa_stream_id === null) ??
    latest[0];

  const history = selected ? getHistory(visa.id, selected.visa_stream_id) : [];

  const chartData = history.map((h) => ({
    ts: new Date(h.collected_at).getTime(),
    p50: h.percent_50,
    p90: h.percent_90,
  }));

  // Longest stretch with no published data, called out under the chart.
  let gap: [number, number] | null = null;
  for (let i = 1; i < chartData.length; i++) {
    const span = chartData[i].ts - chartData[i - 1].ts;
    if (span > 90 * 86_400_000 && (!gap || span > gap[1] - gap[0])) {
      gap = [chartData[i - 1].ts, chartData[i].ts];
    }
  }

  const delta = selected
    ? getDeltas().find(
        (d) => d.visa_type_id === visa.id && d.visa_stream_id === selected.visa_stream_id
      )
    : undefined;

  const streams = latest.filter((t) => t.stream_name !== null);
  const showTabs = streams.length > 1 || (streams.length === 1 && latest.length > 1);
  const streamHref = (id: number | null) => `/visa/${visa.code}${id ? `/stream/${id}` : ""}`;
  const streamMax = Math.max(...latest.map((t) => t.percent_90), 1);

  const related = getVisasByCategory(visa.category_id)
    .filter((v) => v.id !== visa.id)
    .slice(0, 6);

  const title = visaTitle(visa.name);
  const art = categoryArt(visa.category_slug);

  const faq: { q: string; a: string }[] = selected
    ? [
        {
          q: `How long does the ${title} (subclass ${visa.code}) take to process?`,
          a: `As of ${formatDate(selected.collected_at)}, half of applications${
            selected.stream_name ? ` in the ${selected.stream_name} stream` : ""
          } are processed within ${formatDays(selected.percent_50)}, and 9 in 10 within ${formatDays(
            selected.percent_90
          )}, according to Department of Home Affairs figures.`,
        },
        {
          q: `Is the ${title} getting faster or slower?`,
          a: delta
            ? delta.d90 === 0
              ? `The time to process 90% of applications is unchanged between ${formatDate(delta.baseline_at)} and ${formatDate(selected.collected_at)}.`
              : `The time to process 90% of applications went ${delta.d90 > 0 ? "up" : "down"} by ${Math.abs(delta.d90)} days between ${formatDate(delta.baseline_at)} and ${formatDate(selected.collected_at)}.`
            : `There is no earlier measurement to compare against yet.`,
        },
        {
          q: `What do the 50% and 90% figures mean?`,
          a: `They are percentiles of recently decided applications: 50% means half of applications were finalised within that time, and 90% means 9 in 10 were. An individual application can take more or less time.`,
        },
      ]
    : [];

  // Range bar scale for the selected stream.
  const scale = selected ? selected.percent_90 * 1.05 : 1;
  const pct = (v: number) => `${Math.min(100, (v / scale) * 100)}%`;

  return (
    <div className="space-y-4">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
            {
              "@type": "ListItem",
              position: 2,
              name: visa.category_name,
              item: `${SITE_URL}/categories/${visa.category_slug}`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: `${title} (subclass ${visa.code})`,
              item: `${SITE_URL}/visa/${visa.code}`,
            },
          ],
        }}
      />
      {faq.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faq.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }}
        />
      )}

      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-3">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <CaretRightIcon size={12} aria-hidden />
        <Link href={`/categories/${visa.category_slug}`} className="hover:text-ink">
          {visa.category_name}
        </Link>
        <CaretRightIcon size={12} aria-hidden />
        <span className="font-semibold text-ink">Subclass {visa.code}</span>
      </nav>

      <section className="enter card-raised relative overflow-hidden p-5 sm:p-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={art.src}
          alt=""
          width={140}
          height={140}
          className="absolute top-3 right-5 hidden size-[140px] object-contain sm:block"
        />
        <div className="sm:pr-40">
          <p className="text-[13px] font-bold tracking-wide text-accent-text uppercase">
            Subclass {visa.code} · {visa.category_name}
          </p>
          <h1 className="mt-1.5 font-display text-4xl leading-none font-bold tracking-[-0.035em] text-balance sm:text-5xl">
            {title}
          </h1>
          <p className="mt-2.5 text-[15px] text-ink-3">
            {latest.length === 0
              ? "No processing times published yet."
              : showTabs
                ? `${latest.length} streams tracked daily since June 2025. Pick yours:`
                : "Tracked daily since June 2025."}
          </p>
        </div>
        {showTabs && (
          <nav aria-label="Streams" className="mt-4 flex flex-wrap gap-1 rounded-[13px] bg-soft p-1">
            {latest.map((t) => {
              const isActive = t.visa_stream_id === (selected?.visa_stream_id ?? null);
              return (
                <Link
                  key={t.visa_stream_id ?? "base"}
                  href={streamHref(t.visa_stream_id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-10 flex-none items-center rounded-[9px] px-3.5 text-[13px] font-semibold transition-colors ${
                    isActive
                      ? "bg-surface text-ink shadow-[var(--shadow-1)]"
                      : "text-ink-3 hover:text-ink"
                  }`}
                >
                  {shortStream(t.stream_name)}
                </Link>
              );
            })}
          </nav>
        )}
      </section>

      {latest.length === 0 ? (
        <p className="card px-4 py-10 text-center text-ink-2">
          Home Affairs does not currently publish processing times for this visa, and none have
          been recorded yet.
        </p>
      ) : (
        selected && (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section aria-label="Current processing times" className="card p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold">
                  {selected.stream_name ?? title}
                </h2>
                <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                  {[
                    { label: "25% decided within", value: selected.percent_25 },
                    { label: "50% decided within", value: selected.percent_50 },
                    { label: "75% decided within", value: selected.percent_75 },
                    { label: "90% decided within", value: selected.percent_90, strong: true },
                  ].map((tile) => (
                    <div
                      key={tile.label}
                      className={`rounded-[14px] px-4 py-3.5 ${
                        tile.strong ? "bg-accent text-surface" : "bg-soft text-ink"
                      }`}
                    >
                      <p className="text-xs font-semibold opacity-80">{tile.label}</p>
                      <p className="mt-1 font-display text-[22px] font-semibold tracking-tight whitespace-nowrap sm:text-[26px]">
                        {tile.value == null ? "n/a" : formatDays(tile.value)}
                      </p>
                    </div>
                  ))}
                </div>

                <div
                  className="relative mt-5 h-6"
                  role="img"
                  aria-label={`Half of applications within ${selected.percent_50} days, 90% within ${selected.percent_90} days`}
                >
                  <span className="absolute inset-x-0 top-2.5 h-1 rounded-full bg-soft" />
                  {selected.percent_25 !== null && selected.percent_75 !== null && (
                    <span
                      className="absolute top-1 h-4 rounded-[5px] bg-gold/55"
                      style={{
                        left: pct(selected.percent_25),
                        width: `calc(${pct(selected.percent_75)} - ${pct(selected.percent_25)})`,
                        minWidth: "3px",
                      }}
                    />
                  )}
                  <span
                    className="absolute top-0 h-6 w-[3px] -translate-x-1/2 rounded-sm bg-ink"
                    style={{ left: pct(selected.percent_50) }}
                  />
                  <span
                    className="absolute top-[5px] size-3.5 -translate-x-1/2 rounded-full bg-accent ring-[3px] ring-surface"
                    style={{ left: pct(selected.percent_90) }}
                  />
                </div>
                <p className="mt-1.5 text-xs text-ink-3">
                  Shaded: middle half of applications (25% to 75%). Line: half decided. Dot: 9 in
                  10 decided.
                </p>
                <p className="mt-3.5 text-sm leading-normal text-ink-3">
                  Measured {formatDate(selected.collected_at)}
                  {selected.stream_name ? <> for the {selected.stream_name} stream.</> : "."}
                  {delta && delta.d90 !== 0 && (
                    <>
                      {" "}
                      The 90% time is{" "}
                      <b className={delta.d90 > 0 ? "text-bad" : "text-good"}>
                        {delta.d90 > 0 ? "▲" : "▼"} {Math.abs(delta.d90)} days{" "}
                        {delta.d90 > 0 ? "slower" : "faster"}
                      </b>{" "}
                      compared with {formatDate(delta.baseline_at)}.
                    </>
                  )}
                </p>
              </section>

              {isStale(selected.collected_at) ? (
                <section className="card flex items-start gap-3 p-5 sm:p-6">
                  <WarningIcon size={22} aria-hidden className="mt-0.5 shrink-0 text-gold" />
                  <div>
                    <h2 className="font-display text-lg font-semibold">No fresh figures</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                      Home Affairs has not published new figures for this visa in{" "}
                      {daysSince(selected.collected_at)} days. The numbers here are the last known
                      measurement, so we don&rsquo;t project a decision date from them.
                    </p>
                  </div>
                </section>
              ) : (
                <VisaEstimator
                  p50={selected.percent_50}
                  p90={selected.percent_90}
                  streamName={selected.stream_name}
                />
              )}
            </div>

            <figure className="card m-0 p-5 sm:p-6">
              <figcaption className="flex flex-wrap items-baseline justify-between gap-3">
                <span className="font-display text-lg font-semibold">Processing time history</span>
                <span className="flex gap-4 text-xs font-semibold text-ink-3">
                  <span className="flex items-center gap-1.5">
                    <span aria-hidden className="inline-block h-[3px] w-3.5 rounded-sm bg-accent" />
                    90% decided
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span aria-hidden className="inline-block h-[3px] w-3.5 rounded-sm bg-gold" />
                    50% decided
                  </span>
                </span>
              </figcaption>
              <VisaHistoryChart data={chartData} />
              {gap && (
                <p className="mt-2 text-center text-xs font-semibold text-ink-3">
                  No data published {monthYear(gap[0])} to {monthYear(gap[1])}
                </p>
              )}
              {history.length >= 2 && (
                <details className="mt-3.5 text-sm">
                  <summary className="cursor-pointer font-semibold text-accent-text">
                    View history as a table
                  </summary>
                  <div className="mt-2.5 max-w-[520px] overflow-x-auto">
                    <table className="w-full min-w-[360px] text-[13px]">
                      <thead>
                        <tr className="text-left text-[11px] tracking-wider text-ink-3 uppercase">
                          <th className="py-1.5 font-semibold">Date</th>
                          <th className="py-1.5 text-right font-semibold">50% decided</th>
                          <th className="py-1.5 text-right font-semibold">90% decided</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...history].reverse().map((h) => (
                          <tr key={h.collected_at} className="border-t border-hairline">
                            <td className="py-2">{formatDate(h.collected_at)}</td>
                            <td className="py-2 text-right">{h.percent_50}d</td>
                            <td className="py-2 text-right font-semibold">{h.percent_90}d</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              )}
            </figure>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {latest.length > 1 && (
                <section aria-labelledby="all-streams" className="card p-5 sm:p-6">
                  <h2 id="all-streams" className="font-display text-lg font-semibold">
                    All {latest.length} streams, 90% decided
                  </h2>
                  <ul className="mt-1">
                    {latest.map((t) => {
                      const isActive = t.visa_stream_id === selected.visa_stream_id;
                      return (
                        <li key={t.visa_stream_id ?? "base"}>
                          <Link
                            href={streamHref(t.visa_stream_id)}
                            aria-current={isActive ? "page" : undefined}
                            className={`mt-2 block rounded-[10px] px-2.5 py-2 transition-colors ${
                              isActive ? "bg-gold/20" : "hover:bg-soft"
                            }`}
                          >
                            <span className="flex justify-between gap-3 text-[13px] font-semibold">
                              <span>{t.stream_name ?? "Standard"}</span>
                              <span className="whitespace-nowrap">{t.percent_90} days</span>
                            </span>
                            <span className="mt-1.5 block h-2 rounded-full bg-soft" aria-hidden>
                              <span
                                className="block h-2 rounded-full bg-accent"
                                style={{ width: `${(t.percent_90 / streamMax) * 100}%` }}
                              />
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {faq.length > 0 && (
                <section
                  aria-labelledby="faq"
                  className={`card p-5 sm:p-6 ${latest.length > 1 ? "" : "lg:col-span-2"}`}
                >
                  <h2 id="faq" className="font-display text-lg font-semibold">
                    Common questions
                  </h2>
                  {faq.map((f) => (
                    <div key={f.q} className="mt-4">
                      <h3 className="text-[15px] font-bold">{f.q}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{f.a}</p>
                    </div>
                  ))}
                </section>
              )}
            </div>
          </>
        )
      )}

      <section className="flex flex-wrap items-center gap-2.5 rounded-[22px] bg-soft px-5 py-4 sm:px-6">
        <span className="mr-2 font-display text-base font-semibold">
          More {visa.category_name.toLowerCase()}
        </span>
        {related.map((r) => (
          <Link
            key={r.id}
            href={`/visa/${r.code}`}
            className="rounded-[10px] bg-surface px-3.5 py-2 text-sm font-semibold shadow-[var(--shadow-1)] transition-colors hover:text-accent-text"
          >
            {r.code} {r.name}
          </Link>
        ))}
        <Link
          href={`/categories/${visa.category_slug}`}
          className="px-2 py-2 text-sm font-semibold text-accent-text hover:underline"
        >
          View all
        </Link>
        <Link
          href={`/compare?v=${visa.code}`}
          className="ml-auto rounded-[10px] bg-accent px-3.5 py-2 text-sm font-semibold text-surface transition-opacity hover:opacity-90"
        >
          Compare this visa
        </Link>
      </section>
    </div>
  );
}

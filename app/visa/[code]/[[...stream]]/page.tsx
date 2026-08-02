import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretRightIcon, WarningIcon } from "@phosphor-icons/react/dist/ssr";
import DeltaBadge from "@/components/DeltaBadge";
import Estimator from "@/components/Estimator";
import JsonLd from "@/components/JsonLd";
import RangeBar from "@/components/RangeBar";
import HistoryChart from "@/components/charts/HistoryChart";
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

  const history = selected
    ? getHistory(visa.id, selected.visa_stream_id)
    : [];

  const chartData = history.map((h) => ({
    ts: new Date(h.collected_at).getTime(),
    p50: h.percent_50,
    p90: h.percent_90,
  }));

  const delta = selected
    ? getDeltas().find(
        (d) =>
          d.visa_type_id === visa.id &&
          d.visa_stream_id === selected.visa_stream_id
      )
    : undefined;

  const streams = latest.filter((t) => t.stream_name !== null);
  const showTabs = streams.length > 1 || (streams.length === 1 && latest.length > 1);

  const related = getVisasByCategory(visa.category_id)
    .filter((v) => v.id !== visa.id)
    .slice(0, 6);

  const title = visaTitle(visa.name);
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

  return (
    <div className="space-y-8">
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
      <nav aria-label="Breadcrumb" className="text-sm text-ink-3">
        <Link href="/" className="hover:text-ink-2">
          Home
        </Link>
        <CaretRightIcon size={12} aria-hidden className="mx-1 inline" />
        <Link href={`/categories/${visa.category_slug}`} className="hover:text-ink-2">
          {visa.category_name}
        </Link>
        <CaretRightIcon size={12} aria-hidden className="mx-1 inline" />
        <span className="text-ink-2">Subclass {visa.code}</span>
      </nav>

      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-ink md:text-4xl">
          {visaTitle(visa.name)}
          <span className="ml-3 font-mono text-xl font-normal text-ink-3 tabular-nums">
            subclass {visa.code}
          </span>
        </h1>
      </header>

      {latest.length === 0 ? (
        <p className="rounded-xl border border-hairline px-4 py-10 text-center text-ink-2">
          Home Affairs does not currently publish processing times for this
          visa, and none have been recorded yet.
        </p>
      ) : (
        <>
          {showTabs && (
            <nav aria-label="Streams" className="flex flex-wrap gap-2">
              {latest.map((t) => {
                const isActive =
                  t.visa_stream_id === (selected?.visa_stream_id ?? null);
                return (
                  <Link
                    key={t.visa_stream_id ?? "base"}
                    href={`/visa/${visa.code}${t.visa_stream_id ? `/stream/${t.visa_stream_id}` : ""}`}
                    aria-current={isActive ? "page" : undefined}
                    className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                      isActive
                        ? "border-accent bg-accent/10 text-accent-text"
                        : "border-hairline text-ink-2 hover:border-baseline hover:text-ink"
                    }`}
                  >
                    {t.stream_name ?? "Standard"}
                  </Link>
                );
              })}
            </nav>
          )}

          {selected && (
            <>
              <section
                aria-label="Current processing times"
                className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-hairline bg-hairline lg:grid-cols-4"
              >
                {[
                  { label: "25% processed in", value: selected.percent_25 },
                  { label: "50% processed in", value: selected.percent_50 },
                  { label: "75% processed in", value: selected.percent_75 },
                  { label: "90% processed in", value: selected.percent_90 },
                ].map((tile) => (
                  <div key={tile.label} className="bg-surface p-5">
                    {tile.value == null ? (
                      <p className="text-xl text-ink-3">n/a</p>
                    ) : (
                      <p className="font-mono text-2xl text-ink tabular-nums">
                        {formatDays(tile.value)}
                      </p>
                    )}
                    <p className="mt-1 text-sm text-ink-2">{tile.label}</p>
                  </div>
                ))}
              </section>

              <div className="max-w-xl">
                <RangeBar
                  p25={selected.percent_25}
                  p50={selected.percent_50}
                  p75={selected.percent_75}
                  p90={selected.percent_90}
                  max={selected.percent_90 * 1.05}
                />
              </div>

              <p className="text-sm text-ink-2">
                Measured {formatDate(selected.collected_at)}
                {selected.stream_name ? (
                  <> for the {selected.stream_name} stream.</>
                ) : (
                  "."
                )}
                {delta && delta.d90 !== 0 && (
                  <>
                    {" "}
                    The 90% time is{" "}
                    <DeltaBadge days={delta.d90} baselineAt={delta.baseline_at} />{" "}
                    compared with {formatDate(delta.baseline_at)}.
                  </>
                )}
              </p>

              {isStale(selected.collected_at) && (
                <p className="flex items-start gap-2 rounded-xl border border-hairline bg-surface px-4 py-3 text-sm text-ink-2">
                  <WarningIcon
                    size={18}
                    aria-hidden
                    className="mt-0.5 shrink-0"
                    style={{ color: "var(--warn)" }}
                  />
                  Home Affairs has not published new figures for this visa in{" "}
                  {daysSince(selected.collected_at)} days. The numbers above are
                  the last known measurement.
                </p>
              )}

              {!isStale(selected.collected_at) && (
                <Estimator
                  p50={selected.percent_50}
                  p90={selected.percent_90}
                  streamName={selected.stream_name}
                />
              )}

              <section className="space-y-4">
                <h2 className="text-xl font-semibold tracking-tight text-ink">
                  Processing time history
                </h2>
                <HistoryChart data={chartData} />
                {history.length >= 2 && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-ink-2 hover:text-ink">
                      View history as a table
                    </summary>
                    <div className="mt-3 overflow-x-auto rounded-xl border border-hairline bg-surface">
                      <table className="w-full min-w-[420px] text-sm">
                        <thead>
                          <tr className="text-left text-xs text-ink-3">
                            <th className="px-4 py-2.5 font-medium">Date</th>
                            <th className="px-4 py-2.5 text-right font-medium">
                              50% processed
                            </th>
                            <th className="px-4 py-2.5 text-right font-medium">
                              90% processed
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline border-t border-hairline">
                          {[...history].reverse().map((h) => (
                            <tr key={h.collected_at}>
                              <td className="px-4 py-2.5 text-ink-2">
                                {formatDate(h.collected_at)}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-ink tabular-nums">
                                {h.percent_50}d
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-ink tabular-nums">
                                {h.percent_90}d
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                )}
              </section>

              {faq.length > 0 && (
                <section className="max-w-2xl space-y-5">
                  <h2 className="text-xl font-semibold tracking-tight text-ink">
                    Common questions
                  </h2>
                  {faq.map((f) => (
                    <div key={f.q}>
                      <h3 className="font-medium text-ink">{f.q}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-2">
                        {f.a}
                      </p>
                    </div>
                  ))}
                </section>
              )}
            </>
          )}
        </>
      )}

      {related.length > 0 && (
        <section className="border-t border-hairline pt-8">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-semibold tracking-tight text-ink">
              More {visa.category_name.toLowerCase()}
            </h2>
            <Link
              href={`/categories/${visa.category_slug}`}
              className="text-sm text-accent-text underline-offset-2 hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/visa/${r.code}`}
                className="rounded-lg border border-hairline px-3 py-1.5 text-sm text-ink-2 transition-colors hover:border-accent hover:text-accent-text"
              >
                <span className="font-mono text-ink-3 tabular-nums">{r.code}</span>{" "}
                {r.name}
              </Link>
            ))}
            <Link
              href={`/compare?v=${visa.code}`}
              className="rounded-lg border border-hairline px-3 py-1.5 text-sm text-accent-text transition-colors hover:border-accent"
            >
              Compare this visa
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

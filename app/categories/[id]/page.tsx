import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import CategoryStreamTable, { type CategoryStreamRow } from "@/components/CategoryStreamTable";
import JsonLd from "@/components/JsonLd";
import { categoryArt } from "@/lib/categoryArt";
import { formatDate, formatDays, isStale, visaTitle } from "@/lib/format";
import {
  getCategory,
  getCategoryComparison,
  getDeltas,
  getLatestTimesForCategory,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const category = getCategory(id);
  if (!category) return {};
  return {
    title: `${category.name}: current processing times`,
    description: `${category.description}. Latest 50% and 90% processing times for all ${category.visa_count} tracked subclasses.`,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { id } = await params;
  const category = getCategory(id);
  if (!category) notFound();

  const latest = getLatestTimesForCategory(category.id);
  const deltas = new Map(
    getDeltas().map((d) => [`${d.visa_type_id}-${d.visa_stream_id ?? "base"}`, d])
  );
  const stat = getCategoryComparison().find((c) => c.category_id === category.id);
  const art = categoryArt(category.slug);

  const rows: CategoryStreamRow[] = latest.map((r) => {
    const key = `${r.visa_type_id}-${r.visa_stream_id ?? "base"}`;
    const d = deltas.get(key);
    return {
      key,
      code: r.code,
      visaName: visaTitle(r.visa_name),
      streamName: r.stream_name,
      href: `/visa/${r.code}${r.visa_stream_id ? `/stream/${r.visa_stream_id}` : ""}`,
      p50: r.percent_50,
      p90: r.percent_90,
      d90: d ? d.d90 : null,
      baseline: d ? formatDate(d.baseline_at) : null,
      updated: formatDate(r.collected_at),
      stale: isStale(r.collected_at),
    };
  });

  const anyStale = rows.some((r) => r.stale);
  const fastest = rows.length ? rows.reduce((a, b) => (b.p90 < a.p90 ? b : a)) : null;
  const scaleMax = Math.max(...rows.map((r) => r.p90), 1);

  const figures = [
    { value: String(category.visa_count), label: "Visas" },
    { value: String(rows.length), label: "Streams tracked" },
    ...(stat
      ? [{ value: formatDays(stat.median_90), label: "Typical wait for 90% (median)", lead: true }]
      : []),
    ...(fastest
      ? [
          {
            value: formatDays(fastest.p90),
            label: `Fastest: ${fastest.code} ${fastest.streamName ?? fastest.visaName}`,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: "https://australianvisatracker.com",
            },
            {
              "@type": "ListItem",
              position: 2,
              name: category.name,
              item: `https://australianvisatracker.com/categories/${category.slug}`,
            },
          ],
        }}
      />
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-3">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <CaretRightIcon size={12} aria-hidden />
        <span className="font-semibold text-ink">{category.name}</span>
      </nav>

      <section className="enter card-raised relative overflow-hidden p-5 sm:p-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={art.src}
          alt=""
          width={150}
          height={150}
          className="absolute top-2.5 right-6 hidden size-[150px] object-contain sm:block"
        />
        <div className="sm:pr-[170px]">
          <p className="text-[13px] font-bold tracking-wide text-accent-text uppercase">Category</p>
          <h1 className="mt-1.5 font-display text-4xl leading-none font-bold tracking-tight text-balance sm:text-5xl">
            {category.name}
          </h1>
          <p className="mt-3 max-w-[56ch] text-base leading-normal text-ink-3">
            {category.description}.
          </p>
        </div>
        <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2.5">
          {figures.map((f) =>
            "lead" in f && f.lead ? (
              <div key={f.label} className="rounded-[14px] bg-accent p-4 text-surface">
                <p className="font-display text-[26px] font-bold">{f.value}</p>
                <p className="mt-0.5 text-[13px] opacity-85">{f.label}</p>
              </div>
            ) : (
              <div key={f.label} className="rounded-[14px] bg-soft p-4">
                <p className="font-display text-[26px] font-bold">{f.value}</p>
                <p className="mt-0.5 text-[13px] text-ink-3">{f.label}</p>
              </div>
            )
          )}
        </div>
      </section>

      {rows.length === 0 ? (
        <p className="card px-4 py-10 text-center text-ink-2">
          No processing times recorded for this category yet.
        </p>
      ) : (
        <section className="enter enter-2 card p-5 sm:p-6">
          <CategoryStreamTable rows={rows} scaleMax={scaleMax} />
          <p className="mt-3.5 text-[13px] text-ink-3">
            Bars use a log scale up to {scaleMax.toLocaleString("en-AU")} days.
            {anyStale &&
              " Italic dates mean Home Affairs has stopped publishing figures for that stream; the last known measurement is shown."}
          </p>
        </section>
      )}
    </div>
  );
}

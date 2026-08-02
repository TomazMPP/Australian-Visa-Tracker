import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";
import DeltaBadge from "@/components/DeltaBadge";
import JsonLd from "@/components/JsonLd";
import { formatDate, isStale } from "@/lib/format";
import { getCategory, getDeltas, getLatestTimesForCategory } from "@/lib/queries";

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

  const rows = getLatestTimesForCategory(category.id);
  const anyStale = rows.some((r) => isStale(r.collected_at));
  const deltas = new Map(
    getDeltas().map((d) => [`${d.visa_type_id}-${d.visa_stream_id ?? "base"}`, d])
  );

  return (
    <div className="space-y-8">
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
      <nav aria-label="Breadcrumb" className="text-sm text-ink-3">
        <Link href="/" className="hover:text-ink-2">
          Home
        </Link>
        <CaretRightIcon size={12} aria-hidden className="mx-1 inline" />
        <span className="text-ink-2">{category.name}</span>
      </nav>

      <header className="max-w-2xl space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight text-ink md:text-4xl">
          {category.name}
        </h1>
        <p className="text-lg leading-relaxed text-ink-2">{category.description}.</p>
      </header>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-hairline px-4 py-10 text-center text-ink-2">
          No processing times recorded for this category yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-hairline bg-surface">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="px-4 py-3 font-medium">Subclass</th>
                <th className="px-4 py-3 font-medium">Visa</th>
                <th className="px-4 py-3 font-medium">Stream</th>
                <th className="px-4 py-3 text-right font-medium">
                  50% processed in
                </th>
                <th className="px-4 py-3 text-right font-medium">
                  90% processed in
                </th>
                <th className="px-4 py-3 text-right font-medium">Change</th>
                <th className="px-4 py-3 text-right font-medium">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline border-t border-hairline">
              {rows.map((r) => (
                <tr key={`${r.visa_type_id}-${r.visa_stream_id ?? "base"}`} className="group">
                  <td className="px-4 py-3 font-mono text-ink-3 tabular-nums">
                    {r.code}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/visa/${r.code}${r.visa_stream_id ? `/stream/${r.visa_stream_id}` : ""}`}
                      className="font-medium text-ink hover:text-accent-text"
                    >
                      {r.visa_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-ink-2">{r.stream_name ?? ""}</td>
                  <td className="px-4 py-3 text-right font-mono text-ink tabular-nums">
                    {r.percent_50}d
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-ink tabular-nums">
                    {r.percent_90}d
                  </td>
                  <td className="px-4 py-3 text-right text-xs">
                    {(() => {
                      const d = deltas.get(
                        `${r.visa_type_id}-${r.visa_stream_id ?? "base"}`
                      );
                      return d ? (
                        <DeltaBadge days={d.d90} baselineAt={d.baseline_at} />
                      ) : null;
                    })()}
                  </td>
                  <td
                    className={`px-4 py-3 text-right text-xs whitespace-nowrap ${
                      isStale(r.collected_at) ? "text-ink-3 italic" : "text-ink-2"
                    }`}
                  >
                    {formatDate(r.collected_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {anyStale && (
        <p className="text-sm text-ink-3">
          Italic dates mean Home Affairs has stopped publishing figures for
          that visa; the last known measurement is shown.
        </p>
      )}
    </div>
  );
}

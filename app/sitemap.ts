import type { MetadataRoute } from "next";
import {
  getAllLatest,
  getAllVisas,
  getCategories,
  getLastUpdated,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

const BASE = "https://australianvisatracker.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const fallback = getLastUpdated() ?? new Date().toISOString();
  const latest = getAllLatest();

  // Freshest measurement per visa code, for honest per-page lastModified.
  const visaMod = new Map<string, string>();
  for (const c of latest) {
    const cur = visaMod.get(c.code);
    if (!cur || c.collected_at > cur) visaMod.set(c.code, c.collected_at);
  }

  return [
    { url: BASE, lastModified: fallback, changeFrequency: "daily", priority: 1 },
    {
      url: `${BASE}/analytics`,
      lastModified: fallback,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${BASE}/compare`,
      lastModified: fallback,
      changeFrequency: "daily",
      priority: 0.6,
    },
    ...getCategories().map((c) => ({
      url: `${BASE}/categories/${c.slug}`,
      lastModified: fallback,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    // One URL per visa subclass...
    ...getAllVisas().map((v) => ({
      url: `${BASE}/visa/${v.code}`,
      lastModified: visaMod.get(v.code) ?? fallback,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    // ...plus one per named stream (each has its own canonical page).
    ...latest
      .filter((c) => c.visa_stream_id !== null)
      .map((c) => ({
        url: `${BASE}/visa/${c.code}/stream/${c.visa_stream_id}`,
        lastModified: c.collected_at,
        changeFrequency: "daily" as const,
        priority: 0.6,
      })),
  ];
}

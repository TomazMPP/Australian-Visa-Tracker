import type { MetadataRoute } from "next";
import { getAllVisas, getCategories, getLastUpdated } from "@/lib/queries";

export const dynamic = "force-dynamic";

const BASE = "https://www.australianvisatracker.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = getLastUpdated() ?? new Date().toISOString();

  return [
    { url: BASE, lastModified, changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/analytics`, lastModified, changeFrequency: "daily", priority: 0.8 },
    ...getCategories().map((c) => ({
      url: `${BASE}/categories/${c.slug}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...getAllVisas().map((v) => ({
      url: `${BASE}/visa/${v.code}`,
      lastModified,
      changeFrequency: "daily" as const,
      priority: 0.6,
    })),
  ];
}

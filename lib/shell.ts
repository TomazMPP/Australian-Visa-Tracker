import { categoryArt } from "./categoryArt";
import { getAllLatest, getCategories } from "./queries";
import type { SidebarGroup } from "@/components/Sidebar";

/** Compact duration for tight spaces: 9d, 8mo, 2.5y. */
export function shortDays(d: number): string {
  if (d < 31) return `${d}d`;
  if (d < 365) return `${Math.round(d / 30.44)}mo`;
  return `${Math.round((d / 365.25) * 10) / 10}y`;
}

/** Every tracked visa grouped by category, for the app sidebar. */
export function getSidebarGroups(): { groups: SidebarGroup[]; total: number } {
  const latest = getAllLatest();
  const byCode = new Map<string, { name: string; category: string; max90: number }>();
  for (const r of latest) {
    const e = byCode.get(r.code);
    if (e) e.max90 = Math.max(e.max90, r.percent_90);
    else byCode.set(r.code, { name: r.visa_name, category: r.category_name, max90: r.percent_90 });
  }

  const groups = getCategories()
    .map((c) => ({
      slug: c.slug,
      name: c.name,
      img: categoryArt(c.slug).src,
      visas: [...byCode.entries()]
        .filter(([, v]) => v.category === c.name)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([code, v]) => ({ code, name: v.name, short: shortDays(v.max90) })),
    }))
    .filter((g) => g.visas.length);

  return { groups, total: byCode.size };
}

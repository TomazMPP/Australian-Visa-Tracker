import { getDb } from "./db";

export type Category = {
  id: number;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  visa_count: number;
};

export type VisaType = {
  id: number;
  code: string;
  name: string;
  category_id: number;
  category_name: string;
  category_slug: string;
};

export type LatestTime = {
  visa_type_id: number;
  visa_stream_id: number | null;
  stream_name: string | null;
  percent_25: number | null;
  percent_50: number;
  percent_75: number | null;
  percent_90: number;
  collected_at: string;
};

export type HistoryPoint = {
  collected_at: string;
  percent_50: number;
  percent_90: number;
  percent_25: number | null;
  percent_75: number | null;
};

/** Latest measurement per (visa, stream) — the workhorse subquery. */
const LATEST_TIMES = `
  SELECT pt.*
  FROM processing_times pt
  JOIN (
    SELECT visa_type_id, COALESCE(visa_stream_id, -1) AS sid, MAX(collected_at) AS latest
    FROM processing_times
    GROUP BY visa_type_id, COALESCE(visa_stream_id, -1)
  ) last ON last.visa_type_id = pt.visa_type_id
        AND last.sid = COALESCE(pt.visa_stream_id, -1)
        AND last.latest = pt.collected_at
`;

export function getCategories(): Category[] {
  return getDb()
    .prepare(
      `SELECT c.*, COUNT(vt.id) AS visa_count
       FROM visa_categories c
       LEFT JOIN visa_types vt ON vt.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order`
    )
    .all() as Category[];
}

export function getCategory(slugOrId: string): Category | undefined {
  return getDb()
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM visa_types vt WHERE vt.category_id = c.id) AS visa_count
       FROM visa_categories c
       WHERE c.slug = ? OR c.id = ?`
    )
    .get(slugOrId, Number(slugOrId) || -1) as Category | undefined;
}

export function getVisa(id: number): VisaType | undefined {
  return getDb()
    .prepare(
      `SELECT vt.*, c.name AS category_name, c.slug AS category_slug
       FROM visa_types vt JOIN visa_categories c ON c.id = vt.category_id
       WHERE vt.id = ?`
    )
    .get(id) as VisaType | undefined;
}

export function getVisaByCode(code: string): VisaType | undefined {
  return getDb()
    .prepare(
      `SELECT vt.*, c.name AS category_name, c.slug AS category_slug
       FROM visa_types vt JOIN visa_categories c ON c.id = vt.category_id
       WHERE vt.code = ?`
    )
    .get(code) as VisaType | undefined;
}

export function getAllVisas(): VisaType[] {
  return getDb()
    .prepare(
      `SELECT vt.*, c.name AS category_name, c.slug AS category_slug
       FROM visa_types vt JOIN visa_categories c ON c.id = vt.category_id
       ORDER BY vt.code`
    )
    .all() as VisaType[];
}

/** Median 90th-percentile across all visas per collection date (hero sparkline). */
export function getOverallTrend(): { date: string; median_90: number }[] {
  const rows = getDb()
    .prepare(
      `SELECT substr(collected_at, 1, 10) AS date, percent_90
       FROM processing_times ORDER BY date`
    )
    .all() as { date: string; percent_90: number }[];

  const byDate = new Map<string, number[]>();
  for (const r of rows) {
    const xs = byDate.get(r.date) ?? [];
    xs.push(r.percent_90);
    byDate.set(r.date, xs);
  }
  return [...byDate.entries()].map(([date, xs]) => {
    const s = [...xs].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return {
      date,
      median_90: s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2),
    };
  });
}

export function getVisasByCategory(categoryId: number): VisaType[] {
  return getDb()
    .prepare(
      `SELECT vt.*, c.name AS category_name, c.slug AS category_slug
       FROM visa_types vt JOIN visa_categories c ON c.id = vt.category_id
       WHERE vt.category_id = ?
       ORDER BY vt.code`
    )
    .all(categoryId) as VisaType[];
}

/** Latest measurement for every stream of one visa. */
export function getLatestTimesForVisa(visaTypeId: number): LatestTime[] {
  return getDb()
    .prepare(
      `SELECT t.visa_type_id, t.visa_stream_id, s.name AS stream_name,
              t.percent_25, t.percent_50, t.percent_75, t.percent_90, t.collected_at
       FROM (${LATEST_TIMES}) t
       LEFT JOIN visa_streams s ON s.id = t.visa_stream_id
       WHERE t.visa_type_id = ?
       ORDER BY s.name`
    )
    .all(visaTypeId) as LatestTime[];
}

/** Latest measurements for all visas in a category (one row per stream). */
export function getLatestTimesForCategory(categoryId: number): (LatestTime & {
  code: string;
  visa_name: string;
})[] {
  return getDb()
    .prepare(
      `SELECT t.visa_type_id, vt.code, vt.name AS visa_name,
              t.visa_stream_id, s.name AS stream_name,
              t.percent_25, t.percent_50, t.percent_75, t.percent_90, t.collected_at
       FROM (${LATEST_TIMES}) t
       JOIN visa_types vt ON vt.id = t.visa_type_id
       LEFT JOIN visa_streams s ON s.id = t.visa_stream_id
       WHERE vt.category_id = ?
       ORDER BY vt.code, s.name`
    )
    .all(categoryId) as (LatestTime & { code: string; visa_name: string })[];
}

export function getHistory(
  visaTypeId: number,
  streamId: number | null
): HistoryPoint[] {
  return getDb()
    .prepare(
      `SELECT collected_at, percent_50, percent_90, percent_25, percent_75
       FROM processing_times
       WHERE visa_type_id = ?
         AND (visa_stream_id = ? OR (? IS NULL AND visa_stream_id IS NULL))
       ORDER BY collected_at`
    )
    .all(visaTypeId, streamId, streamId) as HistoryPoint[];
}

export type Delta = {
  visa_type_id: number;
  visa_stream_id: number | null;
  d50: number;
  d90: number;
  baseline_at: string;
};

/**
 * Change in processing time per (visa, stream): latest measurement vs the
 * most recent one at least 21 days older. Until daily collection has run
 * for a while, the baseline is the last legacy measurement (Feb 2026).
 */
export function getDeltas(): Delta[] {
  const latest = getDb()
    .prepare(`SELECT * FROM (${LATEST_TIMES})`)
    .all() as {
    visa_type_id: number;
    visa_stream_id: number | null;
    percent_50: number;
    percent_90: number;
    collected_at: string;
  }[];

  const baselineStmt = getDb().prepare(
    `SELECT percent_50, percent_90, collected_at
     FROM processing_times
     WHERE visa_type_id = ?
       AND (visa_stream_id = ? OR (? IS NULL AND visa_stream_id IS NULL))
       AND collected_at <= datetime(?, '-21 days')
     ORDER BY collected_at DESC LIMIT 1`
  );

  const deltas: Delta[] = [];
  for (const l of latest) {
    const b = baselineStmt.get(
      l.visa_type_id,
      l.visa_stream_id,
      l.visa_stream_id,
      l.collected_at
    ) as
      | { percent_50: number; percent_90: number; collected_at: string }
      | undefined;
    if (!b) continue;
    deltas.push({
      visa_type_id: l.visa_type_id,
      visa_stream_id: l.visa_stream_id,
      d50: l.percent_50 - b.percent_50,
      d90: l.percent_90 - b.percent_90,
      baseline_at: b.collected_at,
    });
  }
  return deltas;
}

export type Mover = Delta & {
  code: string;
  visa_name: string;
  stream_name: string | null;
  percent_90: number;
};

/** Biggest recent changes in 90% processing time, for the home feed. */
export function getMovers(limit: number): Mover[] {
  const deltas = getDeltas().filter((d) => d.d90 !== 0);
  deltas.sort((a, b) => Math.abs(b.d90) - Math.abs(a.d90));

  const visaStmt = getDb().prepare(
    `SELECT vt.code, vt.name AS visa_name, s.name AS stream_name,
            (SELECT percent_90 FROM processing_times pt
             WHERE pt.visa_type_id = vt.id
               AND (pt.visa_stream_id = ? OR (? IS NULL AND pt.visa_stream_id IS NULL))
             ORDER BY pt.collected_at DESC LIMIT 1) AS percent_90
     FROM visa_types vt
     LEFT JOIN visa_streams s ON s.id = ?
     WHERE vt.id = ?`
  );

  return deltas.slice(0, limit).map((d) => {
    const info = visaStmt.get(
      d.visa_stream_id,
      d.visa_stream_id,
      d.visa_stream_id,
      d.visa_type_id
    ) as {
      code: string;
      visa_name: string;
      stream_name: string | null;
      percent_90: number;
    };
    return { ...d, ...info };
  });
}

export function getStreamsForVisa(
  visaTypeId: number
): { id: number; name: string }[] {
  return getDb()
    .prepare(`SELECT id, name FROM visa_streams WHERE visa_type_id = ? ORDER BY name`)
    .all(visaTypeId) as { id: number; name: string }[];
}

export type LatestCombo = LatestTime & {
  code: string;
  visa_name: string;
  category_name: string;
};

/** Latest measurement for every (visa, stream), with names, for pickers. */
export function getAllLatest(): LatestCombo[] {
  return getDb()
    .prepare(
      `SELECT t.visa_type_id, vt.code, vt.name AS visa_name, c.name AS category_name,
              t.visa_stream_id, s.name AS stream_name,
              t.percent_25, t.percent_50, t.percent_75, t.percent_90, t.collected_at
       FROM (${LATEST_TIMES}) t
       JOIN visa_types vt ON vt.id = t.visa_type_id
       JOIN visa_categories c ON c.id = vt.category_id
       LEFT JOIN visa_streams s ON s.id = t.visa_stream_id
       ORDER BY c.sort_order, vt.code, s.name`
    )
    .all() as LatestCombo[];
}

export function getLastUpdated(): string | null {
  const row = getDb()
    .prepare(`SELECT MAX(collected_at) AS m FROM processing_times`)
    .get() as { m: string | null };
  return row.m;
}

// ---------------------------------------------------------------------------
// Analytics

export type CategoryStat = {
  category_id: number;
  category: string;
  slug: string;
  median_50: number;
  median_90: number;
  visa_count: number;
};

/** Current per-category medians (of latest measurements). */
export function getCategoryComparison(): CategoryStat[] {
  const rows = getDb()
    .prepare(
      `SELECT c.id AS category_id, c.name AS category, c.slug,
              t.percent_50, t.percent_90
       FROM (${LATEST_TIMES}) t
       JOIN visa_types vt ON vt.id = t.visa_type_id
       JOIN visa_categories c ON c.id = vt.category_id
       ORDER BY c.sort_order`
    )
    .all() as {
    category_id: number;
    category: string;
    slug: string;
    percent_50: number;
    percent_90: number;
  }[];

  const byCat = new Map<number, { category: string; slug: string; p50: number[]; p90: number[] }>();
  for (const r of rows) {
    const entry =
      byCat.get(r.category_id) ??
      { category: r.category, slug: r.slug, p50: [], p90: [] };
    entry.p50.push(r.percent_50);
    entry.p90.push(r.percent_90);
    byCat.set(r.category_id, entry);
  }

  const median = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
  };

  return [...byCat.entries()].map(([category_id, e]) => ({
    category_id,
    category: e.category,
    slug: e.slug,
    median_50: median(e.p50),
    median_90: median(e.p90),
    visa_count: e.p50.length,
  }));
}

export type TrendPoint = { date: string; [category: string]: string | number };

/** Median 90th-percentile days per category per collection date. */
export function getTrends(): { categories: string[]; points: TrendPoint[] } {
  const rows = getDb()
    .prepare(
      `SELECT substr(pt.collected_at, 1, 10) AS date, c.name AS category, pt.percent_90
       FROM processing_times pt
       JOIN visa_types vt ON vt.id = pt.visa_type_id
       JOIN visa_categories c ON c.id = vt.category_id
       ORDER BY date`
    )
    .all() as { date: string; category: string; percent_90: number }[];

  // Fixed category order so each category keeps the same series color
  // everywhere, regardless of which date happens to appear first.
  const categoryOrder = (
    getDb()
      .prepare(`SELECT name FROM visa_categories ORDER BY sort_order`)
      .all() as { name: string }[]
  ).map((c) => c.name);

  const byDate = new Map<string, Map<string, number[]>>();
  const categories = new Set<string>();
  for (const r of rows) {
    categories.add(r.category);
    const cats = byDate.get(r.date) ?? new Map<string, number[]>();
    const xs = cats.get(r.category) ?? [];
    xs.push(r.percent_90);
    cats.set(r.category, xs);
    byDate.set(r.date, cats);
  }

  const median = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
  };

  const points: TrendPoint[] = [...byDate.entries()].map(([date, cats]) => {
    const point: TrendPoint = { date };
    for (const [cat, xs] of cats) point[cat] = median(xs);
    return point;
  });

  return {
    categories: categoryOrder.filter((c) => categories.has(c)),
    points,
  };
}

export type DistributionBucket = { range: string; count: number; percentage: number };

/** Distribution of current 90th-percentile times across all visas/streams. */
export function getDistribution(): DistributionBucket[] {
  const rows = getDb()
    .prepare(`SELECT percent_90 FROM (${LATEST_TIMES})`)
    .all() as { percent_90: number }[];

  const buckets: [string, (d: number) => boolean][] = [
    ["0-30 days", (d) => d <= 30],
    ["31-60 days", (d) => d > 30 && d <= 60],
    ["61-90 days", (d) => d > 60 && d <= 90],
    ["91-180 days", (d) => d > 90 && d <= 180],
    ["181-365 days", (d) => d > 180 && d <= 365],
    ["1 year+", (d) => d > 365],
  ];

  const total = rows.length || 1;
  return buckets.map(([range, test]) => {
    const count = rows.filter((r) => test(r.percent_90)).length;
    return { range, count, percentage: Math.round((count / total) * 1000) / 10 };
  });
}

export type Kpis = {
  medianDays: number;
  fastest: { name: string; slug: string; days: number } | null;
  slowest: { name: string; slug: string; days: number } | null;
  trackedVisas: number;
  trackedStreams: number;
  lastUpdated: string | null;
};

export function getKpis(): Kpis {
  const comparison = getCategoryComparison();
  const sorted = [...comparison].sort((a, b) => a.median_90 - b.median_90);
  const fastest = sorted[0] ?? null;
  const slowest = sorted[sorted.length - 1] ?? null;

  const all = getDb()
    .prepare(`SELECT percent_90 FROM (${LATEST_TIMES})`)
    .all() as { percent_90: number }[];
  const xs = all.map((r) => r.percent_90).sort((a, b) => a - b);
  const mid = Math.floor(xs.length / 2);
  const medianDays = xs.length
    ? xs.length % 2
      ? xs[mid]
      : Math.round((xs[mid - 1] + xs[mid]) / 2)
    : 0;

  const counts = getDb()
    .prepare(
      `SELECT COUNT(DISTINCT visa_type_id) AS visas, COUNT(*) AS streams
       FROM (${LATEST_TIMES})`
    )
    .get() as { visas: number; streams: number };

  return {
    medianDays,
    fastest: fastest && { name: fastest.category, slug: fastest.slug, days: fastest.median_90 },
    slowest: slowest && { name: slowest.category, slug: slowest.slug, days: slowest.median_90 },
    trackedVisas: counts.visas,
    trackedStreams: counts.streams,
    lastUpdated: getLastUpdated(),
  };
}

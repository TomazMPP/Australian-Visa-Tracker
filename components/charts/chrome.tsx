"use client";

/** Shared Recharts chrome: tokens, axis styling, tooltip. */

export const SERIES = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--series-5)",
];

export const axisStyle = {
  stroke: "var(--baseline)",
  tick: { fill: "var(--ink-3)", fontSize: 12 },
  tickLine: false as const,
};

export function monthTick(ts: number): string {
  return new Date(ts).toLocaleDateString("en-AU", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

export function fullDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

type TooltipEntry = {
  name?: string;
  value?: number | string;
  color?: string;
};

export function ChartTooltip({
  active,
  payload,
  label,
  labelFormatter,
  unit = " days",
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: number | string;
  labelFormatter?: (label: number | string) => string;
  unit?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-hairline bg-surface px-3 py-2 text-xs shadow-md shadow-ring-soft">
      <p className="mb-1 font-medium text-ink">
        {labelFormatter && label !== undefined ? labelFormatter(label) : label}
      </p>
      {payload.map((entry, i) => (
        <p key={i} className="flex items-center gap-2 text-ink-2">
          <span
            aria-hidden
            className="inline-block h-0.5 w-3 rounded"
            style={{ background: entry.color }}
          />
          {entry.name}:{" "}
          <span className="font-mono tabular-nums">
            {entry.value}
            {unit}
          </span>
        </p>
      ))}
    </div>
  );
}

export function LegendRow({
  items,
}: {
  items: { label: string; color: string }[];
}) {
  return (
    <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-2">
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-0.5 w-4 rounded"
            style={{ background: item.color }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

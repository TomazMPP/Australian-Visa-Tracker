"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip, axisStyle, fullDate, monthTick } from "@/components/charts/chrome";

export type AnalyticsTrendDatum = { ts: number } & Record<string, number>;
export type AnalyticsTrendCategory = {
  name: string;
  img: string;
  color: string;
  now: number | null;
};

/**
 * Median 90% wait per category over time. The animal buttons highlight one
 * category's line and fade the others; pressing it again clears it.
 */
export default function AnalyticsTrends({
  data,
  categories,
  gapNote,
}: {
  data: AnalyticsTrendDatum[];
  categories: AnalyticsTrendCategory[];
  gapNote: string | null;
}) {
  const [hi, setHi] = useState<string | null>(null);
  const first = data[0]?.ts;
  const last = data[data.length - 1]?.ts;
  const month = (ts: number) =>
    new Date(ts).toLocaleDateString("en-AU", { month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <div>
      <div role="group" aria-label="Highlight a category" className="mt-3.5 flex flex-wrap gap-1.5">
        {categories.map((c) => {
          const on = hi === c.name;
          return (
            <button
              key={c.name}
              type="button"
              aria-pressed={on}
              onClick={() => setHi(on ? null : c.name)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl py-0 pr-3 pl-1.5 text-[13px] font-semibold text-ink ring-1 ring-hairline transition-colors ring-inset ${
                on ? "bg-sel-bg" : "bg-surface hover:bg-soft"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.img} alt="" width={28} height={28} className="size-7 object-contain" />
              <span aria-hidden className="h-1 w-3 rounded-sm" style={{ background: c.color }} />
              {c.name}
              {c.now !== null && <span className="text-ink-3">{c.now}d</span>}
            </button>
          );
        })}
      </div>

      <div
        className="mt-4 h-[300px] w-full"
        role="img"
        aria-label="Median 90% processing time per category over time"
      >
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--hairline)" vertical={false} />
            <XAxis
              dataKey="ts"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              tickFormatter={monthTick}
              {...axisStyle}
            />
            <YAxis width={48} tickFormatter={(v: number) => `${v}d`} {...axisStyle} axisLine={false} />
            <Tooltip
              content={<ChartTooltip labelFormatter={(l) => fullDate(Number(l))} />}
              cursor={{ stroke: "var(--baseline)", strokeDasharray: "3 3" }}
            />
            {categories.map((c) => (
              <Line
                key={c.name}
                name={c.name}
                dataKey={c.name}
                stroke={c.color}
                strokeWidth={hi === c.name ? 4 : 2.5}
                strokeOpacity={!hi || hi === c.name ? 1 : 0.22}
                dot={false}
                connectNulls
                activeDot={{ r: 4, strokeWidth: 0 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {first !== undefined && last !== undefined && (
        <p className="mt-2 flex justify-between gap-3 text-xs font-semibold text-ink-3">
          <span>{month(first)}</span>
          {gapNote && <span className="text-center">{gapNote}</span>}
          <span>{month(last)}</span>
        </p>
      )}
    </div>
  );
}

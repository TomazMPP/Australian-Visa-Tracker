"use client";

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

export type CompareHistoryDatum = { ts: number } & Record<string, number>;

/** 90% history of up to three compared visas, one coloured line each. */
export default function CompareHistoryChart({
  data,
  series,
}: {
  data: CompareHistoryDatum[];
  series: { key: string; label: string; color: string }[];
}) {
  return (
    <div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-ink-3">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span aria-hidden className="inline-block h-[3px] w-3.5 rounded" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <div
        className="mt-3 h-[280px] w-full"
        role="img"
        aria-label={`90% processing time history for ${series.map((s) => s.label).join(", ")}`}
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
            {series.map((s) => (
              <Line
                key={s.key}
                name={s.label}
                dataKey={s.key}
                stroke={s.color}
                strokeWidth={2.5}
                strokeLinejoin="round"
                dot={false}
                connectNulls
                activeDot={{ r: 4, strokeWidth: 0 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

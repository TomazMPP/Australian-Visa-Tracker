"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip, axisStyle, fullDate, monthTick } from "@/components/charts/chrome";

export type VisaHistoryDatum = {
  ts: number; // epoch ms of collection date
  p50: number;
  p90: number;
};

/** History of the 50% (gold) and 90% (green, shaded) lines for one stream. */
export default function VisaHistoryChart({ data }: { data: VisaHistoryDatum[] }) {
  if (data.length < 2) {
    return (
      <p className="mt-4 rounded-xl bg-soft px-4 py-8 text-center text-sm text-ink-2">
        Not enough history yet to draw a trend. Measurements are collected daily; check back
        soon.
      </p>
    );
  }

  return (
    <div className="mt-3.5 h-64 w-full" role="img" aria-label="Processing time history chart">
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--hairline)" vertical={false} />
          <XAxis
            dataKey="ts"
            type="number"
            scale="time"
            domain={["dataMin", "dataMax"]}
            tickFormatter={monthTick}
            {...axisStyle}
          />
          <YAxis
            width={44}
            tickFormatter={(v: number) => `${v}d`}
            {...axisStyle}
            axisLine={false}
          />
          <Tooltip
            content={<ChartTooltip labelFormatter={(l) => fullDate(Number(l))} />}
            cursor={{ stroke: "var(--baseline)", strokeDasharray: "3 3" }}
          />
          <Area
            name="90% decided"
            dataKey="p90"
            type="linear"
            stroke="var(--accent)"
            strokeWidth={2.5}
            fill="var(--accent)"
            fillOpacity={0.08}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
            isAnimationActive={false}
          />
          <Line
            name="50% decided"
            dataKey="p50"
            type="linear"
            stroke="var(--gold)"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

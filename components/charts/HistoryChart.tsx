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
import {
  ChartTooltip,
  LegendRow,
  SERIES,
  axisStyle,
  fullDate,
  monthTick,
} from "./chrome";

export type HistoryDatum = {
  ts: number; // epoch ms of collection date
  p50: number;
  p90: number;
};

export default function HistoryChart({ data }: { data: HistoryDatum[] }) {
  if (data.length < 2) {
    return (
      <p className="rounded-xl border border-hairline px-4 py-8 text-center text-sm text-ink-2">
        Not enough history yet to draw a trend. Measurements are collected
        daily; check back soon.
      </p>
    );
  }

  return (
    <div>
      <LegendRow
        items={[
          { label: "50% of applications", color: SERIES[0] },
          { label: "90% of applications", color: SERIES[1] },
        ]}
      />
      <div className="h-72 w-full" role="img" aria-label="Processing time history chart">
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
            <YAxis
              width={44}
              unit=""
              label={undefined}
              tickFormatter={(v: number) => `${v}d`}
              {...axisStyle}
              axisLine={false}
            />
            <Tooltip
              content={<ChartTooltip labelFormatter={(l) => fullDate(Number(l))} />}
              cursor={{ stroke: "var(--baseline)", strokeDasharray: "3 3" }}
            />
            <Line
              name="50% of applications"
              dataKey="p50"
              stroke={SERIES[0]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
              isAnimationActive={false}
            />
            <Line
              name="90% of applications"
              dataKey="p90"
              stroke={SERIES[1]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 0 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

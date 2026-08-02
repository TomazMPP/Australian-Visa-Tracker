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

export type TrendDatum = { ts: number } & Record<string, number>;

export default function TrendsChart({
  data,
  categories,
}: {
  data: TrendDatum[];
  categories: string[];
}) {
  return (
    <div>
      <LegendRow
        items={categories.map((c, i) => ({ label: c, color: SERIES[i % SERIES.length] }))}
      />
      <div
        className="h-80 w-full"
        role="img"
        aria-label="Median processing time per category over time"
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
            {categories.map((c, i) => (
              <Line
                key={c}
                name={c}
                dataKey={c}
                stroke={SERIES[i % SERIES.length]}
                strokeWidth={2}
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

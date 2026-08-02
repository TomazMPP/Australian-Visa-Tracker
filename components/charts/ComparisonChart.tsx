"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartTooltip, LegendRow, SERIES, axisStyle } from "./chrome";

export type ComparisonDatum = {
  category: string;
  median_50: number;
  median_90: number;
};

export default function ComparisonChart({ data }: { data: ComparisonDatum[] }) {
  return (
    <div>
      <LegendRow
        items={[
          { label: "Median, 50% processed", color: SERIES[0] },
          { label: "Median, 90% processed", color: SERIES[1] },
        ]}
      />
      <div
        className="w-full"
        style={{ height: data.length * 64 + 40 }}
        role="img"
        aria-label="Median processing time per category"
      >
        <ResponsiveContainer>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 24, bottom: 0, left: 0 }}
            barGap={2}
          >
            <CartesianGrid stroke="var(--hairline)" horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={(v: number) => `${v}d`}
              {...axisStyle}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="category"
              width={150}
              {...axisStyle}
              axisLine={false}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ fill: "var(--hairline)", opacity: 0.4 }}
            />
            <Bar
              name="Median, 50% processed"
              dataKey="median_50"
              fill={SERIES[0]}
              barSize={12}
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            />
            <Bar
              name="Median, 90% processed"
              dataKey="median_90"
              fill={SERIES[1]}
              barSize={12}
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

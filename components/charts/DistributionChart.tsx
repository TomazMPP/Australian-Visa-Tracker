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
import { ChartTooltip, SERIES, axisStyle } from "./chrome";

export type DistributionDatum = {
  range: string;
  count: number;
};

export default function DistributionChart({ data }: { data: DistributionDatum[] }) {
  return (
    <div
      className="h-64 w-full"
      role="img"
      aria-label="Distribution of current processing times"
    >
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--hairline)" vertical={false} />
          <XAxis dataKey="range" {...axisStyle} interval={0} />
          <YAxis width={36} allowDecimals={false} {...axisStyle} axisLine={false} />
          <Tooltip
            content={<ChartTooltip unit=" visa streams" />}
            cursor={{ fill: "var(--hairline)", opacity: 0.4 }}
          />
          <Bar
            name="Visa streams"
            dataKey="count"
            fill={SERIES[0]}
            barSize={40}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

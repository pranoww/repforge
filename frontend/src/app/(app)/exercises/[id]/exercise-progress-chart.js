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
import { formatWeight } from "@/components/format";

const TICK_STYLE = { fill: "var(--color-muted-foreground)", fontSize: 12 };
const CROSSHAIR = { stroke: "var(--color-muted-foreground)", strokeWidth: 1, strokeOpacity: 0.45 };

function ProgressTooltip({ active, payload, label, metricLabel }) {
  if (!active || !payload || payload.length === 0) return null;
  const val = payload[0]?.value;
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground">
      <p className="font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-semibold text-foreground tabular-nums">
        {metricLabel}: {formatWeight(val)} kg
      </p>
    </div>
  );
}

export default function ExerciseProgressChart({ data, dataKey, metricLabel }) {
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis
            dataKey="label"
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            minTickGap={18}
          />
          <YAxis
            domain={["auto", "auto"]}
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip
            cursor={CROSSHAIR}
            content={<ProgressTooltip metricLabel={metricLabel} />}
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke="var(--color-series-1)"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: "var(--color-series-1)", strokeWidth: 0 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

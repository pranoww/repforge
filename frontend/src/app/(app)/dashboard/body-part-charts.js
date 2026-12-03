"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const TICK_STYLE = { fill: "var(--color-muted-foreground)", fontSize: 12 };
const BAR_CURSOR = { fill: "var(--color-muted)" };

function SetsTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const sets = payload[0]?.value ?? 0;
  return (
    <div className="rounded-md border border-border bg-card px-2.5 py-1.5 text-xs text-foreground">
      <p className="text-muted-foreground">Week of {label}</p>
      <p className="mt-0.5 font-semibold tabular-nums">
        {sets} {sets === 1 ? "set" : "sets"}
      </p>
    </div>
  );
}

export function BodyPartWeeklySetsChart({ data }) {
  return (
    <div className="h-[160px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 4, left: 0, bottom: 0 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis
            dataKey="label"
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            minTickGap={16}
          />
          <YAxis
            allowDecimals={false}
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            width={28}
          />
          <Tooltip cursor={BAR_CURSOR} content={<SetsTooltip />} />
          <Bar
            dataKey="sets"
            fill="var(--color-series-1)"
            radius={[4, 4, 0, 0]}
            maxBarSize={20}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BodyPartMiniSparkline({ series }) {
  if (!series || series.length < 2) return null;
  return (
    <div className="h-8 w-20 shrink-0" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={series} margin={{ top: 4, right: 2, left: 2, bottom: 4 }}>
          <YAxis domain={["auto", "auto"]} hide />
          <Line
            type="monotone"
            dataKey="e1rm_kg"
            stroke="var(--color-series-1)"
            strokeWidth={1.75}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

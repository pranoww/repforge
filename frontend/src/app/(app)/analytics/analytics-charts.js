"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatWeight } from "@/components/format";

const TICK_STYLE = { fill: "var(--color-muted-foreground)", fontSize: 12 };
const SMALL_TICK_STYLE = { fill: "var(--color-muted-foreground)", fontSize: 11 };
const CROSSHAIR = { stroke: "var(--color-muted-foreground)", strokeWidth: 1, strokeOpacity: 0.45 };
const BAR_CURSOR = { fill: "var(--color-muted)" };

function ChartTooltip({ active, payload, label, valueSuffix = " kg", labelPrefix = "" }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground">
      <p className="font-medium text-muted-foreground">
        {labelPrefix}
        {label}
      </p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="mt-0.5 font-semibold text-foreground tabular-nums">
          {payload.length > 1 && entry.name ? `${entry.name}: ` : ""}
          {formatWeight(entry.value)}
          {valueSuffix}
        </p>
      ))}
    </div>
  );
}

export function WeeklyVolumeChart({ data }) {
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis
            dataKey="label"
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            minTickGap={16}
          />
          <YAxis
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            width={44}
            tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}t` : String(v))}
          />
          <Tooltip
            cursor={BAR_CURSOR}
            content={<ChartTooltip labelPrefix="Week of " valueSuffix=" kg" />}
          />
          <Bar
            dataKey="volume_kg"
            fill="var(--color-series-1)"
            radius={[4, 4, 0, 0]}
            maxBarSize={22}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BodyPartSetsChart({ data }) {
  return (
    <div style={{ height: Math.max(140, data.length * 36) }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 32, left: 0, bottom: 4 }}
        >
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            width={92}
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip cursor={BAR_CURSOR} content={<ChartTooltip valueSuffix=" sets" />} />
          <Bar
            dataKey="sets"
            fill="var(--color-series-1)"
            radius={[0, 4, 4, 0]}
            maxBarSize={18}
            isAnimationActive={false}
          >
            <LabelList dataKey="sets" position="right" fill="var(--color-foreground)" fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StrengthTrendChart({ data }) {
  return (
    <div className="mt-2 h-[110px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis
            dataKey="label"
            tick={SMALL_TICK_STYLE}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={["auto", "auto"]}
            tick={SMALL_TICK_STYLE}
            axisLine={false}
            tickLine={false}
            width={38}
          />
          <Tooltip cursor={CROSSHAIR} content={<ChartTooltip valueSuffix=" kg" />} />
          <Line
            type="monotone"
            dataKey="e1rm_kg"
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

export function BodyWeightChart({ data }) {
  return (
    <div className="h-[210px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis
            dataKey="label"
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            minTickGap={20}
          />
          <YAxis
            domain={["auto", "auto"]}
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            width={42}
          />
          <Tooltip cursor={CROSSHAIR} content={<ChartTooltip valueSuffix=" kg" />} />
          <Line
            type="monotone"
            dataKey="weight_kg"
            name="Daily"
            stroke="transparent"
            strokeWidth={0}
            dot={{ r: 2.5, fill: "var(--color-muted-foreground)", strokeWidth: 0 }}
            activeDot={{ r: 4, fill: "var(--color-foreground)", strokeWidth: 0 }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="weight_avg_7d"
            name="7-day avg"
            stroke="var(--color-series-1)"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: "var(--color-series-1)", strokeWidth: 0 }}
            connectNulls
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BodyFatChart({ data }) {
  return (
    <div className="h-[180px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis
            dataKey="label"
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            minTickGap={20}
          />
          <YAxis
            domain={["auto", "auto"]}
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip cursor={CROSSHAIR} content={<ChartTooltip valueSuffix=" %" />} />
          <Line
            type="monotone"
            dataKey="body_fat_pct"
            name="Body fat"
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

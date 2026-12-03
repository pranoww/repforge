"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { formatDate, formatShortDate, formatWeight } from "@/components/format";
import { btnSecondary } from "@/components/ui";

const WeeklyVolumeChart = dynamic(
  () => import("./analytics-charts").then((m) => m.WeeklyVolumeChart),
  { ssr: false, loading: () => <div className="h-[220px] w-full animate-pulse rounded-md bg-muted" aria-hidden="true" /> },
);

const BodyPartSetsChart = dynamic(
  () => import("./analytics-charts").then((m) => m.BodyPartSetsChart),
  { ssr: false, loading: () => <div className="h-[160px] w-full animate-pulse rounded-md bg-muted" aria-hidden="true" /> },
);

const StrengthTrendChart = dynamic(
  () => import("./analytics-charts").then((m) => m.StrengthTrendChart),
  { ssr: false, loading: () => <div className="mt-2 h-[110px] w-full animate-pulse rounded-md bg-muted" aria-hidden="true" /> },
);

const BodyWeightChart = dynamic(
  () => import("./analytics-charts").then((m) => m.BodyWeightChart),
  { ssr: false, loading: () => <div className="h-[210px] w-full animate-pulse rounded-md bg-muted" aria-hidden="true" /> },
);

const BodyFatChart = dynamic(
  () => import("./analytics-charts").then((m) => m.BodyFatChart),
  { ssr: false, loading: () => <div className="h-[180px] w-full animate-pulse rounded-md bg-muted" aria-hidden="true" /> },
);

const RANGE_OPTIONS = [
  { label: "4w", weeks: 4 },
  { label: "12w", weeks: 12 },
  { label: "6m", weeks: 26 },
  { label: "1y", weeks: 52 },
];

function PanelHeader({ title, hasData, showTable, onToggleTable }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
        {title}
      </h2>
      {hasData && (
        <button
          type="button"
          onClick={onToggleTable}
          className="min-h-11 cursor-pointer px-2 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {showTable ? "Show chart" : "Show table"}
        </button>
      )}
    </div>
  );
}

function ChangeIndicator({ pct }) {
  if (pct == null || Number.isNaN(Number(pct))) return null;
  const val = Number(pct);
  const sign = val > 0 ? "+" : "";
  const Icon = val > 0 ? ArrowUp : val < 0 ? ArrowDown : Minus;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground tabular-nums">
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {sign}
      {val.toFixed(1)}%
    </span>
  );
}

export default function AnalyticsClient({ weeks, analytics, weekStreak, measurements }) {
  const [volumeTable, setVolumeTable] = useState(false);
  const [bodyPartTable, setBodyPartTable] = useState(false);
  const [strengthTable, setStrengthTable] = useState(false);
  const [weightTable, setWeightTable] = useState(false);
  const [fatTable, setFatTable] = useState(false);

  const weekly = (analytics?.weekly ?? []).map((w) => ({
    ...w,
    label: formatShortDate(w.week_start),
  }));
  const hasVolumeData = weekly.some((w) => (w.volume_kg ?? 0) > 0);

  const byBodyPart = [...(analytics?.by_body_part ?? [])].sort(
    (a, b) => (b.sets ?? 0) - (a.sets ?? 0),
  );
  const hasBodyPartData = byBodyPart.some((b) => (b.sets ?? 0) > 0);

  const topExercises = (analytics?.top_exercises ?? []).slice(0, 5).map((ex) => ({
    ...ex,
    points: (ex.series ?? []).map((pt) => ({
      ...pt,
      label: formatShortDate(pt.performed_on),
    })),
  }));
  const hasStrengthData = topExercises.some((ex) => ex.points.length > 0);

  const weightPoints = (measurements ?? [])
    .filter((m) => m.weight_kg != null)
    .map((m) => ({
      ...m,
      label: formatShortDate(m.measured_on),
    }));

  const bodyFatPoints = (measurements ?? [])
    .filter((m) => m.body_fat_pct != null)
    .map((m) => ({
      ...m,
      label: formatShortDate(m.measured_on),
    }));

  const workoutsInRange = weekly.reduce((sum, w) => sum + (w.workouts ?? 0), 0);
  const totalSets = weekly.reduce((sum, w) => sum + (w.sets ?? 0), 0);
  const totalVolumeKg = weekly.reduce((sum, w) => sum + (w.volume_kg ?? 0), 0);
  const totalTonnes = (totalVolumeKg / 1000).toFixed(1);

  return (
    <div className="space-y-4">
      <nav aria-label="Time range" className="glass grid w-full max-w-md grid-cols-4 gap-1 p-1.5">
        {RANGE_OPTIONS.map((opt) => {
          const active = weeks === opt.weeks;
          return (
            <Link
              key={opt.weeks}
              href={`/analytics?weeks=${opt.weeks}`}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center justify-center rounded-md text-sm font-semibold transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                active
                  ? "bg-primary-solid text-on-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </Link>
          );
        })}
      </nav>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Summary stats">
        <div className="glass flex flex-col justify-between p-4">
          <p className="min-h-[1.25rem] text-xs font-medium text-muted-foreground">Workouts</p>
          <p className="mt-2 font-sans text-2xl font-extrabold leading-none tracking-tight text-foreground tabular-nums sm:text-3xl">
            {workoutsInRange}
          </p>
        </div>
        <div className="glass flex flex-col justify-between p-4">
          <p className="min-h-[1.25rem] text-xs font-medium text-muted-foreground">Total sets</p>
          <p className="mt-2 font-sans text-2xl font-extrabold leading-none tracking-tight text-foreground tabular-nums sm:text-3xl">
            {totalSets}
          </p>
        </div>
        <div className="glass flex flex-col justify-between p-4">
          <p className="min-h-[1.25rem] text-xs font-medium text-muted-foreground">Total volume</p>
          <p className="mt-2 font-sans text-2xl font-extrabold leading-none tracking-tight text-foreground tabular-nums sm:text-3xl">
            {totalTonnes} t
          </p>
        </div>
        <div className="glass flex flex-col justify-between p-4">
          <p className="min-h-[1.25rem] text-xs font-medium text-muted-foreground">Week streak</p>
          <p className="mt-2 font-sans text-2xl font-extrabold leading-none tracking-tight text-foreground tabular-nums sm:text-3xl">
            {weekStreak}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <section className="glass space-y-3 p-4 sm:p-5" aria-label="Weekly volume">
          <PanelHeader
            title="Weekly volume"
            hasData={hasVolumeData}
            showTable={volumeTable}
            onToggleTable={() => setVolumeTable((v) => !v)}
          />

          {!hasVolumeData ? (
            <p className="text-sm text-muted-foreground">
              Log working sets in this range to see your weekly volume.
            </p>
          ) : volumeTable ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs font-medium text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3">Week</th>
                    <th className="py-2 pr-3 text-right">Workouts</th>
                    <th className="py-2 pr-3 text-right">Sets</th>
                    <th className="py-2 text-right">Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {weekly.map((w) => (
                    <tr key={w.week_start}>
                      <td className="py-2 pr-3">{formatDate(w.week_start)}</td>
                      <td className="py-2 pr-3 text-right">{w.workouts}</td>
                      <td className="py-2 pr-3 text-right">{w.sets}</td>
                      <td className="py-2 text-right">{formatWeight(w.volume_kg)} kg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <WeeklyVolumeChart data={weekly} />
          )}
        </section>

        <section className="glass space-y-3 p-4 sm:p-5" aria-label="Sets per body part">
          <PanelHeader
            title="Sets per body part"
            hasData={hasBodyPartData}
            showTable={bodyPartTable}
            onToggleTable={() => setBodyPartTable((v) => !v)}
          />

          {!hasBodyPartData ? (
            <p className="text-sm text-muted-foreground">
              Log sets in this range to see volume by body part.
            </p>
          ) : bodyPartTable ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs font-medium text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3">Body part</th>
                    <th className="py-2 pr-3 text-right">Sets</th>
                    <th className="py-2 text-right">Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {byBodyPart.map((bp) => (
                    <tr key={bp.main_category_id}>
                      <td className="py-2 pr-3">{bp.name}</td>
                      <td className="py-2 pr-3 text-right">{bp.sets}</td>
                      <td className="py-2 text-right">{formatWeight(bp.volume_kg)} kg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <BodyPartSetsChart data={byBodyPart} />
          )}
        </section>
      </div>

      <section className="glass space-y-3 p-4 sm:p-5" aria-label="Strength trend">
        <PanelHeader
          title="Strength trend"
          hasData={hasStrengthData}
          showTable={strengthTable}
          onToggleTable={() => setStrengthTable((v) => !v)}
        />

        {!hasStrengthData ? (
          <p className="text-sm text-muted-foreground">
            Log working sets across sessions to see estimated 1-rep max trends.
          </p>
        ) : strengthTable ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Exercise</th>
                  <th className="py-2 pr-3 text-right">Sessions</th>
                  <th className="py-2 pr-3 text-right">Latest e1RM</th>
                  <th className="py-2 text-right">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {topExercises.map((ex) => (
                  <tr key={ex.exercise_id}>
                    <td className="py-2 pr-3 font-medium">{ex.name}</td>
                    <td className="py-2 pr-3 text-right">{ex.sessions}</td>
                    <td className="py-2 pr-3 text-right">
                      {ex.last_e1rm_kg != null ? `${formatWeight(ex.last_e1rm_kg)} kg` : "–"}
                    </td>
                    <td className="py-2 text-right">
                      <ChangeIndicator pct={ex.change_pct} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {topExercises.map((ex) => (
              <div key={ex.exercise_id} className="border-t border-border pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <Link
                    href={`/exercises/${ex.exercise_id}`}
                    className="truncate text-sm font-semibold text-foreground hover:underline focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {ex.name}
                  </Link>
                  <div className="flex shrink-0 items-baseline gap-2">
                    <span className="text-sm font-bold text-foreground tabular-nums">
                      {ex.last_e1rm_kg != null ? `${formatWeight(ex.last_e1rm_kg)} kg` : "–"}
                    </span>
                    <ChangeIndicator pct={ex.change_pct} />
                  </div>
                </div>

                {ex.points.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">Not enough sessions.</p>
                ) : (
                  <StrengthTrendChart data={ex.points} />
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="glass space-y-3 p-4 sm:p-5" aria-label="Body weight">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
            Body weight
          </h2>
          <div className="flex items-center gap-2">
            <Link
              href="/body"
              className="inline-flex min-h-11 items-center px-2 text-xs font-medium text-primary transition-colors duration-150 hover:underline focus:outline-none focus:ring-2 focus:ring-primary"
            >
              Log weight
            </Link>
            {weightPoints.length > 0 && (
              <button
                type="button"
                onClick={() => setWeightTable((v) => !v)}
                className="min-h-11 cursor-pointer px-2 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {weightTable ? "Show chart" : "Show table"}
              </button>
            )}
          </div>
        </div>

        {weightPoints.length === 0 ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-muted-foreground">Log your weight to see the trend</p>
            <Link href="/body" className={btnSecondary}>
              Log weight
            </Link>
          </div>
        ) : weightTable ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3 text-right">Weight</th>
                  <th className="py-2 text-right">7-day avg</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {weightPoints.map((pt) => (
                  <tr key={pt.id ?? pt.measured_on}>
                    <td className="py-2 pr-3">{formatDate(pt.measured_on)}</td>
                    <td className="py-2 pr-3 text-right">{formatWeight(pt.weight_kg)} kg</td>
                    <td className="py-2 text-right">
                      {pt.weight_avg_7d != null ? `${formatWeight(pt.weight_avg_7d)} kg` : "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <BodyWeightChart data={weightPoints} />
        )}
      </section>

      {bodyFatPoints.length > 0 && (
        <section className="glass space-y-3 p-4 sm:p-5" aria-label="Body fat">
          <PanelHeader
            title="Body fat"
            hasData
            showTable={fatTable}
            onToggleTable={() => setFatTable((v) => !v)}
          />

          {fatTable ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs font-medium text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 text-right">Body fat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border tabular-nums">
                  {bodyFatPoints.map((pt) => (
                    <tr key={pt.id ?? pt.measured_on}>
                      <td className="py-2 pr-3">{formatDate(pt.measured_on)}</td>
                      <td className="py-2 text-right">{formatWeight(pt.body_fat_pct)} %</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <BodyFatChart data={bodyFatPoints} />
          )}
        </section>
      )}
    </div>
  );
}

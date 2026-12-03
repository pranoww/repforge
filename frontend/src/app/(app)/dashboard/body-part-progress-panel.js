"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowRight, X } from "lucide-react";
import { getBodyPartProgress } from "@/lib/data";
import {
  formatDate,
  formatShortDate,
  formatWeight,
  getLocalDateString,
} from "@/components/format";
import { ErrorBanner } from "@/components/ui";

const BodyPartWeeklySetsChart = dynamic(
  () => import("./body-part-charts").then((m) => m.BodyPartWeeklySetsChart),
  { ssr: false, loading: () => <div className="h-[160px] w-full animate-pulse rounded-md bg-muted" aria-hidden="true" /> },
);

const BodyPartMiniSparkline = dynamic(
  () => import("./body-part-charts").then((m) => m.BodyPartMiniSparkline),
  { ssr: false, loading: () => <div className="h-8 w-20 shrink-0" aria-hidden="true" /> },
);

const subscribe = () => () => {};
const RANGES = [
  { label: "4w", weeks: 4 },
  { label: "12w", weeks: 12 },
  { label: "6m", weeks: 26 },
];

function formatTotalVolume(kg) {
  const n = Number(kg);
  if (!Number.isFinite(n) || n === 0) return "0 kg";
  if (n >= 1000) return `${(n / 1000).toFixed(1)} t`;
  return `${formatWeight(n)} kg`;
}

export default function BodyPartProgressPanel({
  bodyPart,
  serverToday,
  onClose,
  inDialog = false,
}) {
  const localToday = useSyncExternalStore(subscribe, getLocalDateString, () => serverToday);

  const [weeks, setWeeks] = useState(12);
  const [showTable, setShowTable] = useState(false);
  const [result, setResult] = useState(null);

  const requestKey = `${bodyPart.id}:${weeks}:${localToday}`;

  useEffect(() => {
    let active = true;
    getBodyPartProgress(bodyPart.id, { weeks, today: localToday }).then((res) => {
      if (!active) return;
      setResult({
        key: requestKey,
        data: res?.data ?? null,
        error: res?.error ?? null,
      });
    });
    return () => {
      active = false;
    };
  }, [bodyPart.id, weeks, localToday, requestKey]);

  const loading = result?.key !== requestKey;
  const data = loading ? null : result?.data;
  const error = loading ? null : result?.error;

  const weekly = (data?.weekly ?? []).map((w) => ({
    ...w,
    label: formatShortDate(w.week_start),
  }));
  const exercises = data?.exercises ?? [];
  const recent = data?.recent ?? [];
  const totals = data?.totals ?? { sets: 0, volume_kg: 0 };

  const hasWeeklySets = weekly.some((w) => (w.sets ?? 0) > 0);
  const isEmpty =
    !loading &&
    !error &&
    data &&
    (totals.sets ?? 0) === 0 &&
    exercises.length === 0 &&
    recent.length === 0;

  return (
    <div className={inDialog ? "space-y-4" : "glass space-y-4 p-4 sm:p-5"}>
      <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
        <div className="min-w-0">
          <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
            {bodyPart.name}
          </h2>
          {!loading && data && (
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {totals.sets} {totals.sets === 1 ? "set" : "sets"} ·{" "}
              {formatTotalVolume(totals.volume_kg)}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${bodyPart.name} details`}
          className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center rounded-md border border-border bg-background p-0.5">
        {RANGES.map((opt) => {
          const active = weeks === opt.weeks;
          return (
            <button
              key={opt.weeks}
              type="button"
              aria-pressed={active}
              onClick={() => setWeeks(opt.weeks)}
              className={`min-h-9 flex-1 cursor-pointer rounded px-2.5 py-1 text-xs font-semibold transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                active
                  ? "bg-primary-solid text-on-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <ErrorBanner message={error} />

      {loading ? (
        <div className="space-y-3" aria-busy="true" aria-label={`Loading ${bodyPart.name} progress`}>
          <div className="h-36 animate-pulse rounded-md bg-muted" />
          <div className="h-14 animate-pulse rounded-md bg-muted" />
          <div className="h-14 animate-pulse rounded-md bg-muted" />
        </div>
      ) : isEmpty ? (
        <div className="space-y-3 py-2">
          <p className="text-sm text-muted-foreground">
            No {bodyPart.name} sets yet. Add a {bodyPart.name.toLowerCase()} exercise to your next workout.
          </p>
        </div>
      ) : data ? (
        <div className="space-y-5">
          <section className="space-y-2" aria-label="Weekly sets">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">Weekly sets</h3>
              {hasWeeklySets && (
                <button
                  type="button"
                  onClick={() => setShowTable((v) => !v)}
                  className="min-h-11 cursor-pointer px-2 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {showTable ? "Show chart" : "Show table"}
                </button>
              )}
            </div>

            {!hasWeeklySets ? (
              <p className="text-xs text-muted-foreground">
                No {bodyPart.name.toLowerCase()} sets logged in this range.
              </p>
            ) : showTable ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-1.5 pr-2">Week</th>
                      <th className="py-1.5 pr-2 text-right">Sets</th>
                      <th className="py-1.5 text-right">Volume</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border tabular-nums">
                    {weekly.map((w) => (
                      <tr key={w.week_start}>
                        <td className="py-1.5 pr-2">{formatDate(w.week_start)}</td>
                        <td className="py-1.5 pr-2 text-right">{w.sets}</td>
                        <td className="py-1.5 text-right">{formatWeight(w.volume_kg)} kg</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <BodyPartWeeklySetsChart data={weekly} />
            )}
          </section>

          {exercises.length > 0 && (
            <section className="space-y-2 border-t border-border pt-4" aria-label="Exercises">
              <h3 className="text-sm font-semibold text-foreground">Exercises</h3>
              <ul className="divide-y divide-border border-t border-border">
                {exercises.map((ex) => (
                  <li key={ex.exercise_id}>
                    <Link
                      href={`/exercises/${ex.exercise_id}`}
                      className="flex min-h-12 items-center justify-between gap-3 py-2.5 transition-colors duration-150 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{ex.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {ex.sessions} {ex.sessions === 1 ? "session" : "sessions"}
                          {ex.best_e1rm_kg != null
                            ? ` · best ${formatWeight(ex.best_e1rm_kg)} kg`
                            : ""}
                          {ex.last_performed_on
                            ? ` · ${formatShortDate(ex.last_performed_on)}`
                            : ""}
                        </p>
                      </div>
                      {ex.series?.length >= 2 && <BodyPartMiniSparkline series={ex.series} />}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {recent.length > 0 && (
            <section className="space-y-2 border-t border-border pt-4" aria-label="Recent history">
              <h3 className="text-sm font-semibold text-foreground">Recent history</h3>
              <ul className="divide-y divide-border border-t border-border">
                {recent.map((item, idx) => (
                  <li key={`${item.workout_id}-${item.exercise_id}-${idx}`}>
                    <Link
                      href={`/workouts/${item.workout_id}`}
                      className="block py-2.5 text-xs transition-colors duration-150 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                    >
                      <p className="font-medium text-foreground">
                        {formatShortDate(item.performed_on)} · {item.exercise_name}
                      </p>
                      <p className="mt-0.5 text-muted-foreground tabular-nums">
                        {item.set_count} {item.set_count === 1 ? "set" : "sets"}
                        {item.max_weight_kg != null
                          ? ` · top ${formatWeight(item.max_weight_kg)} kg`
                          : ""}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      ) : null}

      <div className="border-t border-border pt-3">
        <Link
          href={`/body-parts/${bodyPart.id}`}
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-foreground transition-colors duration-150 hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <span>Manage {bodyPart.name} exercises</span>
          <ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

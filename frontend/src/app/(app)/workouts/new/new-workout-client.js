"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Plus, RotateCcw } from "lucide-react";
import { startWorkout } from "@/lib/data";
import { formatDayShortDate, getLocalDateString } from "@/components/format";
import { btnPrimary, btnSecondary, ErrorBanner } from "@/components/ui";

const subscribe = () => () => {};

export default function NewWorkoutClient({ templates, openWorkouts, serverToday, loadError }) {
  const router = useRouter();
  const localToday = useSyncExternalStore(subscribe, getLocalDateString, () => serverToday);

  const [pendingTarget, setPendingTarget] = useState(null); // null | "empty" | workoutId
  const [error, setError] = useState(null);

  const openLocalToday = openWorkouts.find((w) => w.performed_on === localToday);

  useEffect(() => {
    if (openLocalToday) {
      router.replace(`/workouts/${openLocalToday.id}`);
    }
  }, [openLocalToday, router]);

  const handleStart = async (copyFromWorkoutId = null) => {
    if (pendingTarget !== null) return;
    setError(null);
    setPendingTarget(copyFromWorkoutId ?? "empty");

    const res = await startWorkout({
      performed_on: localToday,
      ...(copyFromWorkoutId != null ? { copyFromWorkoutId } : {}),
    });

    if (res?.data?.id) {
      router.replace(`/workouts/${res.data.id}`);
      return;
    }

    setError(res?.error || "Could not start workout. Please try again.");
    setPendingTarget(null);
  };

  const busy = pendingTarget !== null;

  return (
    <div className="mx-auto w-full space-y-5 lg:max-w-2xl">
      <header className="border-b border-border pb-4">
        <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
          Start workout
        </h1>
      </header>

      <ErrorBanner message={loadError || error} />

      {templates.length > 0 ? (
        <div className="space-y-4">
          <section className="glass p-4 sm:p-5" aria-labelledby="repeat-heading">
            <h2 id="repeat-heading" className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
              Repeat a recent workout
            </h2>
            <ul className="mt-3 divide-y divide-border border-t border-border">
              {templates.map((t) => {
                const isStarting = pendingTarget === t.id;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleStart(t.id)}
                      className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 py-3 text-left transition-colors duration-150 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary disabled:cursor-wait disabled:opacity-60"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-semibold text-foreground">
                          {t.label}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                          {formatDayShortDate(t.performed_on)} · {t.exercise_count}{" "}
                          {t.exercise_count === 1 ? "exercise" : "exercises"}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-primary">
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>{isStarting ? "Starting…" : "Repeat"}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleStart(null)}
            className={`w-full sm:w-auto ${btnSecondary}`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {pendingTarget === "empty" ? "Starting…" : "Empty workout"}
          </button>
        </div>
      ) : (
        <div className="glass space-y-4 p-4 sm:p-5">
          <p className="text-sm text-muted-foreground">
            Start an empty workout, then add exercises as you go.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleStart(null)}
            className={`w-full sm:w-auto ${btnPrimary}`}
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            {pendingTarget === "empty" ? "Starting…" : "Empty workout"}
          </button>
        </div>
      )}
    </div>
  );
}

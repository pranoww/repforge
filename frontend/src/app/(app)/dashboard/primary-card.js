"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Plus, RotateCcw } from "lucide-react";
import { startWorkout } from "@/lib/data";
import { formatLongDayDate, getLocalDateString } from "@/components/format";
import { btnPrimary, btnSecondary, ErrorBanner } from "@/components/ui";

const subscribe = () => () => {};

export function LocalDateSubtitle({ serverToday }) {
  const today = useSyncExternalStore(subscribe, getLocalDateString, () => serverToday);
  return (
    <p className="mt-1 text-sm text-muted-foreground">
      {formatLongDayDate(today)}
    </p>
  );
}

export default function DashboardPrimaryCard({ recentWorkouts, latestTemplate, serverToday }) {
  const router = useRouter();
  const today = useSyncExternalStore(subscribe, getLocalDateString, () => serverToday);
  const [repeating, setRepeating] = useState(false);
  const [repeatError, setRepeatError] = useState(null);

  const activeToday = (recentWorkouts ?? []).find(
    (w) => w.ended_at === null && w.performed_on === today,
  );

  if (activeToday) {
    const exCount = activeToday.exercise_count ?? 0;
    const setCount = activeToday.set_count ?? 0;
    const subtitle =
      exCount === 0 && setCount === 0
        ? "Started today"
        : `${exCount} ${exCount === 1 ? "exercise" : "exercises"}, ${setCount} ${setCount === 1 ? "set" : "sets"} logged today`;

    return (
      <div className="glass p-4 sm:p-5">
        <p className="text-sm text-muted-foreground tabular-nums">{subtitle}</p>
        <Link href={`/workouts/${activeToday.id}`} className={`mt-3 w-full py-3.5 ${btnPrimary}`}>
          Continue workout
        </Link>
      </div>
    );
  }

  const handleRepeat = async () => {
    if (!latestTemplate || repeating) return;
    setRepeatError(null);
    setRepeating(true);
    const res = await startWorkout({
      performed_on: today,
      copyFromWorkoutId: latestTemplate.id,
    });
    if (res?.data?.id) {
      router.push(`/workouts/${res.data.id}`);
      return;
    }
    setRepeatError(res?.error || "Could not repeat workout.");
    setRepeating(false);
  };

  return (
    <div className="glass space-y-2.5 p-4 sm:p-5">
      <Link href="/workouts/new" className={`w-full py-3.5 ${btnPrimary}`}>
        <Plus className="h-5 w-5" aria-hidden="true" />
        Start today&apos;s workout
      </Link>

      {latestTemplate && (
        <button
          type="button"
          disabled={repeating}
          onClick={handleRepeat}
          className={`w-full ${btnSecondary}`}
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {repeating ? "Starting…" : `Repeat ${latestTemplate.label}`}
          </span>
        </button>
      )}

      <ErrorBanner message={repeatError} />
    </div>
  );
}

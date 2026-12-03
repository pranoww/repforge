"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ArrowRight, Trophy } from "lucide-react";
import { formatRecordSummary, formatWeight } from "@/components/format";
import { btnSecondary } from "@/components/ui";
import BodyMapPanel from "./body-map-panel";
import BodyPartProgressPanel from "./body-part-progress-panel";
import BodyPartSheetDialog from "./body-part-sheet-dialog";
import DashboardPrimaryCard from "./primary-card";

const subscribeDesktop = (callback) => {
  const mql = window.matchMedia("(min-width: 1024px)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
};

const getDesktopSnapshot = () => window.matchMedia("(min-width: 1024px)").matches;
const getDesktopServerSnapshot = () => false;

export default function DashboardWorkspace({
  serverToday,
  recentWorkouts,
  latestTemplate,
  totals,
  currentWeight,
  records,
  weeklySets,
  bodyParts,
}) {
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getDesktopServerSnapshot,
  );
  const [selectedBodyPart, setSelectedBodyPart] = useState(null);

  const handleSelectBodyPart = (bp) => {
    setSelectedBodyPart((prev) => (prev?.id === bp.id && isDesktop ? null : bp));
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
      <div className="space-y-4 lg:col-span-8">
        <DashboardPrimaryCard
          recentWorkouts={recentWorkouts}
          latestTemplate={latestTemplate}
          serverToday={serverToday}
        />

        <div className="grid grid-cols-3 gap-3">
          <div className="glass flex flex-col justify-between p-3.5 sm:p-5">
            <p className="min-h-[2rem] text-xs font-medium text-muted-foreground">
              Workouts this week
            </p>
            <p className="mt-2 font-sans text-xl font-extrabold leading-none tracking-tight text-foreground tabular-nums whitespace-nowrap sm:text-3xl">
              {totals?.workouts_this_week ?? 0}
            </p>
          </div>
          <div className="glass flex flex-col justify-between p-3.5 sm:p-5">
            <p className="min-h-[2rem] text-xs font-medium text-muted-foreground">
              Week streak
            </p>
            <p className="mt-2 font-sans text-xl font-extrabold leading-none tracking-tight text-foreground tabular-nums whitespace-nowrap sm:text-3xl">
              {totals?.week_streak ?? 0}
            </p>
          </div>
          <div className="glass flex flex-col justify-between p-3.5 sm:p-5">
            <p className="min-h-[2rem] text-xs font-medium text-muted-foreground">
              Current weight
            </p>
            <p className="mt-2 font-sans text-xl font-extrabold leading-none tracking-tight text-foreground tabular-nums whitespace-nowrap sm:text-3xl">
              {currentWeight != null ? `${formatWeight(currentWeight)} kg` : "–"}
            </p>
          </div>
        </div>

        <Link href="/body" className={`w-full lg:hidden ${btnSecondary}`}>
          Log weight
        </Link>

        <BodyMapPanel
          bodyParts={bodyParts}
          selectedId={selectedBodyPart?.id ?? null}
          onSelectBodyPart={handleSelectBodyPart}
        />
      </div>

      <div className="space-y-4 lg:col-span-4">
        {isDesktop && selectedBodyPart ? (
          <BodyPartProgressPanel
            key={selectedBodyPart.id}
            bodyPart={selectedBodyPart}
            serverToday={serverToday}
            onClose={() => setSelectedBodyPart(null)}
          />
        ) : (
          <>
            <div className="hidden lg:block">
              <Link href="/body" className={`w-full ${btnSecondary}`}>
                Log weight
              </Link>
            </div>

            <section aria-labelledby="records-heading" className="glass p-4 sm:p-5">
              <h2 id="records-heading" className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                Recent records
              </h2>
              {records.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  No records yet. Complete sets to set your first record.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-border border-t border-border">
                  {records.map((record) => (
                    <li key={`${record.workout_exercise_id ?? record.workout_id}-${record.exercise_id}`}>
                      <Link
                        href={`/exercises/${record.exercise_id}`}
                        className="flex min-h-11 items-center gap-3 py-2.5 text-sm transition-colors duration-150 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                      >
                        <Trophy className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <span className="min-w-0 flex-1 text-foreground">
                          <span className="font-semibold">{record.exercise_name}</span>
                          <span className="text-muted-foreground"> · {formatRecordSummary(record)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="weekly-sets-heading" className="glass p-4 sm:p-5">
              <h2 id="weekly-sets-heading" className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                This week
              </h2>
              {weeklySets.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  No sets logged this week.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-border border-t border-border">
                  {weeklySets.map((item) => (
                    <li
                      key={item.main_category_id}
                      className="flex items-center justify-between gap-3 py-2 text-sm"
                    >
                      <span className="truncate text-foreground">{item.name}</span>
                      <span className="shrink-0 font-medium text-muted-foreground tabular-nums">
                        {item.sets} {item.sets === 1 ? "set" : "sets"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <Link
              href="/analytics"
              className="glass flex min-h-12 items-center justify-between px-4 py-3 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary sm:px-5"
            >
              <span>See all analysis</span>
              <ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />
            </Link>
          </>
        )}
      </div>

      {!isDesktop && selectedBodyPart && (
        <BodyPartSheetDialog
          bodyPart={selectedBodyPart}
          serverToday={serverToday}
          onClose={() => setSelectedBodyPart(null)}
        />
      )}
    </div>
  );
}

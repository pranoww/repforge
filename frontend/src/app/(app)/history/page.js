import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SlidersHorizontal } from "lucide-react";
import { listBodyParts, listWorkouts } from "@/lib/data";
import { formatMonthYear, formatWorkoutDate } from "@/components/format";
import {
  btnPrimary,
  btnSecondary,
  btnText,
  EmptyState,
  ErrorBanner,
  inputClass,
  PageLoading,
} from "@/components/ui";

export const metadata = { title: "History" };

function strParam(value) {
  return typeof value === "string" ? value : "";
}

function groupByMonth(workouts) {
  const groups = [];
  let currentKey = null;
  for (const w of workouts) {
    const key = w.performed_on ? w.performed_on.slice(0, 7) : "unknown";
    if (key !== currentKey) {
      currentKey = key;
      groups.push({
        key,
        label: w.performed_on ? formatMonthYear(w.performed_on) : "Other",
        items: [],
      });
    }
    groups[groups.length - 1].items.push(w);
  }
  return groups;
}

async function HistoryContent({ searchParams }) {
  await connection();
  const sp = await searchParams;
  const from = strParam(sp?.from);
  const to = strParam(sp?.to);
  const mainCategoryId = strParam(sp?.main_category_id);
  const q = strParam(sp?.q);

  const hasAdvanced = Boolean(from || to || mainCategoryId);
  const hasFilters = hasAdvanced || Boolean(q.trim());

  const [workoutsRes, bodyPartsRes] = await Promise.all([
    listWorkouts({
      from: from || undefined,
      to: to || undefined,
      main_category_id: mainCategoryId || undefined,
      q: q.trim() || undefined,
    }),
    listBodyParts(),
  ]);

  const workouts = workoutsRes.data ?? [];
  const bodyParts = bodyPartsRes.data ?? [];
  const groups = groupByMonth(workouts);

  return (
    <div className="mx-auto w-full space-y-4 lg:max-w-3xl">
      <header className="border-b border-border pb-4">
        <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
          History
        </h1>
      </header>

      <form
        method="GET"
        action="/history"
        key={`${from}|${to}|${mainCategoryId}|${q}`}
        className="glass space-y-3 p-4"
        aria-label="Search and filter workout history"
      >
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor="filter-q" className="block text-xs font-medium text-muted-foreground">
              Search workouts
            </label>
            <input
              id="filter-q"
              name="q"
              type="search"
              placeholder="Exercise or notes"
              defaultValue={q}
              className={`mt-1.5 ${inputClass}`}
            />
          </div>
          <button type="submit" className={btnPrimary}>
            Search
          </button>
        </div>

        <details open={hasAdvanced}>
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Filters</span>
            {hasAdvanced && <span className="text-xs text-primary">Active</span>}
          </summary>

          <div className="mt-3 space-y-3 border-t border-border pt-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="filter-body-part" className="block text-xs font-medium text-muted-foreground">
                  Body part
                </label>
                <select
                  id="filter-body-part"
                  name="main_category_id"
                  defaultValue={mainCategoryId}
                  className={`mt-1.5 cursor-pointer ${inputClass}`}
                >
                  <option value="">All body parts</option>
                  {bodyParts.map((bp) => (
                    <option key={bp.id} value={String(bp.id)}>
                      {bp.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-from" className="block text-xs font-medium text-muted-foreground">
                  From
                </label>
                <input
                  id="filter-from"
                  name="from"
                  type="date"
                  defaultValue={from}
                  className={`mt-1.5 ${inputClass}`}
                />
              </div>

              <div>
                <label htmlFor="filter-to" className="block text-xs font-medium text-muted-foreground">
                  To
                </label>
                <input
                  id="filter-to"
                  name="to"
                  type="date"
                  defaultValue={to}
                  className={`mt-1.5 ${inputClass}`}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              {hasFilters && (
                <Link href="/history" className={btnText}>
                  Clear
                </Link>
              )}
              <button type="submit" className={btnSecondary}>
                Apply filters
              </button>
            </div>
          </div>
        </details>
      </form>

      <ErrorBanner message={workoutsRes.error || bodyPartsRes.error} />

      {!workoutsRes.error && workouts.length === 0 ? (
        hasFilters ? (
          <EmptyState
            title="No matching workouts"
            description="Try adjusting or clearing your filters."
            actionLabel="Clear filters"
            actionHref="/history"
          />
        ) : (
          <EmptyState
            title="No workouts yet"
            description="Start a workout to build your training log."
            actionLabel="Start today's workout"
            actionHref="/workouts/new"
          />
        )
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.key} className="glass p-4 sm:p-5" aria-label={group.label}>
              <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                {group.label}
              </h2>
              <ul className="mt-3 divide-y divide-border border-t border-border">
                {group.items.map((workout) => {
                  const exercises = workout.exercises ?? [];
                  const totalSets = exercises.reduce((sum, ex) => sum + (ex.set_count ?? 0), 0);
                  const names = exercises.map((ex) => ex.name).join(", ");
                  return (
                    <li key={workout.id}>
                      <Link
                        href={`/workouts/${workout.id}`}
                        className="flex min-h-12 items-center justify-between gap-3 py-3 transition-colors duration-150 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2">
                            <span className="text-sm font-semibold text-foreground">
                              {formatWorkoutDate(workout.performed_on)}
                            </span>
                            {!workout.ended_at && (
                              <span className="text-xs font-medium text-primary">
                                In progress
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-sm text-muted-foreground">
                            {names || "No exercises logged"}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                          {totalSets} {totalSets === 1 ? "set" : "sets"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HistoryPage({ searchParams }) {
  return (
    <Suspense fallback={<PageLoading label="Loading workout history…" />}>
      <HistoryContent searchParams={searchParams} />
    </Suspense>
  );
}

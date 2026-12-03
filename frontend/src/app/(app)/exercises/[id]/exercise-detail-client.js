"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, Trophy } from "lucide-react";
import { deleteExercise, updateExercise } from "@/lib/data";
import ConfirmDialog from "@/components/confirm-dialog";
import {
  formatDate,
  formatRecordLabel,
  formatShortDate,
  formatWeight,
} from "@/components/format";
import MoreMenu from "@/components/more-menu";
import { btnPrimary, btnText, EmptyState, ErrorBanner, inputClass } from "@/components/ui";

const ExerciseProgressChart = dynamic(() => import("./exercise-progress-chart"), {
  ssr: false,
  loading: () => <div className="h-[220px] w-full animate-pulse rounded-md bg-muted" aria-hidden="true" />,
});

const SET_TAG = {
  warmup: " (W)",
  drop: " (D)",
  failure: " (F)",
};

const METRICS = [
  { key: "e1rm_kg", label: "Est. 1RM" },
  { key: "max_weight_kg", label: "Top weight" },
  { key: "volume_kg", label: "Volume" },
];

function formatTotalVolume(volumeKg) {
  const n = Number(volumeKg);
  if (!Number.isFinite(n)) return "–";
  if (n >= 1000) return `${(n / 1000).toFixed(1)} t`;
  return `${formatWeight(n)} kg`;
}

export default function ExerciseDetailClient({ exercise, bodyParts, progress, progressError }) {
  const router = useRouter();
  const history = exercise.history ?? [];

  const [mode, setMode] = useState(null); // null | "rename" | "move"
  const [nameInput, setNameInput] = useState(exercise.name ?? "");
  const [descInput, setDescInput] = useState(exercise.description ?? "");
  const [targetBodyPartId, setTargetBodyPartId] = useState(exercise.main_category?.id ?? null);
  const [actionError, setActionError] = useState(null);
  const [isUpdating, startUpdateTransition] = useTransition();

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const [metricKey, setMetricKey] = useState("e1rm_kg");
  const [showTable, setShowTable] = useState(false);

  const sessions = (progress?.sessions ?? []).map((s) => ({
    ...s,
    label: formatShortDate(s.performed_on),
  }));
  const summary = progress?.summary ?? null;
  const records = progress?.records ?? [];
  const activeMetric = METRICS.find((m) => m.key === metricKey) ?? METRICS[0];

  const handleRename = (e) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setActionError("Enter an exercise name.");
      return;
    }
    setActionError(null);
    startUpdateTransition(async () => {
      const res = await updateExercise(exercise.id, {
        name: trimmed,
        description: descInput.trim() || null,
        main_category_id: exercise.main_category?.id,
      });
      if (res?.error) {
        setActionError(res.error);
        return;
      }
      setMode(null);
    });
  };

  const handleMove = (bpId) => {
    if (!bpId || bpId === exercise.main_category?.id) {
      setMode(null);
      return;
    }
    setActionError(null);
    startUpdateTransition(async () => {
      const res = await updateExercise(exercise.id, {
        name: exercise.name,
        description: exercise.description ?? null,
        main_category_id: bpId,
      });
      if (res?.error) {
        setActionError(res.error);
        return;
      }
      setTargetBodyPartId(bpId);
      setMode(null);
    });
  };

  const handleDelete = () => {
    setDeleteError(null);
    startDeleteTransition(async () => {
      const res = await deleteExercise(exercise.id);
      if (res?.error) {
        setDeleteError(res.error);
        return;
      }
      setDeleteOpen(false);
      router.replace("/exercises");
    });
  };

  return (
    <div className="w-full space-y-5">
      <div>
        <Link
          href="/exercises"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Exercises
        </Link>

        <header className="mt-1 flex items-start justify-between gap-3 border-b border-border pb-4">
          <div className="min-w-0">
            <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
              {exercise.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {exercise.main_category?.name || "Uncategorized"}
              {exercise.description ? ` · ${exercise.description}` : ""}
            </p>
          </div>

          <MoreMenu
            label={`${exercise.name} actions`}
            items={[
              {
                label: "Rename",
                onSelect: () => {
                  setNameInput(exercise.name ?? "");
                  setDescInput(exercise.description ?? "");
                  setActionError(null);
                  setMode("rename");
                },
              },
              {
                label: "Move to body part",
                onSelect: () => {
                  setTargetBodyPartId(exercise.main_category?.id ?? null);
                  setActionError(null);
                  setMode("move");
                },
              },
              {
                label: "Delete",
                destructive: true,
                onSelect: () => {
                  setDeleteError(null);
                  setDeleteOpen(true);
                },
              },
            ]}
          />
        </header>
      </div>

      {mode === "rename" && (
        <form onSubmit={handleRename} noValidate className="glass max-w-xl space-y-3 p-4 sm:p-5">
          <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
            Rename exercise
          </h2>
          <div>
            <label htmlFor="ex-rename-input" className="block text-xs font-medium text-muted-foreground">
              Name
            </label>
            <input
              id="ex-rename-input"
              type="text"
              autoFocus
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (actionError) setActionError(null);
              }}
              className={`mt-1.5 ${inputClass}`}
            />
          </div>
          <div>
            <label htmlFor="ex-desc-input" className="block text-xs font-medium text-muted-foreground">
              Notes (optional)
            </label>
            <input
              id="ex-desc-input"
              type="text"
              value={descInput}
              onChange={(e) => setDescInput(e.target.value)}
              className={`mt-1.5 ${inputClass}`}
            />
          </div>
          <ErrorBanner message={actionError} />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => setMode(null)}
              className={btnText}
            >
              Cancel
            </button>
            <button type="submit" disabled={isUpdating} className={btnPrimary}>
              {isUpdating ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      )}

      {mode === "move" && (
        <div className="glass max-w-xl space-y-3 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
              Move to body part
            </h2>
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => setMode(null)}
              className={btnText}
            >
              Cancel
            </button>
          </div>

          {bodyParts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No body parts available.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {bodyParts.map((bp) => {
                const current = targetBodyPartId === bp.id;
                return (
                  <button
                    key={bp.id}
                    type="button"
                    disabled={isUpdating}
                    onClick={() => handleMove(bp.id)}
                    className={`min-h-11 cursor-pointer rounded-md border px-3.5 py-2 text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary disabled:cursor-wait disabled:opacity-60 ${
                      current
                        ? "border-primary bg-primary-solid text-on-primary"
                        : "border-border bg-background text-foreground hover:bg-muted"
                    }`}
                  >
                    {bp.name}
                  </button>
                );
              })}
            </div>
          )}

          <ErrorBanner message={actionError} />
        </div>
      )}

      <ErrorBanner message={progressError} />

      {!progressError && sessions.length < 2 ? (
        <section className="glass p-4 sm:p-5" aria-label="Progress">
          <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
            Progress
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Log this exercise twice to see progress
          </p>
        </section>
      ) : sessions.length >= 2 ? (
        <div className="space-y-4">
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5" aria-label="Exercise stats">
            <div className="glass flex flex-col justify-between p-4">
              <p className="min-h-[1.25rem] text-xs font-medium text-muted-foreground">
                Est. 1-rep max
              </p>
              <p className="mt-2 font-sans text-xl font-extrabold leading-none tracking-tight text-foreground tabular-nums whitespace-nowrap sm:text-2xl">
                {summary?.best_e1rm_kg != null ? `${formatWeight(summary.best_e1rm_kg)} kg` : "–"}
              </p>
            </div>
            <div className="glass flex flex-col justify-between p-4">
              <p className="min-h-[1.25rem] text-xs font-medium text-muted-foreground">
                Heaviest weight
              </p>
              <p className="mt-2 font-sans text-xl font-extrabold leading-none tracking-tight text-foreground tabular-nums whitespace-nowrap sm:text-2xl">
                {summary?.max_weight_kg != null ? `${formatWeight(summary.max_weight_kg)} kg` : "–"}
              </p>
            </div>
            <div className="glass flex flex-col justify-between p-4">
              <p className="min-h-[1.25rem] text-xs font-medium text-muted-foreground">
                Best set
              </p>
              <p className="mt-2 font-sans text-xl font-extrabold leading-none tracking-tight text-foreground tabular-nums whitespace-nowrap sm:text-2xl">
                {summary?.best_set
                  ? `${formatWeight(summary.best_set.weight_kg)} kg × ${summary.best_set.reps}`
                  : "–"}
              </p>
            </div>
            <div className="glass flex flex-col justify-between p-4">
              <p className="min-h-[1.25rem] text-xs font-medium text-muted-foreground">
                Sessions
              </p>
              <p className="mt-2 font-sans text-xl font-extrabold leading-none tracking-tight text-foreground tabular-nums whitespace-nowrap sm:text-2xl">
                {summary?.sessions ?? sessions.length}
              </p>
            </div>
            <div className="glass col-span-2 flex flex-col justify-between p-4 sm:col-span-1">
              <p className="min-h-[1.25rem] text-xs font-medium text-muted-foreground">
                Total volume
              </p>
              <p className="mt-2 font-sans text-xl font-extrabold leading-none tracking-tight text-foreground tabular-nums whitespace-nowrap sm:text-2xl">
                {summary?.total_volume_kg != null ? formatTotalVolume(summary.total_volume_kg) : "–"}
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
            <section className="glass space-y-3 p-4 sm:p-5 lg:col-span-8" aria-label="Progress chart">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                  Progress
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center rounded-md border border-border bg-background p-0.5">
                    {METRICS.map((m) => {
                      const active = metricKey === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setMetricKey(m.key)}
                          className={`min-h-9 cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                            active
                              ? "bg-primary-solid text-on-primary"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowTable((v) => !v)}
                    className="min-h-11 cursor-pointer px-2 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {showTable ? "Show chart" : "Show table"}
                  </button>
                </div>
              </div>

              {showTable ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-xs font-medium text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3 text-right">Est. 1RM</th>
                        <th className="py-2 pr-3 text-right">Top weight</th>
                        <th className="py-2 pr-3 text-right">Volume</th>
                        <th className="py-2 text-right">Sets</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border tabular-nums">
                      {sessions.map((s) => (
                        <tr key={s.workout_id}>
                          <td className="py-2 pr-3">{formatDate(s.performed_on)}</td>
                          <td className="py-2 pr-3 text-right">
                            {s.e1rm_kg != null ? `${formatWeight(s.e1rm_kg)} kg` : "–"}
                          </td>
                          <td className="py-2 pr-3 text-right">
                            {s.max_weight_kg != null ? `${formatWeight(s.max_weight_kg)} kg` : "–"}
                          </td>
                          <td className="py-2 pr-3 text-right">
                            {s.volume_kg != null ? `${formatWeight(s.volume_kg)} kg` : "–"}
                          </td>
                          <td className="py-2 text-right">{s.set_count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <ExerciseProgressChart
                  data={sessions}
                  dataKey={activeMetric.key}
                  metricLabel={activeMetric.label}
                />
              )}
            </section>

            <section className="glass p-4 sm:p-5 lg:col-span-4" aria-labelledby="exercise-records-heading">
              <h2 id="exercise-records-heading" className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                Records
              </h2>
              {records.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  No records recorded yet.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-border border-t border-border">
                  {records.map((rec) => (
                    <li
                      key={`${rec.workout_exercise_id ?? rec.workout_id}-${rec.performed_on}`}
                      className="flex items-start gap-2.5 py-2.5 text-sm"
                    >
                      <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-foreground">{formatRecordLabel(rec)}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDate(rec.performed_on)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      ) : null}

      {history.length === 0 ? (
        <EmptyState
          title="No logged sessions yet"
          description="Start a workout and add this exercise to track your sets over time."
          actionLabel="Start today's workout"
          actionHref="/workouts/new"
        />
      ) : (
        <section aria-labelledby="history-heading" className="glass p-4 sm:p-5">
          <h2 id="history-heading" className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
            History
          </h2>
          <ul className="mt-3 divide-y divide-border border-t border-border">
            {history.map((entry) => {
              const setsText =
                entry.sets?.length > 0
                  ? entry.sets
                      .map(
                        (s) =>
                          `${formatWeight(s.weight_kg)}×${s.reps}${SET_TAG[s.set_type] ?? ""}`,
                      )
                      .join(" · ")
                  : "No sets logged";

              return (
                <li key={entry.workout_id}>
                  <Link
                    href={`/workouts/${entry.workout_id}`}
                    className="block py-3 transition-colors duration-150 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      {formatDate(entry.performed_on)}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground tabular-nums">
                      {setsText}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete "${exercise.name}"?`}
        description={
          history.length > 0
            ? `This exercise has ${history.length} logged ${history.length === 1 ? "session" : "sessions"}. It and its history will be archived.`
            : "This exercise has no workout history and will be permanently removed."
        }
        confirmLabel="Delete"
        pending={isDeleting}
        error={deleteError}
        onConfirm={handleDelete}
        onClose={() => {
          if (!isDeleting) setDeleteOpen(false);
        }}
      />
    </div>
  );
}

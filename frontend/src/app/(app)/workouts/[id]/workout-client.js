"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Plus, Trophy } from "lucide-react";
import {
  deleteWorkout,
  finishWorkout,
  removeExerciseFromWorkout,
  updateWorkout,
} from "@/lib/data";
import ConfirmDialog from "@/components/confirm-dialog";
import { formatRecordSummary, formatWorkoutDate } from "@/components/format";
import MoreMenu from "@/components/more-menu";
import { btnPrimary, btnSecondary, btnText, EmptyState, ErrorBanner, inputClass } from "@/components/ui";
import ExerciseCard from "./exercise-card";
import ExercisePickerDialog from "./exercise-picker-dialog";
import RestTimerBar from "./rest-timer-bar";

export default function WorkoutClient({ workout, records }) {
  const router = useRouter();
  const exercises = workout.exercises ?? [];
  const addedExerciseIds = new Set(exercises.map((e) => e.exercise_id));

  const [editingDetails, setEditingDetails] = useState(false);
  const [performedOn, setPerformedOn] = useState(workout.performed_on ?? "");
  const [notes, setNotes] = useState(workout.notes ?? "");
  const [detailsSaving, setDetailsSaving] = useState(false);
  const [detailsError, setDetailsError] = useState(null);

  const [finishError, setFinishError] = useState(null);
  const [isFinishing, startFinishTransition] = useTransition();

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const [pickerOpen, setPickerOpen] = useState(false);

  const [removeTarget, setRemoveTarget] = useState(null);
  const [removeError, setRemoveError] = useState(null);
  const [isRemoving, startRemoveTransition] = useTransition();

  const [restTimerKey, setRestTimerKey] = useState(0);

  const totalSavedSets = exercises.reduce((sum, ex) => sum + (ex.sets?.length ?? 0), 0);

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    if (!performedOn) {
      setDetailsError("Choose a workout date.");
      return;
    }
    setDetailsError(null);
    setDetailsSaving(true);
    const res = await updateWorkout(workout.id, {
      performed_on: performedOn,
      notes: notes.trim() || null,
    });
    setDetailsSaving(false);
    if (res?.error) {
      setDetailsError(res.error);
      return;
    }
    setEditingDetails(false);
  };

  const handleFinish = () => {
    setFinishError(null);
    setRestTimerKey(0);
    startFinishTransition(async () => {
      const res = await finishWorkout(workout.id);
      if (res?.error) {
        setFinishError(res.error);
      }
    });
  };

  const handleDeleteWorkout = () => {
    setDeleteError(null);
    startDeleteTransition(async () => {
      const res = await deleteWorkout(workout.id);
      if (res?.error) {
        setDeleteError(res.error);
        return;
      }
      setDeleteOpen(false);
      router.replace("/history");
    });
  };

  const handleRemoveExercise = () => {
    if (!removeTarget) return;
    setRemoveError(null);
    startRemoveTransition(async () => {
      const res = await removeExerciseFromWorkout(removeTarget.workout_exercise_id);
      if (res?.error) {
        setRemoveError(res.error);
        return;
      }
      setRemoveTarget(null);
    });
  };

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
              Workout
            </h1>
            <span className="text-sm font-medium text-muted-foreground">
              {formatWorkoutDate(workout.performed_on)}
            </span>
          </div>
          {workout.notes && (
            <p className="mt-1.5 text-sm text-muted-foreground">{workout.notes}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!workout.ended_at && (
            <button
              type="button"
              disabled={isFinishing}
              onClick={handleFinish}
              className={`max-md:hidden ${btnPrimary}`}
            >
              {isFinishing ? "Finishing…" : "Finish workout"}
            </button>
          )}
          <MoreMenu
            label="Workout actions"
            items={[
              {
                label: "Edit date & notes",
                onSelect: () => {
                  setPerformedOn(workout.performed_on ?? "");
                  setNotes(workout.notes ?? "");
                  setDetailsError(null);
                  setEditingDetails(true);
                },
              },
              {
                label: "Delete workout",
                destructive: true,
                onSelect: () => {
                  setDeleteError(null);
                  setDeleteOpen(true);
                },
              },
            ]}
          />
        </div>
      </header>
      <ErrorBanner message={finishError} className="hidden md:block" />

      {editingDetails && (
        <form onSubmit={handleSaveDetails} noValidate className="glass space-y-3 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="workout-date" className="block text-sm font-medium text-muted-foreground">
                Date
              </label>
              <input
                id="workout-date"
                type="date"
                value={performedOn}
                onChange={(e) => {
                  setPerformedOn(e.target.value);
                  if (detailsError) setDetailsError(null);
                }}
                className={`mt-1.5 ${inputClass}`}
              />
            </div>

            <div>
              <label htmlFor="workout-notes" className="block text-sm font-medium text-muted-foreground">
                Notes
              </label>
              <input
                id="workout-notes"
                type="text"
                placeholder="Optional session notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={`mt-1.5 ${inputClass}`}
              />
            </div>
          </div>

          <ErrorBanner message={detailsError} />

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={detailsSaving}
              onClick={() => setEditingDetails(false)}
              className={btnText}
            >
              Cancel
            </button>
            <button type="submit" disabled={detailsSaving} className={btnPrimary}>
              {detailsSaving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      )}

      {workout.ended_at && (
        <section className="glass space-y-3 p-4" aria-label="Workout summary">
          <div className="flex items-baseline justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-heading text-xl font-semibold tracking-[-0.01em] text-primary">
              <Check className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
              Workout finished
            </span>
            <span className="text-sm text-muted-foreground tabular-nums">
              {exercises.length} {exercises.length === 1 ? "exercise" : "exercises"} · {totalSavedSets}{" "}
              {totalSavedSets === 1 ? "set" : "sets"}
            </span>
          </div>

          {records.length > 0 && (
            <ul className="divide-y divide-border border-t border-border">
              {records.map((rec) => (
                <li
                  key={`${rec.workout_exercise_id ?? rec.exercise_id}`}
                  className="flex items-center gap-2.5 py-2.5 text-sm text-foreground"
                >
                  <Trophy className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    <span className="font-semibold">{rec.exercise_name}</span>
                    <span className="text-muted-foreground"> · {formatRecordSummary(rec)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-1">
            <Link href="/dashboard" className={`w-full sm:w-auto ${btnPrimary}`}>
              Done
            </Link>
          </div>
        </section>
      )}

      {exercises.length === 0 ? (
        <EmptyState
          title="No exercises yet"
          description="Add an exercise to start logging sets."
          actionLabel="Add exercise"
          onAction={() => setPickerOpen(true)}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 xl:items-start">
            {exercises.map((exercise, idx) => (
              <ExerciseCard
                key={exercise.workout_exercise_id}
                index={idx}
                exercise={exercise}
                onSetCompleted={() => {
                  if (!workout.ended_at) setRestTimerKey((k) => k + 1);
                }}
                onRequestRemove={(ex) => {
                  setRemoveError(null);
                  setRemoveTarget(ex);
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className={`w-full xl:w-auto ${btnSecondary}`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add exercise
          </button>
        </div>
      )}

      {!workout.ended_at && (
        <div className="sticky bottom-16 z-20 space-y-2 py-2 md:bottom-4">
          {restTimerKey > 0 && (
            <RestTimerBar key={restTimerKey} onDismiss={() => setRestTimerKey(0)} />
          )}
          <div className="space-y-2 md:hidden">
            <ErrorBanner message={finishError} />
            <button
              type="button"
              disabled={isFinishing}
              onClick={handleFinish}
              className={`w-full py-3 ${btnPrimary}`}
            >
              {isFinishing ? "Finishing…" : "Finish workout"}
            </button>
          </div>
        </div>
      )}

      {pickerOpen && (
        <ExercisePickerDialog
          workoutId={workout.id}
          addedExerciseIds={addedExerciseIds}
          onClose={() => setPickerOpen(false)}
        />
      )}

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this workout?"
        description="This workout and all sets logged in it will be permanently deleted."
        confirmLabel="Delete workout"
        pending={isDeleting}
        error={deleteError}
        onConfirm={handleDeleteWorkout}
        onClose={() => {
          if (!isDeleting) setDeleteOpen(false);
        }}
      />

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title={removeTarget ? `Remove "${removeTarget.name}"?` : ""}
        description="This exercise and its sets in this workout will be removed."
        confirmLabel="Remove"
        pending={isRemoving}
        error={removeError}
        onConfirm={handleRemoveExercise}
        onClose={() => {
          if (!isRemoving) setRemoveTarget(null);
        }}
      />
    </div>
  );
}

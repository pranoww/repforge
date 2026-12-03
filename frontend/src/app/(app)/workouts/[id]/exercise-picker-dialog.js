"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import {
  addExerciseToWorkout,
  createExercise,
  listBodyParts,
  listExercises,
} from "@/lib/data";
import { btnSecondary, btnText, ErrorBanner, inputClass } from "@/components/ui";

export default function ExercisePickerDialog({ workoutId, addedExerciseIds, onClose }) {
  const dialogRef = useRef(null);
  const searchRef = useRef(null);
  const titleId = useId();
  const searchId = useId();

  const [exercises, setExercises] = useState([]);
  const [bodyParts, setBodyParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [creatingMode, setCreatingMode] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    searchRef.current?.focus();
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([listExercises(), listBodyParts()]).then(([exRes, bpRes]) => {
      if (!active) return;
      if (exRes?.error) {
        setError(exRes.error);
      } else {
        setExercises(exRes?.data ?? []);
      }
      if (!bpRes?.error) {
        setBodyParts(bpRes?.data ?? []);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const reload = async () => {
    setError(null);
    setLoading(true);
    const [exRes, bpRes] = await Promise.all([listExercises(), listBodyParts()]);
    if (exRes?.error) {
      setError(exRes.error);
    } else {
      setExercises(exRes?.data ?? []);
    }
    if (!bpRes?.error) {
      setBodyParts(bpRes?.data ?? []);
    }
    setLoading(false);
  };

  const frequent = exercises.slice(0, 6);

  const trimmedQuery = query.trim();
  const lowerQuery = trimmedQuery.toLowerCase();
  const filtered = trimmedQuery
    ? exercises.filter(
        (ex) =>
          ex.name?.toLowerCase().includes(lowerQuery) ||
          ex.main_category_name?.toLowerCase().includes(lowerQuery),
      )
    : exercises;

  const hasExactMatch =
    trimmedQuery.length > 0 &&
    exercises.some((ex) => ex.name?.trim().toLowerCase() === lowerQuery);

  const busy = busyId !== null;

  const handlePickExercise = async (exerciseId) => {
    if (busy) return;
    setError(null);
    setBusyId(exerciseId);
    const res = await addExerciseToWorkout(workoutId, exerciseId);
    if (res?.error) {
      setError(res.error);
      setBusyId(null);
      return;
    }
    onClose();
  };

  const handleCreateAndAdd = async (bodyPartId) => {
    if (busy || !trimmedQuery) return;
    setError(null);
    setBusyId(`create-${bodyPartId}`);

    const created = await createExercise({
      main_category_id: bodyPartId,
      name: trimmedQuery,
      description: null,
    });
    if (created?.error || !created?.data?.id) {
      setError(created?.error || "Could not create exercise.");
      setBusyId(null);
      return;
    }

    const added = await addExerciseToWorkout(workoutId, created.data.id);
    if (added?.error) {
      setError(added.error);
      setBusyId(null);
      return;
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        if (busy) {
          e.preventDefault();
          return;
        }
        onClose();
      }}
      onClick={(e) => {
        if (!busy && e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="glass m-0 mt-auto max-h-[85dvh] w-full max-w-full overflow-hidden rounded-b-none p-0 text-card-foreground backdrop:bg-black/70 sm:m-auto sm:max-w-md"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h2 id={titleId} className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
            Add exercise
          </h2>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close exercise picker"
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-border px-4 py-3">
          <label htmlFor={searchId} className="block text-xs font-medium text-muted-foreground">
            Search exercises
          </label>
          <input
            ref={searchRef}
            id={searchId}
            type="search"
            disabled={busy}
            placeholder="Bench press, Squat"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCreatingMode(false);
              if (error) setError(null);
            }}
            className={`mt-1.5 ${inputClass}`}
          />
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-2 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <ErrorBanner message={error} />

          {!loading && !creatingMode && !trimmedQuery && frequent.length > 0 && (
            <div className="border-b border-border pb-3 pt-1">
              <p className="text-xs font-medium text-muted-foreground">Frequent</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {frequent.map((ex) => {
                  const isAdded = addedExerciseIds?.has(ex.id);
                  return (
                    <button
                      key={`freq-${ex.id}`}
                      type="button"
                      disabled={busy}
                      onClick={() => handlePickExercise(ex.id)}
                      className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary disabled:cursor-wait disabled:opacity-60 ${
                        isAdded
                          ? "border-primary/40 bg-primary-tint text-foreground"
                          : "border-border bg-muted text-foreground hover:border-primary"
                      }`}
                    >
                      <span>{ex.name}</span>
                      {isAdded && <span className="text-primary">Added</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {loading ? (
            <div className="space-y-2 py-2" aria-busy="true" aria-label="Loading exercises">
              <div className="h-11 animate-pulse rounded-md bg-muted" />
              <div className="h-11 animate-pulse rounded-md bg-muted" />
              <div className="h-11 animate-pulse rounded-md bg-muted" />
            </div>
          ) : error && exercises.length === 0 ? (
            <button type="button" onClick={reload} className={`w-full ${btnSecondary}`}>
              Try again
            </button>
          ) : creatingMode && trimmedQuery ? (
            <div className="space-y-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-foreground">
                  Body part for &ldquo;{trimmedQuery}&rdquo;
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setCreatingMode(false)}
                  className={btnText}
                >
                  Back
                </button>
              </div>
              {bodyParts.length === 0 ? (
                <p className="text-sm text-muted-foreground">No body parts available.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {bodyParts.map((bp) => (
                    <button
                      key={bp.id}
                      type="button"
                      disabled={busy}
                      onClick={() => handleCreateAndAdd(bp.id)}
                      className="min-h-11 cursor-pointer rounded-md border border-border bg-background px-3.5 py-2 text-sm font-medium text-foreground transition-colors duration-150 hover:border-primary hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary disabled:cursor-wait disabled:opacity-60"
                    >
                      {busyId === `create-${bp.id}` ? "Creating…" : bp.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {trimmedQuery && !hasExactMatch && (
                <li>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setCreatingMode(true)}
                    className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 py-3 text-left text-sm font-semibold text-primary transition-colors duration-150 hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                  >
                    <span>Create &ldquo;{trimmedQuery}&rdquo;</span>
                    <span className="text-xs font-medium text-muted-foreground">New</span>
                  </button>
                </li>
              )}

              {filtered.length === 0 && !trimmedQuery && (
                <li className="py-6 text-center text-sm text-muted-foreground">
                  No exercises yet. Type a name above to create one.
                </li>
              )}

              {filtered.map((ex) => {
                const isAdded = addedExerciseIds?.has(ex.id);
                const isAdding = busyId === ex.id;
                return (
                  <li key={ex.id}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handlePickExercise(ex.id)}
                      className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left transition-colors duration-150 hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary disabled:cursor-wait disabled:opacity-60"
                    >
                      <div className="min-w-0">
                        <span className="block truncate text-base font-medium text-foreground">
                          {ex.name}
                        </span>
                        {ex.main_category_name && (
                          <span className="block text-xs text-muted-foreground">
                            {ex.main_category_name}
                          </span>
                        )}
                      </div>
                      {isAdding ? (
                        <span className="shrink-0 text-xs font-medium text-primary">Adding…</span>
                      ) : isAdded ? (
                        <span className="shrink-0 text-xs font-medium text-primary">
                          Added
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { saveSets } from "@/lib/data";
import { formatWeight } from "@/components/format";
import MoreMenu from "@/components/more-menu";
import { btnText } from "@/components/ui";

const SET_TYPES = ["working", "warmup", "drop", "failure"];

const SET_TYPE_META = {
  working: { label: "Working", badge: null, style: "border-border text-foreground" },
  warmup: { label: "Warm-up", badge: "W", style: "border-border bg-muted text-muted-foreground" },
  drop: { label: "Drop", badge: "D", style: "border-primary/50 bg-primary-tint text-primary" },
  failure: { label: "Failure", badge: "F", style: "border-primary bg-primary-tint text-primary" },
};

function normalizeDecimal(value) {
  return value.trim().replace(",", ".");
}

function validateRow(rawWeight, rawReps, setIndex) {
  const normalizedWeight = normalizeDecimal(rawWeight);
  const trimmedReps = rawReps.trim();
  const weightNum = Number(normalizedWeight);
  const repsNum = Number(trimmedReps);

  if (normalizedWeight === "" || !Number.isFinite(weightNum) || weightNum < 0) {
    return { error: `Set ${setIndex + 1}: enter a valid weight in kg.` };
  }
  if (trimmedReps === "" || !/^\d+$/.test(trimmedReps) || repsNum < 1) {
    return { error: `Set ${setIndex + 1}: enter reps (1 or more).` };
  }
  return { weight: normalizedWeight, reps: trimmedReps };
}

function makeInitialRows(exercise) {
  const saved = exercise.sets ?? [];
  const prev = exercise.previous?.sets ?? [];

  if (saved.length > 0) {
    const total = Math.max(saved.length, prev.length);
    return Array.from({ length: total }, (_, idx) => {
      const s = saved[idx];
      if (s) {
        return {
          key: `saved-${idx}`,
          set_type: SET_TYPES.includes(s.set_type) ? s.set_type : "working",
          weight_kg: s.weight_kg != null ? formatWeight(s.weight_kg) : "",
          reps: s.reps != null ? String(s.reps) : "",
          completed: true,
        };
      }
      return {
        key: `init-${idx}`,
        set_type: SET_TYPES.includes(prev[idx]?.set_type) ? prev[idx].set_type : "working",
        weight_kg: "",
        reps: "",
        completed: false,
      };
    });
  }

  const count = prev.length > 0 ? prev.length : 3;
  return Array.from({ length: count }, (_, idx) => ({
    key: `init-${idx}`,
    set_type: SET_TYPES.includes(prev[idx]?.set_type) ? prev[idx].set_type : "working",
    weight_kg: "",
    reps: "",
    completed: false,
  }));
}

export default function ExerciseCard({
  index = 0,
  exercise,
  onRequestRemove,
  onSetCompleted,
}) {
  const nextKeyRef = useRef(0);
  const saveSeqRef = useRef(0);
  const undoTimerRef = useRef(null);
  const undoSnapshotRef = useRef(null);

  const [rows, setRows] = useState(() => makeInitialRows(exercise));
  const rowsRef = useRef(rows);
  const [saveStatus, setSaveStatus] = useState("idle"); // "idle" | "saving" | "saved" | "error"
  const [rowError, setRowError] = useState(null);
  const [canUndo, setCanUndo] = useState(false);
  const [focusedField, setFocusedField] = useState(null); // { key, field: "kg" | "reps", idx }

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const prevSets = exercise.previous?.sets ?? [];
  const orderLabel = String(index + 1).padStart(2, "0");

  const clearUndo = () => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    undoSnapshotRef.current = null;
    setCanUndo(false);
  };

  const commitRows = (nextRows) => {
    rowsRef.current = nextRows;
    setRows(nextRows);
  };

  const persistCompletedRows = async (targetRows) => {
    const seq = ++saveSeqRef.current;
    setSaveStatus("saving");

    const payload = targetRows
      .filter((r) => r.completed)
      .map((r) => ({
        set_type: r.set_type,
        weight_kg: Number(normalizeDecimal(r.weight_kg)),
        reps: Number(r.reps.trim()),
      }));

    const res = await saveSets(exercise.workout_exercise_id, payload);
    if (saveSeqRef.current !== seq) return;

    if (res?.error) {
      setSaveStatus("error");
      return;
    }
    setSaveStatus("saved");
  };

  const handleSameAsLastTime = () => {
    if (prevSets.length === 0) return;
    setRowError(null);
    clearUndo();
    undoSnapshotRef.current = rowsRef.current;

    const nextRows = prevSets.map((s, idx) => ({
      key: `prev-${nextKeyRef.current++}-${idx}`,
      set_type: SET_TYPES.includes(s.set_type) ? s.set_type : "working",
      weight_kg: s.weight_kg != null ? formatWeight(s.weight_kg) : "0",
      reps: s.reps != null ? String(s.reps) : "1",
      completed: true,
    }));

    commitRows(nextRows);
    setCanUndo(true);
    undoTimerRef.current = setTimeout(() => {
      setCanUndo(false);
      undoSnapshotRef.current = null;
    }, 5000);
    void persistCompletedRows(nextRows);
  };

  const handleUndoSameAsLast = () => {
    const snapshot = undoSnapshotRef.current;
    clearUndo();
    if (!snapshot) return;
    commitRows(snapshot);
    void persistCompletedRows(snapshot);
  };

  const cycleSetType = (rowKey) => {
    setRowError(null);
    let toggledCompleted = false;
    const nextRows = rowsRef.current.map((row) => {
      if (row.key !== rowKey) return row;
      if (row.completed) toggledCompleted = true;
      const nextType = SET_TYPES[(SET_TYPES.indexOf(row.set_type) + 1) % SET_TYPES.length];
      return { ...row, set_type: nextType };
    });
    commitRows(nextRows);
    if (toggledCompleted) {
      void persistCompletedRows(nextRows);
    }
  };

  const updateField = (rowKey, field, value) => {
    setRowError(null);
    if (canUndo) clearUndo();
    const nextRows = rowsRef.current.map((row) =>
      row.key === rowKey ? { ...row, [field]: value } : row,
    );
    commitRows(nextRows);
  };

  const stepActiveField = (delta) => {
    if (!focusedField) return;
    const { key, field, idx } = focusedField;
    const row = rowsRef.current.find((r) => r.key === key);
    if (!row) return;

    const prevSet = prevSets[idx];
    if (field === "kg") {
      const fallback = prevSet?.weight_kg != null ? Number(prevSet.weight_kg) : 0;
      const raw = normalizeDecimal(row.weight_kg);
      const current = raw !== "" && Number.isFinite(Number(raw)) ? Number(raw) : fallback;
      const next = Math.max(0, Math.round((current + delta) * 100) / 100);
      const nextRows = rowsRef.current.map((r) =>
        r.key === key ? { ...r, weight_kg: formatWeight(next) } : r,
      );
      commitRows(nextRows);
      if (row.completed) void persistCompletedRows(nextRows);
    } else {
      const fallback = prevSet?.reps != null ? Number(prevSet.reps) : 0;
      const raw = row.reps.trim();
      const current = raw !== "" && Number.isFinite(Number(raw)) ? Number(raw) : fallback;
      const next = Math.max(1, Math.round(current + delta));
      const nextRows = rowsRef.current.map((r) =>
        r.key === key ? { ...r, reps: String(next) } : r,
      );
      commitRows(nextRows);
      if (row.completed) void persistCompletedRows(nextRows);
    }
  };

  const handleCompletedBlur = (rowKey, idx, field) => {
    setFocusedField((prev) =>
      prev && prev.key === rowKey && prev.field === field ? null : prev,
    );
    const current = rowsRef.current.find((r) => r.key === rowKey);
    if (!current || !current.completed) return;

    const checked = validateRow(current.weight_kg, current.reps, idx);
    if (checked.error) {
      setRowError(checked.error);
      return;
    }

    setRowError(null);
    const nextRows = rowsRef.current.map((row) =>
      row.key === rowKey ? { ...row, weight_kg: checked.weight, reps: checked.reps } : row,
    );
    commitRows(nextRows);
    void persistCompletedRows(nextRows);
  };

  const toggleComplete = (rowKey, idx) => {
    setRowError(null);
    if (canUndo) clearUndo();
    const current = rowsRef.current.find((r) => r.key === rowKey);
    if (!current) return;

    if (current.completed) {
      const nextRows = rowsRef.current.map((row) =>
        row.key === rowKey ? { ...row, completed: false } : row,
      );
      commitRows(nextRows);
      void persistCompletedRows(nextRows);
      return;
    }

    const prevSet = prevSets[idx];
    const prevWeight = prevSet?.weight_kg != null ? formatWeight(prevSet.weight_kg) : "";
    const prevReps = prevSet?.reps != null ? String(prevSet.reps) : "";

    const rawWeight = current.weight_kg.trim() !== "" ? current.weight_kg : prevWeight;
    const rawReps = current.reps.trim() !== "" ? current.reps : prevReps;

    const checked = validateRow(rawWeight, rawReps, idx);
    if (checked.error) {
      setRowError(checked.error);
      return;
    }

    const nextRows = rowsRef.current.map((row) =>
      row.key === rowKey
        ? { ...row, weight_kg: checked.weight, reps: checked.reps, completed: true }
        : row,
    );
    commitRows(nextRows);
    onSetCompleted?.();
    void persistCompletedRows(nextRows);
  };

  const removeRow = (rowKey) => {
    setRowError(null);
    const nextRows = rowsRef.current.filter((row) => row.key !== rowKey || row.completed);
    commitRows(nextRows);
  };

  const addSet = () => {
    setRowError(null);
    const key = `added-${nextKeyRef.current++}`;
    const nextRows = [
      ...rowsRef.current,
      { key, set_type: "working", weight_kg: "", reps: "", completed: false },
    ];
    commitRows(nextRows);
  };

  const anyCompleted = rows.some((r) => r.completed);
  const upNextIndex = anyCompleted ? rows.findIndex((r) => !r.completed) : -1;
  const showSameAsLast = prevSets.length > 0 && !anyCompleted;

  return (
    <section className="glass space-y-3 p-3 sm:p-4" aria-label={exercise.name}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2.5">
            <span className="font-sans text-sm font-medium text-muted-foreground tabular-nums">
              {orderLabel}
            </span>
            <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
              {exercise.name}
            </h2>
          </div>
          {exercise.main_category_name && (
            <p className="mt-0.5 pl-7 text-xs font-medium text-muted-foreground">
              {exercise.main_category_name}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {showSameAsLast && (
            <button
              type="button"
              onClick={handleSameAsLastTime}
              className="min-h-11 cursor-pointer px-2 text-xs font-medium text-primary transition-colors duration-150 hover:underline focus:outline-none focus:ring-2 focus:ring-primary"
            >
              Same as last time
            </button>
          )}

          {canUndo && (
            <button
              type="button"
              onClick={handleUndoSameAsLast}
              className="min-h-11 cursor-pointer px-2 text-xs font-medium text-foreground underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              Undo
            </button>
          )}

          {saveStatus === "saving" && (
            <span className="px-1.5 text-xs text-muted-foreground">Saving…</span>
          )}
          {saveStatus === "saved" && !canUndo && (
            <span className="px-1.5 text-xs font-medium text-primary">Saved</span>
          )}
          {saveStatus === "error" && (
            <span className="px-1.5 text-xs text-destructive">
              Couldn&apos;t save ·{" "}
              <button
                type="button"
                onClick={() => void persistCompletedRows(rowsRef.current)}
                className="cursor-pointer font-semibold underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-primary"
              >
                Retry
              </button>
            </span>
          )}

          <MoreMenu
            label={`${exercise.name} actions`}
            items={[
              {
                label: "Remove exercise",
                destructive: true,
                onSelect: () => onRequestRemove(exercise),
              },
            ]}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center gap-1.5 border-b border-border pb-2 text-xs font-medium text-muted-foreground">
          <span className="w-9 shrink-0 text-center">Set</span>
          <span className="w-14 shrink-0 text-center">Prev</span>
          <span className="min-w-0 flex-1 text-center">kg</span>
          <span className="min-w-0 flex-1 text-center">Reps</span>
          <span className="w-8 shrink-0 sr-only">Remove</span>
          <span className="w-12 shrink-0 text-center">
            <span className="sr-only">Complete</span>
            <Check className="mx-auto h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>

        <div className="divide-y divide-border">
          {rows.map((row, idx) => {
            const meta = SET_TYPE_META[row.set_type] ?? SET_TYPE_META.working;
            const prevSet = prevSets[idx];
            const prevWeight = prevSet?.weight_kg != null ? formatWeight(prevSet.weight_kg) : "";
            const prevReps = prevSet?.reps != null ? String(prevSet.reps) : "";
            const prevLabel = prevWeight && prevReps ? `${prevWeight} × ${prevReps}` : "–";
            const isUpNext = idx === upNextIndex;
            const isRowFocused = focusedField?.key === row.key;

            return (
              <div
                key={row.key}
                className={`relative flex items-center gap-1.5 py-2 transition-colors duration-150 ${
                  row.completed
                    ? "border-l-2 border-l-primary bg-primary-tint pl-1.5"
                    : isUpNext
                      ? "border-l-2 border-l-primary/55 pl-1.5"
                      : "pl-0"
                }`}
              >
                <button
                  type="button"
                  onClick={() => cycleSetType(row.key)}
                  title={`${meta.label} set (tap to cycle: W warm-up, D drop, F failure)`}
                  aria-label={`Set ${idx + 1} type: ${meta.label}. Tap to change`}
                  className={`inline-flex min-h-11 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border text-sm font-semibold tabular-nums transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${meta.style}`}
                >
                  {meta.badge ?? idx + 1}
                </button>

                <span className="w-14 shrink-0 text-center text-xs text-muted-foreground tabular-nums">
                  {prevLabel}
                </span>

                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`Set ${idx + 1} weight in kg`}
                  placeholder={prevWeight}
                  value={row.weight_kg}
                  onFocus={() => setFocusedField({ key: row.key, field: "kg", idx })}
                  onChange={(e) => updateField(row.key, "weight_kg", e.target.value)}
                  onBlur={() => handleCompletedBlur(row.key, idx, "kg")}
                  className={`min-h-11 w-full min-w-0 flex-1 rounded-md border px-1.5 py-2 text-center text-base font-semibold tabular-nums transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                    row.completed
                      ? "border-transparent bg-transparent text-foreground/70 placeholder:text-muted-foreground/40"
                      : "border-border bg-background text-foreground placeholder:text-muted-foreground/50"
                  }`}
                />

                <input
                  type="text"
                  inputMode="numeric"
                  aria-label={`Set ${idx + 1} reps`}
                  placeholder={prevReps}
                  value={row.reps}
                  onFocus={() => setFocusedField({ key: row.key, field: "reps", idx })}
                  onChange={(e) => updateField(row.key, "reps", e.target.value)}
                  onBlur={() => handleCompletedBlur(row.key, idx, "reps")}
                  className={`min-h-11 w-full min-w-0 flex-1 rounded-md border px-1.5 py-2 text-center text-base font-semibold tabular-nums transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                    row.completed
                      ? "border-transparent bg-transparent text-foreground/70 placeholder:text-muted-foreground/40"
                      : "border-border bg-background text-foreground placeholder:text-muted-foreground/50"
                  }`}
                />

                {!row.completed ? (
                  <button
                    type="button"
                    onClick={() => removeRow(row.key)}
                    aria-label={`Remove set ${idx + 1}`}
                    className="inline-flex min-h-11 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:text-destructive focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="w-8 shrink-0" aria-hidden="true" />
                )}

                <button
                  type="button"
                  onClick={() => toggleComplete(row.key, idx)}
                  aria-pressed={row.completed}
                  aria-label={row.completed ? `Mark set ${idx + 1} incomplete` : `Complete set ${idx + 1}`}
                  className={`inline-flex min-h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                    row.completed
                      ? "border-primary bg-primary-solid text-on-primary"
                      : "border-border bg-muted text-foreground hover:border-primary hover:text-primary"
                  }`}
                >
                  <Check className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
                </button>

                {isRowFocused && (
                  <div
                    role="group"
                    aria-label={focusedField.field === "kg" ? "Weight steppers" : "Rep steppers"}
                    className="absolute right-14 top-full z-20 mt-1 flex items-center gap-1 rounded-md border border-border bg-card p-1"
                  >
                    <button
                      type="button"
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => stepActiveField(focusedField.field === "kg" ? -2.5 : -1)}
                      className="min-h-11 min-w-14 cursor-pointer rounded-md border border-border bg-muted px-3 text-sm font-semibold text-foreground tabular-nums transition-colors duration-150 hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      {focusedField.field === "kg" ? "−2.5" : "−1"}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => stepActiveField(focusedField.field === "kg" ? 2.5 : 1)}
                      className="min-h-11 min-w-14 cursor-pointer rounded-md border border-border bg-muted px-3 text-sm font-semibold text-foreground tabular-nums transition-colors duration-150 hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      {focusedField.field === "kg" ? "+2.5" : "+1"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {rowError && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {rowError}
        </p>
      )}

      <button type="button" onClick={addSet} className={`w-full ${btnText}`}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add set
      </button>
    </section>
  );
}

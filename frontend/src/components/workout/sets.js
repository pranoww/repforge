// Shared set helpers for the logger.
// Check these strings against the backend's set_type values.
export const SET_TYPES = ['working', 'warmup', 'drop', 'failure'];
export const SET_TYPE_SHORT = { warmup: 'W', drop: 'D', failure: 'F' };
export const SET_TYPE_NAME = { working: 'working', warmup: 'warm-up', drop: 'drop', failure: 'failure' };

export const WEIGHT_STEP = 2.5;
export const REPS_STEP = 1;

export const draftKey = (workoutExerciseId) => `rf-draft-${workoutExerciseId}`;

/** Keep digits and one decimal point; accept a comma as the decimal mark. */
export function cleanNumber(raw, allowDecimal = true) {
  let v = raw.replace(',', '.').replace(allowDecimal ? /[^\d.]/g : /\D/g, '');
  if (allowDecimal) {
    const first = v.indexOf('.');
    if (first !== -1) v = v.slice(0, first + 1) + v.slice(first + 1).replace(/\./g, '');
  }
  return v.slice(0, 6);
}

export function numText(n) {
  return String(Math.round(Number(n) * 100) / 100);
}

/** Completed rows in the shape saveSets expects. */
export function toPayload(rows) {
  return rows
    .filter((r) => r.done)
    .map((r) => ({ set_type: r.set_type, weight_kg: Number(r.weight), reps: Number(r.reps) }));
}

/** Saved sets are done; then empty rows up to last time's count (at least one). */
export function initialRows(item) {
  const prev = item.previous?.sets ?? [];
  const done = (item.sets ?? []).map((s, i) => ({
    key: `d${i}`,
    set_type: s.set_type ?? 'working',
    weight: numText(s.weight_kg),
    reps: String(s.reps),
    done: true,
  }));
  const pad = Math.max(prev.length - done.length, done.length === 0 ? 1 : 0);
  const empty = Array.from({ length: pad }, (_, j) => ({
    key: `n${j}`,
    set_type: prev[done.length + j]?.set_type ?? 'working',
    weight: '',
    reps: '',
    done: false,
  }));
  return [...done, ...empty];
}

export function firstOpenIndex(rows) {
  const i = rows.findIndex((r) => !r.done);
  return i === -1 ? Math.max(0, rows.length - 1) : i;
}

export function workingTotals(setsByExercise) {
  let sets = 0;
  let volume = 0;
  for (const list of Object.values(setsByExercise)) {
    for (const s of list) {
      if (s.set_type === 'warmup') continue;
      sets += 1;
      volume += s.weight_kg * s.reps;
    }
  }
  return { sets, volume };
}

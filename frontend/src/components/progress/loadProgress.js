import {
  getAnalytics,
  getBodyPartProgress,
  getDashboard,
  getExercise,
  getExerciseProgress,
  getSplit,
  listBodyParts,
  listMeasurements,
  listWorkouts,
} from '@/lib/data';
import { shiftISO } from '@/lib/format';
import { rangeFor } from '@/lib/ranges';

/** Data for /progress. Range from the URL: 4w | 12w | 6m | 1y. */
export async function loadProgress({ today, searchParams = {} }) {
  const range = rangeFor(searchParams.range);
  const from = shiftISO(today, -range.weeks * 7);
  const [analytics, dash, measurements, workouts, split, parts] = await Promise.all([
    getAnalytics({ weeks: range.weeks, today }),
    getDashboard({ today }),
    listMeasurements({ from, to: today }),
    listWorkouts({ from, to: today }),
    getSplit(),
    listBodyParts(),
  ]);
  const a = analytics.data ?? { weekly: [], by_body_part: [], top_exercises: [] };
  const trained = new Set((a.by_body_part ?? []).map((r) => String(r.main_category_id)));
  const untrained = (parts.data ?? [])
    .filter((p) => !trained.has(String(p.id)))
    .map((p) => ({ main_category_id: p.id, name: p.name, sets: 0 }));
  return {
    today,
    range,
    error: analytics.error ?? null,
    analytics: { ...a, by_body_part: [...(a.by_body_part ?? []), ...untrained] },
    streak: dash.data?.totals?.week_streak ?? 0,
    measurements: measurements.data ?? [],
    workouts: workouts.data ?? [],
    split: split.data ?? null,
    bodyParts: parts.data ?? [],
  };
}

/** Data for /progress/body-parts/[id]. */
export async function loadBodyPart({ today, id, searchParams = {} }) {
  const range = rangeFor(searchParams.range);
  const res = await getBodyPartProgress(id, { weeks: range.weeks, today });
  return { today, range, id, data: res.data ?? null, error: res.error ?? null };
}

/** Data for /progress/exercises/[id]. */
export async function loadExerciseProgress({ today, id, searchParams = {} }) {
  const range = rangeFor(searchParams.range, '6m');
  const [exercise, progress] = await Promise.all([
    getExercise(id),
    getExerciseProgress(id, { from: shiftISO(today, -range.weeks * 7), to: today }),
  ]);
  return {
    today,
    range,
    exercise: exercise.data ?? null,
    progress: progress.data ?? null,
    error: exercise.error ?? null,
  };
}

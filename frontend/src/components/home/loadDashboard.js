import { getDashboard, getSplit, listBodyParts, listWorkouts } from '@/lib/data';
import { shiftISO } from '@/lib/format';
import { dayForWorkout, dayLabel, suggestedDay } from '@/lib/splits';

/** Data for Home. */
export async function loadDashboard({ today, hour }) {
  const [dash, splitRes, recent, parts] = await Promise.all([
    getDashboard({ today }),
    getSplit(),
    listWorkouts({ from: shiftISO(today, -90), to: today }),
    listBodyParts(),
  ]);
  if (dash.error) return { today, hour, error: dash.error };

  const d = dash.data;
  const split = splitRes.data ?? null;
  const bodyParts = parts.data ?? [];
  const workouts = recent.data ?? [];
  const partName = new Map(bodyParts.map((p) => [String(p.id), p.name]));
  const sum = (w) => (w.exercises ?? []).reduce((s, e) => s + (e.set_count ?? 0), 0);

  const openRow = workouts.find((w) => !w.ended_at && w.performed_on === today);
  const open = openRow
    ? {
        id: openRow.id,
        label: dayLabel(dayForWorkout(split, openRow, bodyParts)),
        exerciseCount: openRow.exercises?.length ?? 0,
        setCount: sum(openRow),
      }
    : null;

  const finished = workouts.filter((w) => w.ended_at);
  const lastDoneById = {};
  for (const w of finished) {
    const day = dayForWorkout(split, w, bodyParts);
    if (day && !lastDoneById[day.id]) lastDoneById[day.id] = w.performed_on;
  }
  const lastDay = finished.length ? dayForWorkout(split, finished[0], bodyParts) : null;
  const next = suggestedDay(split, lastDay?.id);

  const days = (split?.days ?? []).map((day) => ({
    id: day.id,
    name: day.name,
    label: dayLabel(day),
    parts: day.body_part_ids.map((id) => partName.get(String(id))).filter(Boolean),
    exerciseCount: day.exercise_ids?.length ?? 0,
    lastDone: lastDoneById[day.id] ?? null,
  }));

  return {
    today,
    hour,
    error: null,
    firstName: d.body?.name?.trim().split(/\s+/)[0] ?? '',
    open,
    days,
    suggestedId: next?.id ?? null,
    workoutsThisWeek: d.totals?.workouts_this_week ?? 0,
    streak: d.totals?.week_streak ?? 0,
    records: (d.recent_records ?? []).slice(0, 3),
  };
}

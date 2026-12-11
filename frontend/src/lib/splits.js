// Workout split presets and helpers. Days refer to body parts by name in the presets,
// then by id once built against the user's body parts.

export const PRESETS = [
  {
    key: 'ppl',
    name: 'Push, pull, legs',
    hint: '3 days. Pressing, pulling, then lower body.',
    days: [
      { name: 'Push', parts: ['Chest', 'Shoulders', 'Triceps'] },
      { name: 'Pull', parts: ['Back', 'Biceps', 'Forearms'] },
      { name: 'Legs', parts: ['Legs', 'Abs', 'Calves', 'Glutes'] },
    ],
  },
  {
    key: 'bro',
    name: 'Bro split',
    hint: '5 days. One main body part a day.',
    days: [
      { name: 'Chest', parts: ['Chest'] },
      { name: 'Back', parts: ['Back'] },
      { name: 'Shoulders', parts: ['Shoulders'] },
      { name: 'Arms', parts: ['Biceps', 'Triceps', 'Forearms'] },
      { name: 'Legs', parts: ['Legs', 'Calves', 'Glutes', 'Abs'] },
    ],
  },
  {
    key: 'upper_lower',
    name: 'Upper, lower',
    hint: '2 days. Upper body, then lower body.',
    days: [
      { name: 'Upper', parts: ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms'] },
      { name: 'Lower', parts: ['Legs', 'Calves', 'Glutes', 'Abs'] },
    ],
  },
  {
    key: 'full_body',
    name: 'Full body',
    hint: '1 day. Everything, every session.',
    days: [
      {
        name: 'Full body',
        parts: ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms', 'Legs', 'Abs', 'Calves', 'Glutes'],
      },
    ],
  },
  {
    key: 'custom',
    name: 'Custom',
    hint: 'Name your own days and pick their body parts.',
    days: [{ name: 'Day 1', parts: [] }],
  },
];

export const presetFor = (key) => PRESETS.find((p) => p.key === key) ?? PRESETS[0];

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Build split days from a preset against the user's body parts. Keeps exercises of days with the same name. */
export function buildSplit(presetKey, bodyParts, previous) {
  const preset = presetFor(presetKey);
  const byName = new Map(bodyParts.map((p) => [p.name.toLowerCase(), p.id]));
  const keep = new Map((previous?.days ?? []).map((d) => [d.name.toLowerCase(), d.exercise_ids ?? []]));
  return {
    preset: preset.key,
    days: preset.days.map((d, i) => ({
      id: `${slug(d.name) || 'day'}-${i + 1}`,
      name: d.name,
      body_part_ids: d.parts.map((n) => byName.get(n.toLowerCase())).filter((id) => id != null),
      exercise_ids: keep.get(d.name.toLowerCase()) ?? [],
    })),
  };
}

/** "Push day", but "Full body" stays as is. */
export function dayLabel(day) {
  if (!day) return 'Workout';
  return /day$|body$/i.test(day.name) ? day.name : `${day.name} day`;
}

export function dayById(split, id) {
  return split?.days?.find((d) => String(d.id) === String(id)) ?? null;
}

/** Best guess of a workout's day from its body parts, for workouts saved without split_day_id. */
export function dayForWorkout(split, workout, bodyParts = []) {
  if (!split?.days?.length) return null;
  if (workout.split_day_id) return dayById(split, workout.split_day_id);
  const idByName = new Map(bodyParts.map((p) => [p.name, p.id]));
  const partIds = new Set(
    (workout.exercises ?? [])
      .map((e) => e.main_category_id ?? idByName.get(e.main_category_name))
      .filter((id) => id != null)
      .map(String),
  );
  if (!partIds.size) return null;
  let best = null;
  let bestScore = 0;
  for (const d of split.days) {
    const score = d.body_part_ids.filter((id) => partIds.has(String(id))).length;
    if (score > bestScore) {
      best = d;
      bestScore = score;
    }
  }
  return best;
}

/** The day after the last one trained, wrapping round. */
export function suggestedDay(split, lastDayId) {
  const days = split?.days ?? [];
  if (!days.length) return null;
  const i = days.findIndex((d) => String(d.id) === String(lastDayId));
  return days[(i + 1) % days.length] ?? days[0];
}

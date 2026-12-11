// Common exercises offered during onboarding, by default body part name.
// The first ones in each list are the ones ticked by default.
export const STARTER = {
  Chest: ['Bench press', 'Incline dumbbell press', 'Cable fly', 'Push-up'],
  Back: ['Lat pulldown', 'Barbell row', 'Pull-up', 'Seated cable row', 'Deadlift'],
  Shoulders: ['Overhead press', 'Lateral raise', 'Rear delt fly'],
  Biceps: ['Barbell curl', 'Hammer curl', 'Preacher curl'],
  Triceps: ['Tricep pushdown', 'Overhead tricep extension', 'Dips'],
  Forearms: ['Wrist curl', 'Farmer’s carry'],
  Legs: ['Back squat', 'Leg press', 'Romanian deadlift', 'Leg extension', 'Leg curl'],
  Abs: ['Hanging leg raise', 'Cable crunch'],
  Calves: ['Standing calf raise', 'Seated calf raise'],
  Glutes: ['Hip thrust', 'Bulgarian split squat'],
};

/** Options for one split day: [{ name, part }] in body-part order. */
export function optionsForDay(partNames) {
  return partNames.flatMap((part) => (STARTER[part] ?? []).map((name) => ({ name, part })));
}

/**
 * Default picks for a day: take from each body part in turn until there are `max`,
 * so a push day gets chest, shoulders and triceps rather than four chest moves.
 */
export function defaultPicks(partNames, max = 6) {
  const lists = partNames.map((p) => [...(STARTER[p] ?? [])]);
  const limit = partNames.length === 1 ? 4 : max;
  const picks = [];
  let added = true;
  while (picks.length < limit && added) {
    added = false;
    for (const list of lists) {
      if (picks.length >= limit) break;
      const next = list.shift();
      if (next) {
        picks.push(next);
        added = true;
      }
    }
  }
  return picks;
}

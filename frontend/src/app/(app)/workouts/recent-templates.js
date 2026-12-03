/**
 * Builds up to `limit` deduplicated repeat-workout templates from recent workouts.
 * Deduplicates rows with the exact same ordered exercise list (keeping the newest).
 */
export function buildRepeatTemplates(workouts, limit = 5) {
  const seen = new Set();
  const templates = [];

  for (const w of workouts ?? []) {
    const exercises = w.exercises ?? [];
    if (exercises.length === 0) continue;

    const sig = exercises.map((e) => String(e.name ?? "").trim().toLowerCase()).join("|");
    if (seen.has(sig)) continue;
    seen.add(sig);

    const bodyParts = [];
    const seenParts = new Set();
    for (const ex of exercises) {
      const part = ex.main_category_name?.trim();
      if (part && !seenParts.has(part)) {
        seenParts.add(part);
        bodyParts.push(part);
      }
    }

    const label =
      bodyParts.length > 0
        ? bodyParts.join(" · ")
        : exercises.map((ex) => ex.name).slice(0, 3).join(" · ");

    templates.push({
      id: w.id,
      performed_on: w.performed_on,
      exercise_count: exercises.length,
      label,
    });

    if (templates.length >= limit) break;
  }

  return templates;
}

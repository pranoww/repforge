import { addExerciseToWorkout, getWorkout, listWorkouts, startWorkout } from '@/lib/data';

/**
 * Tap an exercise anywhere = log it now.
 * Adds it to today's open workout (or starts one) and returns the workout id.
 */
export async function startWithExercise({ today, exerciseId }) {
  const list = await listWorkouts({ from: today, to: today });
  if (list.error) return { error: list.error };
  let id = list.data?.find((w) => !w.ended_at)?.id;
  if (!id) {
    const started = await startWorkout({ performed_on: today });
    if (started.error) return { error: started.error };
    id = started.data.id;
  }
  const workout = await getWorkout(id);
  if (workout.error) return { error: workout.error };
  const already = workout.data.exercises.some((e) => String(e.exercise_id) === String(exerciseId));
  if (!already) {
    const added = await addExerciseToWorkout(id, exerciseId);
    if (added.error) return { error: added.error };
  }
  return { data: { id } };
}

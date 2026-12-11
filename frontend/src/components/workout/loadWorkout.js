import { getSplit, getWorkout, listBodyParts, listExercises } from '@/lib/data';

export async function loadWorkout({ id }) {
  const [workout, exercises, parts, split] = await Promise.all([getWorkout(id), listExercises(), listBodyParts(), getSplit()]);
  return {
    workout: workout.data ?? null,
    error: workout.error ?? null,
    exercises: exercises.data ?? [],
    bodyParts: parts.data ?? [],
    split: split.data ?? null,
  };
}

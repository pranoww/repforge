import { getSplit, listBodyParts, listExercises } from '@/lib/data';

export async function loadExercises({ today, searchParams = {} }) {
  const [exercises, parts, split] = await Promise.all([listExercises(), listBodyParts(), getSplit()]);
  return {
    today,
    initialView: searchParams.day ?? null,
    exercises: exercises.data ?? [],
    bodyParts: parts.data ?? [],
    split: split.data ?? null,
    error: exercises.error ?? parts.error ?? null,
  };
}

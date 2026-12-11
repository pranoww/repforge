import { getRequestToday } from '@/lib/today';
import { loadExercises } from '@/components/exercises/loadExercises';
import ExerciseLibrary from '@/components/exercises/ExerciseLibrary';

export const metadata = { title: 'Exercises' };

export default async function ExercisesPage({ searchParams }) {
  const { today } = await getRequestToday();
  const data = await loadExercises({ today, searchParams: await searchParams });
  return <ExerciseLibrary {...data} />;
}

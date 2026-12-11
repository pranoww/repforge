import { getRequestToday } from '@/lib/today';
import { loadExerciseProgress } from '@/components/progress/loadProgress';
import ExerciseProgressView from '@/components/progress/ExerciseProgressView';

export const metadata = { title: 'Exercise progress' };

export default async function ExerciseProgressPage({ params, searchParams }) {
  const { id } = await params;
  const { today } = await getRequestToday();
  const data = await loadExerciseProgress({ today, id, searchParams: await searchParams });
  return <ExerciseProgressView key={id} {...data} />;
}

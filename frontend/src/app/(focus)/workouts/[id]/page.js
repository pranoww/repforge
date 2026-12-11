import { loadWorkout } from '@/components/workout/loadWorkout';
import ErrorPanel from '@/components/ui/ErrorPanel';
import WorkoutLogger from '@/components/workout/WorkoutLogger';

export const metadata = { title: 'Workout' };

export default async function WorkoutPage({ params, searchParams }) {
  const { id } = await params;
  const { add } = await searchParams;
  const data = await loadWorkout({ id });

  if (data.error || !data.workout) {
    return (
      <div className="page">
        <ErrorPanel title="This workout didn't load" message={data.error ?? 'It may have been deleted.'} />
      </div>
    );
  }

  return (
    <WorkoutLogger
      key={id}
      workout={data.workout}
      exercises={data.exercises}
      bodyParts={data.bodyParts}
      split={data.split}
      openAddFor={typeof add === 'string' && add ? add : null}
    />
  );
}

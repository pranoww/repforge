import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { formatDay, recordLabel } from '@/lib/format';

export default function WeekPanel({ today, workoutsThisWeek, streak, records }) {
  return (
    <section aria-labelledby="week-heading" className="panel p-5">
      <h2 id="week-heading" className="font-serif text-xl font-semibold">
        This week
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-4">
        <div>
          <dt className="text-sm text-muted">Workouts</dt>
          <dd className="mt-0.5 text-[26px] font-semibold leading-none">{workoutsThisWeek}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Streak</dt>
          <dd className="mt-0.5 text-[26px] font-semibold leading-none">
            {streak}
            <span className="ml-1 text-base font-normal text-muted">{streak === 1 ? 'week' : 'weeks'}</span>
          </dd>
        </div>
      </dl>

      <h3 className="mt-6 text-sm text-muted">Latest records</h3>
      {records.length === 0 ? (
        <p className="mt-2 text-sm">Finish a workout and your personal records show up here.</p>
      ) : (
        <ul className="mt-1 divide-y divide-line">
          {records.map((r) => (
            <li key={`${r.workout_id}-${r.exercise_id}`}>
              <Link
                href={`/progress/exercises/${r.exercise_id}`}
                className="-mx-2 flex min-h-14 items-center gap-3 rounded-[10px] px-2 py-2 hover:bg-raised"
              >
                <Trophy size={18} className="flex-none text-muted" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.exercise_name}</span>
                  <span className="block truncate text-sm text-muted">{recordLabel(r)}</span>
                </span>
                <span className="flex-none text-sm text-muted">{formatDay(r.performed_on, today)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link href="/progress" className="link mt-4 inline-flex min-h-11 items-center">
        See progress
      </Link>
    </section>
  );
}

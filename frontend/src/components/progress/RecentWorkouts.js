'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { formatDay, plural } from '@/lib/format';
import { dayForWorkout, dayLabel } from '@/lib/splits';

/** Past workouts (replaces the History tab). Tap one to view or edit it. */
export default function RecentWorkouts({ workouts, split, bodyParts, today }) {
  const [shown, setShown] = useState(6);
  const list = workouts.slice(0, shown);

  return (
    <section aria-labelledby="recent-h" className="mt-8">
      <div className="flex items-baseline justify-between">
        <h2 id="recent-h" className="font-serif text-xl font-semibold">
          Workouts
        </h2>
        <span className="text-sm text-muted">{plural(workouts.length, 'workout')} in this range</span>
      </div>
      {workouts.length === 0 ? (
        <p className="mt-2 text-muted">No workouts in this range.</p>
      ) : (
        <>
          <ul className="panel mt-3 divide-y divide-line overflow-hidden">
            {list.map((w) => {
              const day = dayForWorkout(split, w, bodyParts);
              const sets = w.exercises.reduce((s, e) => s + (e.set_count ?? 0), 0);
              return (
                <li key={w.id}>
                  <Link href={`/workouts/${w.id}`} className="flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-raised">
                    <span className="w-24 flex-none text-sm text-muted">{formatDay(w.performed_on, today)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-medium">{day ? dayLabel(day) : 'Workout'}</span>
                        {!w.ended_at && (
                          <span className="flex-none rounded-[6px] border border-line-strong px-1.5 py-0.5 text-xs font-medium">
                            {w.performed_on === today ? 'In progress' : 'Not finished'}
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-sm text-muted">
                        {w.exercises.map((e) => e.name).join(', ') || 'No exercises'}
                      </span>
                    </span>
                    <span className="hidden flex-none text-sm text-muted sm:block">{plural(sets, 'set')}</span>
                    <ChevronRight size={18} className="flex-none text-faint" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
          {shown < workouts.length && (
            <button type="button" className="btn btn-secondary mt-3 w-full" onClick={() => setShown((n) => n + 10)}>
              Show more ({workouts.length - shown} left)
            </button>
          )}
        </>
      )}
    </section>
  );
}

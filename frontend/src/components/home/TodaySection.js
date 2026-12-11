'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Play, Plus } from 'lucide-react';
import { startWorkout } from '@/lib/data';
import { formatDay, joinNames, plural } from '@/lib/format';
import Spinner from '@/components/ui/Spinner';

/**
 * The one decision on Home: which day are you training?
 * The suggested day (the one after your last) is the primary button; other days sit below.
 */
export default function TodaySection({ today, open, days, suggestedId }) {
  const router = useRouter();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');

  async function start(day) {
    setBusy(day?.id ?? 'empty');
    setError('');
    const res = await startWorkout({ performed_on: today, ...(day ? { splitDayId: day.id } : {}) });
    if (res.error) {
      setError(res.error);
      setBusy(null);
      return;
    }
    // A day without saved exercises, or an empty workout, opens with the exercise list showing.
    const needsPicker = !day || day.exerciseCount === 0;
    router.push(`/workouts/${res.data.id}${needsPicker ? `?add=${day ? 'day' : 'all'}` : ''}`);
  }

  if (open) {
    return (
      <section aria-labelledby="today-h" className="panel p-5">
        <p className="text-sm text-muted">In progress</p>
        <h2 id="today-h" className="mt-1 font-serif text-[26px] font-semibold leading-tight">
          {open.label}
        </h2>
        <p className="mt-1 text-muted">
          {plural(open.exerciseCount, 'exercise')}, {plural(open.setCount, 'set')} done so far
        </p>
        <Link href={`/workouts/${open.id}`} className="btn btn-primary btn-lg mt-5 w-full">
          <Play size={18} aria-hidden="true" />
          Continue workout
        </Link>
      </section>
    );
  }

  if (!days.length) {
    return (
      <section aria-labelledby="today-h" className="panel p-5">
        <h2 id="today-h" className="font-serif text-[26px] font-semibold leading-tight">
          Pick your workout split
        </h2>
        <p className="mt-1 text-muted">
          Push, pull, legs, a bro split or your own days. Home then tells you what to train next.
        </p>
        <Link href="/profile/split" className="btn btn-primary btn-lg mt-5 w-full">
          Choose a split
        </Link>
        <button type="button" className="btn btn-quiet mt-2 w-full" onClick={() => start(null)} disabled={busy !== null}>
          {busy === 'empty' ? <Spinner /> : <Plus size={18} aria-hidden="true" />}
          Start an empty workout
        </button>
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
      </section>
    );
  }

  const next = days.find((d) => d.id === suggestedId) ?? days[0];
  const others = days.filter((d) => d.id !== next.id);
  const meta = (d) =>
    [
      d.exerciseCount ? plural(d.exerciseCount, 'exercise') : 'No exercises saved yet',
      d.lastDone ? `last done ${formatDay(d.lastDone, today)}` : 'not done yet',
    ].join(', ');

  return (
    <section aria-labelledby="today-h" className="panel">
      <div className="p-5">
        <p className="text-sm text-muted">Up next</p>
        <h2 id="today-h" className="mt-1 font-serif text-[30px] font-semibold leading-tight">
          {next.label}
        </h2>
        <p className="mt-1">{joinNames(next.parts) || 'No body parts chosen'}</p>
        <p className="text-sm text-muted">{meta(next)}</p>
        <button
          type="button"
          className="btn btn-primary btn-lg mt-5 w-full"
          onClick={() => start(next)}
          disabled={busy !== null}
        >
          {busy === next.id ? <Spinner /> : <Play size={18} aria-hidden="true" />}
          {busy === next.id ? 'Starting…' : `Start ${next.label.toLowerCase()}`}
        </button>
      </div>

      {others.length > 0 && (
        <div className="border-t border-line pb-2">
          <h3 className="px-5 pt-4 pb-1 text-sm text-muted">Or train another day</h3>
          <ul>
            {others.map((d) => (
              <li key={d.id}>
                <button type="button" className="row-btn" onClick={() => start(d)} disabled={busy !== null}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{d.label}</span>
                    <span className="block truncate text-sm text-muted">
                      {joinNames(d.parts)}. {meta(d)}
                    </span>
                  </span>
                  <span className="flex flex-none items-center gap-1.5 text-sm font-medium text-muted">
                    {busy === d.id ? <Spinner /> : <Play size={16} aria-hidden="true" />}
                    Start
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2">
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => start(null)} disabled={busy !== null}>
          {busy === 'empty' ? <Spinner /> : <Plus size={16} aria-hidden="true" />}
          Empty workout
        </button>
        <Link href="/exercises" className="btn btn-quiet btn-sm">
          Edit days
        </Link>
      </div>

      {error && (
        <p role="alert" className="field-error px-5 pb-4">
          {error}
        </p>
      )}
    </section>
  );
}

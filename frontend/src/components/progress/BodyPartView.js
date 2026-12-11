import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fmtKg, fmtNum, formatDay, plural } from '@/lib/format';
import ChartCard from '@/components/charts/ChartCard';
import Sparkline from '@/components/charts/Sparkline';
import ErrorPanel from '@/components/ui/ErrorPanel';
import RangeTabs from '@/components/ui/RangeTabs';

export default function BodyPartView({ today, range, id, data, error }) {
  const back = (
    <Link href={`/progress?range=${range.key}`} className="btn btn-quiet btn-sm -ml-3 mb-2">
      <ChevronLeft size={18} aria-hidden="true" />
      Progress
    </Link>
  );
  if (error || !data) {
    return (
      <div className="page">
        {back}
        <ErrorPanel title="This body part didn't load" message={error ?? 'It may have been deleted.'} />
      </div>
    );
  }

  const weekly = data.weekly ?? [];
  const exercises = data.exercises ?? [];
  const recent = data.recent ?? [];
  const sets = data.totals?.sets ?? 0;
  const perWeek = sets / Math.max(1, weekly.length || range.weeks);

  return (
    <div className="page">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[28px] font-semibold leading-tight lg:text-[34px]">{data.body_part?.name}</h1>
          <p className="mt-1 text-muted">Last {range.label.toLowerCase()}. Warm-up sets are left out.</p>
        </div>
        <div className="w-full sm:w-auto">
          <RangeTabs basePath={`/progress/body-parts/${id}`} current={range.key} />
        </div>
      </div>

      <dl className="panel mt-6 grid grid-cols-3">
        {[
          { label: 'Working sets', value: fmtNum(sets, 0) },
          { label: 'Per week', value: fmtNum(perWeek, 1) },
          { label: 'Volume', value: fmtNum((data.totals?.volume_kg ?? 0) / 1000, 1), unit: 't' },
        ].map((s, i) => (
          <div key={s.label} className={`px-4 py-4 sm:px-5 ${i ? 'border-l border-line' : ''}`}>
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="mt-1 text-[24px] font-semibold leading-none">
              {s.value}
              {s.unit && <span className="ml-1 text-sm font-normal text-muted">{s.unit}</span>}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <ChartCard
          title="Sets per week"
          summary="Aim for a steady bar height week to week."
          data={weekly.map((w) => ({ week: w.week_start, sets: w.sets }))}
          x="week"
          series={[{ key: 'sets', label: 'Sets', style: 'bar', unit: 'sets', digits: 0 }]}
          unit="sets"
          kind="bar"
          empty="No sets in this range."
        />
        <ChartCard
          title="Volume per week"
          summary="Weight × reps, in kg."
          data={weekly.map((w) => ({ week: w.week_start, volume: w.volume_kg }))}
          x="week"
          series={[{ key: 'volume', label: 'Volume', style: 'line', unit: 'kg', digits: 0 }]}
          unit="kg"
          empty="No sets in this range."
        />
      </div>

      <section aria-labelledby="bp-ex-h" className="mt-8">
        <h2 id="bp-ex-h" className="font-serif text-xl font-semibold">
          Exercises
        </h2>
        <p className="mt-0.5 text-sm text-muted">Estimated 1-rep max per session in this range.</p>
        {exercises.length === 0 ? (
          <p className="mt-3 text-muted">No exercises for this body part yet.</p>
        ) : (
          <ul className="panel mt-3 divide-y divide-line overflow-hidden">
            {exercises.map((e) => (
              <li key={e.exercise_id}>
                <Link
                  href={`/progress/exercises/${e.exercise_id}`}
                  className="flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-raised sm:px-5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{e.name}</span>
                    <span className="block text-sm text-muted">
                      {e.sessions ? plural(e.sessions, 'session') : 'Not done in this range'}
                      {e.best_e1rm_kg != null && `, best ${fmtKg(e.best_e1rm_kg)} kg`}
                    </span>
                  </span>
                  <Sparkline values={(e.series ?? []).map((p) => p.e1rm_kg)} />
                  <ChevronRight size={18} className="flex-none text-faint" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="bp-recent-h" className="mt-8">
        <h2 id="bp-recent-h" className="font-serif text-xl font-semibold">
          Recent sessions
        </h2>
        {recent.length === 0 ? (
          <p className="mt-2 text-muted">Nothing logged in this range.</p>
        ) : (
          <ul className="panel mt-3 divide-y divide-line overflow-hidden text-[15px]">
            {recent.map((r) => (
              <li key={`${r.workout_id}-${r.exercise_id}`}>
                <Link href={`/workouts/${r.workout_id}`} className="flex min-h-14 items-center gap-4 px-4 hover:bg-raised">
                  <span className="w-24 flex-none text-sm text-muted">{formatDay(r.performed_on, today)}</span>
                  <span className="min-w-0 flex-1 truncate">{r.exercise_name}</span>
                  <span className="flex-none text-sm text-muted">
                    {plural(r.set_count, 'set')}, top {fmtKg(r.max_weight_kg)} kg
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

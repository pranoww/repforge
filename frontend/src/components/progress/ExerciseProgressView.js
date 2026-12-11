'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, Trophy } from 'lucide-react';
import { fmtKg, fmtNum, formatDay, plural, recordLabel, setText } from '@/lib/format';
import ChartCard from '@/components/charts/ChartCard';
import ErrorPanel from '@/components/ui/ErrorPanel';
import RangeTabs from '@/components/ui/RangeTabs';
import LogNowButton from './LogNowButton';

const METRICS = [
  { key: 'e1rm_kg', label: 'Est. 1RM', unit: 'kg' },
  { key: 'max_weight_kg', label: 'Top weight', unit: 'kg' },
  { key: 'volume_kg', label: 'Volume', unit: 'kg', digits: 0 },
];

function bestSetText(best) {
  if (!best) return '-';
  if (typeof best === 'string') return best;
  return setText({ set_type: 'working', weight_kg: best.weight_kg, reps: best.reps });
}

export default function ExerciseProgressView({ today, range, exercise, progress, error }) {
  const [metric, setMetric] = useState(METRICS[0]);

  if (error || !exercise) {
    return (
      <div className="page">
        <Link href="/progress" className="btn btn-quiet btn-sm -ml-3 mb-2">
          <ChevronLeft size={18} aria-hidden="true" />
          Progress
        </Link>
        <ErrorPanel title="This exercise didn't load" message={error ?? 'It may have been deleted.'} />
      </div>
    );
  }

  const summary = progress?.summary ?? {};
  const sessions = progress?.sessions ?? [];
  const records = progress?.records ?? [];
  const history = exercise.history ?? [];
  const bodyweight = sessions.length > 0 && sessions.every((s) => Number(s.max_weight_kg) === 0);

  const stats = [
    { label: 'Est. 1RM', value: summary.best_e1rm_kg != null ? fmtKg(summary.best_e1rm_kg) : '-', unit: 'kg' },
    {
      label: bodyweight ? 'Most reps' : 'Heaviest',
      value: bodyweight ? fmtNum(summary.max_reps ?? 0, 0) : summary.max_weight_kg != null ? fmtKg(summary.max_weight_kg) : '-',
      unit: bodyweight ? 'reps' : 'kg',
    },
    { label: 'Best set', value: bestSetText(summary.best_set) },
    { label: 'Sessions', value: fmtNum(summary.sessions ?? 0, 0) },
    { label: 'Total volume', value: fmtNum((summary.total_volume_kg ?? 0) / 1000, 1), unit: 't' },
  ];


  return (
    <div className="page">
      <Link
        href={exercise.main_category?.id != null ? `/progress/body-parts/${exercise.main_category.id}` : '/progress'}
        className="btn btn-quiet btn-sm -ml-3 mb-2"
      >
        <ChevronLeft size={18} aria-hidden="true" />
        {exercise.main_category?.name ?? 'Progress'}
      </Link>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-serif text-[28px] font-semibold leading-tight lg:text-[34px]">{exercise.name}</h1>
          <p className="mt-1 text-muted">
            {exercise.main_category?.name}
            {summary.last_performed_on ? `, last done ${formatDay(summary.last_performed_on, today)}` : ''}
          </p>
        </div>
        <LogNowButton exerciseId={exercise.id} name={exercise.name} />
      </div>

      <div className="mt-5 sm:max-w-md">
        <RangeTabs basePath={`/progress/exercises/${exercise.id}`} current={range.key} />
      </div>

      <dl className="panel mt-5 grid grid-cols-2 sm:grid-cols-5">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className={`px-4 py-4 ${i % 2 ? 'border-l border-line' : ''} ${i > 1 ? 'border-t border-line' : ''} sm:border-t-0 ${
              i ? 'sm:border-l' : ''
            } ${i === 4 ? 'col-span-2 sm:col-span-1' : ''}`}
          >
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="mt-1 text-[22px] font-semibold leading-none">
              {s.value}
              {s.unit && s.value !== '-' && <span className="ml-1 text-sm font-normal text-muted">{s.unit}</span>}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <ChartCard
          title={metric.label}
          summary={`Best per session, last ${range.label.toLowerCase()}.`}
          data={sessions.map((s) => ({ date: s.performed_on, value: s[metric.key] }))}
          x="date"
          series={[{ key: 'value', label: metric.label, style: 'line', unit: metric.unit, digits: metric.digits }]}
          unit={metric.unit}
          empty="No sessions in this range. Try a longer range."
          actions={
            <div role="group" aria-label="Chart metric" className="flex rounded-[10px] border border-line p-1">
              {METRICS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  aria-pressed={m.key === metric.key}
                  onClick={() => setMetric(m)}
                  className={`min-h-9 rounded-[7px] px-2.5 text-sm font-medium ${
                    m.key === metric.key ? 'bg-ink text-bg' : 'text-muted hover:text-ink'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          }
        />

        <section aria-labelledby="rec-h" className="panel p-5">
          <h2 id="rec-h" className="font-serif text-xl font-semibold">
            Records
          </h2>
          {records.length === 0 ? (
            <p className="mt-2 text-muted">Records appear after your first finished session.</p>
          ) : (
            <ol className="mt-2 border-l border-line pl-4">
              {records.map((r, i) => (
                <li key={`${r.workout_id}-${i}`} className="relative py-2">
                  <Trophy
                    size={14}
                    className="absolute top-3 -left-[23px] bg-panel text-ink"
                    aria-hidden="true"
                  />
                  <p className="font-medium">{recordLabel(r)}</p>
                  <p className="text-sm text-muted">{formatDay(r.performed_on, today)}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section aria-labelledby="sess-h" className="mt-8">
        <h2 id="sess-h" className="font-serif text-xl font-semibold">
          Sessions
        </h2>
        <p className="mt-0.5 text-sm text-muted">Your last {plural(history.length, 'session')}.</p>
        {history.length === 0 ? (
          <p className="mt-3 text-muted">Add this exercise to a workout to start its history.</p>
        ) : (
          <ul className="panel mt-3 divide-y divide-line overflow-hidden">
            {history.map((h) => (
              <li key={h.workout_id}>
                <Link
                  href={`/workouts/${h.workout_id}`}
                  className="flex min-h-14 items-center gap-4 px-4 py-3 transition-colors hover:bg-raised"
                >
                  <span className="w-24 flex-none text-sm text-muted">{formatDay(h.performed_on, today)}</span>
                  <span className="min-w-0 flex-1 text-[15px]">{h.sets.map(setText).join(', ')}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

    </div>
  );
}

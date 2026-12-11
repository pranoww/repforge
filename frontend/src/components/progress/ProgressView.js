import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { fmtKg, fmtNum, kgDelta, pctChange } from '@/lib/format';
import RangeTabs from '@/components/ui/RangeTabs';
import ErrorPanel from '@/components/ui/ErrorPanel';
import ChartCard from '@/components/charts/ChartCard';
import Sparkline from '@/components/charts/Sparkline';
import MusclePanel from './MusclePanel';
import RecentWorkouts from './RecentWorkouts';

export default function ProgressView({ today, range, error, analytics, streak, measurements, workouts, split, bodyParts }) {
  const weekly = analytics.weekly ?? [];
  const totals = weekly.reduce(
    (t, w) => ({
      workouts: t.workouts + (w.workouts ?? 0),
      sets: t.sets + (w.sets ?? 0),
      volume: t.volume + (w.volume_kg ?? 0),
    }),
    { workouts: 0, sets: 0, volume: 0 },
  );
  const stats = [
    { label: 'Workouts', value: fmtNum(totals.workouts, 0) },
    { label: 'Working sets', value: fmtNum(totals.sets, 0) },
    { label: 'Volume', value: fmtNum(totals.volume / 1000, 1), unit: 't' },
    { label: 'Week streak', value: fmtNum(streak, 0), unit: streak === 1 ? 'week' : 'weeks' },
  ];

  const weights = measurements.filter((m) => m.weight_kg != null);
  const latest = weights.at(-1);
  const change = weights.length > 1 ? kgDelta(latest.weight_kg, weights[0].weight_kg) : null;
  const top = analytics.top_exercises ?? [];

  return (
    <div className="page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[28px] font-semibold leading-tight lg:text-[34px]">Progress</h1>
          <p className="mt-1 text-muted">Last {range.label.toLowerCase()}. Warm-up sets are left out.</p>
        </div>
        <div className="w-full sm:w-auto">
          <RangeTabs basePath="/progress" current={range.key} />
        </div>
      </div>

      {error ? (
        <div className="mt-6">
          <ErrorPanel title="Progress didn't load" message={error} />
        </div>
      ) : (
        <>
          <dl className="panel mt-6 grid grid-cols-2 sm:grid-cols-4">
            {stats.map((s, i) => (
              <div
                key={s.label}
                className={`px-5 py-4 ${i % 2 ? 'border-l border-line' : ''} ${i > 1 ? 'border-t border-line sm:border-t-0' : ''} ${
                  i === 2 ? 'sm:border-l' : ''
                }`}
              >
                <dt className="text-sm text-muted">{s.label}</dt>
                <dd className="mt-1 text-[26px] font-semibold leading-none">
                  {s.value}
                  {s.unit && <span className="ml-1 text-base font-normal text-muted">{s.unit}</span>}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6">
            <MusclePanel rows={analytics.by_body_part ?? []} weeks={range.weeks} />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
            <ChartCard
              title="Weekly volume"
              summary="Weight × reps per week, in kg."
              data={weekly.map((w) => ({ week: w.week_start, volume: w.volume_kg }))}
              x="week"
              series={[{ key: 'volume', label: 'Volume', style: 'bar', unit: 'kg', digits: 0 }]}
              unit="kg"
              kind="bar"
              empty="No workouts in this range yet."
            />
            <ChartCard
              title="Body weight"
              summary={
                latest
                  ? `Now ${fmtKg(latest.weight_kg)} kg${
                      change != null ? `, ${change === 0 ? 'no change' : `${change > 0 ? 'up' : 'down'} ${fmtKg(Math.abs(change))} kg`} in this range` : ''
                    }.`
                  : undefined
              }
              data={measurements.map((m) => ({ date: m.measured_on, avg: m.weight_avg_7d ?? null, weight: m.weight_kg ?? null }))}
              x="date"
              series={[
                { key: 'avg', label: '7-day average', style: 'line', unit: 'kg' },
                { key: 'weight', label: 'Weigh-in', style: 'dots', unit: 'kg' },
              ]}
              unit="kg"
              empty="No weigh-ins in this range. Log your weight in Profile."
              actions={
                <Link href="/profile" className="link inline-flex min-h-11 items-center text-sm">
                  Log weight
                </Link>
              }
            />
          </div>

          <section aria-labelledby="strength-h" className="mt-8">
            <h2 id="strength-h" className="font-serif text-xl font-semibold">
              Strength
            </h2>
            <p className="mt-0.5 text-sm text-muted">Estimated 1-rep max of your most trained exercises.</p>
            {top.length === 0 ? (
              <p className="mt-3 text-muted">Log the same exercise twice to see a trend.</p>
            ) : (
              <ul className="panel mt-3 divide-y divide-line overflow-hidden">
                {top.map((e) => {
                  const series = (e.series ?? []).map((p) => p.e1rm_kg);
                  const pct = pctChange(series[0], series.at(-1));
                  return (
                    <li key={e.exercise_id}>
                      <Link
                        href={`/progress/exercises/${e.exercise_id}`}
                        className="flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-raised sm:px-5"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{e.name}</span>
                          <span className="block text-sm text-muted">
                            {series.length ? `${fmtKg(series.at(-1))} kg est. 1RM` : 'No sets yet'}
                            {pct != null && `, ${pct > 0 ? '+' : ''}${fmtNum(pct, 1)}%`}
                          </span>
                        </span>
                        <Sparkline values={series} />
                        <ChevronRight size={18} className="flex-none text-faint" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <RecentWorkouts workouts={workouts} split={split} bodyParts={bodyParts} today={today} />
        </>
      )}
    </div>
  );
}

'use client';

import { Trophy } from 'lucide-react';
import { fmtNum, formatDuration, recordLabel } from '@/lib/format';
import Sheet from '@/components/ui/Sheet';

export default function FinishSheet({ open, summary, onDone }) {
  if (!summary) return null;
  const stats = [
    { label: 'Exercises', value: summary.exercises },
    { label: 'Sets', value: summary.sets },
    { label: 'Volume', value: `${fmtNum(summary.volume, 0)} kg` },
    summary.minutes != null ? { label: 'Time', value: formatDuration(summary.minutes) } : null,
  ].filter(Boolean);

  return (
    <Sheet
      open={open}
      onClose={onDone}
      title="Workout finished"
      footer={
        <button type="button" className="btn btn-primary btn-lg w-full" onClick={onDone}>
          Done
        </button>
      }
    >
      <dl className="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-[10px] border border-line px-4 py-3">
            <dt className="text-sm text-muted">{s.label}</dt>
            <dd className="mt-0.5 text-[22px] font-semibold leading-tight">{s.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-muted">Warm-up sets are left out of sets and volume.</p>

      <h3 className="mt-6 font-serif text-lg font-semibold">
        {summary.records.length ? 'New records' : 'Records'}
      </h3>
      {summary.records.length === 0 ? (
        <p className="mt-1 text-muted">No new records this time.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {summary.records.map((r) => (
            <li key={r.exercise_id} className="flex items-start gap-3 py-3">
              <Trophy size={18} className="mt-0.5 flex-none text-ink" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block font-medium">{r.exercise_name}</span>
                <span className="block text-sm text-muted">{recordLabel(r)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

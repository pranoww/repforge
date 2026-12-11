'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { saveMeasurement } from '@/lib/data';
import { fmtKg, kgDelta } from '@/lib/format';
import { BODY_WEIGHT_KG, validNumber } from '@/lib/validate';
import Spinner from '@/components/ui/Spinner';

// saveMeasurement replaces the whole day, so carry over anything already logged today.
const KEEP = ['body_fat_pct', 'waist_cm', 'chest_cm', 'arm_cm', 'thigh_cm', 'hip_cm', 'neck_cm', 'notes'];

function trendText(currentKg, kg30dAgo) {
  if (currentKg == null) return 'No weigh-ins yet.';
  if (kg30dAgo == null) return `Now ${fmtKg(currentKg)} kg.`;
  const diff = kgDelta(currentKg, kg30dAgo);
  if (diff === 0) return `Now ${fmtKg(currentKg)} kg, no change in 30 days.`;
  return `Now ${fmtKg(currentKg)} kg, ${diff < 0 ? 'down' : 'up'} ${fmtKg(Math.abs(diff))} kg in 30 days.`;
}

export default function QuickWeight({ today, todayEntry, currentKg, kg30dAgo }) {
  const router = useRouter();
  const [value, setValue] = useState(todayEntry?.weight_kg != null ? String(todayEntry.weight_kg) : '');
  const [state, setState] = useState('idle'); // idle | saving | saved
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    const kg = validNumber(value, BODY_WEIGHT_KG.min, BODY_WEIGHT_KG.max);
    if (kg == null) {
      setError(`Enter a weight between ${BODY_WEIGHT_KG.min} and ${BODY_WEIGHT_KG.max} kg.`);
      return;
    }
    setError('');
    setState('saving');

    const carried = {};
    for (const key of KEEP) {
      if (todayEntry?.[key] != null && todayEntry[key] !== '') carried[key] = todayEntry[key];
    }
    const res = await saveMeasurement({ ...carried, measured_on: today, weight_kg: kg });

    if (res.error) {
      setState('idle');
      setError(res.error);
      return;
    }
    setState('saved');
    router.refresh();
  }

  return (
    <section aria-labelledby="weight-heading" className="panel p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="weight-heading" className="font-serif text-xl font-semibold">
          Body weight
        </h2>
        <Link href="/profile/body" className="link text-sm">
          All weigh-ins
        </Link>
      </div>
      <p className="mt-1 text-sm text-muted">{trendText(currentKg, kg30dAgo)}</p>

      <form onSubmit={onSubmit} noValidate className="mt-4">
        <label htmlFor="weight-today" className="label">
          {todayEntry ? "Today's weight (updating today's entry)" : "Today's weight"}
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              id="weight-today"
              name="weight"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              enterKeyHint="done"
              className="input pr-10 text-[17px] font-medium"
              value={value}
              onChange={(e) => {
                setValue(e.target.value.replace(/[^\d.,]/g, ''));
                if (state === 'saved') setState('idle');
              }}
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? 'weight-error' : undefined}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted" aria-hidden="true">
              kg
            </span>
          </div>
          <button type="submit" className="btn btn-secondary min-w-24" disabled={state === 'saving'}>
            {state === 'saving' && <Spinner />}
            {state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : 'Save'}
          </button>
        </div>
        {error && (
          <p id="weight-error" role="alert" className="field-error">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}

'use client';

import { useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronLeft } from 'lucide-react';
import { deleteMeasurement, saveMeasurement } from '@/lib/data';
import { fmtKg, fmtNum, formatDay, kgDelta, shiftISO } from '@/lib/format';
import { BODY_WEIGHT_KG, validNumber } from '@/lib/validate';
import ErrorPanel from '@/components/ui/ErrorPanel';
import ConfirmSheet from '@/components/ui/ConfirmSheet';
import Menu from '@/components/ui/Menu';
import Spinner from '@/components/ui/Spinner';

const FIELDS = [
  { key: 'weight_kg', label: 'Weight', unit: 'kg', ...BODY_WEIGHT_KG },
  { key: 'waist_cm', label: 'Waist', unit: 'cm', min: 30, max: 250, more: true },
  { key: 'chest_cm', label: 'Chest', unit: 'cm', min: 30, max: 250, more: true },
  { key: 'arm_cm', label: 'Arm', unit: 'cm', min: 10, max: 100, more: true },
  { key: 'thigh_cm', label: 'Thigh', unit: 'cm', min: 20, max: 150, more: true },
  { key: 'hip_cm', label: 'Hip', unit: 'cm', min: 30, max: 250, more: true },
  { key: 'neck_cm', label: 'Neck', unit: 'cm', min: 20, max: 80, more: true },
];

function formFrom(entry) {
  const f = { notes: entry?.notes ?? '' };
  for (const { key } of FIELDS) f[key] = entry?.[key] != null ? String(entry[key]) : '';
  return f;
}

function extrasText(m) {
  return FIELDS.filter((f) => f.more && m[f.key] != null)
    .map((f) => `${f.label} ${fmtNum(m[f.key], 1)}${f.unit === '%' ? '%' : ` ${f.unit}`}`)
    .join(', ');
}

export default function BodyView({ today, entries, error }) {
  const router = useRouter();
  const id = useId();
  const formRef = useRef(null);
  const byDate = Object.fromEntries(entries.map((m) => [m.measured_on, m]));

  const [date, setDate] = useState(today);
  const [form, setForm] = useState(() => formFrom(byDate[today]));
  const [showMore, setShowMore] = useState(() => FIELDS.some((f) => f.more && byDate[today]?.[f.key] != null));
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('idle');
  const [toDelete, setToDelete] = useState(null);

  // Saving replaces the whole day, so the form always shows what is stored for the chosen date.
  const [shownFor, setShownFor] = useState(null);
  if (shownFor?.date !== date || shownFor?.entries !== entries) {
    setShownFor({ date, entries });
    const entry = byDate[date];
    setForm(formFrom(entry));
    if (FIELDS.some((f) => f.more && entry?.[f.key] != null)) setShowMore(true);
    setErrors({});
    setState('idle');
  }

  async function submit(e) {
    e.preventDefault();
    const next = {};
    const errs = {};
    for (const f of FIELDS) {
      const raw = form[f.key].trim();
      if (!raw) continue;
      const n = validNumber(raw, f.min, f.max);
      if (n == null) errs[f.key] = `Enter ${f.min} to ${f.max} ${f.unit}.`;
      else next[f.key] = n;
    }
    if (!date) errs.date = 'Choose a date.';
    else if (date > today) errs.date = "The date can't be in the future.";
    if (!Object.keys(errs).length && !Object.keys(next).length && !form.notes.trim())
      errs.weight_kg = 'Enter at least one measurement.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setState('saving');
    // Body fat is no longer shown, but keep any value already stored for this day (saving replaces the day).
    const keepFat = byDate[date]?.body_fat_pct;
    const res = await saveMeasurement({
      measured_on: date,
      notes: form.notes.trim() || undefined,
      ...(keepFat != null ? { body_fat_pct: keepFat } : {}),
      ...next,
    });
    if (res.error) {
      setErrors({ form: res.error });
      setState('idle');
      return;
    }
    setState('saved');
    router.refresh();
  }

  function edit(m) {
    setDate(m.measured_on);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function confirmDelete() {
    const res = await deleteMeasurement(toDelete.id);
    if (res.error) return res.error;
    setToDelete(null);
    router.refresh();
    return null;
  }

  const weights = entries.filter((m) => m.weight_kg != null);
  const latest = weights.at(-1);
  const monthAgo = [...weights].reverse().find((m) => m.measured_on <= shiftISO(today, -30));
  const change = latest && monthAgo ? kgDelta(latest.weight_kg, monthAgo.weight_kg) : null;
  const updating = Boolean(byDate[date]);
  const fieldInput = (f) => (
    <div key={f.key}>
      <label htmlFor={`${id}-${f.key}`} className="label">
        {f.label}
      </label>
      <div className="relative">
        <input
          id={`${id}-${f.key}`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className="input pr-11 text-[17px]"
          value={form[f.key]}
          onChange={(e) => {
            setForm({ ...form, [f.key]: e.target.value.replace(/[^\d.,]/g, '') });
            setState('idle');
          }}
          aria-invalid={errors[f.key] ? 'true' : undefined}
          aria-describedby={errors[f.key] ? `${id}-${f.key}-err` : undefined}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted" aria-hidden="true">
          {f.unit}
        </span>
      </div>
      {errors[f.key] && (
        <p id={`${id}-${f.key}-err`} role="alert" className="field-error">
          {errors[f.key]}
        </p>
      )}
    </div>
  );

  return (
    <div className="page">
      <Link href="/profile" className="btn btn-quiet btn-sm -ml-3 mb-2">
        <ChevronLeft size={18} aria-hidden="true" />
        Profile
      </Link>
      <h1 className="font-serif text-[28px] font-semibold leading-tight lg:text-[34px]">Weight and measurements</h1>

      {error ? (
        <div className="mt-6">
          <ErrorPanel title="Measurements didn't load" message={error} />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-8">
          <form ref={formRef} onSubmit={submit} noValidate className="panel scroll-mt-6 p-5">
            <h2 className="font-serif text-xl font-semibold">{updating ? `Update ${formatDay(date, today)}` : 'Log a day'}</h2>
            <p className="mt-0.5 text-sm text-muted">
              {updating ? 'Saving replaces this day’s entry.' : 'One entry per day. Fill in what you measured.'}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={`${id}-date`} className="label">
                  Date
                </label>
                <input
                  id={`${id}-date`}
                  type="date"
                  max={today}
                  className="input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  aria-invalid={errors.date ? 'true' : undefined}
                />
                {errors.date && (
                  <p role="alert" className="field-error">
                    {errors.date}
                  </p>
                )}
              </div>
              {fieldInput(FIELDS[0])}
            </div>

            <button
              type="button"
              className="btn btn-quiet btn-sm -ml-3 mt-3"
              aria-expanded={showMore}
              aria-controls={`${id}-more`}
              onClick={() => setShowMore((v) => !v)}
            >
              <ChevronDown
                size={18}
                aria-hidden="true"
                className={`transition-transform ${showMore ? 'rotate-180' : ''}`}
              />
              More measurements
            </button>

            {showMore && (
              <div id={`${id}-more`} className="mt-2">
                <div className="grid grid-cols-2 gap-3">{FIELDS.filter((f) => f.more).map(fieldInput)}</div>
                <label htmlFor={`${id}-notes`} className="label mt-3">
                  Notes
                </label>
                <textarea
                  id={`${id}-notes`}
                  className="input"
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            )}

            {errors.form && (
              <p role="alert" className="field-error">
                {errors.form}
              </p>
            )}
            <button type="submit" className="btn btn-primary btn-lg mt-5 w-full" disabled={state === 'saving'}>
              {state === 'saving' && <Spinner />}
              {state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : updating ? 'Save changes' : 'Save'}
            </button>
          </form>

          <div className="flex min-w-0 flex-col gap-6">
            <dl className="panel grid grid-cols-3">
              {[
                { label: 'Current', value: latest ? fmtKg(latest.weight_kg) : '-', unit: latest ? 'kg' : '' },
                {
                  label: '7-day average',
                  value: latest?.weight_avg_7d != null ? fmtKg(latest.weight_avg_7d) : '-',
                  unit: latest?.weight_avg_7d != null ? 'kg' : '',
                },
                {
                  label: '30 days',
                  value: change == null ? '-' : `${change > 0 ? '+' : change < 0 ? '−' : ''}${fmtKg(Math.abs(change))}`,
                  unit: change == null ? '' : 'kg',
                },
              ].map((s, i) => (
                <div key={s.label} className={`px-4 py-4 sm:px-5 ${i ? 'border-l border-line' : ''}`}>
                  <dt className="text-sm text-muted">{s.label}</dt>
                  <dd className="mt-1 text-[22px] font-semibold leading-none">
                    {s.value}
                    {s.unit && <span className="ml-1 text-sm font-normal text-muted">{s.unit}</span>}
                  </dd>
                </div>
              ))}
            </dl>

            <section aria-labelledby="hist-h">
              <div className="flex items-baseline justify-between">
                <h2 id="hist-h" className="font-serif text-xl font-semibold">
                  History
                </h2>
                <Link href="/progress" className="link text-sm">
                  See charts
                </Link>
              </div>
              {entries.length === 0 ? (
                <p className="mt-2 text-muted">No entries in the last year. Log your first one with the form.</p>
              ) : (
                <ul className="panel mt-3 divide-y divide-line">
                  {[...entries].reverse().map((m) => (
                    <li key={m.id ?? m.measured_on} className="flex min-h-16 items-center gap-3 py-2 pr-2 pl-4">
                      <span className="w-24 flex-none text-sm text-muted">{formatDay(m.measured_on, today)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">
                          {m.weight_kg != null ? `${fmtKg(m.weight_kg)} kg` : 'No weight'}
                        </span>
                        {(extrasText(m) || m.notes) && (
                          <span className="block truncate text-sm text-muted">
                            {[extrasText(m), m.notes].filter(Boolean).join('. ')}
                          </span>
                        )}
                      </span>
                      <Menu
                        label={`Options for ${formatDay(m.measured_on, today)}`}
                        items={[
                          { label: 'Edit', onSelect: () => edit(m) },
                          { label: 'Delete', danger: true, onSelect: () => setToDelete(m) },
                        ]}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      <ConfirmSheet
        open={Boolean(toDelete)}
        title="Delete this entry?"
        message={toDelete ? `All measurements for ${formatDay(toDelete.measured_on, today)} will be removed.` : ''}
        confirmLabel="Delete entry"
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}

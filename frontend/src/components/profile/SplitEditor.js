'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Plus, Trash2 } from 'lucide-react';
import { saveSplit } from '@/lib/data';
import { PRESETS, buildSplit } from '@/lib/splits';
import Spinner from '@/components/ui/Spinner';
import ChoiceCards from './ChoiceCards';

let seq = 0;
const newId = () => `day-new-${Date.now()}-${(seq += 1)}`;

/** Choose a preset, then adjust day names and body parts. Each day keeps its saved exercises. */
export default function SplitEditor({ split, bodyParts }) {
  const router = useRouter();
  const id = useId();
  const [preset, setPreset] = useState(split?.preset ?? '');
  const [days, setDays] = useState(split?.days ?? []);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  function choosePreset(key) {
    setPreset(key);
    setDays(buildSplit(key, bodyParts, { days }).days);
    setErrors({});
  }

  const update = (i, patch) => {
    setPreset('custom');
    setDays((list) => list.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  };

  function togglePart(i, partId) {
    const d = days[i];
    const has = d.body_part_ids.map(String).includes(String(partId));
    update(i, {
      body_part_ids: has ? d.body_part_ids.filter((x) => String(x) !== String(partId)) : [...d.body_part_ids, partId],
    });
  }

  async function save() {
    const errs = {};
    if (!days.length) errs.form = 'Add at least one day.';
    days.forEach((d, i) => {
      if (!d.name.trim()) errs[`name-${i}`] = 'Name this day.';
      if (!d.body_part_ids.length) errs[`parts-${i}`] = 'Pick at least one body part.';
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const res = await saveSplit({ preset: preset || 'custom', days: days.map((d) => ({ ...d, name: d.name.trim() })) });
    if (res.error) {
      setErrors({ form: res.error });
      setBusy(false);
      return;
    }
    router.push('/profile');
    router.refresh();
  }

  return (
    <div className="page">
      <Link href="/profile" className="btn btn-quiet btn-sm -ml-3 mb-2">
        <ChevronLeft size={18} aria-hidden="true" />
        Profile
      </Link>
      <h1 className="font-serif text-[28px] font-semibold leading-tight lg:text-[34px]">Workout split</h1>
      <p className="mt-1 max-w-2xl text-muted">
        Your split decides the days Home offers you. Exercises you save to a day stay with it when you rename it.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <ChoiceCards
          name="preset"
          legend="Start from"
          idPrefix={`${id}-preset`}
          columns={1}
          value={preset}
          onChange={choosePreset}
          options={PRESETS.map((p) => ({ value: p.key, label: p.name, hint: p.hint }))}
        />

        <section aria-labelledby={`${id}-days`}>
          <h2 id={`${id}-days`} className="label">
            Days, in the order you train them
          </h2>
          <ol className="flex flex-col gap-3">
            {days.map((d, i) => (
              <li key={d.id} className="panel p-4">
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`${id}-name-${i}`} className="label">
                      Day {i + 1} name
                    </label>
                    <input
                      id={`${id}-name-${i}`}
                      className="input"
                      maxLength={30}
                      value={d.name}
                      onChange={(e) => update(i, { name: e.target.value })}
                      aria-invalid={errors[`name-${i}`] ? 'true' : undefined}
                    />
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Remove ${d.name || `day ${i + 1}`}`}
                    onClick={() => {
                      setPreset('custom');
                      setDays(days.filter((_, j) => j !== i));
                    }}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </div>
                {errors[`name-${i}`] && <p role="alert" className="field-error">{errors[`name-${i}`]}</p>}
                <p className="mt-3 mb-2 text-sm text-muted" id={`${id}-parts-${i}`}>
                  Body parts{d.exercise_ids?.length ? `, ${d.exercise_ids.length} exercises saved` : ''}
                </p>
                <div className="flex flex-wrap gap-2" role="group" aria-labelledby={`${id}-parts-${i}`}>
                  {bodyParts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="chip"
                      aria-pressed={d.body_part_ids.map(String).includes(String(p.id))}
                      onClick={() => togglePart(i, p.id)}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
                {errors[`parts-${i}`] && <p role="alert" className="field-error">{errors[`parts-${i}`]}</p>}
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="btn btn-secondary mt-3 w-full"
            onClick={() => {
              setPreset('custom');
              setDays([...days, { id: newId(), name: `Day ${days.length + 1}`, body_part_ids: [], exercise_ids: [] }]);
            }}
          >
            <Plus size={18} aria-hidden="true" />
            Add a day
          </button>

          {errors.form && <p role="alert" className="field-error">{errors.form}</p>}
          <button type="button" className="btn btn-primary btn-lg mt-6 w-full" onClick={save} disabled={busy}>
            {busy && <Spinner />}
            {busy ? 'Saving…' : 'Save split'}
          </button>
        </section>
      </div>
    </div>
  );
}

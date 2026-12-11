'use client';

import { useId, useState } from 'react';
import { Check } from 'lucide-react';
import Sheet from '@/components/ui/Sheet';
import Spinner from '@/components/ui/Spinner';
import { useOnOpen } from '@/components/ui/useOnOpen';

/** Tick the exercises that belong to a split day. Shows that day's body parts first. */
export default function DayPickerSheet({ open, day, exercises, onSave, onClose }) {
  const id = useId();
  const [selected, setSelected] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useOnOpen(open && !!day, () => {
    setSelected((day.exercise_ids ?? []).map(String));
    setShowAll(false);
    setQuery('');
    setBusy(false);
    setError('');
  });

  if (!day) return null;
  const dayParts = new Set(day.body_part_ids.map(String));
  const q = query.trim().toLowerCase();
  const list = exercises
    .filter((e) => showAll || dayParts.has(String(e.main_category_id)) || selected.includes(String(e.id)))
    .filter((e) => !q || e.name.toLowerCase().includes(q))
    .sort((a, b) => (a.main_category_name ?? '').localeCompare(b.main_category_name ?? '') || a.name.localeCompare(b.name));

  function toggle(exId) {
    const key = String(exId);
    setSelected((s) => (s.includes(key) ? s.filter((x) => x !== key) : [...s, key]));
  }

  async function save() {
    setBusy(true);
    setError('');
    // Keep the existing order, then append newly ticked ones in the order they were ticked.
    const prev = (day.exercise_ids ?? []).map(String);
    const ordered = [...prev.filter((x) => selected.includes(x)), ...selected.filter((x) => !prev.includes(x))];
    const ids = ordered.map((x) => exercises.find((e) => String(e.id) === x)?.id ?? x);
    const err = await onSave(ids);
    if (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={busy ? undefined : onClose}
      title={`Exercises for ${day.label.toLowerCase()}`}
      description="These are ready every time you start this day."
      footer={
        <div>
          {error && (
            <p role="alert" className="field-error mb-2">
              {error}
            </p>
          )}
          <button type="button" className="btn btn-primary btn-lg w-full" onClick={save} disabled={busy}>
            {busy && <Spinner />}
            {busy ? 'Saving…' : `Save ${selected.length} ${selected.length === 1 ? 'exercise' : 'exercises'}`}
          </button>
        </div>
      }
    >
      <label htmlFor={`${id}-q`} className="label">
        Search exercises
      </label>
      <input id={`${id}-q`} type="search" className="input" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="mt-3 flex gap-2" role="group" aria-label="Which exercises to show">
        <button type="button" className="chip" aria-pressed={!showAll} onClick={() => setShowAll(false)}>
          This day&apos;s body parts
        </button>
        <button type="button" className="chip" aria-pressed={showAll} onClick={() => setShowAll(true)}>
          All exercises
        </button>
      </div>

      {list.length === 0 ? (
        <p className="mt-5 text-muted">No exercises here yet. Create one with New exercise on the Exercises page.</p>
      ) : (
        <ul className="mt-3" aria-label="Exercises">
          {list.map((e) => {
            const on = selected.includes(String(e.id));
            const order = on ? selected.indexOf(String(e.id)) + 1 : null;
            return (
              <li key={e.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(e.id)}
                  className="row-btn -mx-5 w-[calc(100%+2.5rem)] min-h-14"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{e.name}</span>
                    <span className="block text-sm text-muted">{e.main_category_name}</span>
                  </span>
                  <span
                    className={`grid h-7 w-7 flex-none place-items-center rounded-[8px] border text-xs font-semibold ${
                      on ? 'border-ink bg-ink text-bg' : 'border-line-strong'
                    }`}
                    aria-hidden="true"
                  >
                    {on ? <Check size={16} strokeWidth={3} /> : null}
                  </span>
                  <span className="sr-only">{order ? `, number ${order}` : ''}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}

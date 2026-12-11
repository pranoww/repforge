'use client';

import { useId, useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { formatDay } from '@/lib/format';
import Sheet from '@/components/ui/Sheet';
import Spinner from '@/components/ui/Spinner';
import { useOnOpen } from '@/components/ui/useOnOpen';

/**
 * Pick exercises for the workout. Stays open so several can be added in a row.
 * `initialPart` is a body part id, or 'all'.
 */
export default function AddExerciseSheet({
  open,
  initialPart,
  today,
  library,
  bodyParts,
  inWorkout,
  day = null,
  onAdd,
  onCreate,
  onClose,
}) {
  const searchId = useId();
  const [part, setPart] = useState('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [addedCount, setAddedCount] = useState(0);
  const [creating, setCreating] = useState(false);
  const [newPart, setNewPart] = useState('');
  const [createError, setCreateError] = useState('');
  const [saveToDay, setSaveToDay] = useState(true);

  useOnOpen(open, () => {
    const start = initialPart === 'day' && day ? 'day' : initialPart && initialPart !== 'all' ? String(initialPart) : 'all';
    setPart(start);
    setQuery('');
    setError('');
    setAddedCount(0);
    setCreating(false);
    setCreateError('');
    setNewPart(start === 'all' || start === 'day' ? String(day?.body_part_ids?.[0] ?? '') : start);
  });

  const q = query.trim().toLowerCase();
  const partName = part === 'day' ? null : bodyParts.find((p) => String(p.id) === part)?.name;
  const dayParts = new Set((day?.body_part_ids ?? []).map(String));
  const inPart = (e) =>
    part === 'all' || (part === 'day' ? dayParts.has(String(e.main_category_id)) : String(e.main_category_id) === part);

  const matches = useMemo(
    () =>
      library.filter(
        (e) => inPart(e) && (!q || e.name.toLowerCase().includes(q)),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [library, part, q, day],
  );

  // listExercises is ordered most recently used first, so the top 6 are the "recent" shortcut.
  const recent = part === 'all' && !q ? library.filter((e) => e.last_performed_on).slice(0, 6) : [];
  const recentIds = new Set(recent.map((e) => e.id));

  const groups = useMemo(() => {
    const byPart = new Map();
    for (const e of matches) {
      if (recentIds.has(e.id)) continue;
      const key = e.main_category_name ?? 'Other';
      if (!byPart.has(key)) byPart.set(key, []);
      byPart.get(key).push(e);
    }
    return [...byPart.entries()]
      .map(([name, list]) => [name, [...list].sort((a, b) => a.name.localeCompare(b.name))])
      .sort((a, b) => a[0].localeCompare(b[0]));
    // recentIds derives from library/part/q, already covered
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matches]);

  const exactMatch = library.some((e) => e.name.trim().toLowerCase() === q);

  async function add(exercise) {
    setBusyId(exercise.id);
    setError('');
    const err = await onAdd(exercise, Boolean(day) && saveToDay);
    setBusyId(null);
    if (err) setError(err);
    else setAddedCount((n) => n + 1);
  }

  async function create(e) {
    e.preventDefault();
    if (!newPart) {
      setCreateError('Choose a body part.');
      return;
    }
    setBusyId('new');
    setCreateError('');
    const err = await onCreate({ name: query.trim(), partId: newPart }, Boolean(day) && saveToDay);
    setBusyId(null);
    if (err) {
      setCreateError(err);
      return;
    }
    setAddedCount((n) => n + 1);
    setCreating(false);
    setQuery('');
  }

  function renderRow(e) {
    const added = inWorkout.has(e.id);
    const busy = busyId === e.id;
    return (
      <li key={e.id}>
        <button
          type="button"
          className="row-btn -mx-5 w-[calc(100%+2.5rem)] min-h-14"
          onClick={() => add(e)}
          disabled={added || busyId !== null}
          aria-label={added ? `${e.name}, added` : `Add ${e.name}`}
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{e.name}</span>
            <span className="block truncate text-sm text-muted">
              {part === 'all' || part === 'day' || q ? `${e.main_category_name ?? ''}, ` : ''}
              {e.last_performed_on ? `last done ${formatDay(e.last_performed_on, today)}` : 'not done yet'}
            </span>
          </span>
          {busy ? (
            <Spinner />
          ) : added ? (
            <span className="flex items-center gap-1 text-sm font-medium text-ink">
              <Check size={18} aria-hidden="true" /> Added
            </span>
          ) : (
            <Plus size={20} className="text-muted" aria-hidden="true" />
          )}
        </button>
      </li>
    );
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={part === 'day' && day ? `Add ${day.label.toLowerCase()} exercises` : partName ? `Add ${partName.toLowerCase()} exercises` : 'Add exercises'}
      description="Tap to add. Add as many as you like."
      footer={
        <button type="button" className="btn btn-primary btn-lg w-full" onClick={onClose}>
          {addedCount > 0 ? `Done, ${addedCount} added` : 'Done'}
        </button>
      }
    >
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Filter by body part">
        {day && (
          <button type="button" className="chip" aria-pressed={part === 'day'} onClick={() => setPart('day')}>
            {day.label}
          </button>
        )}
        <button type="button" className="chip" aria-pressed={part === 'all'} onClick={() => setPart('all')}>
          All
        </button>
        {bodyParts.map((p) => (
          <button
            key={p.id}
            type="button"
            className="chip"
            aria-pressed={part === String(p.id)}
            onClick={() => {
              setPart(String(p.id));
              setNewPart(String(p.id));
            }}
          >
            {p.name}
          </button>
        ))}
      </div>

      <label htmlFor={searchId} className="label mt-4">
        Search exercises
      </label>
      <input
        id={searchId}
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        className="input"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setCreating(false);
        }}
      />

      {day && (
        <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={saveToDay}
            onChange={(e) => setSaveToDay(e.target.checked)}
            className="h-5 w-5 flex-none accent-[var(--color-ink)]"
          />
          Save added exercises to {day.label.toLowerCase()} for next time
        </label>
      )}

      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}

      {q && !exactMatch && (
        <div className="mt-3 rounded-[10px] border border-line p-3">
          {!creating ? (
            <button type="button" className="btn btn-secondary w-full justify-start" onClick={() => setCreating(true)}>
              <Plus size={18} aria-hidden="true" />
              <span className="truncate">Create &ldquo;{query.trim()}&rdquo;</span>
            </button>
          ) : (
            <form onSubmit={create} noValidate>
              <p className="font-medium">New exercise: {query.trim()}</p>
              <label htmlFor={`${searchId}-part`} className="label mt-3">
                Body part
              </label>
              <select
                id={`${searchId}-part`}
                className="input"
                value={newPart}
                onChange={(e) => setNewPart(e.target.value)}
                aria-invalid={createError ? 'true' : undefined}
              >
                <option value="">Choose a body part</option>
                {bodyParts.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </select>
              {createError && (
                <p role="alert" className="field-error">
                  {createError}
                </p>
              )}
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn btn-quiet flex-1" onClick={() => setCreating(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-secondary flex-1" disabled={busyId !== null}>
                  {busyId === 'new' && <Spinner />}
                  Create and add
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {recent.length > 0 && (
        <section aria-label="Recent" className="mt-5">
          <h3 className="text-sm text-muted">Recent</h3>
          <ul className="mt-1">{recent.map(renderRow)}</ul>
        </section>
      )}

      {groups.map(([groupName, list]) => (
        <section key={groupName} aria-label={groupName} className="mt-5">
          {(part === 'all' || part === 'day' || q) && <h3 className="text-sm text-muted">{groupName}</h3>}
          <ul className="mt-1">{list.map(renderRow)}</ul>
        </section>
      ))}

      {matches.length === 0 && (
        <p className="mt-6 text-muted">
          {q
            ? 'No exercise with that name yet. Create it above.'
            : `No ${partName ? partName.toLowerCase() : ''} exercises yet. Type a name above to create one.`}
        </p>
      )}
    </Sheet>
  );
}

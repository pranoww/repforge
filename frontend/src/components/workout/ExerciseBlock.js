'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { saveSets } from '@/lib/data';
import { formatDay } from '@/lib/format';
import Menu from '@/components/ui/Menu';
import Spinner from '@/components/ui/Spinner';
import {
  REPS_STEP,
  SET_TYPES,
  SET_TYPE_NAME,
  SET_TYPE_SHORT,
  WEIGHT_STEP,
  cleanNumber,
  draftKey,
  firstOpenIndex,
  initialRows,
  numText,
  toPayload,
} from './sets';

const GRID = 'grid grid-cols-[44px_minmax(0,1fr)_68px_56px_48px] items-center gap-1.5 sm:grid-cols-[48px_minmax(0,1fr)_88px_76px_52px] sm:gap-2';

export default function ExerciseBlock({
  item,
  today,
  onSetDone,
  onDoneChange,
  onStatus,
  onRequestRemove,
}) {
  const weId = item.workout_exercise_id;
  const prev = item.previous?.sets ?? [];

  const [rows, setRows] = useState(() => initialRows(item));
  const [active, setActive] = useState(() => firstOpenIndex(initialRows(item)));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | saving | saved | error
  const [undo, setUndo] = useState(null);

  const keySeq = useRef(0);
  const queue = useRef({ running: false, next: null });
  const debounce = useRef(null);
  const pendingRows = useRef(null);
  const undoTimer = useRef(null);
  const draftLoaded = useRef(false);

  const newKey = () => `k${(keySeq.current += 1)}`;

  // ---- Autosave: one request at a time, latest state wins ----
  const run = useCallback(
    async (payload) => {
      const q = queue.current;
      q.running = true;
      setStatus('saving');
      let res = await saveSets(weId, payload);
      while (q.next) {
        const next = q.next;
        q.next = null;
        res = await saveSets(weId, next);
      }
      q.running = false;
      setStatus(res.error ? 'error' : 'saved');
    },
    [weId],
  );

  const persist = useCallback(
    (nextRows) => {
      clearTimeout(debounce.current);
      pendingRows.current = null;
      const payload = toPayload(nextRows);
      if (queue.current.running) {
        queue.current.next = payload;
        setStatus('saving');
        return;
      }
      run(payload);
    },
    [run],
  );

  const persistSoon = useCallback(
    (nextRows) => {
      clearTimeout(debounce.current);
      pendingRows.current = nextRows;
      setStatus('saving');
      debounce.current = setTimeout(() => persist(nextRows), 700);
    },
    [persist],
  );

  // Flush an edit that is still waiting on the debounce when the block unmounts.
  useEffect(
    () => () => {
      clearTimeout(debounce.current);
      clearTimeout(undoTimer.current);
      if (pendingRows.current) saveSets(weId, toPayload(pendingRows.current));
    },
    [weId],
  );

  useEffect(() => {
    onStatus(weId, status);
  }, [weId, status, onStatus]);

  useEffect(() => {
    onDoneChange(weId, toPayload(rows));
  }, [weId, rows, onDoneChange]);

  // ---- Never lose typed values: unticked rows live in localStorage until finish ----
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey(weId));
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (!Array.isArray(draft) || draft.length === 0) return;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage exists only after hydration
      setRows((current) => [
        ...current.filter((r) => r.done),
        ...draft.map((d, j) => ({
          key: `r${j}`,
          set_type: SET_TYPES.includes(d.set_type) ? d.set_type : 'working',
          weight: String(d.weight ?? ''),
          reps: String(d.reps ?? ''),
          done: false,
        })),
      ]);
    } catch {
      // ignore broken drafts
    }
  }, [weId]);

  useEffect(() => {
    if (!draftLoaded.current) {
      draftLoaded.current = true;
      return;
    }
    try {
      const open = rows.filter((r) => !r.done).map(({ set_type, weight, reps }) => ({ set_type, weight, reps }));
      if (open.length) localStorage.setItem(draftKey(weId), JSON.stringify(open));
      else localStorage.removeItem(draftKey(weId));
    } catch {
      // storage unavailable
    }
  }, [weId, rows]);

  // ---- Row actions ----
  function commit(next, save) {
    setRows(next);
    if (save === 'now') persist(next);
    else if (save === 'soon') persistSoon(next);
  }

  function clearError(key) {
    setErrors((e) => {
      if (!e[key]) return e;
      const copy = { ...e };
      delete copy[key];
      return copy;
    });
  }

  function editField(i, field, raw) {
    const row = rows[i];
    const value = cleanNumber(raw, field === 'weight');
    clearError(row.key);
    commit(
      rows.map((r, j) => (j === i ? { ...r, [field]: value } : r)),
      row.done ? 'soon' : null,
    );
  }

  function toggleDone(i) {
    const row = rows[i];
    if (row.done) {
      commit(rows.map((r, j) => (j === i ? { ...r, done: false } : r)), 'now');
      setActive(i);
      return;
    }
    // Empty fields fall back to last time's numbers (the placeholders).
    const p = prev[i];
    const weight = row.weight !== '' ? row.weight : p ? numText(p.weight_kg) : '';
    const reps = row.reps !== '' ? row.reps : p ? String(p.reps) : '';
    if (weight === '' || !Number.isFinite(Number(weight))) {
      setErrors((e) => ({ ...e, [row.key]: 'Add the weight in kg (0 for bodyweight).' }));
      setActive(i);
      return;
    }
    if (reps === '' || !(Number(reps) > 0)) {
      setErrors((e) => ({ ...e, [row.key]: 'Add the number of reps.' }));
      setActive(i);
      return;
    }
    clearError(row.key);
    const next = rows.map((r, j) => (j === i ? { ...r, weight, reps, done: true } : r));
    commit(next, 'now');
    const after = next.findIndex((r, j) => j > i && !r.done);
    setActive(after === -1 ? i : after);
    onSetDone();
  }

  function cycleType(i) {
    const row = rows[i];
    const nextType = SET_TYPES[(SET_TYPES.indexOf(row.set_type) + 1) % SET_TYPES.length];
    commit(
      rows.map((r, j) => (j === i ? { ...r, set_type: nextType } : r)),
      row.done ? 'now' : null,
    );
    setActive(i);
  }

  function addSet() {
    const last = rows.at(-1);
    const next = [...rows, { key: newKey(), set_type: last?.set_type === 'warmup' ? 'working' : last?.set_type ?? 'working', weight: '', reps: '', done: false }];
    commit(next, null);
    setActive(next.length - 1);
  }

  function removeSet(i) {
    if (rows[i]?.done) return;
    const next = rows.filter((_, j) => j !== i);
    if (next.length === 0) return;
    commit(next, null);
    setActive(Math.min(i, next.length - 1));
  }

  function step(field, delta) {
    const i = active;
    const row = rows[i];
    if (!row) return;
    const p = prev[i];
    const fallback = field === 'weight' ? p?.weight_kg ?? 0 : p?.reps ?? 0;
    const base = row[field] !== '' ? Number(row[field]) : Number(fallback);
    const value = field === 'reps' ? Math.max(0, Math.round(base + delta)) : Math.max(0, Math.round((base + delta) * 100) / 100);
    clearError(row.key);
    commit(
      rows.map((r, j) => (j === i ? { ...r, [field]: numText(value) } : r)),
      row.done ? 'soon' : null,
    );
  }

  function sameAsLast() {
    const snapshot = rows;
    const next = [...rows];
    prev.forEach((p, i) => {
      if (next[i]?.done) return;
      next[i] = {
        key: next[i]?.key ?? newKey(),
        set_type: p.set_type ?? 'working',
        weight: numText(p.weight_kg),
        reps: String(p.reps),
        done: true,
      };
    });
    setErrors({});
    commit(next, 'now');
    setActive(firstOpenIndex(next));
    setUndo(snapshot);
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 5000);
  }

  function undoFill() {
    clearTimeout(undoTimer.current);
    commit(undo, 'now');
    setActive(firstOpenIndex(undo));
    setUndo(null);
  }

  // ---- Render ----
  const labels = [];
  let counter = 0;
  for (const r of rows) {
    if (r.set_type !== 'warmup') counter += 1;
    labels.push(r.set_type === 'warmup' ? null : counter);
  }
  const shortLabel = (i) => SET_TYPE_SHORT[rows[i].set_type] ?? labels[i];
  const canFillFromLast = prev.length > 0 && prev.some((_, i) => !rows[i]?.done);
  const activeRow = rows[active];
  const doneCount = rows.filter((r) => r.done).length;

  return (
    <section aria-labelledby={`ex-${weId}`} className="panel px-3 pt-3 pb-3 sm:px-4 sm:pt-4">
      <div className="flex items-start gap-2 pl-1">
        <div className="min-w-0 flex-1 pt-1">
          <h2 id={`ex-${weId}`} className="font-serif text-lg font-semibold leading-snug">
            {item.name}
          </h2>
          <p className="text-sm text-muted">
            {item.main_category_name}
            {item.previous ? `, last time ${formatDay(item.previous.performed_on, today)}` : ', first time'}
          </p>
        </div>
        <Menu
          label={`Options for ${item.name}`}
          items={[
            { label: 'View progress', href: `/progress/exercises/${item.exercise_id}` },
            { label: 'Remove from workout', danger: true, onSelect: () => onRequestRemove(item, doneCount > 0) },
          ]}
        />
      </div>

      {canFillFromLast && (
        <button type="button" className="btn btn-secondary btn-sm mt-3 w-full sm:w-auto" onClick={sameAsLast}>
          Same as last time
        </button>
      )}

      {undo && (
        <div role="status" className="mt-2 flex items-center justify-between gap-3 rounded-[10px] bg-raised py-1 pr-1 pl-3 text-sm">
          <span>Filled from last time.</span>
          <button type="button" className="btn btn-quiet btn-sm text-ink" onClick={undoFill}>
            Undo
          </button>
        </div>
      )}


      {/* Column labels */}
      <div className={`${GRID} mt-3 px-1 text-xs text-muted`} aria-hidden="true">
        <span className="text-center">Set</span>
        <span>Last time</span>
        <span className="text-center">kg</span>
        <span className="text-center">Reps</span>
        <span className="text-center">Done</span>
      </div>

      <ol className="mt-1 flex flex-col gap-1">
        {rows.map((row, i) => {
          const p = prev[i];
          const isActive = i === active;
          const typeName = SET_TYPE_NAME[row.set_type] ?? row.set_type;
          const setName = `Set ${i + 1}`;
          const err = errors[row.key];
          return (
            <li
              key={row.key}
              onClick={() => setActive(i)}
              className={`rounded-[10px] px-1 py-1 transition-colors ${
                row.done ? 'bg-ink/[0.07]' : isActive ? 'bg-raised' : ''
              }`}
            >
              <div className={GRID}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    cycleType(i);
                  }}
                  className={`h-11 rounded-[8px] text-[15px] font-semibold hover:bg-line ${
                    row.set_type === 'working' ? 'text-ink' : 'text-muted'
                  }`}
                  aria-label={`${setName}, ${typeName}. Change set type`}
                >
                  {shortLabel(i)}
                </button>

                <span className="truncate text-sm text-muted">
                  {p ? (
                    <>
                      {SET_TYPE_SHORT[p.set_type] ? `${SET_TYPE_SHORT[p.set_type]} ` : ''}
                      {numText(p.weight_kg)} × {p.reps}
                    </>
                  ) : (
                    <span aria-label="No previous set">-</span>
                  )}
                </span>

                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="next"
                  aria-label={`${setName} weight in kg`}
                  placeholder={p ? numText(p.weight_kg) : ''}
                  value={row.weight}
                  onChange={(e) => editField(i, 'weight', e.target.value)}
                  onFocus={() => setActive(i)}
                  aria-invalid={err ? 'true' : undefined}
                  className="h-11 w-full min-w-0 rounded-[8px] border border-line bg-bg text-center text-[17px] font-medium focus:border-ink focus:outline-none"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  enterKeyHint="done"
                  aria-label={`${setName} reps`}
                  placeholder={p ? String(p.reps) : ''}
                  value={row.reps}
                  onChange={(e) => editField(i, 'reps', e.target.value)}
                  onFocus={() => setActive(i)}
                  aria-invalid={err ? 'true' : undefined}
                  className="h-11 w-full min-w-0 rounded-[8px] border border-line bg-bg text-center text-[17px] font-medium focus:border-ink focus:outline-none"
                />

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleDone(i);
                  }}
                  aria-pressed={row.done}
                  aria-label={row.done ? `${setName} done. Mark as not done` : `Mark ${setName} done`}
                  className={`grid h-12 w-12 place-items-center rounded-[10px] border transition-colors ${
                    row.done
                      ? 'border-accent-solid bg-accent-solid text-on-accent'
                      : 'border-line-strong text-muted hover:border-ink hover:text-ink'
                  }`}
                >
                  <Check size={22} strokeWidth={2.5} aria-hidden="true" />
                </button>
              </div>
              {err && (
                <p role="alert" className="field-error mt-1 px-1">
                  {err}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      {/* Steppers for the selected set: always visible, no hidden gesture */}
      {activeRow && (
        <div role="group" aria-label={`Adjust set ${active + 1}`} className="mt-2 flex flex-wrap items-center gap-2">
          <span className="mr-auto hidden pl-1 text-sm text-muted sm:block">Set {shortLabel(active)}</span>
          <div className="flex items-center rounded-[10px] border border-line">
            <button type="button" className="btn btn-quiet btn-sm px-2.5" onClick={() => step('weight', -WEIGHT_STEP)} aria-label={`Set ${active + 1}: 2.5 kg less`}>
              −2.5
            </button>
            <span className="px-0.5 text-xs text-muted" aria-hidden="true">kg</span>
            <button type="button" className="btn btn-quiet btn-sm px-2.5" onClick={() => step('weight', WEIGHT_STEP)} aria-label={`Set ${active + 1}: 2.5 kg more`}>
              +2.5
            </button>
          </div>
          <div className="flex items-center rounded-[10px] border border-line">
            <button type="button" className="btn btn-quiet btn-sm px-3" onClick={() => step('reps', -REPS_STEP)} aria-label={`Set ${active + 1}: 1 rep less`}>
              −1
            </button>
            <span className="px-0.5 text-xs text-muted" aria-hidden="true">reps</span>
            <button type="button" className="btn btn-quiet btn-sm px-3" onClick={() => step('reps', REPS_STEP)} aria-label={`Set ${active + 1}: 1 rep more`}>
              +1
            </button>
          </div>
          {!activeRow.done && rows.length > 1 && (
            <button type="button" className="icon-btn" onClick={() => removeSet(active)} aria-label={`Remove set ${active + 1}`}>
              <Trash2 size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <div className="mt-2 flex items-center justify-between gap-3">
        <button type="button" className="btn btn-quiet btn-sm -ml-1" onClick={addSet}>
          <Plus size={16} aria-hidden="true" />
          Add set
        </button>
        {status === 'saving' && (
          <span className="flex items-center gap-1.5 text-sm text-muted">
            <Spinner size={14} /> Saving…
          </span>
        )}
      </div>

      {status === 'error' && (
        <p role="alert" className="field-error flex flex-wrap items-center gap-x-2">
          These sets aren&apos;t saved yet.
          <button type="button" className="link min-h-11" onClick={() => persist(rows)}>
            Try again
          </button>
        </p>
      )}
    </section>
  );
}

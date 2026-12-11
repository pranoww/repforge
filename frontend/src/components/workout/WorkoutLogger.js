'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Plus, X } from 'lucide-react';
import {
  addExerciseToWorkout,
  createExercise,
  deleteWorkout,
  finishWorkout,
  listRecords,
  removeExerciseFromWorkout,
  saveSplit,
  updateWorkout,
} from '@/lib/data';
import { fmtNum, formatDay, formatDuration, localToday, plural } from '@/lib/format';
import { dayForWorkout, dayLabel } from '@/lib/splits';
import Menu from '@/components/ui/Menu';
import ConfirmSheet from '@/components/ui/ConfirmSheet';
import Spinner from '@/components/ui/Spinner';
import ExerciseBlock from './ExerciseBlock';
import AddExerciseSheet from './AddExerciseSheet';
import FinishSheet from './FinishSheet';
import DetailsSheet from './DetailsSheet';
import RestTimer, { useRestTimer } from './RestTimer';
import { draftKey, workingTotals } from './sets';

const GUIDE_KEY = 'rf-guide-logging';

function Elapsed({ startedAt }) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock is read on the client only, so server and client HTML match
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  if (!startedAt || now === null) return null;
  const minutes = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 60000));
  return <>{formatDuration(minutes)}</>;
}

export default function WorkoutLogger({ workout, exercises, bodyParts, split: splitProp, openAddFor }) {
  const router = useRouter();
  const rest = useRestTimer();

  const [items, setItems] = useState(() => [...(workout.exercises ?? [])].sort((a, b) => a.position - b.position));
  const [library, setLibrary] = useState(exercises);
  const [details, setDetails] = useState({ performed_on: workout.performed_on, notes: workout.notes ?? '' });
  const [ended, setEnded] = useState(Boolean(workout.ended_at));
  const [today, setToday] = useState(null);

  const [addFor, setAddFor] = useState(openAddFor ?? null); // null = closed, 'all' or a body part id
  const [sheet, setSheet] = useState(null); // 'details' | 'delete' | 'empty' | 'finish' | { remove: item }
  const [summary, setSummary] = useState(null);
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState('');
  const [removeError, setRemoveError] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [split, setSplit] = useState(splitProp);

  const [doneMap, setDoneMap] = useState({});
  const [statusMap, setStatusMap] = useState({});

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the device date and localStorage exist only after hydration
    setToday(localToday());
    try {
      if (!localStorage.getItem(GUIDE_KEY)) setShowGuide(true);
    } catch {
      // storage unavailable
    }
    // Drop ?add= from the URL so a refresh doesn't reopen the picker.
    if (openAddFor) router.replace(`/workouts/${workout.id}`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Which split day this is: saved on the workout, or guessed from its body parts.
  const day = useMemo(
    () =>
      dayForWorkout(
        split,
        { split_day_id: workout.split_day_id, exercises: items.map((i) => ({ main_category_name: i.main_category_name })) },
        bodyParts,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [split, workout.split_day_id, items.length],
  );
  const dayForSheet = day ? { ...day, label: dayLabel(day) } : null;

  const handleDoneChange = useCallback((weId, sets) => {
    setDoneMap((m) => ({ ...m, [weId]: sets }));
  }, []);
  const handleStatus = useCallback((weId, status) => {
    setStatusMap((m) => (m[weId] === status ? m : { ...m, [weId]: status }));
  }, []);

  const totals = useMemo(() => workingTotals(doneMap), [doneMap]);
  const anyDone = Object.values(doneMap).some((list) => list.length > 0);
  const statuses = Object.values(statusMap);
  const saving = statuses.includes('saving');
  const saveFailed = statuses.includes('error');
  const everSaved = statuses.includes('saved');
  const inWorkout = useMemo(() => new Set(items.map((i) => i.exercise_id)), [items]);

  // ---- Exercises ----
  async function addExercise(exercise, saveToDay) {
    const res = await addExerciseToWorkout(workout.id, exercise.id);
    if (res.error) return res.error;
    setItems((list) => [...list, res.data]);
    if (saveToDay && day && !(day.exercise_ids ?? []).map(String).includes(String(exercise.id))) {
      const days = split.days.map((d) =>
        String(d.id) === String(day.id) ? { ...d, exercise_ids: [...(d.exercise_ids ?? []), exercise.id] } : d,
      );
      const saved = await saveSplit({ ...split, days });
      if (!saved.error) setSplit(saved.data ?? { ...split, days });
    }
    return null;
  }

  async function createAndAdd({ name, partId }, saveToDay) {
    const part = bodyParts.find((p) => String(p.id) === String(partId));
    const created = await createExercise({ main_category_id: part?.id ?? partId, name });
    if (created.error) return created.error;
    const entry = {
      id: created.data.id,
      name: created.data.name ?? name,
      main_category_id: part?.id ?? partId,
      main_category_name: part?.name,
      last_performed_on: null,
    };
    setLibrary((list) => [entry, ...list]);
    return addExercise(entry, saveToDay);
  }

  function forget(weId) {
    setItems((list) => list.filter((i) => i.workout_exercise_id !== weId));
    const drop = (m) => {
      const copy = { ...m };
      delete copy[weId];
      return copy;
    };
    setDoneMap(drop);
    setStatusMap(drop);
    try {
      localStorage.removeItem(draftKey(weId));
    } catch {
      // storage unavailable
    }
  }

  async function removeItem(item) {
    const res = await removeExerciseFromWorkout(item.workout_exercise_id);
    if (res.error) return res.error;
    forget(item.workout_exercise_id);
    setSheet(null);
    return null;
  }

  async function requestRemove(item, hasDoneSets) {
    setRemoveError('');
    if (hasDoneSets) {
      setSheet({ remove: item });
      return;
    }
    const err = await removeItem(item);
    if (err) setRemoveError(err);
  }

  function dismissGuide() {
    setShowGuide(false);
    try {
      localStorage.setItem(GUIDE_KEY, '1');
    } catch {
      // storage unavailable
    }
  }

  // ---- Workout ----
  async function saveDetails(next) {
    const res = await updateWorkout(workout.id, next);
    if (res.error) return res.error;
    setDetails(next);
    setSheet(null);
    router.refresh();
    return null;
  }

  async function removeWorkout() {
    const res = await deleteWorkout(workout.id);
    if (res.error) return res.error;
    try {
      items.forEach((i) => localStorage.removeItem(draftKey(i.workout_exercise_id)));
    } catch {
      // storage unavailable
    }
    router.push('/dashboard');
    router.refresh();
    return null;
  }

  async function finish() {
    if (!anyDone) {
      setSheet('empty');
      return;
    }
    setFinishing(true);
    setFinishError('');
    const res = await finishWorkout(workout.id);
    if (res.error) {
      setFinishError(res.error);
      setFinishing(false);
      return;
    }
    const records = await listRecords({ workoutId: workout.id });
    try {
      items.forEach((i) => localStorage.removeItem(draftKey(i.workout_exercise_id)));
    } catch {
      // storage unavailable
    }
    rest.skip();
    setEnded(true);
    setFinishing(false);
    setSummary({
      exercises: Object.values(doneMap).filter((list) => list.length > 0).length,
      sets: totals.sets,
      volume: totals.volume,
      minutes: workout.started_at
        ? Math.max(1, Math.round((Date.now() - new Date(workout.started_at).getTime()) / 60000))
        : null,
      records: records.data ?? [],
    });
    setSheet('finish');
  }

  function closeSummary() {
    setSheet(null);
    router.push('/dashboard');
    router.refresh();
  }

  // ---- Render ----
  const isToday = today && details.performed_on === today;
  const dayName = day ? dayLabel(day) : 'Workout';
  const title = isToday || !today ? dayName : `${dayName}, ${formatDay(details.performed_on, today)}`;
  const saveLabel = saving ? 'Saving…' : saveFailed ? 'Some sets not saved' : everSaved ? 'Saved' : '';
  const totalsText = `${plural(totals.sets, 'set')}, ${fmtNum(totals.volume, 0)} kg`;

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-bg">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-1 px-2 sm:px-4">
          <Link href="/dashboard" className="icon-btn" aria-label="Back to home">
            <ChevronLeft size={22} aria-hidden="true" />
          </Link>
          <div className="min-w-0 flex-1 px-1">
            <h1 className="truncate font-serif text-lg font-semibold leading-tight">{title}</h1>
            <p className="truncate text-sm text-muted" aria-live="polite">
              {ended ? 'Finished' : <Elapsed startedAt={workout.started_at} />}
              {saveLabel && (
                <span className={saveFailed ? 'text-danger' : ''}>
                  {ended || workout.started_at ? ', ' : ''}
                  {saveLabel}
                </span>
              )}
            </p>
          </div>
          <Menu
            label="Workout options"
            items={[
              { label: 'Edit date and notes', onSelect: () => setSheet('details') },
              { label: 'Delete workout', danger: true, onSelect: () => setSheet('delete') },
            ]}
          />
        </div>
      </header>

      <div className="mx-auto max-w-[1200px] px-3 pt-4 pb-56 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-8 lg:pt-8 lg:pb-12">
        <div className="flex min-w-0 flex-col gap-3 lg:gap-4">
          {showGuide && !ended && (
            <section aria-labelledby="guide-h" className="panel relative p-4 pr-12">
              <h2 id="guide-h" className="font-medium">
                How logging works
              </h2>
              <ol className="mt-2 flex flex-col gap-1.5 text-sm text-muted">
                <li>
                  <span className="text-ink">1.</span> Type the weight and reps. Leave them empty to repeat last time&apos;s
                  numbers (shown in grey).
                </li>
                <li>
                  <span className="text-ink">2.</span> Tap ✓ when the set is done. It saves, and the rest timer starts.
                </li>
                <li>
                  <span className="text-ink">3.</span> When every exercise is done, tap Finish workout.
                </li>
              </ol>
              <p className="mt-2 text-sm text-muted">
                Tip: tap a set number to mark it warm-up (W), drop (D) or failure (F). Warm-ups don&apos;t count toward
                records.
              </p>
              <button type="button" className="icon-btn absolute top-1 right-1" onClick={dismissGuide} aria-label="Hide this guide">
                <X size={18} aria-hidden="true" />
              </button>
            </section>
          )}

          {items.length === 0 ? (
            <div className="panel px-5 py-10 text-center">
              <h2 className="font-serif text-xl font-semibold">No exercises yet</h2>
              <p className="mx-auto mt-1 max-w-sm text-muted">
                {day
                  ? `Add what you do on ${dayLabel(day).toLowerCase()}. They're saved to the day, so next time they're ready.`
                  : 'Add the first exercise to start logging sets.'}
              </p>
            </div>
          ) : (
            items.map((item) => (
              <ExerciseBlock
                key={item.workout_exercise_id}
                item={item}
                today={today}
                onSetDone={rest.start}
                onDoneChange={handleDoneChange}
                onStatus={handleStatus}
                onRequestRemove={requestRemove}
              />
            ))
          )}

          {removeError && (
            <p role="alert" className="field-error">
              {removeError}
            </p>
          )}

          <button type="button" className="btn btn-secondary btn-lg w-full" onClick={() => setAddFor(day ? 'day' : 'all')}>
            <Plus size={18} aria-hidden="true" />
            Add exercise
          </button>

          {details.notes && (
            <p className="px-1 text-sm text-muted">
              <span className="text-ink">Notes:</span> {details.notes}
            </p>
          )}
        </div>

        {/* Phone: fixed to the bottom. Desktop: sticky side panel. */}
        <aside
          aria-label="Workout summary"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6 lg:sticky lg:inset-x-auto lg:top-24 lg:bottom-auto lg:rounded-panel lg:border lg:bg-panel lg:p-5"
        >
          <dl className="mb-4 hidden grid-cols-2 gap-3 lg:grid">
            <div>
              <dt className="text-sm text-muted">Sets</dt>
              <dd className="text-[26px] font-semibold leading-tight">{totals.sets}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Volume</dt>
              <dd className="text-[26px] font-semibold leading-tight">
                {fmtNum(totals.volume, 0)}
                <span className="ml-1 text-base font-normal text-muted">kg</span>
              </dd>
            </div>
          </dl>

          <RestTimer timer={rest} />

          {!rest.active && anyDone && <p className="mb-2 text-sm text-muted lg:hidden">{totalsText}</p>}

          {ended ? (
            <Link href="/dashboard" className="btn btn-secondary btn-lg w-full">
              Back to home
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-lg w-full"
              onClick={finish}
              disabled={finishing || saving}
            >
              {(finishing || saving) && <Spinner />}
              {finishing ? 'Finishing…' : saving ? 'Saving…' : 'Finish workout'}
            </button>
          )}
          {finishError && (
            <p role="alert" className="field-error">
              {finishError}
            </p>
          )}
        </aside>
      </div>

      <AddExerciseSheet
        open={addFor !== null}
        initialPart={addFor}
        today={today}
        library={library}
        bodyParts={bodyParts}
        inWorkout={inWorkout}
        day={dayForSheet}
        onAdd={addExercise}
        onCreate={createAndAdd}
        onClose={() => setAddFor(null)}
      />

      <DetailsSheet open={sheet === 'details'} details={details} onSave={saveDetails} onClose={() => setSheet(null)} />

      <ConfirmSheet
        open={sheet === 'delete'}
        title="Delete this workout?"
        message="All its exercises and sets will be removed. This can't be undone."
        confirmLabel="Delete workout"
        onConfirm={removeWorkout}
        onClose={() => setSheet(null)}
      />

      <ConfirmSheet
        open={sheet === 'empty'}
        title="No sets logged yet"
        message="Tick at least one set to finish. If you're not training today, delete this workout so it doesn't show in your history."
        confirmLabel="Delete workout"
        cancelLabel="Keep logging"
        onConfirm={removeWorkout}
        onClose={() => setSheet(null)}
      />

      <ConfirmSheet
        open={Boolean(sheet?.remove)}
        title={`Remove ${sheet?.remove?.name ?? 'exercise'}?`}
        message="Its sets in this workout will be deleted. The exercise itself stays in your list."
        confirmLabel="Remove"
        busyLabel="Removing…"
        onConfirm={() => removeItem(sheet.remove)}
        onClose={() => setSheet(null)}
      />

      <FinishSheet open={sheet === 'finish'} summary={summary} onDone={closeSummary} />
    </>
  );
}

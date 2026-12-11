'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Play, Plus } from 'lucide-react';
import {
  createBodyPart,
  createExercise,
  deleteBodyPart,
  deleteExercise,
  saveSplit,
  startWorkout,
  updateBodyPart,
  updateExercise,
} from '@/lib/data';
import { formatDay, joinNames, plural } from '@/lib/format';
import { dayLabel } from '@/lib/splits';
import { startWithExercise } from '@/lib/startWithExercise';
import ConfirmSheet from '@/components/ui/ConfirmSheet';
import ErrorPanel from '@/components/ui/ErrorPanel';
import Menu from '@/components/ui/Menu';
import Spinner from '@/components/ui/Spinner';
import DayPickerSheet from './DayPickerSheet';
import EditSheet from './EditSheet';

export default function ExerciseLibrary({ today, initialView, exercises, bodyParts, split: splitProp, error }) {
  const router = useRouter();
  const searchId = useId();
  const [split, setSplit] = useState(splitProp);
  const [lastSplitProp, setLastSplitProp] = useState(splitProp);
  if (splitProp !== lastSplitProp) {
    // Fresh server data after router.refresh() replaces local edits.
    setLastSplitProp(splitProp);
    setSplit(splitProp);
  }

  const days = (split?.days ?? []).map((d) => ({ ...d, label: dayLabel(d) }));
  const [view, setView] = useState(() => (days.some((d) => String(d.id) === initialView) ? initialView : String(days[0]?.id ?? 'all')));
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [sheet, setSheet] = useState(null);

  const q = query.trim().toLowerCase();
  const exById = new Map(exercises.map((e) => [String(e.id), e]));
  const activeDay = days.find((d) => String(d.id) === view) ?? null;
  const daysOf = (exId) => days.filter((d) => (d.exercise_ids ?? []).map(String).includes(String(exId)));

  // ---- actions ----
  async function logNow(ex) {
    setBusyId(ex.id);
    setNotice('');
    const res = await startWithExercise({ today, exerciseId: ex.id });
    if (res.error) {
      setNotice(res.error);
      setBusyId(null);
      return;
    }
    router.push(`/workouts/${res.data.id}`);
  }

  async function startDay(day) {
    setBusyId(`day-${day.id}`);
    const res = await startWorkout({ performed_on: today, splitDayId: day.id });
    if (res.error) {
      setNotice(res.error);
      setBusyId(null);
      return;
    }
    router.push(`/workouts/${res.data.id}${day.exercise_ids?.length ? '' : '?add=day'}`);
  }

  async function writeSplit(next, message) {
    const res = await saveSplit({ preset: split.preset, days: next.map(({ label, ...d }) => d) });
    if (res.error) return res.error;
    setSplit(res.data ?? { ...split, days: next });
    if (message) setNotice(message);
    router.refresh();
    return null;
  }

  function setDayExercises(dayId, ids, message) {
    return writeSplit(
      days.map((d) => (String(d.id) === String(dayId) ? { ...d, exercise_ids: ids } : d)),
      message,
    );
  }

  function move(day, exId, dir) {
    const ids = [...(day.exercise_ids ?? [])];
    const i = ids.findIndex((x) => String(x) === String(exId));
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setDayExercises(day.id, ids);
  }

  async function done(message) {
    setSheet(null);
    setNotice(message);
    router.refresh();
    return null;
  }

  // ---- rows ----
  function renderRow(ex, day, index, count) {
    const inDays = daysOf(ex.id);
    const busy = busyId === ex.id;
    const items = [
      ...(day
        ? [
            index > 0 && { label: 'Move up', onSelect: () => move(day, ex.id, -1) },
            index < count - 1 && { label: 'Move down', onSelect: () => move(day, ex.id, 1) },
            {
              label: `Remove from ${day.label.toLowerCase()}`,
              onSelect: () =>
                setDayExercises(
                  day.id,
                  day.exercise_ids.filter((x) => String(x) !== String(ex.id)),
                  `${ex.name} removed from ${day.label.toLowerCase()}.`,
                ),
            },
          ]
        : days.length
          ? [{ label: 'Add to a workout day', onSelect: () => setSheet({ type: 'addToDay', ex }) }]
          : []),
      { label: 'View progress', href: `/progress/exercises/${ex.id}` },
      { label: 'Rename', onSelect: () => setSheet({ type: 'renameEx', ex }) },
      { label: 'Move to another body part', onSelect: () => setSheet({ type: 'moveEx', ex }) },
      { label: 'Delete', danger: true, onSelect: () => setSheet({ type: 'deleteEx', ex }) },
    ].filter(Boolean);

    return (
      <li key={ex.id} className="flex items-center gap-1 pr-1">
        <button
          type="button"
          onClick={() => logNow(ex)}
          disabled={busyId !== null}
          className="flex min-h-[60px] min-w-0 flex-1 items-center gap-3 py-2 pl-4 text-left transition-colors hover:bg-raised disabled:cursor-wait"
          aria-label={`Log ${ex.name} now`}
        >
          {day && <span className="w-5 flex-none text-sm text-faint">{index + 1}</span>}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{ex.name}</span>
            <span className="block truncate text-sm text-muted">
              {day ? `${ex.main_category_name}, ` : inDays.length ? `${inDays.map((d) => d.name).join(', ')} day. ` : ''}
              {ex.last_performed_on ? `last done ${formatDay(ex.last_performed_on, today)}` : 'not done yet'}
            </span>
          </span>
          <span className="flex flex-none items-center gap-1.5 pr-2 text-sm font-medium text-muted">
            {busy ? <Spinner /> : <Play size={15} aria-hidden="true" />}
            Log
          </span>
        </button>
        <Menu label={`Options for ${ex.name}`} items={items} />
      </li>
    );
  }

  // ---- views ----
  let body;
  if (error) {
    body = (
      <div className="mt-6">
        <ErrorPanel title="Exercises didn't load" message={error} />
      </div>
    );
  } else if (activeDay && !q) {
    const list = (activeDay.exercise_ids ?? []).map((id) => exById.get(String(id))).filter(Boolean);
    const partNames = activeDay.body_part_ids
      .map((id) => bodyParts.find((p) => String(p.id) === String(id))?.name)
      .filter(Boolean);
    body = (
      <section aria-labelledby="day-h" className="mt-5">
        <div className="panel p-5">
          <h2 id="day-h" className="font-serif text-[24px] font-semibold leading-tight">
            {activeDay.label}
          </h2>
          <p className="mt-1 text-muted">{joinNames(partNames) || 'No body parts chosen'}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary flex-1 sm:flex-none" onClick={() => startDay(activeDay)} disabled={busyId !== null}>
              {busyId === `day-${activeDay.id}` ? <Spinner /> : <Play size={18} aria-hidden="true" />}
              Start {activeDay.label.toLowerCase()}
            </button>
            <button type="button" className="btn btn-secondary flex-1 sm:flex-none" onClick={() => setSheet({ type: 'pick', day: activeDay })}>
              <Plus size={18} aria-hidden="true" />
              {list.length ? 'Edit exercises' : 'Add exercises'}
            </button>
          </div>
        </div>
        {list.length === 0 ? (
          <p className="mt-4 text-muted">
            No exercises saved for this day yet. Add the ones you usually do and they&apos;ll be ready, in order, every
            time you start it.
          </p>
        ) : (
          <>
            <p className="mt-5 mb-2 text-sm text-muted">In this order when you start the day. Tap one to log just that.</p>
            <ul className="panel divide-y divide-line overflow-hidden">
              {list.map((ex, i) => renderRow(ex, activeDay, i, list.length))}
            </ul>
          </>
        )}
      </section>
    );
  } else {
    const groups = bodyParts
      .map((p) => ({
        part: p,
        items: exercises
          .filter((e) => String(e.main_category_id) === String(p.id) && (!q || e.name.toLowerCase().includes(q)))
          .sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .filter((g) => !q || g.items.length);
    body =
      groups.length === 0 ? (
        <div className="panel mt-6 p-6">
          <h2 className="font-serif text-xl font-semibold">No exercise called “{query.trim()}”</h2>
          <button type="button" className="btn btn-secondary mt-4" onClick={() => setSheet({ type: 'newEx' })}>
            Create “{query.trim()}”
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-2">
          <p className="text-sm text-muted lg:col-span-2">Tap an exercise to start logging it.</p>
          {groups.map(({ part, items }) => (
            <section key={part.id} aria-labelledby={`ph-${part.id}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 id={`ph-${part.id}`} className="flex items-baseline gap-2">
                  <span className="font-serif text-lg font-semibold">{part.name}</span>
                  <span className="text-sm text-muted">{items.length}</span>
                </h2>
                <Menu
                  label={`Options for ${part.name}`}
                  items={[
                    { label: 'New exercise here', onSelect: () => setSheet({ type: 'newEx', part }) },
                    { label: 'Progress', href: `/progress/body-parts/${part.id}` },
                    { label: 'Rename', onSelect: () => setSheet({ type: 'renamePart', part }) },
                    { label: 'Delete', danger: true, onSelect: () => setSheet({ type: 'deletePart', part }) },
                  ]}
                />
              </div>
              {items.length === 0 ? (
                <p className="panel px-4 py-3 text-sm text-muted">No exercises yet.</p>
              ) : (
                <ul className="panel divide-y divide-line overflow-hidden">
                  {items.map((ex) => renderRow(ex))}
                </ul>
              )}
            </section>
          ))}
        </div>
      );
  }

  const ex = sheet?.ex;
  return (
    <div className="page">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-serif text-[28px] font-semibold leading-tight lg:text-[34px]">Exercises</h1>
          <p className="mt-1 text-muted">
            {plural(exercises.length, 'exercise')}
            {days.length ? `, grouped into ${plural(days.length, 'workout day')}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" className="btn btn-secondary" onClick={() => setSheet({ type: 'newEx' })}>
            <Plus size={18} aria-hidden="true" />
            <span className="hidden sm:inline">New exercise</span>
            <span className="sm:hidden">New</span>
          </button>
          <Menu
            label="More options"
            items={[
              { label: 'New body part', onSelect: () => setSheet({ type: 'newPart' }) },
              { label: 'Change workout split', href: '/profile/split' },
            ]}
          />
        </div>
      </div>

      {days.length > 0 ? (
        <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label="Show">
          {days.map((d) => (
            <button key={d.id} type="button" className="chip" aria-pressed={view === String(d.id)} onClick={() => setView(String(d.id))}>
              {d.label}
              <span className="ml-1.5 text-faint">{d.exercise_ids?.length ?? 0}</span>
            </button>
          ))}
          <button type="button" className="chip" aria-pressed={view === 'all'} onClick={() => setView('all')}>
            All exercises
          </button>
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted">
          <Link href="/profile/split" className="link">
            Choose a workout split
          </Link>{' '}
          to group exercises into days like push, pull and legs.
        </p>
      )}

      <label htmlFor={searchId} className="label mt-4">
        Search all exercises
      </label>
      <input
        id={searchId}
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        className="input lg:max-w-md"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {notice && (
        <p role="status" className="mt-3 text-sm text-muted">
          {notice}
        </p>
      )}

      {body}

      <DayPickerSheet
        open={sheet?.type === 'pick'}
        day={sheet?.day ?? null}
        exercises={exercises}
        onClose={() => setSheet(null)}
        onSave={async (ids) => {
          const err = await setDayExercises(sheet.day.id, ids, `${sheet.day.label} saved.`);
          if (!err) setSheet(null);
          return err;
        }}
      />
      <EditSheet
        open={sheet?.type === 'newEx'}
        title="New exercise"
        submitLabel="Create exercise"
        showPart
        initialName={sheet?.type === 'newEx' && !sheet.part ? query.trim() : ''}
        initialPart={sheet?.part?.id ?? ''}
        bodyParts={bodyParts}
        days={days}
        initialDay={activeDay ? activeDay.id : ''}
        onClose={() => setSheet(null)}
        onSubmit={async ({ name, partId, dayId }) => {
          const res = await createExercise({ main_category_id: partId, name });
          if (res.error) return res.error;
          if (dayId) {
            const day = days.find((d) => String(d.id) === dayId);
            const err = await setDayExercises(dayId, [...(day.exercise_ids ?? []), res.data.id]);
            if (err) return err;
          }
          setQuery('');
          return done(`Created ${name}.`);
        }}
      />
      <EditSheet
        open={sheet?.type === 'addToDay'}
        title={`Add ${ex?.name ?? ''} to a day`}
        submitLabel="Add to day"
        showName={false}
        days={days}
        initialDay={days[0]?.id ?? ''}
        onClose={() => setSheet(null)}
        onSubmit={async ({ dayId }) => {
          if (!dayId) return 'Choose a day.';
          const day = days.find((d) => String(d.id) === dayId);
          if ((day.exercise_ids ?? []).map(String).includes(String(ex.id))) return `${ex.name} is already in ${day.label.toLowerCase()}.`;
          const err = await setDayExercises(dayId, [...(day.exercise_ids ?? []), ex.id]);
          return err ?? done(`${ex.name} added to ${day.label.toLowerCase()}.`);
        }}
      />
      <EditSheet
        open={sheet?.type === 'renameEx'}
        title="Rename exercise"
        submitLabel="Save name"
        initialName={ex?.name ?? ''}
        onClose={() => setSheet(null)}
        onSubmit={async ({ name }) => {
          const res = await updateExercise(ex.id, { name });
          return res.error ?? done(`Renamed to ${name}.`);
        }}
      />
      <EditSheet
        open={sheet?.type === 'moveEx'}
        title={`Move ${ex?.name ?? ''}`}
        submitLabel="Move exercise"
        showName={false}
        showPart
        initialPart={ex?.main_category_id ?? ''}
        bodyParts={bodyParts}
        onClose={() => setSheet(null)}
        onSubmit={async ({ partId }) => {
          const part = bodyParts.find((p) => String(p.id) === partId);
          const res = await updateExercise(ex.id, { main_category_id: part?.id ?? partId });
          return res.error ?? done(`${ex.name} moved to ${part?.name}.`);
        }}
      />
      <ConfirmSheet
        open={sheet?.type === 'deleteEx'}
        title={`Delete ${ex?.name ?? ''}?`}
        message="It's also removed from your workout days. If it has logged sets, it's hidden instead and its history is kept."
        confirmLabel="Delete exercise"
        onClose={() => setSheet(null)}
        onConfirm={async () => {
          const res = await deleteExercise(ex.id);
          if (res.error) return res.error;
          if (daysOf(ex.id).length) {
            const err = await writeSplit(
              days.map((d) => ({ ...d, exercise_ids: (d.exercise_ids ?? []).filter((x) => String(x) !== String(ex.id)) })),
            );
            if (err) return err;
          }
          return done(`${ex.name} deleted.`);
        }}
      />
      <EditSheet
        open={sheet?.type === 'newPart'}
        title="New body part"
        submitLabel="Create body part"
        onClose={() => setSheet(null)}
        onSubmit={async ({ name }) => {
          const res = await createBodyPart({ name });
          return res.error ?? done(`Created ${name}.`);
        }}
      />
      <EditSheet
        open={sheet?.type === 'renamePart'}
        title={`Rename ${sheet?.part?.name ?? ''}`}
        submitLabel="Save name"
        initialName={sheet?.part?.name ?? ''}
        onClose={() => setSheet(null)}
        onSubmit={async ({ name }) => {
          const res = await updateBodyPart(sheet.part.id, { name });
          return res.error ?? done(`Renamed to ${name}.`);
        }}
      />
      <ConfirmSheet
        open={sheet?.type === 'deletePart'}
        title={`Delete ${sheet?.part?.name ?? ''}?`}
        message="If it has exercises with logged sets, it's hidden instead and all history is kept."
        confirmLabel="Delete body part"
        onClose={() => setSheet(null)}
        onConfirm={async () => {
          const res = await deleteBodyPart(sheet.part.id);
          if (res.error) return res.error;
          return done(
            res.data?.result === 'archived' ? `${sheet.part.name} is hidden. Its history is kept.` : `${sheet.part.name} deleted.`,
          );
        }}
      />
    </div>
  );
}

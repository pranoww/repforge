'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Check, ChevronLeft, Play } from 'lucide-react';
import { createExercises, listBodyParts, listExercises, saveProfile, saveSplit, startWorkout } from '@/lib/data';
import { joinNames, localToday } from '@/lib/format';
import { PRESETS, buildSplit, dayLabel, presetFor } from '@/lib/splits';
import { defaultPicks, optionsForDay } from '@/lib/starterExercises';
import Spinner from '@/components/ui/Spinner';
import ChoiceCards from './ChoiceCards';
import { GOALS, goalLabel } from './fields';
import { BODY_WEIGHT_KG, HEIGHT_CM, validNumber } from '@/lib/validate';

const STEPS = ['name', 'body', 'goal', 'split', 'exercises'];
const SPLITS = PRESETS.filter((p) => p.key !== 'custom');
const STORE = 'rf-onboarding';
const EMPTY = { name: '', height: '', weight: '', goal: '', split: '' };

/**
 * First run. One question per screen, about a minute end to end:
 * name, height and weight, goal, split, then starter exercises per day (pre-ticked).
 * Answers survive a refresh; choosing a card moves on by itself.
 */
export default function Onboarding({ alreadySetUp = false }) {
  const router = useRouter();
  const id = useId();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState('next');
  const [form, setForm] = useState(EMPTY);
  const [picks, setPicks] = useState({ split: '', days: [] });
  const [errors, setErrors] = useState({});
  const [phase, setPhase] = useState('form'); // form | saving | done
  const [tasks, setTasks] = useState({ profile: 'todo', exercises: 'todo', split: 'todo', made: 0, total: 0 });
  const [saveError, setSaveError] = useState('');
  const [result, setResult] = useState(null);
  const [startBusy, setStartBusy] = useState(false);
  const [startError, setStartError] = useState('');
  const profileSaved = useRef(false);
  const advance = useRef(null);
  // Don't save until saved answers were read back, or the empty first render would overwrite them
  // (React runs mount effects twice in development).
  const [restored, setRestored] = useState(false);

  // Keep answers if the page reloads halfway.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage exists only after hydration
    setRestored(true);
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? 'null');
      if (saved?.form) {
        setForm({ ...EMPTY, ...saved.form });
        if (saved.picks) setPicks(saved.picks);
        setStep(Math.min(saved.step ?? 0, STEPS.length - 1));
      }
    } catch {
      // storage unavailable
    }
    return () => clearTimeout(advance.current);
  }, []);
  useEffect(() => {
    if (!restored || phase !== 'form') return;
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ form, picks, step }));
    } catch {
      // storage unavailable
    }
  }, [form, picks, step, phase, restored]);

  // Someone who already had a profile when they arrived edits it under Profile instead. Only the first value
  // counts: saving the profile below re-renders this page with a profile, and that must not end the setup.
  const [leave] = useState(alreadySetUp);
  useEffect(() => {
    if (leave) router.replace('/profile/edit');
  }, [leave, router]);
  if (leave) return null;

  const preset = form.split ? presetFor(form.split) : null;
  const firstName = form.name.trim().split(/\s+/)[0];
  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function go(n) {
    clearTimeout(advance.current);
    setDir(n > step ? 'next' : 'back');
    setStep(n);
    setErrors({});
    window.scrollTo(0, 0);
  }

  function validate() {
    const errs = {};
    if (step === 0 && !form.name.trim()) errs.name = 'Type your name to continue.';
    if (step === 1) {
      if (validNumber(form.height, HEIGHT_CM.min, HEIGHT_CM.max) == null) errs.height = `Between ${HEIGHT_CM.min} and ${HEIGHT_CM.max} cm.`;
      if (validNumber(form.weight, BODY_WEIGHT_KG.min, BODY_WEIGHT_KG.max) == null)
        errs.weight = `Between ${BODY_WEIGHT_KG.min} and ${BODY_WEIGHT_KG.max} kg.`;
    }
    if (step === 2 && !form.goal) errs.goal = 'Pick the one that fits best. You can change it later.';
    if (step === 3 && !form.split) errs.split = 'Pick a split. You can change it later in Profile.';
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) document.getElementById(`${id}-${first}`)?.focus();
    return !first;
  }

  function onSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    if (step < STEPS.length - 1) go(step + 1);
    else finish();
  }

  // Card steps move on by themselves after a short pause so the choice is seen.
  function chooseGoal(value) {
    set('goal', value);
    clearTimeout(advance.current);
    advance.current = setTimeout(() => go(3), 260);
  }
  function chooseSplit(value) {
    set('split', value);
    if (picks.split !== value) {
      setPicks({ split: value, days: presetFor(value).days.map((d) => defaultPicks(d.parts)) });
    }
    clearTimeout(advance.current);
    advance.current = setTimeout(() => go(4), 260);
  }

  function togglePick(dayIndex, name) {
    setPicks((p) => {
      const days = p.days.map((list, i) => {
        if (i !== dayIndex) return list;
        return list.includes(name) ? list.filter((n) => n !== name) : [...list, name];
      });
      return { ...p, days };
    });
  }

  // ---- Create everything, retryable step by step ----
  async function finish() {
    setPhase('saving');
    setSaveError('');
    const mark = (key, value) => setTasks((t) => ({ ...t, [key]: value }));
    const fail = (key, message) => {
      mark(key, 'error');
      setSaveError(message);
    };

    if (!profileSaved.current) {
      mark('profile', 'busy');
      const res = await saveProfile({
        name: form.name.trim(),
        height_cm: validNumber(form.height, HEIGHT_CM.min, HEIGHT_CM.max),
        weight_kg: validNumber(form.weight, BODY_WEIGHT_KG.min, BODY_WEIGHT_KG.max),
        fitness_goal: form.goal,
      });
      if (res.error) return fail('profile', res.error);
      profileSaved.current = true;
    }
    mark('profile', 'done');

    mark('exercises', 'busy');
    const [partsRes, exRes] = await Promise.all([listBodyParts(), listExercises()]);
    if (partsRes.error) return fail('exercises', partsRes.error);
    const parts = partsRes.data ?? [];
    const partId = (name) => parts.find((p) => p.name.toLowerCase() === name.toLowerCase())?.id;
    const idByName = new Map((exRes.data ?? []).map((e) => [e.name.toLowerCase(), e.id]));

    const wanted = new Map();
    preset.days.forEach((d, i) => {
      const options = optionsForDay(d.parts);
      for (const name of picks.days[i] ?? []) {
        const opt = options.find((o) => o.name === name);
        if (opt && !wanted.has(name.toLowerCase())) wanted.set(name.toLowerCase(), opt);
      }
    });
    const missing = [...wanted.values()].filter((o) => !idByName.has(o.name.toLowerCase()) && partId(o.part) != null);
    setTasks((t) => ({ ...t, made: 0, total: missing.length }));
    // One request for all of them: one server action, one page refresh. A retry skips any that were made.
    if (missing.length) {
      const created = await createExercises(missing.map((o) => ({ main_category_id: partId(o.part), name: o.name })));
      if (created.error) return fail('exercises', created.error);
      missing.forEach((o, i) => idByName.set(o.name.toLowerCase(), created.data[i].id));
      setTasks((t) => ({ ...t, made: missing.length }));
    }
    mark('exercises', 'done');

    mark('split', 'busy');
    const built = buildSplit(preset.key, parts);
    built.days = built.days.map((d, i) => ({
      ...d,
      exercise_ids: (picks.days[i] ?? []).map((n) => idByName.get(n.toLowerCase())).filter((x) => x != null),
    }));
    const saved = await saveSplit(built);
    if (saved.error) return fail('split', saved.error);
    mark('split', 'done');

    try {
      sessionStorage.removeItem(STORE);
    } catch {
      // storage unavailable
    }
    const days = saved.data?.days ?? built.days;
    setResult(
      days.map((d) => ({
        id: d.id,
        label: dayLabel(d),
        parts: d.body_part_ids.map((pid) => parts.find((p) => String(p.id) === String(pid))?.name).filter(Boolean),
        count: d.exercise_ids?.length ?? 0,
      })),
    );
    setTimeout(() => setPhase('done'), 450);
  }

  async function startFirst() {
    const first = result[0];
    setStartBusy(true);
    setStartError('');
    const res = await startWorkout({ performed_on: localToday(), splitDayId: first.id });
    if (res.error) {
      setStartError(res.error);
      setStartBusy(false);
      return;
    }
    router.push(`/workouts/${res.data.id}${first.count ? '' : '?add=day'}`);
  }

  // ---- Screens ----
  if (phase !== 'form') {
    return (
      <div className="mx-auto flex min-h-dvh max-w-[640px] flex-col justify-center px-5 py-12">
        {phase === 'saving' ? (
          <SavingScreen tasks={tasks} preset={preset} error={saveError} onRetry={finish} />
        ) : (
          <DoneScreen
            name={firstName}
            days={result}
            busy={startBusy}
            error={startError}
            onStart={startFirst}
            onHome={() => {
              router.push('/dashboard');
              router.refresh();
            }}
          />
        )}
      </div>
    );
  }

  const copy = [
    { title: 'What should we call you?', text: 'Let’s set up your log. It takes about a minute.' },
    {
      title: firstName ? `Nice to meet you, ${firstName}.` : 'Nice to meet you.',
      text: 'Your height and weight. The weight is the first point on your progress chart, and only you can see it.',
    },
    { title: 'What’s your main goal?', text: 'Pick the closest one. You can change it later in Profile.' },
    { title: 'How do you split your training?', text: 'Each day gets its own body parts. Home suggests the next day for you.' },
    {
      title: 'Pick your exercises',
      text: 'We’ve ticked common ones for each day. Untick what you don’t do. You can add your own any time.',
    },
  ][step];
  const pickedCount = picks.days.reduce((n, list) => n + list.length, 0);
  const submitLabel = step === STEPS.length - 1 ? 'Create my plan' : 'Continue';

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-bg">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center gap-3 px-3 sm:px-6">
          {step > 0 ? (
            <button type="button" className="icon-btn" onClick={() => go(step - 1)} aria-label="Back">
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
          ) : (
            <span className="w-11 pl-1 font-serif text-lg font-semibold">R</span>
          )}
          <div
            className="flex flex-1 gap-1.5"
            role="progressbar"
            aria-label="Setup progress"
            aria-valuemin={1}
            aria-valuemax={STEPS.length}
            aria-valuenow={step + 1}
          >
            {STEPS.map((s, i) => (
              <span
                key={s}
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= step ? 'bg-ink' : 'bg-line'}`}
              />
            ))}
          </div>
          <span className="w-11 text-right text-sm text-muted">
            {step + 1}/{STEPS.length}
          </span>
        </div>
      </header>

      <form
        onSubmit={onSubmit}
        noValidate
        className="mx-auto grid w-full max-w-[1100px] flex-1 grid-cols-1 content-start gap-10 px-5 pt-6 pb-36 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16 lg:pt-14 lg:pb-16"
      >
        <div className="min-w-0">
          <div
            key={step}
            style={{ animation: `${dir === 'next' ? 'rf-step-next' : 'rf-step-back'} 260ms cubic-bezier(0.2, 0.8, 0.2, 1)` }}
          >
            <h1 className="font-serif text-[32px] font-semibold leading-[1.1] sm:text-[42px]">{copy.title}</h1>
            <p className="mt-3 max-w-xl text-muted">{copy.text}</p>

            <div className="mt-8">
              {step === 0 && (
                <BigInput
                  id={`${id}-name`}
                  label="Your name"
                  value={form.name}
                  onChange={(v) => set('name', v)}
                  error={errors.name}
                  autoFocus
                  autoComplete="given-name"
                  enterKeyHint="next"
                  maxLength={60}
                />
              )}

              {step === 1 && (
                <div className="grid max-w-md grid-cols-2 gap-4">
                  <BigInput
                    id={`${id}-height`}
                    label="Height"
                    suffix="cm"
                    value={form.height}
                    onChange={(v) => set('height', v.replace(/[^\d.,]/g, ''))}
                    error={errors.height}
                    autoFocus
                    inputMode="decimal"
                    enterKeyHint="next"
                  />
                  <BigInput
                    id={`${id}-weight`}
                    label="Weight"
                    suffix="kg"
                    value={form.weight}
                    onChange={(v) => set('weight', v.replace(/[^\d.,]/g, ''))}
                    error={errors.weight}
                    inputMode="decimal"
                    enterKeyHint="done"
                  />
                </div>
              )}

              {step === 2 && (
                <ChoiceCards
                  name="goal"
                  idPrefix={`${id}-goal`}
                  options={GOALS}
                  value={form.goal}
                  onChange={chooseGoal}
                  error={errors.goal}
                />
              )}

              {step === 3 && (
                <>
                  <ChoiceCards
                    name="split"
                    idPrefix={`${id}-split`}
                    value={form.split}
                    onChange={chooseSplit}
                    error={errors.split}
                    options={SPLITS.map((p) => ({
                      value: p.key,
                      label: p.name,
                      hint: p.hint,
                      extra: (
                        <span className="mt-3 flex flex-col gap-1 border-t border-line pt-3 text-sm">
                          {p.days.map((d) => (
                            <span key={d.name} className="flex gap-2">
                              <span className="w-20 flex-none font-medium">{d.name}</span>
                              <span className="text-muted">{d.parts.join(', ')}</span>
                            </span>
                          ))}
                        </span>
                      ),
                    }))}
                  />
                  <p className="mt-4 text-sm text-muted">Want to name your own days? Make a custom split later in Profile.</p>
                </>
              )}

              {step === 4 && preset && (
                <div className="flex flex-col gap-7">
                  {preset.days.map((d, i) => {
                    const chosen = picks.days[i] ?? [];
                    return (
                      <section key={d.name} aria-labelledby={`${id}-day-${i}`}>
                        <div className="flex items-baseline justify-between gap-3">
                          <h2 id={`${id}-day-${i}`} className="font-serif text-xl font-semibold">
                            {dayLabel(d)}
                          </h2>
                          <span className="text-sm text-muted">{chosen.length} picked</span>
                        </div>
                        <p className="text-sm text-muted">{joinNames(d.parts)}</p>
                        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-labelledby={`${id}-day-${i}`}>
                          {optionsForDay(d.parts).map((o) => {
                            const on = chosen.includes(o.name);
                            return (
                              <button
                                key={o.name}
                                type="button"
                                aria-pressed={on}
                                onClick={() => togglePick(i, o.name)}
                                className={`inline-flex min-h-11 items-center gap-2 rounded-[10px] border px-3.5 text-[15px] transition-colors ${
                                  on
                                    ? 'border-ink bg-ink text-bg'
                                    : 'border-line text-muted hover:border-line-strong hover:text-ink'
                                }`}
                              >
                                {on && <Check size={16} strokeWidth={2.75} aria-hidden="true" />}
                                {o.name}
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="hidden lg:block" aria-label="Your plan so far">
          <PlanPreview form={form} preset={preset} picks={picks} step={step} />
        </aside>

        {/* Thumb-reach on phones, inline on desktop. Outside the animated block so it never jumps. */}
        <div className="fixed inset-x-0 bottom-0 border-t border-line bg-bg px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:static lg:col-start-1 lg:-mt-4 lg:border-0 lg:bg-transparent lg:p-0">
          <button type="submit" className="btn btn-primary btn-lg w-full lg:w-auto lg:px-10">
            {submitLabel}
          </button>
          {step === 4 && (
            <p className="mt-2 text-center text-sm text-muted lg:text-left">
              {pickedCount ? `${pickedCount} exercises across ${preset.days.length} days` : 'No exercises picked. You can add them later.'}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}

function BigInput({ id, label, suffix, value, onChange, error, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          className={`input h-16 text-[24px] font-medium ${suffix ? 'pr-14' : ''}`}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          {...props}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-lg text-muted" aria-hidden="true">
            {suffix}
          </span>
        )}
      </div>
      {error && (
        <p id={`${id}-err`} role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Desktop only: the plan filling in as you answer. */
function PlanPreview({ form, preset, picks, step }) {
  const row = (label, value, active) => (
    <div className={`flex justify-between gap-4 py-3 transition-colors ${active ? 'text-ink' : ''}`}>
      <dt className="text-muted">{label}</dt>
      <dd className={value ? 'font-medium' : 'text-faint'}>{value || 'Not set yet'}</dd>
    </div>
  );
  const h = validNumber(form.height, HEIGHT_CM.min, HEIGHT_CM.max);
  const w = validNumber(form.weight, BODY_WEIGHT_KG.min, BODY_WEIGHT_KG.max);
  return (
    <div className="panel sticky top-24 p-5">
      <h2 className="font-serif text-xl font-semibold">Your plan</h2>
      <dl className="mt-2 divide-y divide-line text-sm">
        {row('Name', form.name.trim(), step === 0)}
        {row('Body', h && w ? `${h} cm, ${w} kg` : '', step === 1)}
        {row('Goal', form.goal ? goalLabel(form.goal) : '', step === 2)}
        {row('Split', preset?.name ?? '', step === 3)}
      </dl>
      {preset && (
        <ul className="mt-2 flex flex-col gap-2">
          {preset.days.map((d, i) => (
            <li key={d.name} className="rounded-[10px] border border-line px-3 py-2 text-sm">
              <span className="flex justify-between">
                <span className="font-medium">{dayLabel(d)}</span>
                <span className="text-muted">{(picks.days[i] ?? []).length} exercises</span>
              </span>
              <span className="block truncate text-muted">{(picks.days[i] ?? []).join(', ') || d.parts.join(', ')}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TaskRow({ state, label }) {
  return (
    <li className="flex items-center gap-3 py-2.5" style={{ animation: 'rf-rise 300ms ease-out both' }}>
      <span className="grid h-7 w-7 flex-none place-items-center rounded-full border border-line-strong">
        {state === 'busy' && <Spinner size={14} />}
        {state === 'done' && <Check size={15} strokeWidth={3} aria-hidden="true" />}
        {state === 'error' && <AlertCircle size={15} className="text-danger" aria-hidden="true" />}
      </span>
      <span className={state === 'todo' ? 'text-faint' : ''}>{label}</span>
      <span className="sr-only">
        {state === 'done' ? ', done' : state === 'busy' ? ', in progress' : state === 'error' ? ', failed' : ''}
      </span>
    </li>
  );
}

function SavingScreen({ tasks, preset, error, onRetry }) {
  return (
    <section aria-live="polite">
      <h1 className="font-serif text-[32px] font-semibold leading-tight sm:text-[40px]">Setting up your plan</h1>
      <ul className="mt-6">
        <TaskRow state={tasks.profile} label="Saving your profile" />
        <TaskRow
          state={tasks.exercises}
          label={tasks.total ? `Adding exercises (${tasks.made} of ${tasks.total})` : 'Adding your exercises'}
        />
        <TaskRow state={tasks.split} label={`Building your ${preset?.name.toLowerCase() ?? ''} days`} />
      </ul>
      {error && (
        <div role="alert" className="mt-6 rounded-[10px] border border-line p-4">
          <p className="font-medium text-danger">That didn’t save.</p>
          <p className="mt-1 text-muted">{error} Nothing you entered is lost.</p>
          <button type="button" className="btn btn-primary mt-4" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}
    </section>
  );
}

function DoneScreen({ name, days, busy, error, onStart, onHome }) {
  const first = days[0];
  return (
    <section>
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="none" stroke="var(--color-line-strong)" strokeWidth="2" />
        <path
          d="M19 33 L28 42 L46 23"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="44"
          strokeDashoffset="44"
          style={{ animation: 'rf-draw 500ms 150ms ease-out forwards' }}
        />
      </svg>
      <h1 className="mt-6 font-serif text-[34px] font-semibold leading-tight sm:text-[44px]">
        You’re all set{name ? `, ${name}` : ''}.
      </h1>
      <p className="mt-3 text-muted">This is your plan. Home always shows which day is up next.</p>

      <ol className="panel mt-6 divide-y divide-line">
        {days.map((d, i) => (
          <li
            key={d.id}
            className="flex items-center gap-4 px-4 py-3"
            style={{ animation: `rf-rise 320ms ${200 + i * 80}ms ease-out both` }}
          >
            <span className="w-5 flex-none text-sm text-faint">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{d.label}</span>
              <span className="block truncate text-sm text-muted">{joinNames(d.parts)}</span>
            </span>
            <span className="flex-none text-sm text-muted">{d.count} exercises</span>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn btn-primary btn-lg sm:px-8" onClick={onStart} disabled={busy}>
          {busy ? <Spinner /> : <Play size={18} aria-hidden="true" />}
          {busy ? 'Starting…' : `Start ${first.label.toLowerCase()} now`}
        </button>
        <button type="button" className="btn btn-quiet btn-lg" onClick={onHome}>
          Go to home
        </button>
      </div>
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </section>
  );
}

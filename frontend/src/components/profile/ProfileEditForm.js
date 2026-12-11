'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { saveProfile } from '@/lib/data';
import Spinner from '@/components/ui/Spinner';
import ChoiceCards from './ChoiceCards';
import { GENDERS, GOALS, genderValue } from './fields';
import { HEIGHT_CM, validNumber } from '@/lib/validate';

export default function ProfileEditForm({ profile, today }) {
  const router = useRouter();
  const id = useId();
  const [form, setForm] = useState({
    name: profile?.name ?? '',
    height: profile?.height_cm != null ? String(profile.height_cm) : '',
    goal: profile?.fitness_goal ?? '',
    dob: profile?.date_of_birth ?? '',
    gender: genderValue(profile?.gender),
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Enter your name.';
    if (validNumber(form.height, HEIGHT_CM.min, HEIGHT_CM.max) == null) errs.height = `Enter a height between ${HEIGHT_CM.min} and ${HEIGHT_CM.max} cm.`;
    if (!form.goal) errs.goal = 'Choose a goal.';
    if (form.dob && form.dob > today) errs.dob = "The date can't be in the future.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const res = await saveProfile({
      name: form.name.trim(),
      height_cm: validNumber(form.height, HEIGHT_CM.min, HEIGHT_CM.max),
      fitness_goal: form.goal,
      date_of_birth: form.dob || null,
      gender: form.gender || null,
    });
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
      <h1 className="font-serif text-[28px] font-semibold leading-tight lg:text-[34px]">Edit profile</h1>

      <form onSubmit={submit} noValidate className="panel mt-6 flex flex-col gap-5 p-5 lg:max-w-2xl lg:p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
          <div>
            <label htmlFor={`${id}-name`} className="label">
              Name
            </label>
            <input id={`${id}-name`} className="input" value={form.name} onChange={(e) => set('name', e.target.value)} aria-invalid={errors.name ? 'true' : undefined} />
            {errors.name && <p role="alert" className="field-error">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor={`${id}-height`} className="label">
              Height
            </label>
            <div className="relative">
              <input id={`${id}-height`} inputMode="decimal" className="input pr-11" value={form.height} onChange={(e) => set('height', e.target.value)} aria-invalid={errors.height ? 'true' : undefined} />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted" aria-hidden="true">cm</span>
            </div>
            {errors.height && <p role="alert" className="field-error">{errors.height}</p>}
          </div>
        </div>

        <ChoiceCards name="goal" legend="Goal" idPrefix={`${id}-goal`} options={GOALS} value={form.goal} onChange={(v) => set('goal', v)} error={errors.goal} />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor={`${id}-dob`} className="label">
              Date of birth (optional)
            </label>
            <input id={`${id}-dob`} type="date" max={today} className="input" value={form.dob} onChange={(e) => set('dob', e.target.value)} aria-invalid={errors.dob ? 'true' : undefined} />
            {errors.dob && <p role="alert" className="field-error">{errors.dob}</p>}
          </div>
          <div>
            <label htmlFor={`${id}-gender`} className="label">
              Gender (optional)
            </label>
            <select id={`${id}-gender`} className="input" value={form.gender} onChange={(e) => set('gender', e.target.value)}>
              {GENDERS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {errors.form && <p role="alert" className="field-error -mt-2">{errors.form}</p>}
        <button type="submit" className="btn btn-primary btn-lg w-full sm:w-auto sm:self-start sm:px-8" disabled={busy}>
          {busy && <Spinner />}
          {busy ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}

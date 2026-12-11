'use client';

import { useId, useState } from 'react';
import Sheet from '@/components/ui/Sheet';
import Spinner from '@/components/ui/Spinner';
import { useOnOpen } from '@/components/ui/useOnOpen';

/**
 * One sheet for create / rename / move.
 * showName, showPart pick the fields. onSubmit({ name, partId }) returns an error message or nothing.
 */
export default function EditSheet({
  open,
  title,
  submitLabel,
  showName = true,
  showPart = false,
  nameLabel = 'Name',
  initialName = '',
  initialPart = '',
  bodyParts = [],
  days = null,
  initialDay = '',
  onSubmit,
  onClose,
}) {
  const id = useId();
  const [name, setName] = useState(initialName);
  const [part, setPart] = useState(String(initialPart ?? ''));
  const [day, setDay] = useState(String(initialDay ?? ''));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useOnOpen(open, () => {
    setName(initialName);
    setPart(String(initialPart ?? ''));
    setDay(String(initialDay ?? ''));
    setErrors({});
    setBusy(false);
  });

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (showName && !name.trim()) errs.name = 'Enter a name.';
    if (showPart && !part) errs.part = 'Choose a body part.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const err = await onSubmit({ name: name.trim(), partId: part, dayId: day });
    if (err) {
      setErrors({ form: err });
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={busy ? undefined : onClose} title={title}>
      <form onSubmit={submit} noValidate>
        {showName && (
          <>
            <label htmlFor={`${id}-name`} className="label">
              {nameLabel}
            </label>
            <input
              id={`${id}-name`}
              className="input"
              autoComplete="off"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={errors.name ? 'true' : undefined}
            />
            {errors.name && (
              <p role="alert" className="field-error">
                {errors.name}
              </p>
            )}
          </>
        )}
        {showPart && (
          <div className={showName ? 'mt-4' : ''}>
            <label htmlFor={`${id}-part`} className="label">
              Body part
            </label>
            <select
              id={`${id}-part`}
              className="input"
              value={part}
              onChange={(e) => setPart(e.target.value)}
              aria-invalid={errors.part ? 'true' : undefined}
            >
              <option value="">Choose a body part</option>
              {bodyParts.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                </option>
              ))}
            </select>
            {errors.part && (
              <p role="alert" className="field-error">
                {errors.part}
              </p>
            )}
          </div>
        )}
        {days?.length > 0 && (
          <div className="mt-4">
            <label htmlFor={`${id}-day`} className="label">
              Add to a workout day (optional)
            </label>
            <select id={`${id}-day`} className="input" value={day} onChange={(e) => setDay(e.target.value)}>
              <option value="">Don&apos;t add to a day</option>
              {days.map((d) => (
                <option key={d.id} value={String(d.id)}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        )}
        {errors.form && (
          <p role="alert" className="field-error">
            {errors.form}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-lg mt-6 w-full" disabled={busy}>
          {busy && <Spinner />}
          {busy ? 'Saving…' : submitLabel}
        </button>
      </form>
    </Sheet>
  );
}

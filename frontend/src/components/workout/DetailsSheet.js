'use client';

import { useId, useState } from 'react';
import Sheet from '@/components/ui/Sheet';
import Spinner from '@/components/ui/Spinner';
import { useOnOpen } from '@/components/ui/useOnOpen';

export default function DetailsSheet({ open, details, onSave, onClose }) {
  const id = useId();
  const [date, setDate] = useState(details.performed_on);
  const [notes, setNotes] = useState(details.notes);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useOnOpen(open, () => {
    setDate(details.performed_on);
    setNotes(details.notes);
    setError('');
    setBusy(false);
  });

  async function submit(e) {
    e.preventDefault();
    if (!date) {
      setError('Choose a date.');
      return;
    }
    setBusy(true);
    setError('');
    const err = await onSave({ performed_on: date, notes: notes.trim() });
    if (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={busy ? undefined : onClose} title="Date and notes">
      <form id={`${id}-form`} onSubmit={submit} noValidate>
        <label htmlFor={`${id}-date`} className="label">
          Date
        </label>
        <input
          id={`${id}-date`}
          type="date"
          className="input"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-invalid={error && !date ? 'true' : undefined}
        />
        <label htmlFor={`${id}-notes`} className="label mt-4">
          Notes
        </label>
        <textarea
          id={`${id}-notes`}
          className="input"
          value={notes}
          maxLength={1000}
          onChange={(e) => setNotes(e.target.value)}
        />
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-lg mt-5 w-full" disabled={busy}>
          {busy && <Spinner />}
          {busy ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </Sheet>
  );
}

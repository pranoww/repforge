'use client';

import { useState } from 'react';
import Sheet from './Sheet';
import Spinner from './Spinner';
import { useOnOpen } from '@/components/ui/useOnOpen';

/**
 * Confirmation for destructive actions.
 * onConfirm returns an error message, or nothing on success (the parent closes the sheet).
 */
export default function ConfirmSheet({
  open,
  title,
  message,
  confirmLabel,
  busyLabel = 'Deleting…',
  cancelLabel = 'Cancel',
  onConfirm,
  onClose,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useOnOpen(open, () => {
    setBusy(false);
    setError('');
  });

  async function confirm() {
    setBusy(true);
    setError('');
    const err = await onConfirm();
    if (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={busy ? undefined : onClose}
      title={title}
      footer={
        <div className="flex gap-3">
          <button type="button" className="btn btn-secondary flex-1" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </button>
          <button type="button" className="btn btn-danger flex-1" onClick={confirm} disabled={busy}>
            {busy && <Spinner />}
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      }
    >
      <p className="text-muted">{message}</p>
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </Sheet>
  );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Play } from 'lucide-react';
import { localToday } from '@/lib/format';
import { startWithExercise } from '@/lib/startWithExercise';
import Spinner from '@/components/ui/Spinner';

export default function LogNowButton({ exerciseId, name }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function go() {
    setBusy(true);
    setError('');
    const res = await startWithExercise({ today: localToday(), exerciseId });
    if (res.error) {
      setError(res.error);
      setBusy(false);
      return;
    }
    router.push(`/workouts/${res.data.id}`);
  }

  return (
    <div>
      <button type="button" className="btn btn-primary" onClick={go} disabled={busy}>
        {busy ? <Spinner /> : <Play size={18} aria-hidden="true" />}
        {busy ? 'Starting…' : 'Log it now'}
      </button>
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

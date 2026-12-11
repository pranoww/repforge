'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Spinner from './Spinner';

export default function ErrorPanel({ title, message }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div role="alert" className="panel p-5">
      <h2 className="font-serif text-xl font-semibold">{title}</h2>
      <p className="mt-1 text-muted">{message}</p>
      <button
        type="button"
        className="btn btn-secondary mt-4"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        {pending && <Spinner />}
        Try again
      </button>
    </div>
  );
}

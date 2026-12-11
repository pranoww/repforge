'use client';

import { useCallback, useEffect, useState } from 'react';

const STORE_KEY = 'rf-rest';
const MIN = 15;
const MAX = 600;

/** Rest timer state. Counts against an end time so it survives the phone sleeping. */
export function useRestTimer() {
  const [duration, setDuration] = useState(90);
  const [endAt, setEndAt] = useState(null);
  const [total, setTotal] = useState(90);
  const [now, setNow] = useState(0);
  const [justEnded, setJustEnded] = useState(false);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(STORE_KEY));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage exists only after hydration
      if (saved >= MIN && saved <= MAX) setDuration(saved);
    } catch {
      // storage unavailable
    }
  }, []);

  useEffect(() => {
    if (endAt === null) return;
    const tick = () => {
      const n = Date.now();
      setNow(n);
      if (n >= endAt) {
        try {
          navigator.vibrate?.([200, 100, 200]);
        } catch {
          // vibration unsupported
        }
        setEndAt(null);
        setJustEnded(true);
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endAt]);

  useEffect(() => {
    if (!justEnded) return;
    const id = setTimeout(() => setJustEnded(false), 4000);
    return () => clearTimeout(id);
  }, [justEnded]);

  const remember = useCallback((d) => {
    setDuration(d);
    try {
      localStorage.setItem(STORE_KEY, String(d));
    } catch {
      // storage unavailable
    }
  }, []);

  const start = useCallback(() => {
    const n = Date.now();
    setJustEnded(false);
    setNow(n);
    setTotal(duration);
    setEndAt(n + duration * 1000);
  }, [duration]);

  const adjust = useCallback(
    (delta) => {
      setEndAt((e) => (e === null ? e : Math.max(Date.now() + 1000, e + delta * 1000)));
      setTotal((t) => Math.max(MIN, t + delta));
      remember(Math.min(MAX, Math.max(MIN, duration + delta)));
    },
    [duration, remember],
  );

  const skip = useCallback(() => setEndAt(null), []);

  const remaining = endAt === null ? 0 : Math.max(0, Math.ceil((endAt - now) / 1000));
  return { active: endAt !== null, remaining, total, justEnded, start, adjust, skip };
}

export default function RestTimer({ timer }) {
  if (!timer.active) {
    return (
      <p className="sr-only" role="status" aria-live="polite">
        {timer.justEnded ? 'Rest over. Time for the next set.' : ''}
      </p>
    );
  }
  const m = Math.floor(timer.remaining / 60);
  const s = String(timer.remaining % 60).padStart(2, '0');
  const pct = Math.min(100, (timer.remaining / Math.max(1, timer.total)) * 100);

  return (
    <div
      className="mb-3 rounded-[10px] border border-line bg-panel p-2 pl-3 lg:bg-raised"
      role="group"
      aria-label="Rest timer"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-14 text-[22px] font-semibold leading-none" aria-hidden="true">
          {m}:{s}
        </span>
        <span className="sr-only">
          Resting, {m} minutes {Number(s)} seconds left
        </span>
        <div className="h-1 min-w-10 flex-1 rounded-full bg-line" aria-hidden="true">
          <div className="h-1 rounded-full bg-ink transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex items-center gap-1 lg:w-full lg:justify-between">
          <button
            type="button"
            className="btn btn-quiet btn-sm px-2.5"
            onClick={() => timer.adjust(-15)}
            aria-label="15 seconds less rest"
          >
            −15s
          </button>
          <button
            type="button"
            className="btn btn-quiet btn-sm px-2.5"
            onClick={() => timer.adjust(15)}
            aria-label="15 seconds more rest"
          >
            +15s
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={timer.skip}>
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}

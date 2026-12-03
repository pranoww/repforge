"use client";

import { useEffect, useRef, useState } from "react";
import { Timer, X } from "lucide-react";

const STORAGE_KEY = "repforge_rest_seconds";
const DEFAULT_REST = 90;

function readSavedDuration() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const num = Number.parseInt(raw ?? "", 10);
    if (Number.isFinite(num) && num >= 15 && num <= 600) return num;
  } catch {
    // Ignore storage errors in private browsing.
  }
  return DEFAULT_REST;
}

function saveDuration(seconds) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(seconds));
  } catch {
    // Ignore storage errors.
  }
}

function formatClock(totalSeconds) {
  const s = Math.max(0, totalSeconds);
  const mins = Math.floor(s / 60);
  const secs = String(s % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export default function RestTimerBar({ onDismiss }) {
  const [baseSeconds, setBaseSeconds] = useState(readSavedDuration);
  const [remaining, setRemaining] = useState(readSavedDuration);
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  const done = remaining <= 0;

  useEffect(() => {
    if (done) {
      navigator.vibrate?.(200);
      const hideTimer = setTimeout(() => {
        onDismissRef.current?.();
      }, 3000);
      return () => clearTimeout(hideTimer);
    }

    const id = setInterval(() => {
      setRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [done]);

  const adjust = (delta) => {
    const nextBase = Math.min(600, Math.max(15, baseSeconds + delta));
    setBaseSeconds(nextBase);
    saveDuration(nextBase);
    setRemaining((prev) => Math.max(1, prev + delta));
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="glass flex items-center justify-between gap-2 px-3 py-2"
    >
      <div className="flex items-center gap-2 text-sm">
        <Timer className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        {remaining === 0 ? (
          <span className="font-semibold text-primary">Rest done</span>
        ) : (
          <span className="font-semibold text-foreground tabular-nums">
            Rest {formatClock(remaining)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1">
        {remaining > 0 && (
          <>
            <button
              type="button"
              onClick={() => adjust(-15)}
              className="min-h-11 cursor-pointer rounded-md border border-border px-2.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary"
            >
              −15s
            </button>
            <button
              type="button"
              onClick={() => adjust(15)}
              className="min-h-11 cursor-pointer rounded-md border border-border px-2.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary"
            >
              +15s
            </button>
          </>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Skip rest timer"
          className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <span>Skip</span>
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

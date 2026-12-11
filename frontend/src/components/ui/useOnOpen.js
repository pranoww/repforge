'use client';

import { useState } from 'react';

/**
 * Calls `reset` during the render where `open` turns true, so a sheet starts fresh each time it opens.
 * React's "adjust state when a prop changes" pattern: no effect, no extra render with stale values.
 */
export function useOnOpen(open, reset) {
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) reset();
  }
}

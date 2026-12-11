'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Stores the device time zone in a cookie so server pages know the user's "today". */
export default function TimezoneSync() {
  const router = useRouter();

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return;
    const value = encodeURIComponent(tz);
    if (document.cookie.split('; ').includes(`tz=${value}`)) return;
    document.cookie = `tz=${value}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [router]);

  return null;
}

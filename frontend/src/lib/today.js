import { cookies } from 'next/headers';
import { io } from 'next/cache';

/**
 * The user's local date and hour, on the server.
 * The `tz` cookie is set by <TimezoneSync /> on first load; UTC until then.
 */
export async function getRequestToday() {
  const raw = (await cookies()).get('tz')?.value;
  let timeZone = 'UTC';
  if (raw) {
    try {
      const tz = decodeURIComponent(raw);
      new Intl.DateTimeFormat('en-CA', { timeZone: tz });
      timeZone = tz;
    } catch {
      // invalid zone, keep UTC
    }
  }
  // cookies() can resolve during runtime prerendering, so mark the clock read as request-time IO.
  await io();
  const now = new Date();
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(now),
  );
  return { today, hour };
}

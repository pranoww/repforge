import { cookies } from "next/headers";

function formatYmdInTz(timeZone) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Reads the client `tz` cookie and returns YYYY-MM-DD in that timezone (fallback UTC). */
export async function getUserToday() {
  const store = await cookies();
  const raw = store.get("tz")?.value;
  if (raw) {
    try {
      const tz = decodeURIComponent(raw).trim();
      if (tz) return formatYmdInTz(tz);
    } catch {
      // Invalid IANA time zone; fall back to UTC below.
    }
  }
  return formatYmdInTz("UTC");
}

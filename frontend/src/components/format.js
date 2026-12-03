const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const workoutDateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const dayShortDateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const monthYearFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const longDayDateFormatter = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const dayMonthFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function parseIsoDate(isoDate) {
  if (!isoDate) return null;
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [y, m, d] = parts;
  return new Date(Date.UTC(y, m - 1, d));
}

/** Formats a YYYY-MM-DD date string without timezone shift. */
export function formatDate(isoDate) {
  if (!isoDate) return "";
  const date = parseIsoDate(isoDate);
  return date ? dateFormatter.format(date) : isoDate;
}

/** Formats a YYYY-MM-DD date string as "Nov 28" without timezone shift. */
export function formatShortDate(isoDate) {
  if (!isoDate) return "";
  const date = parseIsoDate(isoDate);
  return date ? shortDateFormatter.format(date) : isoDate;
}

/** Formats a YYYY-MM-DD date string as "Tue, Dec 2" without timezone shift. */
export function formatWorkoutDate(isoDate) {
  if (!isoDate) return "";
  const date = parseIsoDate(isoDate);
  return date ? workoutDateFormatter.format(date) : isoDate;
}

/** Formats a YYYY-MM-DD date string as "Mon, 1 Dec" without timezone shift. */
export function formatDayShortDate(isoDate) {
  if (!isoDate) return "";
  const date = parseIsoDate(isoDate);
  return date ? dayShortDateFormatter.format(date) : isoDate;
}

/** Formats a YYYY-MM-DD date string as "December 2026" without timezone shift. */
export function formatMonthYear(isoDate) {
  if (!isoDate) return "";
  const date = parseIsoDate(isoDate);
  return date ? monthYearFormatter.format(date) : isoDate;
}

/** Formats a YYYY-MM-DD date string as "Wednesday, 2 December" without timezone shift. */
export function formatLongDayDate(isoDate) {
  if (!isoDate) return "";
  const date = parseIsoDate(isoDate);
  return date ? longDayDateFormatter.format(date) : isoDate;
}

/** Formats a YYYY-MM-DD date string as "2 Dec" without timezone shift. */
export function formatDayMonth(isoDate) {
  if (!isoDate) return "";
  const date = parseIsoDate(isoDate);
  return date ? dayMonthFormatter.format(date) : isoDate;
}

/** Returns the user's current local date as YYYY-MM-DD. */
export function getLocalDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Formats weight in kg cleanly (drops trailing .0). */
export function formatWeight(weight) {
  const n = Number(weight);
  if (!Number.isFinite(n)) return String(weight ?? "");
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

/** Formats the beaten metric for a record into a short phrase. */
export function formatRecordSummary(record) {
  const kinds = record?.kinds ?? [];
  if (kinds.includes("weight") && record.max_weight_kg != null) {
    return `new best weight ${formatWeight(record.max_weight_kg)} kg`;
  }
  if (kinds.includes("reps") && record.max_reps != null) {
    return `new best reps ${record.max_reps}`;
  }
  if (kinds.includes("e1rm") && record.e1rm_kg != null) {
    return `new est. 1RM ${formatWeight(record.e1rm_kg)} kg`;
  }
  if (kinds.includes("volume") && record.volume_kg != null) {
    return `new best volume ${formatWeight(record.volume_kg)} kg`;
  }
  return "new personal record";
}

/** Formats the beaten metric as "New best weight · 82.5 kg". */
export function formatRecordLabel(record) {
  const kinds = record?.kinds ?? [];
  if (kinds.includes("weight") && record.max_weight_kg != null) {
    return `New best weight · ${formatWeight(record.max_weight_kg)} kg`;
  }
  if (kinds.includes("reps") && record.max_reps != null) {
    return `New best reps · ${record.max_reps}`;
  }
  if (kinds.includes("e1rm") && record.e1rm_kg != null) {
    return `New est. 1RM · ${formatWeight(record.e1rm_kg)} kg`;
  }
  if (kinds.includes("volume") && record.volume_kg != null) {
    return `New best volume · ${formatWeight(record.volume_kg)} kg`;
  }
  return "New personal record";
}

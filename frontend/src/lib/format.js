// Date and number helpers. Dates are "YYYY-MM-DD" in the user's local calendar.

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MON_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function localToday() {
  return toISO(new Date());
}

export function shiftISO(iso, days) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

/** "Today", "Yesterday" or "Tue 2 Dec" */
export function formatDay(iso, today) {
  if (!iso) return '';
  if (today && iso === today) return 'Today';
  if (today && iso === shiftISO(today, -1)) return 'Yesterday';
  const d = parseISO(iso);
  return `${DAY[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
}

/** "Monday 7 December" */
export function formatLong(iso) {
  const d = parseISO(iso);
  return `${DAY_LONG[d.getDay()]} ${d.getDate()} ${MON_LONG[d.getMonth()]}`;
}

export function fmtNum(n, maxDigits = 1) {
  return Number(n ?? 0).toLocaleString('en-GB', { maximumFractionDigits: maxDigits });
}

export function fmtKg(n) {
  return fmtNum(n, 2);
}

/** a - b in kg, rounded to 0.1 */
export function kgDelta(a, b) {
  return Math.round((a - b) * 10) / 10;
}

/** ["Chest", "Triceps", "Abs"] -> "Chest, Triceps and Abs" */
export function joinNames(list) {
  const items = list.filter(Boolean);
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}

export function plural(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

export function formatDuration(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

const RECORD_TEXT = {
  weight: (r) => `Heaviest ${fmtKg(r.max_weight_kg)} kg`,
  reps: (r) => `Most reps ${r.max_reps}`,
  e1rm: (r) => `Est. 1RM ${fmtKg(r.e1rm_kg)} kg`,
  volume: (r) => `Volume ${fmtNum(r.volume_kg, 0)} kg`,
};

export function recordLabel(record) {
  const parts = (record.kinds ?? []).map((k) => RECORD_TEXT[k]?.(record)).filter(Boolean);
  return parts.length ? parts.join(', ') : 'New record';
}

/** "2 Dec" */
export function formatShort(iso) {
  const d = parseISO(iso);
  return `${d.getDate()} ${MON[d.getMonth()]}`;
}

/** A set as "80 × 8", warm-ups prefixed with W */
export function setText(s) {
  const prefix = s.set_type === 'warmup' ? 'W ' : s.set_type === 'drop' ? 'D ' : s.set_type === 'failure' ? 'F ' : '';
  return `${prefix}${Number(s.weight_kg) === 0 ? 'BW' : fmtKg(s.weight_kg)} × ${s.reps}`;
}

export function pctChange(first, last) {
  if (!first || last == null) return null;
  return Math.round(((last - first) / first) * 1000) / 10;
}

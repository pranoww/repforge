export const RANGES = [
  { key: '4w', label: '4 weeks', short: '4w', weeks: 4 },
  { key: '12w', label: '12 weeks', short: '12w', weeks: 12 },
  { key: '6m', label: '6 months', short: '6m', weeks: 26 },
  { key: '1y', label: '1 year', short: '1y', weeks: 52 },
];

export function rangeFor(key, fallback = '12w') {
  return RANGES.find((r) => r.key === key) ?? RANGES.find((r) => r.key === fallback);
}

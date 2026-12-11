/** Tiny trend line. Decorative: the numbers beside it carry the meaning. */
export default function Sparkline({ values, width = 96, height = 32 }) {
  const pts = values.filter((v) => v != null);
  if (pts.length < 2) return <span className="inline-block" style={{ width, height }} aria-hidden="true" />;
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const step = (width - 4) / (pts.length - 1);
  const xy = pts.map((v, i) => [2 + i * step, height - 3 - ((v - min) / span) * (height - 6)]);
  const [lx, ly] = xy.at(-1);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="flex-none">
      <polyline
        points={xy.map((p) => p.join(',')).join(' ')}
        fill="none"
        stroke="var(--color-muted)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={lx} cy={ly} r="3" fill="var(--color-ink)" />
    </svg>
  );
}

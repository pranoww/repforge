'use client';

// Loaded lazily by ChartCard so recharts stays out of the first bundle.
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fmtNum } from '@/lib/format';

const AXIS_TICK = { fill: 'var(--color-muted)', fontSize: 12 };

function Tip({ active, payload, label, series, formatX, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-[10px] border border-line-strong bg-raised px-3 py-2 text-sm">
      <p className="text-muted">{formatX ? formatX(label) : label}</p>
      {series.map((s) => {
        const p = payload.find((x) => x.dataKey === s.key);
        if (p?.value == null) return null;
        return (
          <p key={s.key} className="font-medium">
            {series.length > 1 ? `${s.label}: ` : ''}
            {fmtNum(p.value, s.digits ?? 1)} {s.unit ?? unit}
          </p>
        );
      })}
    </div>
  );
}

export default function Charts({ data, x, series, unit, height, formatX, kind }) {
  const isBar = kind === 'bar';
  return (
    <div style={{ height }} className="-ml-2 mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-line)" />
          <XAxis
            dataKey={x}
            tickFormatter={formatX}
            tick={AXIS_TICK}
            axisLine={{ stroke: 'var(--color-line)' }}
            tickLine={false}
            minTickGap={28}
          />
          <YAxis
            width={48}
            tick={AXIS_TICK}
            axisLine={false}
            tickLine={false}
            domain={isBar ? [0, 'auto'] : ['auto', 'auto']}
            tickFormatter={(v) => fmtNum(v, 0)}
            allowDecimals={false}
          />
          <Tooltip
            cursor={isBar ? { fill: 'var(--color-raised)' } : { stroke: 'var(--color-line-strong)' }}
            content={<Tip series={series} formatX={formatX} unit={unit} />}
          />
          {series.map((s) =>
            s.style === 'bar' ? (
              <Bar
                key={s.key}
                dataKey={s.key}
                fill="var(--color-ink)"
                fillOpacity={0.88}
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
                isAnimationActive={false}
              />
            ) : s.style === 'dots' ? (
              <Line
                key={s.key}
                dataKey={s.key}
                stroke="transparent"
                strokeWidth={0}
                dot={{ r: 3, fill: 'var(--color-faint)', stroke: 'none' }}
                activeDot={{ r: 5, fill: 'var(--color-muted)', stroke: 'var(--color-bg)', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ) : (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                stroke="var(--color-ink)"
                strokeWidth={2}
                dot={data.length < 3 ? { r: 4, fill: 'var(--color-ink)', stroke: 'none' } : false}
                activeDot={{ r: 5, fill: 'var(--color-ink)', stroke: 'var(--color-bg)', strokeWidth: 2 }}
                connectNulls
                isAnimationActive={false}
              />
            ),
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

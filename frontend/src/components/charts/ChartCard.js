'use client';

import { lazy, Suspense, useState } from 'react';
import { fmtNum, formatShort } from '@/lib/format';

const X_FORMATS = { short: formatShort };

const Charts = lazy(() => import('./Charts'));

/**
 * A chart with a title, optional summary line, legend (2+ series), "Show table" toggle and empty text.
 * series: [{ key, label, style: 'line' | 'dots' | 'bar', unit?, digits? }]
 */
export default function ChartCard({
  title,
  summary,
  data,
  x,
  series,
  unit = '',
  xFormat = 'short',
  kind = 'line',
  height = 220,
  empty,
  actions,
  bare = false,
}) {
  const [showTable, setShowTable] = useState(false);
  const formatX = X_FORMATS[xFormat];
  const hasData = data.some((d) => series.some((s) => d[s.key] != null));

  return (
    <section className={bare ? '' : 'panel p-5'} aria-label={title}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 className="font-serif text-xl font-semibold">{title}</h2>
          {summary && <p className="mt-0.5 text-sm text-muted">{summary}</p>}
        </div>
        {actions}
      </div>

      {!hasData ? (
        <p className="mt-4 text-muted">{empty}</p>
      ) : showTable ? (
        <div className="mt-4 max-h-80 overflow-auto rounded-[10px] border border-line">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-raised text-left text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  Date
                </th>
                {series.map((s) => (
                  <th key={s.key} scope="col" className="px-3 py-2 text-right font-medium">
                    {s.label} ({s.unit ?? unit})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((d) => (
                <tr key={d[x]}>
                  <td className="px-3 py-2">{formatX ? formatX(d[x]) : d[x]}</td>
                  {series.map((s) => (
                    <td key={s.key} className="px-3 py-2 text-right">
                      {d[s.key] == null ? '' : fmtNum(d[s.key], s.digits ?? 1)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Suspense fallback={<div className="skeleton mt-4" style={{ height }} />}>
          <Charts data={data} x={x} series={series} unit={unit} height={height} formatX={formatX} kind={kind} />
        </Suspense>
      )}

      {hasData && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {series.length > 1 ? (
            <ul className="flex flex-wrap gap-4 text-sm text-muted" aria-label="Legend">
              {series.map((s) => (
                <li key={s.key} className="flex items-center gap-2">
                  {s.style === 'dots' ? (
                    <span className="h-2 w-2 rounded-full bg-faint" aria-hidden="true" />
                  ) : (
                    <span className="h-0.5 w-4 rounded-full bg-ink" aria-hidden="true" />
                  )}
                  {s.label}
                </li>
              ))}
            </ul>
          ) : (
            <span />
          )}
          <button type="button" className="btn btn-quiet btn-sm -mr-2" onClick={() => setShowTable((v) => !v)}>
            {showTable ? 'Show chart' : 'Show table'}
          </button>
        </div>
      )}
    </section>
  );
}

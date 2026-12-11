import Link from 'next/link';
import { RANGES } from '@/lib/ranges';

/** Time range switch. Links keep the range in the URL so it survives refresh and sharing. */
export default function RangeTabs({ basePath, current, params = {} }) {
  return (
    <nav aria-label="Time range" className="flex rounded-[10px] border border-line p-1">
      {RANGES.map((r) => {
        const qs = new URLSearchParams({ ...params, range: r.key }).toString();
        const active = r.key === current;
        return (
          <Link
            key={r.key}
            href={`${basePath}?${qs}`}
            scroll={false}
            aria-current={active ? 'true' : undefined}
            aria-label={r.label}
            className={`flex min-h-9 flex-1 items-center justify-center whitespace-nowrap rounded-[7px] px-3 text-sm font-medium transition-colors ${
              active ? 'bg-ink text-bg' : 'text-muted hover:text-ink'
            }`}
          >
            <span className="sm:hidden">{r.short}</span>
            <span className="hidden sm:inline">{r.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

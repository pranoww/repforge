'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { fmtNum } from '@/lib/format';
import { anteriorData, posteriorData } from './muscleData';

// Which figure regions belong to which default body part (matched by name, case-insensitive).
const REGION_PART = {
  chest: 'chest',
  abs: 'abs',
  obliques: 'abs',
  biceps: 'biceps',
  triceps: 'triceps',
  front_deltoids: 'shoulders',
  back_deltoids: 'shoulders',
  trapezius: 'back',
  upper_back: 'back',
  lower_back: 'back',
  forearm: 'forearms',
  quadriceps: 'legs',
  hamstring: 'legs',
  adductor: 'legs',
  abductor: 'legs',
  abductors: 'legs',
  calves: 'calves',
  left_soleus: 'calves',
  right_soleus: 'calves',
  gluteal: 'glutes',
};

// Average working sets per week: 0 / 1-5 / 6-11 / 12+ (the brief's weekly buckets).
const LEVELS = [
  { label: 'None', fill: '#2c2c30' },
  { label: '1 to 5', fill: '#5d5d63' },
  { label: '6 to 11', fill: '#a6a6ac' },
  { label: '12 or more', fill: '#f5f5f5' },
];
const BASE_FILL = '#1f1f22'; // head, neck, knees

function levelFor(perWeek) {
  if (perWeek >= 12) return 3;
  if (perWeek >= 6) return 2;
  if (perWeek > 0) return 1;
  return 0;
}

function Figure({ data, label, partFor, hovered, onHover, onPick }) {
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 100 200" className="h-[260px] w-auto sm:h-[300px]" aria-hidden="true">
        {data.map((m, i) => {
          const part = partFor(m.muscle);
          const fill = part ? LEVELS[part.level].fill : BASE_FILL;
          const active = part && hovered === part.id;
          return (
            <g
              key={`${m.muscle}-${i}`}
              onClick={part ? () => onPick(part) : undefined}
              onPointerEnter={part ? () => onHover(part.id) : undefined}
              onPointerLeave={part ? () => onHover(null) : undefined}
              className={part ? 'cursor-pointer' : ''}
            >
              {m.points.map((pts, j) => (
                <polygon
                  key={j}
                  points={pts}
                  fill={fill}
                  stroke={active ? '#ffffff' : '#0b0b0c'}
                  strokeWidth={active ? 1.2 : 0.6}
                  strokeLinejoin="round"
                />
              ))}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 text-sm text-muted">{label}</figcaption>
    </figure>
  );
}

/**
 * Front and back body figure shaded by sets per week, plus the same data as a list.
 * Tapping a muscle or a row opens that body part's progress page.
 */
export default function MusclePanel({ rows, weeks }) {
  const router = useRouter();
  const [hovered, setHovered] = useState(null);

  const parts = rows.map((r) => {
    const id = r.main_category_id ?? r.id;
    const perWeek = (r.sets ?? 0) / Math.max(1, weeks);
    return { id, name: r.name, sets: r.sets ?? 0, perWeek, level: levelFor(perWeek) };
  });
  const byName = new Map(parts.map((p) => [p.name.toLowerCase(), p]));
  const partFor = (muscle) => byName.get(REGION_PART[muscle] ?? '') ?? null;
  const pick = (part) => router.push(`/progress/body-parts/${part.id}`);
  const sorted = [...parts].sort((a, b) => b.sets - a.sets);
  const max = Math.max(1, ...sorted.map((p) => p.sets));

  return (
    <section aria-labelledby="muscles-h" className="panel p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="muscles-h" className="font-serif text-xl font-semibold">
          Muscles trained
        </h2>
        <p className="text-sm text-muted">Tap a muscle for its progress</p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
        <div>
          <div className="flex justify-center gap-4 sm:gap-8">
            <Figure data={anteriorData} label="Front" partFor={partFor} hovered={hovered} onHover={setHovered} onPick={pick} />
            <Figure data={posteriorData} label="Back" partFor={partFor} hovered={hovered} onHover={setHovered} onPick={pick} />
          </div>
          <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted" aria-label="Sets per week">
            {LEVELS.map((l) => (
              <li key={l.label} className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[3px] border border-line" style={{ background: l.fill }} aria-hidden="true" />
                {l.label}
              </li>
            ))}
            <li className="w-full text-center">Average working sets per week</li>
          </ul>
        </div>

        {sorted.length === 0 ? (
          <p className="text-muted">No sets in this range yet.</p>
        ) : (
          <ul className="-mx-2" aria-label="Body parts">
            {sorted.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/progress/body-parts/${p.id}`}
                  onPointerEnter={() => setHovered(p.id)}
                  onPointerLeave={() => setHovered(null)}
                  onFocus={() => setHovered(p.id)}
                  onBlur={() => setHovered(null)}
                  className={`grid min-h-11 grid-cols-[92px_minmax(0,1fr)_64px_18px] items-center gap-3 rounded-[10px] px-2 text-sm transition-colors hover:bg-raised ${
                    hovered === p.id ? 'bg-raised' : ''
                  }`}
                >
                  <span className="truncate">{p.name}</span>
                  <span className="h-2 rounded-full bg-line" aria-hidden="true">
                    <span className="block h-2 rounded-full bg-ink/85" style={{ width: `${Math.max(2, (p.sets / max) * 100)}%` }} />
                  </span>
                  <span className="text-right">
                    <span className="font-medium">{p.sets}</span>
                    <span className="text-muted"> sets</span>
                    <span className="sr-only">, {fmtNum(p.perWeek, 1)} a week</span>
                  </span>
                  <ChevronRight size={16} className="text-faint" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

import Link from 'next/link';
import { ChevronRight, LogOut } from 'lucide-react';
import { joinNames } from '@/lib/format';
import { dayLabel, presetFor } from '@/lib/splits';
import ErrorPanel from '@/components/ui/ErrorPanel';
import QuickWeight from './QuickWeight';
import { signOut } from '@/app/auth/actions';
import { goalLabel } from './fields';

function age(dob, today) {
  if (!dob) return null;
  const [y, m, d] = dob.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}

export default function ProfileView({ today, profile, split, bodyParts, todayEntry, currentKg, kg30dAgo, error }) {
  if (error) {
    return (
      <div className="page">
        <ErrorPanel title="Profile didn't load" message={error} />
      </div>
    );
  }
  const partName = new Map(bodyParts.map((p) => [String(p.id), p.name]));
  const years = age(profile?.date_of_birth, today);
  const facts = [
    { label: 'Goal', value: goalLabel(profile?.fitness_goal) },
    { label: 'Height', value: profile?.height_cm ? `${profile.height_cm} cm` : 'Not set' },
    years != null && { label: 'Age', value: `${years}` },
  ].filter(Boolean);

  return (
    <div className="page">
      <h1 className="font-serif text-[28px] font-semibold leading-tight lg:text-[34px]">{profile?.name || 'Profile'}</h1>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
        <div className="flex min-w-0 flex-col gap-6">
          <QuickWeight today={today} todayEntry={todayEntry} currentKg={currentKg} kg30dAgo={kg30dAgo} />

          <section aria-labelledby="split-h" className="panel">
            <div className="flex items-baseline justify-between gap-3 px-5 pt-5">
              <h2 id="split-h" className="font-serif text-xl font-semibold">
                Workout split
              </h2>
              <Link href="/profile/split" className="link text-sm">
                {split?.days?.length ? 'Change' : 'Choose a split'}
              </Link>
            </div>
            {split?.days?.length ? (
              <>
                <p className="px-5 text-sm text-muted">{presetFor(split.preset).name}</p>
                <ul className="mt-3 divide-y divide-line border-t border-line">
                  {split.days.map((d) => (
                    <li key={d.id}>
                      <Link href={`/exercises?day=${encodeURIComponent(d.id)}`} className="flex min-h-14 items-center gap-3 px-5 py-2 hover:bg-raised">
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{dayLabel(d)}</span>
                          <span className="block truncate text-sm text-muted">
                            {joinNames(d.body_part_ids.map((id) => partName.get(String(id))).filter(Boolean))}.{' '}
                            {d.exercise_ids?.length ? `${d.exercise_ids.length} exercises` : 'No exercises yet'}
                          </span>
                        </span>
                        <ChevronRight size={18} className="flex-none text-faint" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="px-5 pt-1 pb-5 text-muted">
                No split yet. Pick one and Home will tell you what to train next.
              </p>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-6" aria-label="Account">
          <section aria-labelledby="me-h" className="panel p-5">
            <div className="flex items-baseline justify-between">
              <h2 id="me-h" className="font-serif text-xl font-semibold">
                About you
              </h2>
              <Link href="/profile/edit" className="link text-sm">
                Edit
              </Link>
            </div>
            <dl className="mt-3 divide-y divide-line">
              {facts.map((f) => (
                <div key={f.label} className="flex justify-between py-2.5">
                  <dt className="text-muted">{f.label}</dt>
                  <dd className="font-medium">{f.value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <form action={signOut}>
            <button type="submit" className="btn btn-secondary w-full">
              <LogOut size={18} aria-hidden="true" />
              Sign out
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}

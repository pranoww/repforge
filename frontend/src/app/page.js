import Link from 'next/link';
import { Check } from 'lucide-react';

export const metadata = {
  title: 'RepForge: a fast gym log',
  description: 'Log sets in one tap between rests, see your records and body weight in one place. Free, kg and cm.',
};

const SAMPLE = [
  { set: 'W', prev: 'W 40 × 12', kg: '40', reps: '12', done: true },
  { set: '1', prev: '80 × 8', kg: '82.5', reps: '8', done: true },
  { set: '2', prev: '80 × 7', kg: '82.5', reps: '7', done: true },
  { set: '3', prev: '75 × 9', kg: '', reps: '', done: false, ph: ['75', '9'] },
];

const POINTS = [
  {
    title: 'Last time’s numbers, filled in',
    text: 'Your previous weights and reps are already there. Tick each set, or fill the whole exercise at once.',
  },
  {
    title: 'Records find themselves',
    text: 'Heaviest weight, most reps, best estimated 1-rep max and volume, spotted the moment you finish.',
  },
  {
    title: 'Body weight on your profile',
    text: 'Type today’s weight and save. The 7-day average smooths out the daily noise.',
  },
];

// Public landing page. Static: no data calls.
export default function LandingPage() {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <span className="font-serif text-xl font-semibold">RepForge</span>
        <Link href="/auth/sign-in" className="btn btn-quiet">
          Sign in
        </Link>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-10">
        <section className="grid grid-cols-1 items-center gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_440px] lg:py-20">
          <div>
            <h1 className="font-serif text-[40px] font-semibold leading-[1.05] sm:text-[52px] lg:text-[64px]">
              Log a set before your rest is over.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              A gym log built for one hand and ninety seconds. Last session’s numbers are already there, so most sets
              take a single tap.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/auth/sign-up" className="btn btn-primary btn-lg px-6">
                Create a free account
              </Link>
              <Link href="/auth/sign-in" className="btn btn-secondary btn-lg px-6">
                Sign in
              </Link>
            </div>
          </div>

          {/* The product itself: a static copy of the set table */}
          <figure className="panel p-4" aria-label="Example of the workout logger">
            <p className="font-serif text-lg font-semibold">Bench press</p>
            <p className="text-sm text-muted">Chest, last time Sat 5 Dec</p>
            <div className="mt-3 grid grid-cols-[40px_minmax(0,1fr)_64px_52px_44px] gap-1.5 px-1 text-xs text-muted" aria-hidden="true">
              <span className="text-center">Set</span>
              <span>Previous</span>
              <span className="text-center">kg</span>
              <span className="text-center">Reps</span>
              <span />
            </div>
            <ol className="mt-1 flex flex-col gap-1" aria-hidden="true">
              {SAMPLE.map((r) => (
                <li
                  key={r.set}
                  className={`grid grid-cols-[40px_minmax(0,1fr)_64px_52px_44px] items-center gap-1.5 rounded-[10px] px-1 py-1 ${
                    r.done ? 'bg-ink/[0.07]' : 'bg-raised'
                  }`}
                >
                  <span className={`text-center font-semibold ${r.set === 'W' ? 'text-muted' : ''}`}>{r.set}</span>
                  <span className="truncate text-sm text-muted">{r.prev}</span>
                  <span className={`grid h-10 place-items-center rounded-[8px] border border-line bg-bg ${r.kg ? '' : 'text-faint'}`}>
                    {r.kg || r.ph[0]}
                  </span>
                  <span className={`grid h-10 place-items-center rounded-[8px] border border-line bg-bg ${r.reps ? '' : 'text-faint'}`}>
                    {r.reps || r.ph[1]}
                  </span>
                  <span
                    className={`grid h-11 w-11 place-items-center rounded-[10px] border ${
                      r.done ? 'border-ink bg-ink text-bg' : 'border-line-strong text-muted'
                    }`}
                  >
                    <Check size={20} strokeWidth={2.5} />
                  </span>
                </li>
              ))}
            </ol>
            <figcaption className="mt-3 flex items-center justify-between rounded-[10px] border border-line px-3 py-2 text-sm">
              <span className="text-[20px] font-semibold">1:24</span>
              <span className="text-muted">Rest, then set 3</span>
            </figcaption>
          </figure>
        </section>

        <section aria-label="What you get" className="grid grid-cols-1 gap-8 border-t border-line py-12 md:grid-cols-3">
          {POINTS.map((p) => (
            <div key={p.title}>
              <h2 className="font-serif text-xl font-semibold">{p.title}</h2>
              <p className="mt-2 text-muted">{p.text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="mx-auto max-w-[1200px] border-t border-line px-4 py-6 text-sm text-muted sm:px-6 lg:px-10">
        RepForge. Kilograms and centimetres. Install it from your browser menu to use it like an app.
      </footer>
    </div>
  );
}

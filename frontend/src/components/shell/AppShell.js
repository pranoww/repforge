'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Dumbbell, House, TrendingUp, UserRound } from 'lucide-react';
import TimezoneSync from './TimezoneSync';

const TABS = [
  { href: '/dashboard', label: 'Home', icon: House, match: ['/dashboard'] },
  { href: '/progress', label: 'Progress', icon: TrendingUp, match: ['/progress'] },
  { href: '/exercises', label: 'Exercises', icon: Dumbbell, match: ['/exercises'] },
  { href: '/profile', label: 'Profile', icon: UserRound, match: ['/profile'] },
];

function isActive(pathname, tab) {
  return tab.match.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function RailTabs({ pathname }) {
  return (
    <ul className="flex flex-col gap-1 px-3">
      {TABS.map((tab) => {
        const active = isActive(pathname, tab);
        const Icon = tab.icon;
        return (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-[10px] transition-colors lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 ${
                active ? 'bg-raised text-ink' : 'text-muted hover:bg-raised hover:text-ink'
              }`}
            >
              <Icon size={20} aria-hidden="true" className={active ? 'text-ink' : ''} />
              <span className="text-[11px] font-medium lg:text-[15px]">{tab.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function BarTabs({ pathname }) {
  return (
    <ul className="grid grid-cols-4">
      {TABS.map((tab) => {
        const active = isActive(pathname, tab);
        const Icon = tab.icon;
        return (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={`relative flex h-16 flex-col items-center justify-center gap-1 ${
                active ? 'text-ink' : 'text-muted'
              }`}
            >
              {active && (
                <span aria-hidden="true" className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-accent" />
              )}
              <Icon size={22} aria-hidden="true" className={active ? 'text-ink' : ''} />
              <span className="text-[12px] font-medium">{tab.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

// The active tab depends on the URL, which is only known at request time: stream it in (cacheComponents).
function ActiveTabs({ Tabs }) {
  return <Tabs pathname={usePathname()} />;
}

export default function AppShell({ children }) {
  return (
    <div className="min-h-dvh md:pl-20 lg:pl-60">
      <TimezoneSync />
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      {/* Tablet rail and desktop sidebar */}
      <nav
        aria-label="Main"
        className="fixed inset-y-0 left-0 z-30 hidden w-20 flex-col border-r border-line bg-bg md:flex lg:w-60"
      >
        <Link
          href="/dashboard"
          className="flex h-20 items-center justify-center font-serif text-xl font-semibold lg:justify-start lg:px-6"
        >
          <span className="lg:hidden" aria-hidden="true">
            R
          </span>
          <span className="sr-only lg:not-sr-only">RepForge</span>
        </Link>
        <Suspense fallback={<RailTabs pathname="" />}>
          <ActiveTabs Tabs={RailTabs} />
        </Suspense>
      </nav>

      <main id="main" className="pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
        {children}
      </main>

      {/* Phone tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <Suspense fallback={<BarTabs pathname="" />}>
          <ActiveTabs Tabs={BarTabs} />
        </Suspense>
      </nav>
    </div>
  );
}

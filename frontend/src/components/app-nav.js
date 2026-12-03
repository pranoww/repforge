"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { BarChart3, Dumbbell, History, Home, List, User } from "lucide-react";

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Home",
    match: (p) => p === "/dashboard",
    Icon: Home,
  },
  {
    href: "/workouts/new",
    label: "Workout",
    match: (p) => p.startsWith("/workouts"),
    Icon: Dumbbell,
  },
  {
    href: "/analytics",
    label: "Analytics",
    match: (p) => p.startsWith("/analytics"),
    Icon: BarChart3,
  },
  {
    href: "/history",
    label: "History",
    match: (p) => p.startsWith("/history"),
    Icon: History,
  },
  {
    href: "/exercises",
    label: "Exercises",
    match: (p) => p.startsWith("/exercises") || p.startsWith("/body-parts"),
    Icon: List,
  },
];

function SidebarMarkup({ pathname, footer }) {
  return (
    <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-20 md:flex-col lg:w-60 md:border-r md:border-border md:bg-card">
      <div className="border-b border-border px-5 py-4 md:px-0 md:text-center lg:px-5 lg:text-left">
        <Link
          href="/dashboard"
          aria-label="RepForge home"
          className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <span aria-hidden="true" className="lg:hidden">RF</span>
          <span aria-hidden="true" className="hidden lg:inline">RepForge</span>
        </Link>
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map(({ href, label, match, Icon }) => {
          const active = pathname ? match(pathname) : false;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              title={label}
              className={`flex min-h-11 items-center justify-center gap-3 lg:justify-start rounded-md px-3 py-2 text-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                active
                  ? "bg-muted font-semibold text-primary"
                  : "font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sr-only lg:not-sr-only">{label}</span>
            </Link>
          );
        })}
      </nav>

      {footer && <div className="border-t border-border p-3">{footer}</div>}
    </aside>
  );
}

function MobileBottomNavMarkup({ pathname }) {
  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid w-full grid-cols-5">
        {NAV_ITEMS.map(({ href, label, match, Icon }) => {
          const active = pathname ? match(pathname) : false;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] leading-none transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary ${
                  active
                    ? "font-semibold text-primary"
                    : "font-medium text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function DesktopSidebarFallback({ footer }) {
  return <SidebarMarkup pathname="" footer={footer} />;
}

export function DesktopSidebar({ footer }) {
  const pathname = usePathname();
  return <SidebarMarkup pathname={pathname} footer={footer} />;
}

export function MobileBottomNavFallback() {
  return <MobileBottomNavMarkup pathname="" />;
}

export function MobileBottomNav() {
  const pathname = usePathname();
  return <MobileBottomNavMarkup pathname={pathname} />;
}

export function TimezoneCookieSync() {
  const router = useRouter();

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return;
    const encoded = encodeURIComponent(tz);
    const existing = document.cookie
      .split("; ")
      .find((row) => row.startsWith("tz="))
      ?.slice(3);

    document.cookie = `tz=${encoded}; Path=/; Max-Age=31536000; SameSite=Lax`;
    if (existing !== encoded) {
      router.refresh();
    }
  }, [router]);

  return null;
}

export function MobileProfileMenu({ signOutAction }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "Tab") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
      >
        <User className="h-5 w-5" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-40 mt-1 w-40 rounded-md border border-border bg-card p-1"
        >
          <form action={signOutAction}>
            <button
              type="submit"
              role="menuitem"
              className="flex min-h-11 w-full cursor-pointer items-center rounded-md px-3 py-2 text-left text-sm font-medium text-foreground transition-colors duration-150 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary"
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

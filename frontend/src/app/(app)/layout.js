import Link from "next/link";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { signOut } from "@/app/auth/actions";
import {
  DesktopSidebar,
  DesktopSidebarFallback,
  MobileBottomNav,
  MobileBottomNavFallback,
  MobileProfileMenu,
  TimezoneCookieSync,
} from "@/components/app-nav";

export const metadata = {
  robots: { index: false, follow: false },
};

function SidebarSignOut() {
  return (
    <form action={signOut}>
      <button
        type="submit"
        title="Sign out"
        className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-3 lg:justify-start rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
      >
        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="sr-only lg:not-sr-only">Sign out</span>
      </button>
    </form>
  );
}

export default function AppLayout({ children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Suspense fallback={null}>
        <TimezoneCookieSync />
      </Suspense>
      <Suspense fallback={<DesktopSidebarFallback footer={<SidebarSignOut />} />}>
        <DesktopSidebar footer={<SidebarSignOut />} />
      </Suspense>

      <header className="sticky top-0 z-30 border-b border-border bg-card md:hidden">
        <div className="flex h-14 w-full items-center justify-between px-4">
          <Link
            href="/dashboard"
            className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            RepForge
          </Link>

          <MobileProfileMenu signOutAction={signOut} />
        </div>
      </header>

      <div className="flex flex-1 flex-col md:pl-20 lg:pl-60">
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-5 pb-24 md:p-8">
          {children}
        </main>
      </div>

      <Suspense fallback={<MobileBottomNavFallback />}>
        <MobileBottomNav />
      </Suspense>
    </div>
  );
}

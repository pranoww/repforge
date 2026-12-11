import AppShell from '@/components/shell/AppShell';

export const metadata = { robots: { index: false, follow: false } };

// Every tabbed screen: Home, Progress, Exercises, Profile (and their detail pages).
export default function AppLayout({ children }) {
  return <AppShell>{children}</AppShell>;
}

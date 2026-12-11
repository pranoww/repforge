import { redirect } from 'next/navigation';
import { getProfile } from '@/lib/data';
import { getRequestToday } from '@/lib/today';
import { loadDashboard } from '@/components/home/loadDashboard';
import DashboardView from '@/components/home/DashboardView';

export const metadata = { title: 'Home' };

export default async function DashboardPage() {
  const [{ today, hour }, profile] = await Promise.all([getRequestToday(), getProfile()]);
  // Signed in but never finished onboarding (sign-in lands here).
  if (profile.data === null) redirect('/onboarding');
  const data = await loadDashboard({ today, hour });
  return <DashboardView {...data} />;
}

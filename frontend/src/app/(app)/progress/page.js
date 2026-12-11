import { getRequestToday } from '@/lib/today';
import { loadProgress } from '@/components/progress/loadProgress';
import ProgressView from '@/components/progress/ProgressView';

export const metadata = { title: 'Progress' };

export default async function ProgressPage({ searchParams }) {
  const { today } = await getRequestToday();
  const data = await loadProgress({ today, searchParams: await searchParams });
  return <ProgressView {...data} />;
}

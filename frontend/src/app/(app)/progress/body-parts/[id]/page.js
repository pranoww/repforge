import { getRequestToday } from '@/lib/today';
import { loadBodyPart } from '@/components/progress/loadProgress';
import BodyPartView from '@/components/progress/BodyPartView';

export const metadata = { title: 'Body part progress' };

export default async function BodyPartProgressPage({ params, searchParams }) {
  const { id } = await params;
  const { today } = await getRequestToday();
  const data = await loadBodyPart({ today, id, searchParams: await searchParams });
  return <BodyPartView {...data} />;
}

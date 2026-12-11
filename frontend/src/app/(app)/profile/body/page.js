import { getRequestToday } from '@/lib/today';
import { loadBody } from '@/components/body/loadBody';
import BodyView from '@/components/body/BodyView';

export const metadata = { title: 'Weigh-ins and measurements' };

export default async function ProfileBodyPage() {
  const { today } = await getRequestToday();
  const data = await loadBody({ today });
  return <BodyView {...data} />;
}

import { getRequestToday } from '@/lib/today';
import { loadProfile } from '@/components/profile/loadProfile';
import ProfileView from '@/components/profile/ProfileView';

export const metadata = { title: 'Profile' };

export default async function ProfilePage() {
  const { today } = await getRequestToday();
  const data = await loadProfile({ today });
  return <ProfileView {...data} />;
}

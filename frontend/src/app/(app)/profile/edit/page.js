import { getRequestToday } from '@/lib/today';
import { loadProfileEdit } from '@/components/profile/loadProfile';
import ProfileEditForm from '@/components/profile/ProfileEditForm';

export const metadata = { title: 'Edit profile' };

export default async function ProfileEditPage() {
  const { today } = await getRequestToday();
  const data = await loadProfileEdit({ today });
  return <ProfileEditForm {...data} />;
}

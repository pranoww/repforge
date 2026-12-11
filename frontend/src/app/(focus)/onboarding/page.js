import { getProfile } from '@/lib/data';
import Onboarding from '@/components/profile/Onboarding';


export const metadata = { title: 'Set up your log' };

// First run only. Someone who already has a profile edits it under Profile.
export default async function OnboardingPage() {
  const profile = await getProfile();
  // Checked again on the client: saving the profile during setup re-renders this page, which must not redirect.
  return <Onboarding alreadySetUp={!!profile.data?.name} />;
}

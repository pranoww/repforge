import { loadSplitEditor } from '@/components/profile/loadProfile';
import SplitEditor from '@/components/profile/SplitEditor';


export const metadata = { title: 'Workout split' };

export default async function SplitPage() {
  const data = await loadSplitEditor();
  return <SplitEditor {...data} />;
}

import { redirect } from 'next/navigation';

// Past workouts are listed in Progress.
export default function HistoryPage() {
  redirect('/progress');
}

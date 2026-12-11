import { redirect } from 'next/navigation';

// Only redirects, so it waits for the URL instead of streaming a shell (cacheComponents).
export const instant = false;

// Exercise stats live in Progress; the Exercises tab is for starting and organising.
export default async function OldExercisePage({ params }) {
  const { id } = await params;
  redirect(`/progress/exercises/${encodeURIComponent(id)}`);
}

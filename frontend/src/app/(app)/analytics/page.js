import { redirect } from 'next/navigation';

// Only redirects, so it waits for the URL instead of streaming a shell (cacheComponents).
export const instant = false;

// Analytics now lives in Progress.
export default async function AnalyticsPage({ searchParams }) {
  const { range } = await searchParams;
  redirect(range ? `/progress?range=${encodeURIComponent(range)}` : '/progress');
}

import { redirect } from 'next/navigation';

// Only redirects, so it waits for the URL instead of streaming a shell (cacheComponents).
export const instant = false;

export default async function BodyPartPage({ params }) {
  const { id } = await params;
  redirect(`/progress/body-parts/${encodeURIComponent(id)}`);
}

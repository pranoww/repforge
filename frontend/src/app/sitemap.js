const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100";
const LAST_MODIFIED = new Date("2026-12-03T00:00:00.000Z");

export default function sitemap() {
  return [
    { url: `${SITE_URL}/`, lastModified: LAST_MODIFIED },
    { url: `${SITE_URL}/auth/sign-in`, lastModified: LAST_MODIFIED },
    { url: `${SITE_URL}/auth/sign-up`, lastModified: LAST_MODIFIED },
  ];
}

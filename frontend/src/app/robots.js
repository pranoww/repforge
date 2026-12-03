const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/dashboard",
        "/workouts",
        "/history",
        "/exercises",
        "/body",
        "/body-parts",
        "/analytics",
        "/onboarding",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

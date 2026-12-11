import { SITE_URL } from "@/lib/site";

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
        "/profile",
        "/progress",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

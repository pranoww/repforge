import { auth } from "@/lib/auth/server";

// Everything needs a session except "/" and the SDK's default public routes (/api/auth, /auth/sign-in, /auth/sign-up...).
export default auth.middleware({
  loginUrl: "/auth/sign-in",
  publicRoutes: ["/"],
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico$|robots\\.txt$|sitemap\\.xml$|manifest\\.webmanifest$|icon$|apple-icon$|opengraph-image$).*)",
  ],
};

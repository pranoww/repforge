import { auth } from "@/lib/auth/server";

// Server-only: call FastAPI as the signed-in user. Use from server actions and server components, never client code.
// Returns { ok, status, data }; data is null on 204 or a non-JSON body.
export async function api(path, { method = "GET", body } = {}) {
  const { data: tokenData } = await auth.token();
  if (!tokenData?.token) return { ok: false, status: 401, data: null };

  const res = await fetch(`${process.env.BACKEND_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${tokenData.token}`,
      ...(body !== undefined && { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth/server";
import { getDashboard, listBodyParts, listWorkouts } from "@/lib/data";
import { ErrorBanner, PageLoading } from "@/components/ui";
import { getUserToday } from "../today";
import { buildRepeatTemplates } from "../workouts/recent-templates";
import DashboardWorkspace from "./dashboard-workspace";
import { LocalDateSubtitle } from "./primary-card";

export const metadata = { title: "Home" };

function capitalizeName(name) {
  const trimmed = String(name ?? "").trim();
  if (!trimmed) return "there";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

async function CurrentUser() {
  await connection(); // render per request; stops prerender from touching cookies
  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user) return <p className="text-muted-foreground">Not signed in.</p>;

  const { status, data: profile } = await api("/profile");
  if (status === 404) redirect("/onboarding");
  if (!profile) throw new Error(`Could not load profile (HTTP ${status})`);

  const serverToday = await getUserToday();
  const [dashRes, bpRes, workoutsRes] = await Promise.all([
    getDashboard({ today: serverToday }),
    listBodyParts(),
    listWorkouts(),
  ]);

  const dashboard = dashRes.data;
  const totals = dashboard?.totals;
  const currentWeight = dashboard?.body?.current_weight_kg ?? profile.weight_kg;
  const records = (dashboard?.recent_records ?? []).slice(0, 3);
  const weeklySets = dashboard?.weekly_sets ?? [];
  const latestTemplate = buildRepeatTemplates(workoutsRes.data, 1)[0] ?? null;

  const setsByCategory = new Map(weeklySets.map((w) => [w.main_category_id, w.sets ?? 0]));
  const rawBodyParts = bpRes.data ?? [];
  const bodyParts =
    rawBodyParts.length > 0
      ? rawBodyParts.map((bp) => ({
          id: bp.id,
          name: bp.name,
          sets: setsByCategory.get(bp.id) ?? 0,
        }))
      : weeklySets.map((w) => ({
          id: w.main_category_id,
          name: w.name,
          sets: w.sets ?? 0,
        }));

  return (
    <div className="space-y-5">
      <header className="border-b border-border pb-4">
        <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
          Hey, {capitalizeName(profile.name)}
        </h1>
        <LocalDateSubtitle serverToday={serverToday} />
      </header>

      <ErrorBanner message={dashRes.error || bpRes.error} />

      <DashboardWorkspace
        serverToday={serverToday}
        recentWorkouts={dashboard?.recent_workouts ?? []}
        latestTemplate={latestTemplate}
        totals={totals}
        currentWeight={currentWeight}
        records={records}
        weeklySets={weeklySets}
        bodyParts={bodyParts}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading home…" />}>
      <CurrentUser />
    </Suspense>
  );
}

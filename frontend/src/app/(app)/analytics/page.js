import { connection } from "next/server";
import { Suspense } from "react";
import { getAnalytics, getDashboard, listMeasurements } from "@/lib/data";
import { ErrorBanner, PageLoading } from "@/components/ui";
import { getUserToday } from "../today";
import AnalyticsClient from "./analytics-client";

export const metadata = { title: "Analytics" };

const ALLOWED_WEEKS = new Set([4, 12, 26, 52]);

function parseWeeks(raw) {
  const n = Number.parseInt(String(raw ?? ""), 10);
  return ALLOWED_WEEKS.has(n) ? n : 12;
}

async function AnalyticsContent({ searchParams }) {
  await connection();
  const sp = await searchParams;
  const weeks = parseWeeks(sp?.weeks);
  const today = await getUserToday();

  const [analyticsRes, dashboardRes, measurementsRes] = await Promise.all([
    getAnalytics({ weeks, today }),
    getDashboard({ today }),
    listMeasurements(),
  ]);

  const error = analyticsRes.error || dashboardRes.error || measurementsRes.error || null;
  const analytics = analyticsRes.data ?? null;
  const allMeasurements = measurementsRes.data ?? [];
  const filteredMeasurements = analytics?.from
    ? allMeasurements.filter((m) => m.measured_on >= analytics.from)
    : allMeasurements;

  return (
    <div className="space-y-4">
      <header className="border-b border-border pb-4">
        <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
          Analytics
        </h1>
      </header>

      <ErrorBanner message={error} />

      <AnalyticsClient
        weeks={weeks}
        analytics={analytics}
        weekStreak={dashboardRes.data?.totals?.week_streak ?? 0}
        measurements={filteredMeasurements}
      />
    </div>
  );
}

export default function AnalyticsPage({ searchParams }) {
  return (
    <Suspense fallback={<PageLoading label="Loading analytics…" />}>
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}

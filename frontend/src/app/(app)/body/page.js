import { connection } from "next/server";
import { Suspense } from "react";
import { getDashboard, listMeasurements } from "@/lib/data";
import { ErrorBanner, PageLoading } from "@/components/ui";
import { getUserToday } from "../today";
import BodyClient from "./body-client";

export const metadata = { title: "Body measurements" };

async function BodyContent() {
  await connection();
  const serverToday = await getUserToday();
  const [measRes, dashRes] = await Promise.all([
    listMeasurements(),
    getDashboard({ today: serverToday }),
  ]);

  if (measRes.error) {
    return (
      <div className="space-y-4">
        <header className="border-b border-border pb-4">
          <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
            Body measurements
          </h1>
        </header>
        <ErrorBanner message={measRes.error} />
      </div>
    );
  }

  return (
    <BodyClient
      measurements={measRes.data ?? []}
      dashboardBody={dashRes.data?.body ?? null}
      serverToday={serverToday}
    />
  );
}

export default function BodyPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading body measurements…" />}>
      <BodyContent />
    </Suspense>
  );
}

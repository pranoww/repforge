import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getWorkout, listRecords } from "@/lib/data";
import { btnSecondary, ErrorBanner, PageLoading } from "@/components/ui";
import WorkoutClient from "./workout-client";

export const metadata = { title: "Workout" };

async function WorkoutContent({ params }) {
  await connection();
  const { id } = await params;
  const [workoutRes, recordsRes] = await Promise.all([
    getWorkout(id),
    listRecords({ workoutId: id }),
  ]);

  if (workoutRes.error || !workoutRes.data) {
    return (
      <div className="space-y-4">
        <Link href="/history" className={btnSecondary}>
          ← History
        </Link>
        <ErrorBanner message={workoutRes.error || "Workout not found."} />
      </div>
    );
  }

  return <WorkoutClient workout={workoutRes.data} records={recordsRes.data ?? []} />;
}

export default function WorkoutPage({ params }) {
  return (
    <Suspense fallback={<PageLoading label="Loading workout…" />}>
      <WorkoutContent params={params} />
    </Suspense>
  );
}

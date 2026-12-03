import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { listWorkouts } from "@/lib/data";
import { PageLoading } from "@/components/ui";
import { getUserToday } from "../../today";
import { buildRepeatTemplates } from "../recent-templates";
import NewWorkoutClient from "./new-workout-client";

export const metadata = { title: "Start workout" };

async function NewWorkoutContent() {
  await connection();
  const today = await getUserToday();
  const { data: workouts, error } = await listWorkouts();

  const list = workouts ?? [];
  const openToday = list.find((w) => w.ended_at === null && w.performed_on === today);
  if (openToday) {
    redirect(`/workouts/${openToday.id}`);
  }

  const templates = buildRepeatTemplates(list, 5);
  const openWorkouts = list
    .filter((w) => w.ended_at === null)
    .map((w) => ({ id: w.id, performed_on: w.performed_on }));

  return (
    <NewWorkoutClient
      templates={templates}
      openWorkouts={openWorkouts}
      serverToday={today}
      loadError={error ?? null}
    />
  );
}

export default function NewWorkoutPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading start workout…" />}>
      <NewWorkoutContent />
    </Suspense>
  );
}

import { connection } from "next/server";
import { Suspense } from "react";
import { listBodyParts, listExercises } from "@/lib/data";
import { ErrorBanner, PageLoading } from "@/components/ui";
import ExercisesClient from "./exercises-client";

export const metadata = { title: "Exercises" };

async function ExercisesContent() {
  await connection();
  const [exercisesRes, bodyPartsRes] = await Promise.all([
    listExercises(),
    listBodyParts(),
  ]);

  if (exercisesRes.error && bodyPartsRes.error) {
    return (
      <div className="space-y-4">
        <header className="border-b border-border pb-4">
          <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
            Exercises
          </h1>
        </header>
        <ErrorBanner message={exercisesRes.error} />
      </div>
    );
  }

  return (
    <ExercisesClient
      exercises={exercisesRes.data ?? []}
      bodyParts={bodyPartsRes.data ?? []}
      loadError={exercisesRes.error || bodyPartsRes.error || null}
    />
  );
}

export default function ExercisesPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading exercises…" />}>
      <ExercisesContent />
    </Suspense>
  );
}

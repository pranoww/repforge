import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { getExercise, getExerciseProgress, listBodyParts } from "@/lib/data";
import { ErrorBanner, PageLoading } from "@/components/ui";
import ExerciseDetailClient from "./exercise-detail-client";

export const metadata = { title: "Exercise" };

async function ExerciseContent({ params }) {
  await connection();
  const { id } = await params;
  const [exRes, bpRes, progressRes] = await Promise.all([
    getExercise(id),
    listBodyParts(),
    getExerciseProgress(id),
  ]);

  if (exRes.error || !exRes.data) {
    return (
      <div className="space-y-4">
        <Link
          href="/exercises"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Exercises
        </Link>
        <ErrorBanner message={exRes.error || "Exercise not found."} />
      </div>
    );
  }

  return (
    <ExerciseDetailClient
      exercise={exRes.data}
      bodyParts={bpRes.data ?? []}
      progress={progressRes.data ?? null}
      progressError={progressRes.error ?? null}
    />
  );
}

export default function ExercisePage({ params }) {
  return (
    <Suspense fallback={<PageLoading label="Loading exercise history…" />}>
      <ExerciseContent params={params} />
    </Suspense>
  );
}

import { connection } from "next/server";
import { Suspense } from "react";
import { listBodyParts } from "@/lib/data";
import { ErrorBanner, PageLoading } from "@/components/ui";
import BodyPartsClient from "./body-parts-client";

export const metadata = { title: "Body parts" };

async function BodyPartsContent() {
  await connection();
  const { data, error } = await listBodyParts();

  if (error) {
    return (
      <div className="space-y-4">
        <header className="border-b border-border pb-4">
          <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
            Body parts
          </h1>
        </header>
        <ErrorBanner message={error} />
      </div>
    );
  }

  return <BodyPartsClient initialBodyParts={data ?? []} />;
}

export default function BodyPartsPage() {
  return (
    <Suspense fallback={<PageLoading label="Loading body parts…" />}>
      <BodyPartsContent />
    </Suspense>
  );
}

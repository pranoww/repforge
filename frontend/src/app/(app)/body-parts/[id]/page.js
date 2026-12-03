import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { getBodyPart } from "@/lib/data";
import { ErrorBanner, PageLoading } from "@/components/ui";
import BodyPartDetailClient from "./body-part-detail-client";

export const metadata = { title: "Body part" };

async function BodyPartDetailContent({ params }) {
  await connection();
  const { id } = await params;
  const { data, error } = await getBodyPart(id);

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link
          href="/body-parts"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Body parts
        </Link>
        <ErrorBanner message={error || "Body part not found."} />
      </div>
    );
  }

  return <BodyPartDetailClient bodyPart={data} />;
}

export default function BodyPartDetailPage({ params }) {
  return (
    <Suspense fallback={<PageLoading label="Loading exercises…" />}>
      <BodyPartDetailContent params={params} />
    </Suspense>
  );
}

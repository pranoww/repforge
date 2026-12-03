import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth/server";
import { saveProfile } from "./actions";
import OnboardingForm from "./onboarding-form";

export const metadata = {
  title: "Onboarding",
  robots: { index: false, follow: false },
};

async function OnboardingWithUser() {
  await connection(); // render per request; stops prerender from touching cookies
  const { status } = await api("/profile");
  if (status === 200) redirect("/dashboard"); // already onboarded
  const { data: session } = await auth.getSession();
  return <OnboardingForm action={saveProfile} defaultName={session?.user?.name ?? ""} />;
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <p className="text-muted-foreground">Loading…</p>
        </main>
      }
    >
      <OnboardingWithUser />
    </Suspense>
  );
}

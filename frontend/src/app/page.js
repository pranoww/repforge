import Link from "next/link";
import { Check, Trophy } from "lucide-react";
import { btnPrimary, btnText } from "@/components/ui";

const APP_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "RepForge",
  applicationCategory: "HealthApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
};

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 md:px-8">
          <Link
            href="/"
            className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            RepForge
          </Link>
          <Link href="/auth/sign-in" className={btnText}>
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-12 px-4 py-10 md:px-8 md:py-16">
        <section className="max-w-2xl space-y-5">
          <h1 className="font-heading text-3xl font-semibold leading-tight tracking-[-0.01em] text-foreground sm:text-5xl">
            Log every set in seconds. See every PR.
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            Built for phones between sets. Repeat recent workouts in one tap, tick off pre-filled weights, and track strength and body weight trends.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link href="/auth/sign-up" className={btnPrimary}>
              Create free account
            </Link>
            <Link
              href="/auth/sign-in"
              className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-foreground underline underline-offset-4 transition-colors duration-150 hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary"
            >
              Sign in
            </Link>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="glass flex flex-col justify-between gap-5 p-5" aria-labelledby="feat-log">
            <div>
              <h2 id="feat-log" className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                Zero typing between sets
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Previous numbers sit inside each weight and rep field. Tap the checkmark to match last week, or nudge with one-tap steppers.
              </p>
            </div>

            <div className="rounded-md border border-border bg-background p-3 text-xs">
              <div className="flex items-center justify-between border-b border-border pb-2 text-muted-foreground">
                <span className="font-medium text-foreground">01 Bench press</span>
                <span>Chest</span>
              </div>
              <div className="mt-2 space-y-1.5 tabular-nums">
                <div className="flex items-center justify-between rounded border-l-2 border-l-primary bg-primary-tint px-2 py-1.5">
                  <span className="text-muted-foreground">1</span>
                  <span className="text-muted-foreground">70 × 10</span>
                  <span className="font-semibold text-foreground">72.5 × 10</span>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-primary-solid text-on-primary">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <div className="flex items-center justify-between border-l-2 border-l-primary/50 px-2 py-1.5 text-muted-foreground">
                  <span>2</span>
                  <span>70 × 9</span>
                  <span>70 × 9</span>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded border border-border bg-muted">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="glass flex flex-col justify-between gap-5 p-5" aria-labelledby="feat-body">
            <div>
              <h2 id="feat-body" className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                Muscle coverage at a glance
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                See weekly sets by body part on a front and back muscle map, then tap a muscle for exercise history and personal records.
              </p>
            </div>

            <div className="rounded-md border border-border bg-background p-3 text-xs">
              <ul className="divide-y divide-border tabular-nums">
                <li className="flex items-center justify-between py-2">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden="true" />
                    Chest
                  </span>
                  <span className="text-muted-foreground">9 sets</span>
                </li>
                <li className="flex items-center justify-between py-2">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden="true" />
                    Back
                  </span>
                  <span className="text-muted-foreground">8 sets</span>
                </li>
                <li className="flex items-center justify-between py-2">
                  <span className="flex items-center gap-2 font-medium text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-full border border-primary/50" aria-hidden="true" />
                    Legs
                  </span>
                  <span className="text-muted-foreground">0 sets</span>
                </li>
              </ul>
            </div>
          </section>

          <section className="glass flex flex-col justify-between gap-5 p-5" aria-labelledby="feat-analytics">
            <div>
              <h2 id="feat-analytics" className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                Volume, 1RM, and body trends
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Track weekly tonnage, estimated 1-rep max curves, automatic PRs, and a 7-day rolling average for body weight.
              </p>
            </div>

            <div className="rounded-md border border-border bg-background p-3 text-xs">
              <div className="flex items-end gap-2 border-b border-border pb-3 pt-2" aria-hidden="true">
                <span className="h-7 flex-1 rounded-t bg-primary/70" />
                <span className="h-11 flex-1 rounded-t bg-primary/80" />
                <span className="h-9 flex-1 rounded-t bg-primary/85" />
                <span className="h-14 flex-1 rounded-t bg-primary" />
              </div>
              <div className="mt-2.5 flex items-center gap-2 text-foreground">
                <Trophy className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate font-medium">Bench press · Est. 1RM 92.5 kg</span>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-border py-6">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 text-xs text-muted-foreground md:px-8">
          <span>RepForge</span>
          <div className="flex items-center gap-4">
            <Link href="/auth/sign-in" className="hover:text-foreground">
              Sign in to your log
            </Link>
            <Link href="/auth/sign-up" className="hover:text-foreground">
              Create free account
            </Link>
          </div>
        </div>
      </footer>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(APP_JSON_LD) }}
      />
    </div>
  );
}

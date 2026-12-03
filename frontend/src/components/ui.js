import Link from "next/link";

export const inputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2.5 text-base text-foreground placeholder:text-muted-foreground/60 transition-colors duration-150 focus:border-foreground focus:outline-none focus:ring-2 focus:ring-primary";

export const btnPrimary =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary-solid px-4 py-2.5 text-base font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-hover active:opacity-95 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background disabled:cursor-wait disabled:opacity-60";

export const btnSecondary =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-border bg-transparent px-4 py-2.5 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-muted active:bg-muted focus:outline-none focus:ring-2 focus:ring-primary disabled:cursor-wait disabled:opacity-60";

export const btnText =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:cursor-wait disabled:opacity-60";

export const btnDanger =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md bg-destructive-solid px-4 py-2.5 text-sm font-semibold text-on-destructive transition-colors duration-150 hover:opacity-90 active:opacity-95 focus:outline-none focus:ring-2 focus:ring-destructive focus:ring-offset-2 focus:ring-offset-background disabled:cursor-wait disabled:opacity-60";

export function ErrorBanner({ message, className = "" }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={`rounded-md border border-destructive/40 bg-destructive-tint px-3.5 py-2.5 text-sm text-destructive ${className}`}
    >
      {message}
    </div>
  );
}

export function EmptyState({ title, description, actionLabel, actionHref, onAction }) {
  return (
    <div className="glass px-5 py-8">
      <p className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
        {title}
      </p>
      {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
      {actionHref && actionLabel && (
        <Link href={actionHref} className={`mt-5 ${btnPrimary}`}>
          {actionLabel}
        </Link>
      )}
      {onAction && actionLabel && (
        <button type="button" onClick={onAction} className={`mt-5 ${btnPrimary}`}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function PageLoading({ label = "Loading…" }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label={label}>
      <div className="h-9 w-48 animate-pulse rounded-md bg-muted" />
      <div className="glass h-24 animate-pulse" />
      <div className="glass h-24 animate-pulse" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

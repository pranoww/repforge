export const inputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2.5 text-base text-foreground placeholder:text-muted-foreground/60 transition-colors duration-150 focus:border-foreground focus:outline-none focus:ring-2 focus:ring-primary";

export const btnPrimary =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary-solid px-4 py-2.5 text-base font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-hover active:opacity-95 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background disabled:cursor-wait disabled:opacity-60";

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

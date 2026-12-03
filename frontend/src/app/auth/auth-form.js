"use client";

import Link from "next/link";
import { useActionState } from "react";
import { btnPrimary, ErrorBanner, inputClass } from "@/components/ui";

function Field({ label, ...props }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <input className={inputClass} required {...props} />
    </label>
  );
}

export default function AuthForm({ mode, action }) {
  const [state, formAction, pending] = useActionState(action, null);
  const isSignUp = mode === "sign-up";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="glass w-full max-w-sm p-6">
        <Link href="/" className="font-heading text-xl font-semibold tracking-[-0.01em] text-primary">
          RepForge
        </Link>
        <h1 className="mt-5 border-b border-border pb-3 font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
          {isSignUp ? "Create account" : "Welcome back"}
        </h1>

        <form action={formAction} className="mt-5 space-y-4" noValidate={false}>
          {isSignUp && <Field label="Name" name="name" autoComplete="name" />}
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field
            label="Password"
            name="password"
            type="password"
            minLength={8}
            autoComplete={isSignUp ? "new-password" : "current-password"}
          />

          <ErrorBanner message={state?.error} />

          <button disabled={pending} className={`w-full ${btnPrimary}`}>
            {pending ? "Please wait…" : isSignUp ? "Sign up" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-sm text-muted-foreground">
          {isSignUp ? "Already have an account? " : "New here? "}
          <Link href={isSignUp ? "/auth/sign-in" : "/auth/sign-up"} className="font-medium text-primary underline-offset-4 hover:underline">
            {isSignUp ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </div>
    </main>
  );
}

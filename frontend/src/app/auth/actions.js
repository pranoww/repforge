"use server";

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

export async function signUp(_prev, formData) {
  const name = formData.get("name")?.trim();
  const email = formData.get("email")?.trim();
  const password = formData.get("password");
  if (!name || !email || !password) return { error: "Fill in every field." };
  if (!email.includes("@")) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password.length > 128) return { error: "Password must be at most 128 characters." };

  const { error } = await auth.signUp.email({ name, email, password });
  if (error) return { error: error.message || "Could not create the account." };
  redirect("/onboarding");
}

export async function signIn(_prev, formData) {
  const email = formData.get("email")?.trim();
  const password = formData.get("password");
  if (!email || !password) return { error: "Wrong email or password." };

  const { error } = await auth.signIn.email({ email, password });
  if (error) return { error: "Wrong email or password." };
  redirect("/dashboard");
}

export async function signOut() {
  await auth.signOut();
  redirect("/auth/sign-in");
}

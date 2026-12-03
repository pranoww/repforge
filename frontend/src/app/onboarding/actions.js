"use server";

import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { validateOnboarding } from "./validation";

export async function saveProfile(_prevState, formData) {
  const values = Object.fromEntries(
    ["name", "height_cm", "weight_kg", "goal", "date_of_birth", "gender"].map((k) => [k, formData.get(k)?.toString() ?? ""]),
  );
  const { errors, data } = validateOnboarding(values);
  if (Object.keys(errors).length > 0) return { errors };

  const { ok, status } = await api("/profile", {
    method: "PUT",
    body: {
      name: data.name,
      height_cm: data.height_cm,
      weight_kg: data.weight_kg,
      fitness_goal: data.goal,
      date_of_birth: data.date_of_birth,
      gender: data.gender,
      today: formData.get("today") || null,
    },
  });
  if (status === 401) redirect("/auth/sign-in");
  if (!ok) return { errors: { form: "Could not save your profile. Please try again." } };
  redirect("/dashboard");
}

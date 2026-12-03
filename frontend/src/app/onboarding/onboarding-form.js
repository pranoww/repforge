"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Check, Dumbbell, Flame, RefreshCw, TrendingUp } from "lucide-react";
import { getLocalDateString } from "@/components/format";
import { btnPrimary, ErrorBanner, inputClass } from "@/components/ui";
import { FITNESS_GOALS, GENDER_OPTIONS } from "./validation";

const FIELD_ORDER = ["name", "height_cm", "weight_kg", "goal", "date_of_birth", "gender"];

function GoalIcon({ value, active }) {
  const cls = `h-5 w-5 shrink-0 transition-colors duration-150 ${active ? "text-primary" : "text-muted-foreground"}`;

  switch (value) {
    case "weight_loss":
      return <Flame className={cls} aria-hidden="true" />;
    case "body_recomposition":
      return <RefreshCw className={cls} aria-hidden="true" />;
    case "weight_gain":
      return <TrendingUp className={cls} aria-hidden="true" />;
    default:
      return <Dumbbell className={cls} aria-hidden="true" />;
  }
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-destructive">
      {message}
    </p>
  );
}

export default function OnboardingForm({ action, defaultName = "" }) {
  const [state, formAction, pending] = useActionState(action, null);
  const [values, setValues] = useState({
    name: defaultName,
    height_cm: "",
    weight_kg: "",
    goal: "",
    date_of_birth: "",
    gender: "",
  });
  const [dismissed, setDismissed] = useState({});
  const todayRef = useRef(null);

  const getError = (field) => (dismissed[field] === state ? null : state?.errors?.[field]);

  const handleChange = (field) => (e) => {
    const nextValue = e.target.value;
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (state?.errors?.[field] && dismissed[field] !== state) {
      setDismissed((prev) => ({ ...prev, [field]: state }));
    }
  };

  useEffect(() => {
    if (todayRef.current) {
      todayRef.current.value = getLocalDateString();
    }
  }, [state]);

  useEffect(() => {
    if (!state?.errors) return;
    const firstInvalid = FIELD_ORDER.find((field) => state.errors[field]);
    if (!firstInvalid) return;
    const targetId = firstInvalid === "goal" ? "goal-0" : `field-${firstInvalid}`;
    document.getElementById(targetId)?.focus();
  }, [state]);

  const inputBorder = (field) => (getError(field) ? "border-destructive" : "border-border");

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-12">
      <div className="glass w-full max-w-md p-6">
        <span className="font-heading text-xl font-semibold tracking-[-0.01em] text-primary">
          RepForge
        </span>
        <div className="mt-4 border-b border-border pb-4">
          <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
            Set up your profile
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Enter your baseline stats to track workouts and body weight.
          </p>
        </div>

        <form action={formAction} noValidate className="mt-6 space-y-5">
          <input ref={todayRef} type="hidden" name="today" defaultValue="" />
          <div>
            <label htmlFor="field-name" className="block text-sm font-medium text-muted-foreground">
              Name <span className="text-primary" aria-hidden="true">*</span>
            </label>
            <input
              id="field-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Alex Rivera"
              value={values.name}
              onChange={handleChange("name")}
              aria-invalid={Boolean(getError("name"))}
              aria-describedby={getError("name") ? "error-name" : undefined}
              className={`mt-1.5 ${inputClass} ${inputBorder("name")}`}
            />
            <FieldError id="error-name" message={getError("name")} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="field-height_cm" className="block text-sm font-medium text-muted-foreground">
                Height <span className="text-primary" aria-hidden="true">*</span>
              </label>
              <div className="relative mt-1.5">
                <input
                  id="field-height_cm"
                  name="height_cm"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  placeholder="175"
                  value={values.height_cm}
                  onChange={handleChange("height_cm")}
                  aria-invalid={Boolean(getError("height_cm"))}
                  aria-describedby={getError("height_cm") ? "error-height_cm" : undefined}
                  className={`${inputClass} pr-12 ${inputBorder("height_cm")}`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-medium text-muted-foreground">
                  cm
                </span>
              </div>
              <FieldError id="error-height_cm" message={getError("height_cm")} />
            </div>

            <div>
              <label htmlFor="field-weight_kg" className="block text-sm font-medium text-muted-foreground">
                Current weight <span className="text-primary" aria-hidden="true">*</span>
              </label>
              <div className="relative mt-1.5">
                <input
                  id="field-weight_kg"
                  name="weight_kg"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  placeholder="72.5"
                  value={values.weight_kg}
                  onChange={handleChange("weight_kg")}
                  aria-invalid={Boolean(getError("weight_kg"))}
                  aria-describedby={getError("weight_kg") ? "error-weight_kg" : undefined}
                  className={`${inputClass} pr-12 ${inputBorder("weight_kg")}`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-medium text-muted-foreground">
                  kg
                </span>
              </div>
              <FieldError id="error-weight_kg" message={getError("weight_kg")} />
            </div>
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-muted-foreground">
              Fitness goal <span className="text-primary" aria-hidden="true">*</span>
            </legend>
            <div className="mt-2 divide-y divide-border rounded-md border border-border">
              {FITNESS_GOALS.map((goal, idx) => {
                const selected = values.goal === goal.value;
                return (
                  <label
                    key={goal.value}
                    htmlFor={`goal-${idx}`}
                    className={`flex min-h-14 cursor-pointer items-center gap-3 px-3.5 py-3 transition-colors duration-150 focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary ${
                      selected
                        ? "bg-primary-tint"
                        : "hover:bg-muted"
                    }`}
                  >
                    <input
                      id={`goal-${idx}`}
                      type="radio"
                      name="goal"
                      value={goal.value}
                      checked={selected}
                      onChange={handleChange("goal")}
                      aria-describedby={getError("goal") ? "error-goal" : undefined}
                      className="sr-only"
                    />
                    <GoalIcon value={goal.value} active={selected} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-foreground">
                        {goal.label}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {goal.description}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${
                        selected
                          ? "border-primary bg-primary-solid text-on-primary"
                          : "border-border bg-background"
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                    </span>
                  </label>
                );
              })}
            </div>
            <FieldError id="error-goal" message={getError("goal")} />
          </fieldset>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="field-date_of_birth" className="block text-sm font-medium text-muted-foreground">
                Date of birth (optional)
              </label>
              <input
                id="field-date_of_birth"
                name="date_of_birth"
                type="date"
                autoComplete="bday"
                value={values.date_of_birth}
                onChange={handleChange("date_of_birth")}
                aria-invalid={Boolean(getError("date_of_birth"))}
                aria-describedby={getError("date_of_birth") ? "error-date_of_birth" : undefined}
                className={`mt-1.5 ${inputClass} ${inputBorder("date_of_birth")}`}
              />
              <FieldError id="error-date_of_birth" message={getError("date_of_birth")} />
            </div>

            <div>
              <label htmlFor="field-gender" className="block text-sm font-medium text-muted-foreground">
                Gender (optional)
              </label>
              <select
                id="field-gender"
                name="gender"
                value={values.gender}
                onChange={handleChange("gender")}
                aria-invalid={Boolean(getError("gender"))}
                aria-describedby={getError("gender") ? "error-gender" : undefined}
                className={`mt-1.5 cursor-pointer ${inputClass} ${inputBorder("gender")}`}
              >
                <option value="">Select…</option>
                {GENDER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <FieldError id="error-gender" message={getError("gender")} />
            </div>
          </div>

          <ErrorBanner message={state?.errors?.form} />

          <button type="submit" disabled={pending} className={`mt-2 w-full ${btnPrimary}`}>
            {pending ? "Saving…" : "Continue to dashboard"}
          </button>
        </form>
      </div>
    </main>
  );
}

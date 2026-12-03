"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { createExercise } from "@/lib/data";
import { formatShortDate } from "@/components/format";
import { btnPrimary, btnText, EmptyState, ErrorBanner, inputClass } from "@/components/ui";

function groupByBodyPart(exercises) {
  const map = new Map();
  for (const ex of exercises) {
    const key = ex.main_category_id ?? "other";
    if (!map.has(key)) {
      map.set(key, {
        key,
        name: ex.main_category_name || "Other",
        items: [],
      });
    }
    map.get(key).items.push(ex);
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export default function ExercisesClient({ exercises, bodyParts, loadError }) {
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [selectedBodyPartId, setSelectedBodyPartId] = useState(() => bodyParts[0]?.id ?? null);
  const [createError, setCreateError] = useState(null);
  const [isPending, startTransition] = useTransition();

  const lower = query.trim().toLowerCase();
  const filtered = lower
    ? exercises.filter(
        (ex) =>
          ex.name?.toLowerCase().includes(lower) ||
          ex.main_category_name?.toLowerCase().includes(lower),
      )
    : exercises;

  const groups = groupByBodyPart(filtered);

  const handleCreate = (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) {
      setCreateError("Enter an exercise name.");
      return;
    }
    if (!selectedBodyPartId) {
      setCreateError("Pick a body part.");
      return;
    }
    setCreateError(null);
    startTransition(async () => {
      const res = await createExercise({
        main_category_id: selectedBodyPartId,
        name,
        description: null,
      });
      if (res?.error) {
        setCreateError(res.error);
        return;
      }
      setNewName("");
      setCreating(false);
    });
  };

  return (
    <div className="mx-auto w-full space-y-4 lg:max-w-3xl">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
          Exercises
        </h1>
        {!creating && (
          <button
            type="button"
            onClick={() => {
              setCreating(true);
              setCreateError(null);
              if (!selectedBodyPartId && bodyParts[0]?.id) {
                setSelectedBodyPartId(bodyParts[0].id);
              }
            }}
            className={btnPrimary}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New exercise
          </button>
        )}
      </header>

      <ErrorBanner message={loadError} />

      {creating && (
        <form onSubmit={handleCreate} noValidate className="glass space-y-4 p-4 sm:p-5">
          <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
            New exercise
          </h2>
          <div>
            <label htmlFor="new-exercise-name" className="block text-xs font-medium text-muted-foreground">
              Name
            </label>
            <input
              id="new-exercise-name"
              type="text"
              autoFocus
              placeholder="Bench press"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (createError) setCreateError(null);
              }}
              className={`mt-1.5 ${inputClass}`}
            />
          </div>

          <fieldset>
            <legend className="text-xs font-medium text-muted-foreground">
              Body part
            </legend>
            {bodyParts.length === 0 ? (
              <p className="mt-1.5 text-sm text-muted-foreground">
                No body parts yet.{" "}
                <Link href="/body-parts" className="text-primary underline">
                  Create a body part
                </Link>
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {bodyParts.map((bp) => {
                  const active = selectedBodyPartId === bp.id;
                  return (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => {
                        setSelectedBodyPartId(bp.id);
                        if (createError) setCreateError(null);
                      }}
                      aria-pressed={active}
                      className={`min-h-11 cursor-pointer rounded-md border px-3.5 py-2 text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary ${
                        active
                          ? "border-primary bg-primary-solid text-on-primary"
                          : "border-border bg-background text-foreground hover:bg-muted"
                      }`}
                    >
                      {bp.name}
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          <ErrorBanner message={createError} />

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                setCreating(false);
                setCreateError(null);
              }}
              className={btnText}
            >
              Cancel
            </button>
            <button type="submit" disabled={isPending || bodyParts.length === 0} className={btnPrimary}>
              {isPending ? "Saving…" : "Save exercise"}
            </button>
          </div>
        </form>
      )}

      <div className="glass p-4">
        <label htmlFor="search-exercises" className="block text-xs font-medium text-muted-foreground">
          Search exercises
        </label>
        <input
          id="search-exercises"
          type="search"
          placeholder="Search by name or body part"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={`mt-1.5 ${inputClass}`}
        />
      </div>

      {groups.length === 0 ? (
        <EmptyState
          title={lower ? "No matching exercises" : "No exercises yet"}
          description={
            lower
              ? "Try a different search term or create a new exercise."
              : "Add your first exercise to start logging sets."
          }
          actionLabel={!creating && !lower ? "New exercise" : undefined}
          onAction={!creating && !lower ? () => setCreating(true) : undefined}
        />
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.key} className="glass p-4 sm:p-5" aria-label={group.name}>
              <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                {group.name}
              </h2>
              <ul className="mt-3 divide-y divide-border border-t border-border">
                {group.items.map((ex) => (
                  <li key={ex.id}>
                    <Link
                      href={`/exercises/${ex.id}`}
                      className="flex min-h-11 items-center justify-between gap-3 py-2.5 transition-colors duration-150 hover:bg-muted focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                    >
                      <span className="min-w-0 truncate text-base font-medium text-foreground">
                        {ex.name}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {ex.last_performed_on ? formatShortDate(ex.last_performed_on) : "Never"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <div className="pt-2">
        <Link
          href="/body-parts"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <span>Manage body parts</span>
          <ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

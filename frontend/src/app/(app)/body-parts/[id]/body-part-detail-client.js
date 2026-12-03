"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { createExercise, deleteExercise, updateExercise } from "@/lib/data";
import ConfirmDialog from "@/components/confirm-dialog";
import { formatShortDate } from "@/components/format";
import MoreMenu from "@/components/more-menu";
import { btnPrimary, btnText, EmptyState, ErrorBanner, inputClass } from "@/components/ui";

export default function BodyPartDetailClient({ bodyPart }) {
  const exercises = bodyPart.exercises ?? [];

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [addError, setAddError] = useState(null);
  const [isAddingPending, startAddTransition] = useTransition();

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editError, setEditError] = useState(null);
  const [isEditPending, startEditTransition] = useTransition();

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState(null);
  const [isDeletePending, startDeleteTransition] = useTransition();

  const handleAdd = (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) {
      setAddError("Enter an exercise name.");
      return;
    }
    setAddError(null);
    startAddTransition(async () => {
      const res = await createExercise({
        main_category_id: bodyPart.id,
        name,
        description: newDesc.trim() || null,
      });
      if (res?.error) {
        setAddError(res.error);
        return;
      }
      setNewName("");
      setNewDesc("");
      setAdding(false);
    });
  };

  const startEdit = (ex) => {
    setEditingId(ex.id);
    setEditName(ex.name ?? "");
    setEditDesc(ex.description ?? "");
    setEditError(null);
  };

  const handleEdit = (e, ex) => {
    e.preventDefault();
    const name = editName.trim();
    if (!name) {
      setEditError("Enter an exercise name.");
      return;
    }
    setEditError(null);
    startEditTransition(async () => {
      const res = await updateExercise(ex.id, {
        name,
        description: editDesc.trim() || null,
        main_category_id: bodyPart.id,
      });
      if (res?.error) {
        setEditError(res.error);
        return;
      }
      setEditingId(null);
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    startDeleteTransition(async () => {
      const res = await deleteExercise(deleteTarget.id);
      if (res?.error) {
        setDeleteError(res.error);
        return;
      }
      setDeleteTarget(null);
    });
  };

  return (
    <div className="mx-auto w-full space-y-4 lg:max-w-3xl">
      <div>
        <Link
          href="/body-parts"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Body parts
        </Link>

        <header className="mt-1 flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
              {bodyPart.name}
            </h1>
            {bodyPart.description && (
              <p className="mt-1 text-sm text-muted-foreground">{bodyPart.description}</p>
            )}
          </div>
          {!adding && (
            <button
              type="button"
              onClick={() => {
                setAdding(true);
                setAddError(null);
              }}
              className={btnPrimary}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add exercise
            </button>
          )}
        </header>
      </div>

      {adding && (
        <form onSubmit={handleAdd} noValidate className="glass space-y-4 p-4 sm:p-5">
          <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
            New exercise
          </h2>
          <div>
            <label htmlFor="new-ex-name" className="block text-xs font-medium text-muted-foreground">
              Name
            </label>
            <input
              id="new-ex-name"
              type="text"
              autoFocus
              placeholder="Bench press"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (addError) setAddError(null);
              }}
              aria-invalid={Boolean(addError)}
              className={`mt-1.5 ${inputClass}`}
            />
          </div>
          <div>
            <label htmlFor="new-ex-desc" className="block text-xs font-medium text-muted-foreground">
              Notes (optional)
            </label>
            <input
              id="new-ex-desc"
              type="text"
              placeholder="Flat barbell, pause at chest"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className={`mt-1.5 ${inputClass}`}
            />
          </div>
          <ErrorBanner message={addError} />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isAddingPending}
              onClick={() => {
                setAdding(false);
                setAddError(null);
              }}
              className={btnText}
            >
              Cancel
            </button>
            <button type="submit" disabled={isAddingPending} className={btnPrimary}>
              {isAddingPending ? "Adding…" : "Save"}
            </button>
          </div>
        </form>
      )}

      {exercises.length === 0 ? (
        <EmptyState
          title={`No ${bodyPart.name} exercises yet`}
          description="Add exercises here so you can log sets at the gym."
          actionLabel={!adding ? "Add exercise" : undefined}
          onAction={!adding ? () => setAdding(true) : undefined}
        />
      ) : (
        <section className="glass p-4 sm:p-5" aria-label={`${bodyPart.name} exercises`}>
          <ul className="divide-y divide-border">
            {exercises.map((ex) => {
              const isEditing = editingId === ex.id;
              const sessions = ex.session_count ?? 0;

              if (isEditing) {
                return (
                  <li key={ex.id} className="py-3 first:pt-0 last:pb-0">
                    <form onSubmit={(e) => handleEdit(e, ex)} noValidate className="space-y-3">
                      <div>
                        <label htmlFor={`edit-ex-name-${ex.id}`} className="block text-xs font-medium text-muted-foreground">
                          Name
                        </label>
                        <input
                          id={`edit-ex-name-${ex.id}`}
                          type="text"
                          autoFocus
                          value={editName}
                          onChange={(e) => {
                            setEditName(e.target.value);
                            if (editError) setEditError(null);
                          }}
                          aria-invalid={Boolean(editError)}
                          className={`mt-1 ${inputClass}`}
                        />
                      </div>
                      <div>
                        <label htmlFor={`edit-ex-desc-${ex.id}`} className="block text-xs font-medium text-muted-foreground">
                          Notes (optional)
                        </label>
                        <input
                          id={`edit-ex-desc-${ex.id}`}
                          type="text"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className={`mt-1 ${inputClass}`}
                        />
                      </div>
                      <ErrorBanner message={editError} />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={isEditPending}
                          onClick={() => setEditingId(null)}
                          className={btnText}
                        >
                          Cancel
                        </button>
                        <button type="submit" disabled={isEditPending} className={btnPrimary}>
                          {isEditPending ? "Saving…" : "Save"}
                        </button>
                      </div>
                    </form>
                  </li>
                );
              }

              return (
                <li key={ex.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                  <Link
                    href={`/exercises/${ex.id}`}
                    className="min-w-0 flex-1 py-1 focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <p className="truncate font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                      {ex.name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      {ex.last_performed_on
                        ? `Last done ${formatShortDate(ex.last_performed_on)}`
                        : "Never logged"}{" "}
                      · {sessions} {sessions === 1 ? "session" : "sessions"}
                    </p>
                  </Link>

                  <MoreMenu
                    label={`${ex.name} actions`}
                    items={[
                      { label: "Rename", onSelect: () => startEdit(ex) },
                      {
                        label: "Delete",
                        destructive: true,
                        onSelect: () => {
                          setDeleteTarget(ex);
                          setDeleteError(null);
                        },
                      },
                    ]}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Delete "${deleteTarget.name}"?` : ""}
        description={
          deleteTarget
            ? (deleteTarget.session_count ?? 0) > 0
              ? `This exercise has ${deleteTarget.session_count} logged ${deleteTarget.session_count === 1 ? "session" : "sessions"}. It and its history will be archived.`
              : "This exercise has no workout history and will be permanently removed."
            : ""
        }
        confirmLabel="Delete"
        pending={isDeletePending}
        error={deleteError}
        onConfirm={handleDelete}
        onClose={() => {
          if (!isDeletePending) setDeleteTarget(null);
        }}
      />
    </div>
  );
}

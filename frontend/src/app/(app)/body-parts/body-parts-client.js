"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { createBodyPart, deleteBodyPart, updateBodyPart } from "@/lib/data";
import ConfirmDialog from "@/components/confirm-dialog";
import MoreMenu from "@/components/more-menu";
import { btnPrimary, btnText, EmptyState, ErrorBanner, inputClass } from "@/components/ui";

export default function BodyPartsClient({ initialBodyParts }) {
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
      setAddError("Enter a body part name.");
      return;
    }
    setAddError(null);
    startAddTransition(async () => {
      const res = await createBodyPart({ name, description: newDesc.trim() || null });
      if (res?.error) {
        setAddError(res.error);
        return;
      }
      setNewName("");
      setNewDesc("");
      setAdding(false);
    });
  };

  const startEdit = (bp) => {
    setEditingId(bp.id);
    setEditName(bp.name ?? "");
    setEditDesc(bp.description ?? "");
    setEditError(null);
  };

  const handleEdit = (e, bp) => {
    e.preventDefault();
    const name = editName.trim();
    if (!name) {
      setEditError("Enter a body part name.");
      return;
    }
    setEditError(null);
    startEditTransition(async () => {
      const res = await updateBodyPart(bp.id, {
        name,
        description: editDesc.trim() || null,
        sort_order: bp.sort_order,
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
      const res = await deleteBodyPart(deleteTarget.id);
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
          href="/exercises"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Exercises
        </Link>

        <header className="mt-1 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h1 className="font-heading text-3xl font-semibold tracking-[-0.01em] text-foreground">
            Body parts
          </h1>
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
              Add body part
            </button>
          )}
        </header>
      </div>

      {adding && (
        <form onSubmit={handleAdd} noValidate className="glass space-y-4 p-4 sm:p-5">
          <h2 className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
            New body part
          </h2>
          <div>
            <label htmlFor="new-bp-name" className="block text-xs font-medium text-muted-foreground">
              Name
            </label>
            <input
              id="new-bp-name"
              type="text"
              autoFocus
              placeholder="Chest"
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
            <label htmlFor="new-bp-desc" className="block text-xs font-medium text-muted-foreground">
              Description (optional)
            </label>
            <input
              id="new-bp-desc"
              type="text"
              placeholder="Pecs and pressing movements"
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

      {initialBodyParts.length === 0 ? (
        <EmptyState
          title="No body parts yet"
          description="Add your first body part (Chest, Back, Legs) to organize exercises."
          actionLabel={!adding ? "Add body part" : undefined}
          onAction={!adding ? () => setAdding(true) : undefined}
        />
      ) : (
        <section className="glass p-4 sm:p-5" aria-label="Body parts list">
          <ul className="divide-y divide-border">
            {initialBodyParts.map((bp) => {
              const isEditing = editingId === bp.id;
              const count = bp.exercise_count ?? 0;

              if (isEditing) {
                return (
                  <li key={bp.id} className="py-3 first:pt-0 last:pb-0">
                    <form onSubmit={(e) => handleEdit(e, bp)} noValidate className="space-y-3">
                      <div>
                        <label htmlFor={`edit-bp-name-${bp.id}`} className="block text-xs font-medium text-muted-foreground">
                          Name
                        </label>
                        <input
                          id={`edit-bp-name-${bp.id}`}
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
                        <label htmlFor={`edit-bp-desc-${bp.id}`} className="block text-xs font-medium text-muted-foreground">
                          Description (optional)
                        </label>
                        <input
                          id={`edit-bp-desc-${bp.id}`}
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
                <li key={bp.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                  <Link
                    href={`/body-parts/${bp.id}`}
                    className="min-w-0 flex-1 py-1 focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
                        {bp.name}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {count} {count === 1 ? "exercise" : "exercises"}
                      </span>
                    </div>
                    {bp.description && (
                      <p className="mt-0.5 text-sm text-muted-foreground">{bp.description}</p>
                    )}
                  </Link>

                  <MoreMenu
                    label={`${bp.name} actions`}
                    items={[
                      { label: "Rename", onSelect: () => startEdit(bp) },
                      {
                        label: "Delete",
                        destructive: true,
                        onSelect: () => {
                          setDeleteTarget(bp);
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
            ? deleteTarget.exercise_count > 0
              ? `${deleteTarget.exercise_count} ${deleteTarget.exercise_count === 1 ? "exercise" : "exercises"} and their history will be archived.`
              : "This body part has no exercises and will be permanently removed."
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

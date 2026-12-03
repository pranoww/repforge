"use client";

import { useEffect, useId, useRef } from "react";
import { btnDanger, btnPrimary, btnSecondary, ErrorBanner } from "./ui";

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  destructive = true,
  pending = false,
  error = null,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        if (pending) {
          e.preventDefault();
          return;
        }
        onClose();
      }}
      onClick={(e) => {
        if (!pending && e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="glass m-auto w-[calc(100%-2rem)] max-w-sm p-5 text-card-foreground backdrop:bg-black/70"
    >
      <h2 id={titleId} className="font-heading text-xl font-semibold tracking-[-0.01em] text-foreground">
        {title}
      </h2>
      {description && (
        <p id={descId} className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      <ErrorBanner message={error} className="mt-4" />
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled={pending}
          onClick={onClose}
          className={btnSecondary}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={onConfirm}
          className={destructive ? btnDanger : btnPrimary}
        >
          {pending ? "Please wait…" : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

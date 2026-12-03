"use client";

import { useEffect, useRef } from "react";
import BodyPartProgressPanel from "./body-part-progress-panel";

export default function BodyPartSheetDialog({ bodyPart, serverToday, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${bodyPart.name} progress`}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="glass m-0 mt-auto max-h-[85dvh] w-full max-w-full overflow-y-auto rounded-b-none p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-card-foreground backdrop:bg-black/70"
    >
      <BodyPartProgressPanel
        key={bodyPart.id}
        bodyPart={bodyPart}
        serverToday={serverToday}
        onClose={onClose}
        inDialog
      />
    </dialog>
  );
}

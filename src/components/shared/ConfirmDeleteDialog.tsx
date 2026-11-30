"use client";

import { ConfirmDialog, type ConfirmDialogProps } from "./ConfirmDialog";

type ConfirmDeleteDialogProps = Pick<ConfirmDialogProps, "onConfirm" | "trigger" | "open" | "onOpenChange"> & {
  /** What's being deleted, named the way the user knows it, e.g. "project BX-100". */
  thing: string;
  /** What else goes with it. */
  consequence: string;
};

/** Confirmation before deleting something: names it and says what's lost. */
export function ConfirmDeleteDialog({ thing, consequence, ...props }: ConfirmDeleteDialogProps) {
  return (
    <ConfirmDialog
      title={`Delete ${thing}?`}
      text={consequence}
      confirmLabel={`Delete ${thing}`}
      destructive
      {...props}
    />
  );
}

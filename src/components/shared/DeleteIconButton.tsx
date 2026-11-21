"use client";

import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type DeleteIconButtonProps = Omit<React.ComponentProps<typeof Button>, "children" | "variant" | "size"> & {
  /** Says what's deleted, e.g. "Delete row 3". */
  label: string;
};

/** A small, quiet 🗑 button that turns red on hover. Give its size (and any hover reveal) in className. */
export function DeleteIconButton({ label, title, className, ...props }: DeleteIconButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={title ?? label}
      className={cn("size-6 text-muted-foreground hover:text-destructive", className)}
      {...props}
    >
      <Trash2 aria-hidden />
    </Button>
  );
}

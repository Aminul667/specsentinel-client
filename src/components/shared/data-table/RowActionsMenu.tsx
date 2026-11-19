"use client";

import { MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

type RowActionsMenuProps = {
  /** Names the row for screen readers, e.g. "Actions for BX-100". */
  label: string;
  /** `DropdownMenuItem`s, separators and so on. */
  children: React.ReactNode;
};

/** The ⋯ button at the end of a table row, opening that row's actions. */
export function RowActionsMenu({ label, children }: RowActionsMenuProps) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label={label} title="Actions">
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

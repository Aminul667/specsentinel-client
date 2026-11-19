"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

/** The bordered, rounded frame around a list table (and its pagination). */
export function DataTableFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("overflow-hidden rounded-xl border bg-card", className)}>{children}</div>;
}

type ClickableTableRowProps = Omit<React.ComponentProps<typeof TableRow>, "onClick"> & {
  /** Opens the row's item. Its first cell should also hold a link to it, for keyboard users. */
  onOpen: () => void;
};

/**
 * A row that opens its item when clicked anywhere, except on its own links and buttons
 * and inside menus or dialogs rendered from it (React passes their clicks up through portals).
 */
export function ClickableTableRow({ onOpen, className, ...props }: ClickableTableRowProps) {
  return (
    <TableRow
      className={cn("group cursor-pointer", className)}
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (!event.currentTarget.contains(target) || target.closest("a, button, [role=menuitem]")) return;
        onOpen();
      }}
      {...props}
    />
  );
}

/** The link in a row's first cell: the item's name, highlighted when the row is hovered. */
export const ROW_LINK_CLASS =
  "w-fit max-w-full truncate rounded-sm font-medium outline-none group-hover:text-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Placeholder rows while a table loads. `cells` gives each column's cell classes
 * (match the real columns' responsive `hidden … :table-cell`), so nothing shifts.
 */
export function SkeletonRows({ count = 4, cells }: { count?: number; cells: string[] }) {
  return Array.from({ length: count }, (_, row) => (
    <TableRow key={row} className="hover:bg-transparent">
      {cells.map((cellClass, index) => (
        <TableCell key={index} className={cellClass}>
          {index === 0 ? (
            <div className="grid gap-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-44 max-w-full" />
            </div>
          ) : index === cells.length - 1 ? (
            <Skeleton className="ml-auto size-8 rounded-md" />
          ) : (
            <Skeleton className="h-4 w-16" />
          )}
        </TableCell>
      ))}
    </TableRow>
  ));
}

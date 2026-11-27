import { CollapsibleCard } from "@/components/shared/CollapsibleCard";

type TableCardProps = {
  title: string;
  marker?: React.ReactNode;
  rowCount: number;
  /** More controls beside the row count, e.g. a group's menu. */
  actions?: React.ReactNode;
  /** The table. */
  children: React.ReactNode;
};

/**
 * A workspace table in a collapsible card (open at first), with its row count. Clips without
 * becoming a scroll box, so the table's header can stick under the top bar.
 */
export function TableCard({ title, marker, rowCount, actions, children }: TableCardProps) {
  const rows = rowCount === 1 ? "1 row" : `${rowCount} rows`;
  return (
    <CollapsibleCard
      title={title}
      marker={marker}
      summary={rows}
      defaultOpen
      className="overflow-clip"
      actions={
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground tabular-nums">{rows}</span>
          {actions}
        </div>
      }
    >
      {children}
    </CollapsibleCard>
  );
}

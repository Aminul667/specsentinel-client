/** A section's heading inside a page (h3, under PageHeader's h2), with its actions on the right. */
export function SectionHeader({
  id,
  title,
  description,
  actions,
}: {
  /** Put on the heading, so the section can be labelled by it (`aria-labelledby`). */
  id?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="grid gap-1">
        <h3 id={id} className="text-lg font-semibold tracking-tight text-balance">
          {title}
        </h3>
        {description && <p className="text-sm text-muted-foreground text-pretty">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

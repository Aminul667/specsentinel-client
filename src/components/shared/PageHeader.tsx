import { cn } from "@/lib/utils";

type PageHeaderProps = {
  title: React.ReactNode;
  /** Small label above the title, e.g. "Project" or a status. */
  eyebrow?: React.ReactNode;
  description?: React.ReactNode;
  /** Buttons on the right (they wrap below the title on narrow screens). */
  actions?: React.ReactNode;
  className?: string;
};

/** Title block at the top of a signed-in page. One per page (it renders the h2). */
export function PageHeader({ title, eyebrow, description, actions, className }: PageHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-4", className)}>
      <div className="grid min-w-0 gap-1">
        {eyebrow && <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">{eyebrow}</div>}
        <h2 className="text-2xl font-semibold tracking-tight text-balance break-words">{title}</h2>
        {description && <div className="max-w-prose text-muted-foreground text-pretty">{description}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { cn } from "@/lib/utils";

type DashboardCardProps = {
  title: string;
  description?: string;
  /** Top right, e.g. a "View all" link. */
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

/** A dashboard card: its title (and what it shows), an optional link top right, its content. */
export function DashboardCard({ title, description, action, className, children }: DashboardCardProps) {
  return (
    <Card className={cn("h-full gap-4", className)}>
      <CardHeader className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-1">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {action}
      </CardHeader>
      <CardContent className="grid gap-3">{children}</CardContent>
    </Card>
  );
}

/** A card's content while it loads: `rows` bars of `height`. */
export function CardSkeleton({ rows = 3, height = "h-12", label }: { rows?: number; height?: string; label: string }) {
  return (
    <div className="grid gap-2" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className={cn("w-full", height)} />
      ))}
    </div>
  );
}

/** A card's content when its data couldn't load. */
export function CardLoadError({ error, what }: { error: unknown; what: string }) {
  return (
    <p role="alert" className="text-sm text-destructive">
      {getApiErrorMessage(error, `Couldn't load ${what}.`)}
    </p>
  );
}

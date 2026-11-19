import { Skeleton } from "@/components/ui/skeleton";

/** Loading state for detail pages: breadcrumbs, header, then content blocks. */
export function PageSkeleton({ label, blocks = 2 }: { label: string; blocks?: number }) {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6" aria-busy="true" aria-label={label}>
      <Skeleton className="h-4 w-64 max-w-full" />
      <div className="grid gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-72 max-w-full" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
      {Array.from({ length: blocks }, (_, index) => (
        <Skeleton key={index} className="h-48 w-full rounded-xl" />
      ))}
    </div>
  );
}

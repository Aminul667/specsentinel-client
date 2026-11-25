import { GitCompareArrows } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

type CompareLinkProps = Omit<React.ComponentProps<typeof Button>, "asChild" | "children"> & {
  specId: string;
  /** The version to look at; it's compared with the one before it. */
  number: number;
  children?: React.ReactNode;
};

/** "Compare with vN-1": what changed in a version since the one before (none for v1). */
export function CompareLink({ specId, number, children, ...props }: CompareLinkProps) {
  if (number < 2) return null;
  return (
    <Button asChild {...props}>
      <Link href={`/specs/${specId}/versions/${number}/compare?base=${number - 1}`}>
        <GitCompareArrows aria-hidden />
        {children ?? `Compare with v${number - 1}`}
      </Link>
    </Button>
  );
}

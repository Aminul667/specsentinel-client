import { GitCompareArrows } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { comparePath } from "../versionLinks";

type CompareLinkProps = Omit<React.ComponentProps<typeof Button>, "asChild" | "children"> & {
  specId: string;
  /** The version to look at; it's compared with the one before it. */
  number: number;
  /** The specification's first version number (it has nothing before it). */
  startVersion: number;
  children?: React.ReactNode;
};

/** "Compare with vN-1": what changed in a version since the one before (none for the first). */
export function CompareLink({ specId, number, startVersion, children, ...props }: CompareLinkProps) {
  if (number <= startVersion) return null;
  return (
    <Button asChild {...props}>
      <Link href={comparePath(specId, number)}>
        <GitCompareArrows aria-hidden />
        {children ?? `Compare with v${number - 1}`}
      </Link>
    </Button>
  );
}

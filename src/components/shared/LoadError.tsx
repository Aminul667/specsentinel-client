import { FileQuestion, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/fetcher";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { EmptyState } from "./EmptyState";

type LoadErrorProps = {
  error: unknown;
  /** e.g. "project", "study", "specification" */
  thing: string;
  backHref: string;
  backLabel: string;
  onRetry?: () => void;
};

/**
 * Shown when a page's main data can't load. 404 covers both "doesn't exist" and "not
 * shared with you" (the API doesn't distinguish them, on purpose).
 */
export function LoadError({ error, thing, backHref, backLabel, onRetry }: LoadErrorProps) {
  const back = (
    <Button variant="outline" asChild>
      <Link href={backHref}>{backLabel}</Link>
    </Button>
  );

  if (error instanceof ApiError && error.status === 404) {
    return (
      <EmptyState
        icon={FileQuestion}
        title={`This ${thing} isn't available`}
        text={`It may have been deleted, or it hasn't been shared with you. Ask its owner to invite you if you need access.`}
        action={back}
      />
    );
  }

  return (
    <EmptyState
      icon={TriangleAlert}
      title={`Couldn't load this ${thing}`}
      text={getApiErrorMessage(error)}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          {onRetry && <Button onClick={onRetry}>Try again</Button>}
          {back}
        </div>
      }
    />
  );
}

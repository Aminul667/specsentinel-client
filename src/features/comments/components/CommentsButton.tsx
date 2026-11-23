import { MessageSquare } from "lucide-react";

import { Button } from "@/components/ui/button";

type CommentsButtonProps = Omit<React.ComponentProps<typeof Button>, "children"> & {
  /** Shown as a count when there are any. */
  openThreads: number;
};

/** Opens the comments panel on every thread, with the number still open. */
export function CommentsButton({ openThreads, ...props }: CommentsButtonProps) {
  return (
    <Button {...props}>
      <MessageSquare aria-hidden />
      Comments
      {openThreads > 0 && (
        <span className="rounded-md bg-info px-1.5 text-xs text-info-foreground tabular-nums">
          {openThreads}
          <span className="sr-only"> open</span>
        </span>
      )}
    </Button>
  );
}

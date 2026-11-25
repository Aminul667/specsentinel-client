import { MessageSquare } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { OPEN_BADGE } from "../styles";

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
        <span className={cn("rounded-md px-1.5 text-xs tabular-nums", OPEN_BADGE)}>
          {openThreads}
          <span className="sr-only"> open</span>
        </span>
      )}
    </Button>
  );
}

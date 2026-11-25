"use client";

import { ArrowLeft, MessageSquare } from "lucide-react";
import { useState } from "react";

import type { SpecVersionRead, ThreadRead } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { type CommentTarget, filterThreads, isOpen, sameTarget, type ThreadFilter, targetLabel } from "../threads";
import { useThreadActions } from "../useThreadActions";
import { CommentForm } from "./CommentForm";
import { ThreadView } from "./ThreadView";

type CommentsPanelProps = {
  specId: string;
  version: SpecVersionRead;
  threads: ThreadRead[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The cell or row shown; null lists every thread. */
  target: CommentTarget | null;
  onTargetChange: (target: CommentTarget | null) => void;
  /** A thread opened from a link to it (outlined). */
  highlightedThreadId?: string | null;
};

const FILTERS: { value: ThreadFilter; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "all", label: "All" },
];

// The panel's width, and the room a page leaves for it on wide screens (keep the two equal)
// 32rem, 36rem on wide screens. Same `data-[side=right]` prefix as the Sheet's own width classes,
// or theirs (more specific) win
const PANEL_WIDTH = "data-[side=right]:w-full data-[side=right]:sm:max-w-lg data-[side=right]:xl:max-w-xl";
/** For a page's main column while the panel is open: on wide screens, it ends where the panel starts. */
// (w-auto: a full-width column plus the margin would run under the panel instead of shrinking)
export const ROOM_FOR_PANEL = "lg:w-auto lg:mr-[32rem] xl:mr-[36rem]";

/** The side panel with a cell's (or row's) threads and a new comment, or all threads filtered. */
export function CommentsPanel({
  specId,
  version,
  threads,
  open,
  onOpenChange,
  target,
  onTargetChange,
  highlightedThreadId,
}: CommentsPanelProps) {
  const canComment = version.permissions.includes("comment");
  const actions = useThreadActions(specId, version.number, canComment);

  return (
    // Not modal: the table stays visible and usable beside it (pick another cell's marker,
    // scroll, read the cell while writing). Esc or × closes it; clicks outside don't.
    <Sheet modal={false} open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn("gap-0", PANEL_WIDTH)}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <SheetHeader className="border-b">
          <SheetTitle>Comments</SheetTitle>
          <SheetDescription>
            {target ? targetLabel(version, target) : `Every thread on ${version.label}`}
          </SheetDescription>
        </SheetHeader>
        <div className="grid content-start gap-4 overflow-y-auto p-4">
          {target ? (
            <TargetThreads
              version={version}
              threads={threads.filter((thread) => sameTarget(thread, target))}
              target={target}
              actions={actions}
              canComment={canComment}
              highlightedThreadId={highlightedThreadId}
              onBack={() => onTargetChange(null)}
            />
          ) : (
            <AllThreads
              version={version}
              threads={threads}
              actions={actions}
              canComment={canComment}
              onSelect={onTargetChange}
            />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

type ListProps = {
  version: SpecVersionRead;
  threads: ThreadRead[];
  actions: ReturnType<typeof useThreadActions>;
  canComment: boolean;
};

function TargetThreads({
  version,
  threads,
  target,
  actions,
  canComment,
  highlightedThreadId,
  onBack,
}: ListProps & { target: CommentTarget; highlightedThreadId?: string | null; onBack: () => void }) {
  // Open ones first, each group oldest first
  const ordered = [...threads.filter(isOpen), ...threads.filter((thread) => !isOpen(thread))];
  return (
    <>
      <Button variant="ghost" size="sm" className="justify-self-start" onClick={onBack}>
        <ArrowLeft aria-hidden />
        All comments
      </Button>
      {ordered.map((thread) => (
        <ThreadView
          key={thread.id}
          thread={thread}
          actions={actions}
          canComment={canComment}
          highlighted={thread.id === highlightedThreadId}
        />
      ))}
      {canComment ? (
        <CommentForm
          label={ordered.length ? "New thread" : "Comment"}
          submitLabel="Comment"
          placeholder={target.columnId ? "About this cell…" : "About this whole row…"}
          people={actions.people}
          onSubmit={(comment) => actions.start(target, comment)}
        />
      ) : (
        ordered.length === 0 && <p className="text-sm text-muted-foreground">No comments here.</p>
      )}
      {!canComment && version.status === "approved" && (
        <p className="text-sm text-muted-foreground">This version is approved: its comments are kept as they are.</p>
      )}
    </>
  );
}

function AllThreads({
  version,
  threads,
  actions,
  canComment,
  onSelect,
}: ListProps & { onSelect: (target: CommentTarget) => void }) {
  const [filter, setFilter] = useState<ThreadFilter>("open");
  const shown = filterThreads(threads, filter);
  return (
    <>
      <div role="group" aria-label="Show" className="flex gap-1 rounded-lg bg-muted p-1">
        {FILTERS.map((item) => (
          <Button
            key={item.value}
            variant="ghost"
            size="sm"
            aria-pressed={filter === item.value}
            className={cn("flex-1", filter === item.value && "bg-background shadow-sm hover:bg-background")}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
            <span className="text-muted-foreground tabular-nums">{filterThreads(threads, item.value).length}</span>
          </Button>
        ))}
      </div>
      {shown.length === 0 ? (
        <div className="grid justify-items-center gap-2 py-8 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-accent text-accent-foreground">
            <MessageSquare className="size-5" aria-hidden />
          </span>
          <p className="text-sm font-medium">{filter === "open" ? "No open comments" : "No comments"}</p>
          <p className="max-w-xs text-sm text-muted-foreground">
            {canComment
              ? "Hover over a cell, or a row's number, and click the comment button to start one."
              : "Comments on the table's cells and rows show up here."}
          </p>
        </div>
      ) : (
        shown.map((thread) => (
          <ThreadView
            key={thread.id}
            thread={thread}
            actions={actions}
            canComment={canComment}
            heading={
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0"
                onClick={() => onSelect({ rowId: thread.rowId, columnId: thread.columnId })}
              >
                {targetLabel(version, thread)}
              </Button>
            }
          />
        ))
      )}
    </>
  );
}

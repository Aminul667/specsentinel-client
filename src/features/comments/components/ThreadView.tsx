"use client";

import { CircleCheck, Pencil, Reply, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import type { CommentBody, CommentRead, PersonRead, ThreadRead } from "@/api/generated/models";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks/useMe";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { splitMentions } from "../mentions";
import { OPEN_THREAD } from "../styles";
import { isOpen, replyTo } from "../threads";
import type { useThreadActions } from "../useThreadActions";
import { CommentForm } from "./CommentForm";

// Lines up with a comment's text: the avatar's width (size-8) plus the gap after it (gap-2.5)
const UNDER_TEXT = "pl-[2.625rem]";

type ThreadViewProps = {
  thread: ThreadRead;
  actions: ReturnType<typeof useThreadActions>;
  canComment: boolean;
  /** Above the comments, e.g. a link to the cell it's about. */
  heading?: React.ReactNode;
  /** Opened from a link to it (e.g. a mention email): outlined and scrolled into view. */
  highlighted?: boolean;
};

/** A thread: its comments in order, then reply and resolve (or reopen). */
export function ThreadView({ thread, actions, canComment, heading, highlighted }: ThreadViewProps) {
  const [replying, setReplying] = useState(false);
  const open = isOpen(thread);
  // A reply starts by @mentioning the person it answers
  const answering = replyTo(thread, useMe().data?.id);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ block: "nearest" });
  }, [highlighted]);

  const settle = async (resolved: boolean) => {
    try {
      await actions.setResolved(thread.id, resolved);
      toast.success(resolved ? "Thread resolved" : "Thread reopened");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  return (
    <article
      ref={ref}
      className={cn(
        "grid gap-3 rounded-lg border p-3",
        open ? OPEN_THREAD : "bg-muted/50",
        highlighted && "ring-2 ring-primary",
      )}
    >
      {(heading || !open) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {heading}
          {!open && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <CircleCheck className="size-3.5" aria-hidden />
              Resolved{thread.resolvedBy ? ` by ${thread.resolvedBy.name}` : ""}
            </span>
          )}
        </div>
      )}
      <ol className="grid gap-3">
        {thread.comments.map((comment, index) => (
          // Replies sit under the first comment's text
          <li key={comment.id} className={cn(index > 0 && UNDER_TEXT)}>
            <CommentItem
              comment={comment}
              canEdit={canComment && open}
              people={actions.people}
              onEdit={(edited) => actions.edit(thread.id, comment.id, edited)}
            />
          </li>
        ))}
      </ol>
      {canComment && (
        <div className={cn("grid", UNDER_TEXT)}>
          {open ? (
            replying ? (
              <CommentForm
                label="Reply"
                submitLabel="Reply"
                people={actions.people}
                defaultBody={answering ? `@${answering.name} ` : ""}
                defaultMentions={answering ? [answering] : []}
                onSubmit={async (reply) => {
                  await actions.reply(thread.id, reply);
                  setReplying(false);
                }}
                onCancel={() => setReplying(false)}
              />
            ) : (
              // Icon buttons in the bottom-right corner, named for screen readers and on hover
              <div className="flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Reply"
                  title="Reply"
                  onClick={() => setReplying(true)}
                >
                  <Reply aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Resolve"
                  title="Resolve"
                  disabled={actions.settling}
                  onClick={() => void settle(true)}
                >
                  <CircleCheck aria-hidden />
                </Button>
              </div>
            )
          ) : (
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Reopen"
                title="Reopen"
                disabled={actions.settling}
                onClick={() => void settle(false)}
              >
                <RotateCcw aria-hidden />
              </Button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

type CommentItemProps = {
  comment: CommentRead;
  canEdit: boolean;
  people: PersonRead[];
  onEdit: (comment: CommentBody) => Promise<unknown>;
};

/** One comment: who, when (and whether it was edited), the text; its author can edit it. */
function CommentItem({ comment, canEdit, people, onEdit }: CommentItemProps) {
  const me = useMe().data;
  const [editing, setEditing] = useState(false);
  const mine = Boolean(me && comment.author?.userId === me.id);

  if (editing) {
    return (
      <CommentForm
        label="Edit your comment"
        submitLabel="Save"
        people={people}
        defaultBody={comment.body}
        defaultMentions={comment.mentions}
        onSubmit={async (edited) => {
          await onEdit(edited);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }
  const author = comment.author ?? { name: "Deleted account" };
  return (
    <div className="flex gap-2.5">
      <UserAvatar user={author} className="mt-0.5" />
      <div className="grid min-w-0 flex-1 gap-1.5">
        <div className="flex items-start justify-between gap-2">
          {/* Who, then when on the line below */}
          <p className="grid min-w-0">
            <span className="truncate text-sm font-medium" title={comment.author?.email}>
              {author.name}
            </span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatDateTime(comment.createdAt)}
              {comment.editedAt && <span title={`Edited ${formatDateTime(comment.editedAt)}`}> · edited</span>}
            </span>
          </p>
          {mine && canEdit && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Edit your comment"
              title="Edit"
              onClick={() => setEditing(true)}
            >
              <Pencil aria-hidden />
            </Button>
          )}
        </div>
        <p className="text-sm whitespace-pre-line text-pretty">
          {splitMentions(comment.body, comment.mentions ?? []).map((part, index) =>
            part.mention ? (
              <span key={index} className="font-medium text-primary" title={part.mention.email}>
                {part.text}
              </span>
            ) : (
              part.text
            ),
          )}
        </p>
      </div>
    </div>
  );
}

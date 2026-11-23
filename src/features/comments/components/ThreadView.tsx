"use client";

import { CircleCheck, Pencil, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import type { CommentRead, ThreadRead } from "@/api/generated/models";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks/useMe";
import { getApiErrorMessage } from "@/lib/api/getApiErrorMessage";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { isOpen } from "../threads";
import type { useThreadActions } from "../useThreadActions";
import { CommentForm } from "./CommentForm";

type ThreadViewProps = {
  thread: ThreadRead;
  actions: ReturnType<typeof useThreadActions>;
  canComment: boolean;
  /** Above the comments, e.g. a link to the cell it's about. */
  heading?: React.ReactNode;
};

/** A thread: its comments in order, then reply and resolve (or reopen). */
export function ThreadView({ thread, actions, canComment, heading }: ThreadViewProps) {
  const [replying, setReplying] = useState(false);
  const open = isOpen(thread);

  const settle = async (resolved: boolean) => {
    try {
      await actions.setResolved(thread.id, resolved);
      toast.success(resolved ? "Thread resolved" : "Thread reopened");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  return (
    <article className={cn("grid gap-3 rounded-lg border p-3", !open && "bg-muted/50")}>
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
        {thread.comments.map((comment) => (
          <li key={comment.id}>
            <CommentItem
              comment={comment}
              canEdit={canComment && open}
              onEdit={(body) => actions.edit(thread.id, comment.id, body)}
            />
          </li>
        ))}
      </ol>
      {canComment &&
        (open ? (
          replying ? (
            <CommentForm
              label="Reply"
              submitLabel="Reply"
              onSubmit={async (body) => {
                await actions.reply(thread.id, body);
                setReplying(false);
              }}
              onCancel={() => setReplying(false)}
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setReplying(true)}>
                Reply
              </Button>
              <Button variant="ghost" size="sm" disabled={actions.settling} onClick={() => void settle(true)}>
                <CircleCheck aria-hidden />
                Resolve
              </Button>
            </div>
          )
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="justify-self-start"
            disabled={actions.settling}
            onClick={() => void settle(false)}
          >
            <RotateCcw aria-hidden />
            Reopen
          </Button>
        ))}
    </article>
  );
}

type CommentItemProps = { comment: CommentRead; canEdit: boolean; onEdit: (body: string) => Promise<unknown> };

/** One comment: who, when (and whether it was edited), the text; its author can edit it. */
function CommentItem({ comment, canEdit, onEdit }: CommentItemProps) {
  const me = useMe().data;
  const [editing, setEditing] = useState(false);
  const mine = Boolean(me && comment.author?.userId === me.id);

  if (editing) {
    return (
      <CommentForm
        label="Edit your comment"
        submitLabel="Save"
        defaultBody={comment.body}
        onSubmit={async (body) => {
          await onEdit(body);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    );
  }
  return (
    <div className="grid gap-1">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm">
          <span className="font-medium">{comment.author?.name ?? "Deleted account"}</span>{" "}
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
      <p className="text-sm whitespace-pre-line text-pretty">{comment.body}</p>
    </div>
  );
}

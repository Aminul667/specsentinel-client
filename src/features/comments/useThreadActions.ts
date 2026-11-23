"use client";

import { useQueryClient } from "@tanstack/react-query";

import {
  getCommentsListThreadsQueryKey,
  useCommentsEditComment,
  useCommentsReopenThread,
  useCommentsReplyToThread,
  useCommentsResolveThread,
  useCommentsStartThread,
} from "@/api/generated/endpoints/comments/comments";
import type { CommentTarget } from "./threads";

/** Everything you can do with a version's comments; each refreshes its thread list. */
export function useThreadActions(specId: string, number: number) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: getCommentsListThreadsQueryKey(specId, number) });
  const start = useCommentsStartThread();
  const reply = useCommentsReplyToThread();
  const edit = useCommentsEditComment();
  const resolve = useCommentsResolveThread();
  const reopen = useCommentsReopenThread();
  const version = { specId, number };

  return {
    start: async (target: CommentTarget, body: string) => {
      await start.mutateAsync({ ...version, data: { ...target, body } });
      await refresh();
    },
    reply: async (threadId: string, body: string) => {
      await reply.mutateAsync({ ...version, threadId, data: { body } });
      await refresh();
    },
    edit: async (threadId: string, commentId: string, body: string) => {
      await edit.mutateAsync({ ...version, threadId, commentId, data: { body } });
      await refresh();
    },
    setResolved: async (threadId: string, resolved: boolean) => {
      await (resolved ? resolve : reopen).mutateAsync({ ...version, threadId });
      await refresh();
    },
    settling: resolve.isPending || reopen.isPending,
  };
}

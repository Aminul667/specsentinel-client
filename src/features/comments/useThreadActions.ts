"use client";

import { useQueryClient } from "@tanstack/react-query";

import {
  getCommentsListThreadsQueryKey,
  useCommentsEditComment,
  useCommentsListMentionablePeople,
  useCommentsReopenThread,
  useCommentsReplyToThread,
  useCommentsResolveThread,
  useCommentsStartThread,
} from "@/api/generated/endpoints/comments/comments";
import type { CommentBody } from "@/api/generated/models";
import type { CommentTarget } from "./threads";

/**
 * Everything you can do with a version's comments (each refreshes its thread list), and
 * who you can @mention (loaded only for people who can comment).
 */
export function useThreadActions(specId: string, number: number, canComment: boolean) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: getCommentsListThreadsQueryKey(specId, number) });
  const people = useCommentsListMentionablePeople(specId, { query: { enabled: canComment } });
  const start = useCommentsStartThread();
  const reply = useCommentsReplyToThread();
  const edit = useCommentsEditComment();
  const resolve = useCommentsResolveThread();
  const reopen = useCommentsReopenThread();
  const version = { specId, number };

  return {
    people: people.data ?? [],
    start: async (target: CommentTarget, comment: CommentBody) => {
      await start.mutateAsync({ ...version, data: { ...target, ...comment } });
      await refresh();
    },
    reply: async (threadId: string, comment: CommentBody) => {
      await reply.mutateAsync({ ...version, threadId, data: comment });
      await refresh();
    },
    edit: async (threadId: string, commentId: string, comment: CommentBody) => {
      await edit.mutateAsync({ ...version, threadId, commentId, data: comment });
      await refresh();
    },
    setResolved: async (threadId: string, resolved: boolean) => {
      await (resolved ? resolve : reopen).mutateAsync({ ...version, threadId });
      await refresh();
    },
    settling: resolve.isPending || reopen.isPending,
  };
}

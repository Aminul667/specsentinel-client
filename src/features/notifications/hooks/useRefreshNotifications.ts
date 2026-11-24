"use client";

import { useQueryClient } from "@tanstack/react-query";

/** Refetch every notifications query (unread count, list, settings). */
export function useRefreshNotifications() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({
      predicate: (query) => String(query.queryKey[0]).startsWith("/v1/notifications"),
    });
}

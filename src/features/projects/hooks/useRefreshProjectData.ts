"use client";

import { useQueryClient } from "@tanstack/react-query";

// /v1/reviews: what waits for your review changes with submitting and deciding
const PROJECT_DATA_PREFIXES = ["/v1/projects", "/v1/studies", "/v1/specs", "/v1/reviews"];

/**
 * After creating, changing or deleting a project, study or specification: refetch every
 * cached list and detail of those (counts, recent specs and breadcrumbs all depend on each
 * other, so refreshing them together keeps every screen consistent).
 */
export function useRefreshProjectData() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({
      predicate: (query) => {
        const key = query.queryKey[0];
        return typeof key === "string" && PROJECT_DATA_PREFIXES.some((prefix) => key.startsWith(prefix));
      },
    });
}

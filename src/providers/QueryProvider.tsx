"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useEffect, useState } from "react";

import { getAuthMeQueryKey } from "@/api/generated/endpoints/auth/auth";
import { ApiError, onSessionExpired } from "@/lib/api/fetcher";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000,
        // Retry only network/server errors, never 4xx (they won't fix themselves)
        retry: (failureCount, error) =>
          failureCount < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  });
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  // One client per browser session (useState keeps it stable across renders)
  const [queryClient] = useState(makeQueryClient);

  // When the session can't be refreshed: mark the user signed out and drop other
  // cached user data. (Not clear(): the navbar's /me query would refetch and loop.)
  // On signed-in pages, RequireSignedIn then sends the user to /login?next=…
  useEffect(
    () =>
      onSessionExpired(() => {
        const meKey = getAuthMeQueryKey();
        queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== meKey[0] });
        queryClient.setQueryData(meKey, null);
      }),
    [queryClient],
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

"use client";

import { useQuery } from "@tanstack/react-query";

import { authMe, getAuthMeQueryKey } from "@/api/generated/endpoints/auth/auth";
import type { CurrentUser } from "@/api/generated/models";
import { ApiError } from "@/lib/api/fetcher";

/**
 * The signed-in user, or `null` when nobody is signed in.
 *
 * Shared cache entry: sign-in, sign-up and verify-email write the user into it
 * (`setQueryData(getAuthMeQueryKey(), user)`); sign-out and an expired session
 * set it to null.
 */
export function useMe() {
  return useQuery<CurrentUser | null>({
    queryKey: getAuthMeQueryKey(),
    queryFn: async ({ signal }) => {
      try {
        return await authMe({ signal });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

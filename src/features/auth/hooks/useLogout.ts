"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { getAuthMeQueryKey, useAuthLogout } from "@/api/generated/endpoints/auth/auth";

/** Signs out on this device, clears cached user data and goes to `redirectTo` (the home page). */
export function useLogout(redirectTo = "/") {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useAuthLogout({
    mutation: {
      // Logout always succeeds on the backend; clear locally even if the request failed
      onSettled: () => {
        queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== getAuthMeQueryKey()[0] });
        queryClient.setQueryData(getAuthMeQueryKey(), null);
        toast.success("You're signed out");
        router.push(redirectTo);
        router.refresh();
      },
    },
  });
}

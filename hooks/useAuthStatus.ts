import { useQuery } from "@tanstack/react-query";

import {
  getErrorMessages,
  getErrorStatusCode,
} from "@/error-messages";
import type { AuthState } from "@/helpers/auth";
import { fetchCurrentUser } from "@/helpers/user";
import { ME } from "@/lib/query-client";

const getAuthRestoreErrorMessage = getErrorMessages("authRestore");

export function useAuthStatus(): AuthState {
  const { data, error } = useQuery({
    queryKey: ME,
    queryFn: fetchCurrentUser,
    staleTime: Infinity,
    refetchOnWindowFocus: "always",
    gcTime: Infinity,
  });

  if (data === null) return { status: "unauthenticated" };
  if (data) return { status: "authenticated" };
  if (error) {
    return {
      status: "error",
      message: getAuthRestoreErrorMessage(getErrorStatusCode(error)),
    };
  }

  return { status: "restoring" };
}

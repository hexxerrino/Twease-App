import { hashKey } from "@tanstack/react-query";

import {
  ME,
  PROTECTED_QUERY_KEY,
  queryClient,
  SESSION_NOTICE,
} from "@/lib/query-client";

export type SessionEndReason = "expired" | "logout" | "missing";
export type SessionNotice = "expired" | null;

export function clearSessionNotice(): void {
  queryClient.setQueryData<SessionNotice>(SESSION_NOTICE, null);
}

export async function handleSessionEnd(
  reason: SessionEndReason,
): Promise<void> {
  const hadAuthenticatedUser = queryClient.getQueryData(ME) != null;

  await queryClient.cancelQueries({ queryKey: PROTECTED_QUERY_KEY });

  queryClient.removeQueries({
    queryKey: PROTECTED_QUERY_KEY,
    predicate: (query) => query.queryHash !== hashKey(ME),
  });

  queryClient.setQueryData(ME, null);

  if (reason === "logout") {
    clearSessionNotice();

    return;
  }

  if (reason === "expired" || hadAuthenticatedUser) {
    queryClient.setQueryData<SessionNotice>(SESSION_NOTICE, "expired");
  }
}

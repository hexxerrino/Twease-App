import {
  MutationCache,
  QueryCache,
  QueryClient,
} from "@tanstack/react-query";

export const PROTECTED_QUERY_KEY = ["protected"] as const;
export const ME = [...PROTECTED_QUERY_KEY, "me"] as const;
export const MATCHES = [...PROTECTED_QUERY_KEY, "matches"] as const;
export const LIKES = [...PROTECTED_QUERY_KEY, "likes"] as const;
export const CONVERSATIONS = [...PROTECTED_QUERY_KEY, "conversations"] as const;
export const MESSAGES = [...PROTECTED_QUERY_KEY, "messages"] as const;
export const conversationMessagesKey = (id: string) => [...MESSAGES, id] as const;
export const MAGIC_LINK_CONFIRMATION = ["magic-link-confirmation"] as const;
export const SESSION_NOTICE = ["session-notice"] as const;
export const DISCOVERY_PREFERENCES = [
  ...PROTECTED_QUERY_KEY,
  "discovery-preferences",
] as const;

function reportQueryError(error: Error): void {
  console.error("Query operation failed", error);
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: reportQueryError }),
  mutationCache: new MutationCache({ onError: reportQueryError }),
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 60_000,
    },
  },
});

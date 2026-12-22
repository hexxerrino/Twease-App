import { queryOptions, useMutation, useMutationState, useQuery } from "@tanstack/react-query";

import {
  fetchLikes,
  fetchMatches,
  type InboxItem,
  markLikesSeen,
  markMatchSeen,
} from "@/helpers/inbox";
import { LIKES, MATCHES, queryClient } from "@/lib/query-client";

const MARK_MATCH_SEEN = [...MATCHES, "seen"] as const;

export const matchesQuery = queryOptions({ queryKey: MATCHES, queryFn: fetchMatches });
export const likesQuery = queryOptions({ queryKey: LIKES, queryFn: fetchLikes });

export function useMatches() {
  return useQuery(matchesQuery);
}

export function useLikes(enabled = true) {
  return useQuery({ ...likesQuery, enabled });
}

export function useMarkMatchSeen() {
  return useMutation({
    mutationKey: MARK_MATCH_SEEN,
    mutationFn: markMatchSeen,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: MATCHES });
      queryClient.setQueryData<InboxItem[]>(MATCHES, (items) =>
        items?.map((item) => item.id === id ? { ...item, unseen: false } : item),
      );
    },
    onError: (_error, id) => {
      queryClient.setQueryData<InboxItem[]>(MATCHES, (items) =>
        items?.map((item) => item.id === id ? { ...item, unseen: true } : item),
      );
    },
    onSuccess: async (_result, id) => {
      await queryClient.cancelQueries({ queryKey: MATCHES });
      queryClient.setQueryData<InboxItem[]>(MATCHES, (items) =>
        items?.map((item) => item.id === id ? { ...item, unseen: false } : item),
      );
      void queryClient.invalidateQueries({ queryKey: MATCHES });
    },
  });
}

export function usePendingMatchDismissals() {
  return useMutationState({
    filters: { mutationKey: MARK_MATCH_SEEN, status: "pending" },
    select: (mutation) => mutation.state.variables,
  });
}

export function useMarkLikesSeen() {
  return useMutation({
    mutationFn: markLikesSeen,
    onSuccess: (_result, ids) => {
      const seenIds = new Set(ids);

      queryClient.setQueryData<InboxItem[]>(LIKES, (items) =>
        items?.map((item) => seenIds.has(item.id) ? { ...item, unseen: false } : item),
      );
    },
  });
}

import { type InfiniteData, queryOptions, useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";

import {
  fetchConversations,
  fetchMessages,
  markConversationRead,
  type MessagePage,
  type OutgoingMessage,
  sendMessage,
} from "@/helpers/chat";
import { CONVERSATIONS, conversationMessagesKey, queryClient } from "@/lib/query-client";

export const conversationsQuery = queryOptions({
  queryKey: CONVERSATIONS,
  queryFn: ({ signal }) => fetchConversations(signal),
});

export function useConversations(enabled = true) {
  return useQuery({ ...conversationsQuery, enabled });
}

export function useMessages(id: string) {
  return useInfiniteQuery({
    queryKey: conversationMessagesKey(id),
    queryFn: ({ pageParam, signal }) => fetchMessages(id, pageParam, signal),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: Boolean(id),
  });
}

export function useSendMessage(id: string) {
  const queryKey = conversationMessagesKey(id);

  return useMutation({
    mutationFn: (message: OutgoingMessage) => sendMessage(id, message),
    onSuccess: (message) => {
      queryClient.setQueryData<InfiniteData<MessagePage>>(queryKey, (data) => {
        const first = data?.pages[0];
        if (!data || !first || first.messages.some((item) => item.id === message.id)) return data;

        return {
          ...data,
          pages: [{ ...first, messages: [message, ...first.messages] }, ...data.pages.slice(1)],
        };
      });
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS });
    },
  });
}

export function useReadConversation(id: string) {
  const queryKey = conversationMessagesKey(id);

  return useMutation({
    mutationFn: (throughSequence: number) => markConversationRead(id, throughSequence),
    onSuccess: (_result, throughSequence) => {
      queryClient.setQueryData<InfiniteData<MessagePage>>(queryKey, (data) => data && ({
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          conversation: {
            ...page.conversation,
            readThroughSequence: Math.max(page.conversation.readThroughSequence, throughSequence),
          },
        })),
      }));
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS });
    },
  });
}

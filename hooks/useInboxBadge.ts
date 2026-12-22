import { useConversations } from "./useChat";
import { useLikes } from "./useInbox";

export function useInboxBadge(enabled: boolean) {
  const { data: likes } = useLikes(enabled);
  const { data: conversations } = useConversations(enabled);
  const unseenLikes = likes?.filter((like) => like.unseen).length ?? 0;
  const unreadMessages = conversations?.reduce((total, item) => total + item.unreadCount, 0) ?? 0;

  return unseenLikes + unreadMessages;
}

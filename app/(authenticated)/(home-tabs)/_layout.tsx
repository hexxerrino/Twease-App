import { Redirect, Tabs } from "expo-router";
import { useUserFields } from "@/hooks/useUserFields";
import { useLikes } from "@/hooks/useInbox";
import { useConversations } from "@/hooks/useChat";

const PROFILE_STATUS_FIELDS = ["profileCompleted", "profileSkipped"] as const;

export default function HomeLayout() {
  const { data: user } = useUserFields(PROFILE_STATUS_FIELDS);
  const enabled = Boolean(user?.profileCompleted || user?.profileSkipped);
  const { data: likes } = useLikes(enabled);
  const { data: conversations } = useConversations(enabled);
  const unseenLikes = likes?.filter((like) => like.unseen).length ?? 0;
  const unreadMessages = conversations?.reduce((total, item) => total + item.unreadCount, 0) ?? 0;

  if (!user) return null;
  if (!user.profileCompleted && !user.profileSkipped) {
    return <Redirect href="/profile-setup" />;
  }

  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="chats" options={{ tabBarBadge: (unseenLikes + unreadMessages) || undefined }} />
      <Tabs.Screen name="media" />
    </Tabs>
  );
}

import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { palette, paperStyles } from "@/components/palette";
import { likesQuery, matchesQuery, useLikes, useMarkLikesSeen, useMatches } from "@/hooks/useInbox";
import { conversationsQuery, useConversations } from "@/hooks/useChat";
import { queryClient } from "@/lib/query-client";

import { styles } from "./styles";

export default function ChatsScreen() {
  const isFocused = useIsFocused();
  const router = useRouter();
  const [section, setSection] = useState<"matches" | "likes">("matches");
  const likes = useLikes();
  const matches = useMatches();
  const conversations = useConversations();
  const { mutate: markSeen, isError: markSeenFailed } = useMarkLikesSeen();
  const unseenIds = useMemo(
    () => likes.data?.filter((like) => like.unseen).map((like) => like.id) ?? [],
    [likes.data],
  );

  useFocusEffect(useCallback(() => {
    void queryClient.prefetchQuery(matchesQuery);
    void queryClient.prefetchQuery(likesQuery);
    void queryClient.prefetchQuery(conversationsQuery);
  }, []));

  useEffect(() => {
    if (isFocused && section === "likes" && unseenIds.length) markSeen(unseenIds);
  }, [isFocused, section, unseenIds, markSeen]);

  const list = section === "likes" ? likes : matches;
  const summaries = new Map(conversations.data?.map((item) => [item.id, item]));
  const items = section === "matches" && list.data
    ? [...list.data].sort((a, b) => (summaries.get(b.id)?.lastMessageId ?? 0) - (summaries.get(a.id)?.lastMessageId ?? 0))
    : list.data;

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.container}>
      <View style={styles.page}>
        <Text accessibilityRole="header" style={styles.title}>Chats</Text>
        <View style={styles.sections}>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: section === "matches" }}
            onPress={() => setSection("matches")}
            style={[styles.section, section === "matches" && styles.selected]}
          >
            <Text style={styles.label}>Matches</Text>
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: section === "likes" }}
            onPress={() => setSection("likes")}
            style={[styles.section, section === "likes" && styles.selected]}
          >
            <Text style={styles.label}>Likes{unseenIds.length ? ` (${unseenIds.length} new)` : ""}</Text>
          </Pressable>
        </View>
        {section === "likes" && markSeenFailed && unseenIds.length ? (
          <Pressable accessibilityRole="button" onPress={() => markSeen(unseenIds)}>
            <Text style={styles.message}>Couldn’t mark likes as seen. Try again.</Text>
          </Pressable>
        ) : null}
        {list.isPending ? <ActivityIndicator color={palette.red} /> : list.isError && !list.data ? (
          <Pressable accessibilityRole="button" onPress={() => void list.refetch()}>
            <Text style={styles.message}>Couldn’t load {section}. Try again.</Text>
          </Pressable>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={<Text style={styles.message}>No {section} yet.</Text>}
            renderItem={({ item: { id, profile, unseen } }) => {
              const summary = section === "matches" ? summaries.get(id) : undefined;
              const detail = summary?.lastMessage ?? profile.location;
              const badge = summary?.unreadCount ? `${summary.unreadCount} unread` : unseen ? "New" : null;
              const content = (
                <>
                  <View aria-hidden style={styles.initial}>
                    <Text style={styles.initialText}>{[...profile.name.trim()][0]?.toLocaleUpperCase()}</Text>
                  </View>
                  <View style={styles.rowContent}>
                    <Text style={styles.label}>
                      {profile.name}{profile.age === null ? "" : `, ${profile.age}`}
                    </Text>
                    {detail ? <Text style={styles.detail} numberOfLines={1}>{detail}</Text> : null}
                  </View>
                  {badge ? <Text style={styles.newLabel}>{badge}</Text> : null}
                </>
              );

              return section === "matches" ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: "/conversation", params: { conversationId: id } })}
                  style={[paperStyles.sheet, styles.row]}
                >
                  {content}
                </Pressable>
              ) : <View style={[paperStyles.sheet, styles.row]}>{content}</View>;
            }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

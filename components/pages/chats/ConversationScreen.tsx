import { focusManager } from "@tanstack/react-query";
import { Stack, useIsFocused } from "expo-router";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ActivityIndicator, Pressable, Text, View, type ViewToken } from "react-native";
import { GiftedChat, Send, type IMessage } from "react-native-gifted-chat";
import { SafeAreaView } from "react-native-safe-area-context";

import { createUuid } from "@/helpers/uuid";
import { useMessages, useReadConversation, useSendMessage } from "@/hooks/useChat";
import { useUserFields } from "@/hooks/useUserFields";

import { conversationStyles as styles } from "./conversation-styles";

const USER_FIELDS = ["id"] as const;
const VIEWABILITY = { itemVisiblePercentThreshold: 50 };
const subscribeToFocus = (listener: () => void) => focusManager.subscribe(listener);
const isAppFocused = () => focusManager.isFocused();

export function ConversationScreen({ id }: { id: string }) {
  const { data: user } = useUserFields(USER_FIELDS);
  const history = useMessages(id);
  const send = useSendMessage(id);
  const { mutate: markRead } = useReadConversation(id);
  const isFocused = useIsFocused();
  const appFocused = useSyncExternalStore(subscribeToFocus, isAppFocused, () => false);
  const [visibleThrough, setVisibleThrough] = useState(0);
  const conversation = history.data?.pages[0]?.conversation;
  const peerId = conversation?.peerId;
  const readThrough = conversation?.readThrough ?? 0;
  const failedMessage = send.isError ? send.variables : undefined;
  const messages = useMemo(() => {
    const loaded = history.data?.pages.flatMap((page) => page.messages) ?? [];
    const unique = new Map(loaded.map((message) => [message.id, message]));

    return Array.from(unique.values()).sort((a, b) => b.id - a.id).map((message): IMessage => ({
      _id: message.id,
      text: message.text,
      createdAt: new Date(message.createdAt * 1000),
      user: { _id: message.senderId },
      sent: message.senderId === user?.id,
      received: message.senderId === user?.id && message.id <= (conversation?.peerReadThrough ?? 0),
    }));
  }, [history.data, user?.id, conversation?.peerReadThrough]);
  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: ViewToken<IMessage>[] }) => {
    const visibleIds = viewableItems
      .filter(({ item }) => item.user._id === peerId)
      .map(({ item }) => Number(item._id));

    setVisibleThrough(Math.max(0, ...visibleIds));
  }, [peerId]);

  useEffect(() => {
    if (isFocused && appFocused && visibleThrough > readThrough) markRead(visibleThrough);
  }, [isFocused, appFocused, visibleThrough, readThrough, markRead]);

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <Stack.Screen options={{ title: conversation?.peerName ?? "Conversation" }} />
      {!id ? <Text style={styles.message}>Conversation not found.</Text> :
        history.isPending ? <ActivityIndicator style={styles.message} /> :
          !conversation || !user ? (
            <Pressable accessibilityRole="button" onPress={() => void history.refetch()}>
              <Text style={styles.message}>Couldn’t load the conversation. Tap to retry.</Text>
            </Pressable>
          ) : (
            <>
              {failedMessage ? (
                <View style={styles.error}>
                  <Text style={styles.errorText}>Couldn’t send your message.</Text>
                  <Pressable accessibilityRole="button" onPress={() => send.mutate(failedMessage)}>
                    <Text style={styles.action}>Retry</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={send.reset}>
                    <Text style={styles.action}>Dismiss</Text>
                  </Pressable>
                </View>
              ) : null}
              {history.isError ? (
                <Pressable accessibilityRole="button" onPress={() => history.isFetchNextPageError
                  ? void history.fetchNextPage()
                  : void history.refetch()}>
                  <Text style={styles.message}>Couldn’t load messages. Tap to retry.</Text>
                </Pressable>
              ) : null}
              <GiftedChat
                messages={messages}
                user={{ _id: user.id }}
                renderAvatar={null}
                isDayAnimationEnabled={false}
                listProps={{ onViewableItemsChanged, viewabilityConfig: VIEWABILITY }}
                loadEarlierMessagesProps={{
                  isAvailable: history.hasNextPage,
                  isLoading: history.isFetchingNextPage,
                  onPress: () => void history.fetchNextPage(),
                }}
                textInputProps={{ maxLength: 2000, placeholder: "Write a message" }}
                messageIdGenerator={createUuid}
                renderSend={(props) => send.isPending || send.isError ? null : <Send {...props} />}
                onSend={([message]) => {
                  if (message && !send.isPending && !send.isError) {
                    send.mutate({ clientId: String(message._id), text: message.text });
                  }
                }}
              />
            </>
          )}
    </SafeAreaView>
  );
}

import { Ionicons } from "@expo/vector-icons";
import { focusManager } from "@tanstack/react-query";
import { Image } from "expo-image";
import { Stack, useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, type ViewToken } from "react-native";
import {
  Bubble, Composer, Day, GiftedChat, InputToolbar, LoadEarlierMessages, Time, type ComposerProps, type IMessage,
} from "react-native-gifted-chat";
import { SafeAreaView } from "react-native-safe-area-context";

import { palette, paperStyles } from "@/components/palette";
import { createUuid } from "@/helpers/uuid";
import { useDesktopBoard } from "@/hooks/useDesktopBoard";
import { useMessages, useReadConversation, useSendMessage } from "@/hooks/useChat";
import { useUserFields } from "@/hooks/useUserFields";

import { conversationStyles as styles } from "./conversation-styles";

const USER_FIELDS = ["id"] as const;
const VIEWABILITY = { itemVisiblePercentThreshold: 50 };
const subscribeToFocus = (listener: () => void) => focusManager.subscribe(listener);
const isAppFocused = () => focusManager.isFocused();
const isWeb = Platform.OS === "web";
const stationery = require("@/assets/images/conversation-stationery.webp");
const tearHeights = [3, 5, 2, 4, 3, 2];
const ruledLines = [34, 58, 82, 106];
const keyboardAvoidance = {
  enabled: !isWeb,
  behavior: "padding",
  automaticOffset: !isWeb,
  keyboardVerticalOffset: 0,
} as const;

function webKeyboardInset() {
  const viewport = isWeb && typeof window !== "undefined" ? window.visualViewport : null;

  return viewport && viewport.scale === 1
    ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
    : 0;
}

function subscribeToWebViewport(listener: () => void) {
  if (!isWeb || !window.visualViewport) return () => {};

  const viewport = window.visualViewport;
  viewport.addEventListener("resize", listener);
  viewport.addEventListener("scroll", listener);
  window.addEventListener("resize", listener);

  return () => {
    viewport.removeEventListener("resize", listener);
    viewport.removeEventListener("scroll", listener);
    window.removeEventListener("resize", listener);
  };
}

function NoteEdge({ outgoing }: { outgoing: boolean }) {
  return (
    <View aria-hidden pointerEvents="none" style={[styles.tornEdge, outgoing && styles.tornEdgeOutgoing]}>
      {tearHeights.map((height, index) => (
        <View
          key={index}
          style={[styles.tear, outgoing && styles.outgoingTear, { borderTopWidth: height }]}
        />
      ))}
    </View>
  );
}

function LetterComposer(props: ComposerProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.writingPaper, focused && styles.writingPaperFocused]}>
      <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
        {ruledLines.map((top) => <View key={top} style={[styles.rule, { top }]} />)}
        <View style={styles.ruleMargin} />
      </View>
      <Composer
        {...props}
        textInputProps={{
          ...props.textInputProps,
          onFocus: (event) => {
            setFocused(true);
            props.textInputProps?.onFocus?.(event);
          },
          onBlur: (event) => {
            setFocused(false);
            props.textInputProps?.onBlur?.(event);
          },
        }}
      />
    </View>
  );
}

export function ConversationScreen({ id }: { id: string }) {
  const desktop = useDesktopBoard();
  const router = useRouter();
  const { data: user } = useUserFields(USER_FIELDS);
  const history = useMessages(id);
  const send = useSendMessage(id);
  const { mutate: markRead } = useReadConversation(id);
  const isFocused = useIsFocused();
  const appFocused = useSyncExternalStore(subscribeToFocus, isAppFocused, () => false);
  const keyboardInset = useSyncExternalStore(subscribeToWebViewport, webKeyboardInset, () => 0);
  const [visibleThrough, setVisibleThrough] = useState(0);
  const conversation = history.data?.pages[0]?.conversation;
  const peerName = conversation?.peerName ?? "Conversation";
  const peerId = conversation?.peerId;
  const readThroughSequence = conversation?.readThroughSequence ?? 0;
  const peerReadThroughSequence = conversation?.peerReadThroughSequence ?? 0;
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
      received: message.senderId === user?.id && message.senderSequence <= peerReadThroughSequence,
    }));
  }, [history.data, user?.id, peerReadThroughSequence]);
  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: ViewToken<IMessage>[] }) => {
    const visibleIds = viewableItems
      .filter(({ item }) => item.user._id === peerId)
      .map(({ item }) => Number(item._id));

    setVisibleThrough(Math.max(0, ...visibleIds));
  }, [peerId]);
  const visibleSequence = useMemo(() => {
    for (const page of history.data?.pages ?? []) {
      const message = page.messages.find((item) => item.id === visibleThrough);
      if (message) return message.senderSequence;
    }

    return 0;
  }, [history.data, visibleThrough]);

  useEffect(() => {
    if (isFocused && appFocused && visibleSequence > readThroughSequence) markRead(visibleSequence);
  }, [isFocused, appFocused, readThroughSequence, visibleSequence, markRead]);

  return (
    <SafeAreaView
      style={[styles.container, desktop && styles.desktopContainer, { paddingBottom: keyboardInset }]}
      edges={{ top: "additive", left: "additive", right: "additive", bottom: "maximum" }}
    >
      <Stack.Screen options={{ title: peerName }} />
      {isFocused ? <StatusBar style="dark" /> : null}
      <View style={[styles.thread, desktop && [paperStyles.sheet, styles.desktopThread]]}>
        <Image
          accessible={false}
          pointerEvents="none"
          source={stationery}
          contentFit="cover"
          contentPosition="top center"
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to chats"
            onPress={() => router.canGoBack() ? router.back() : router.replace("/chats")}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-back" color={palette.blue} size={22} />
          </Pressable>
          {conversation ? (
            <View aria-hidden style={styles.initial}>
              <View style={styles.stampInk}>
                <Text style={styles.initialText}>{[...peerName.trim()][0]?.toLocaleUpperCase()}</Text>
              </View>
            </View>
          ) : null}
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{peerName}</Text>
        </View>
        {!id ? <Text style={styles.message}>Conversation not found.</Text> :
          history.isPending ? <ActivityIndicator color={palette.red} accessibilityLabel="Loading conversation" style={styles.message} /> :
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
                  colorScheme="light"
                  keyboardAvoidingViewProps={keyboardAvoidance}
                  renderBubble={(props) => (
                    <Bubble
                      {...props}
                      containerStyle={{ left: styles.bubble, right: styles.bubble }}
                      wrapperStyle={{ left: styles.incoming, right: styles.outgoing }}
                      textStyle={{ left: styles.incomingText, right: styles.outgoingText }}
                      messageTextProps={{ linkStyle: { left: styles.incomingLink, right: styles.outgoingLink } }}
                      renderCustomView={() => <NoteEdge outgoing={props.position === "right"} />}
                      renderTime={(timeProps) => (
                        <Time {...timeProps} timeTextStyle={{ left: styles.incomingTime, right: styles.outgoingTime }} />
                      )}
                      tickStyle={styles.outgoingTime}
                    />
                  )}
                  renderDay={(props) => <Day {...props} wrapperStyle={styles.date} textProps={{ style: styles.dateText }} />}
                  renderInputToolbar={(props) => (
                    <InputToolbar {...props} containerStyle={styles.toolbar} primaryStyle={styles.composerRow} />
                  )}
                  renderComposer={(props) => <LetterComposer {...props} />}
                  listProps={{
                    onViewableItemsChanged,
                    viewabilityConfig: VIEWABILITY,
                    contentContainerStyle: [styles.messages, !messages.length && styles.emptyList],
                    ListEmptyComponent: (
                      <View style={styles.empty}>
                        <View aria-hidden style={styles.emptyEnvelope}>
                          <Ionicons name="mail-open-outline" size={30} color={palette.red} />
                        </View>
                        <Text style={styles.emptyText}>Say hello to {peerName}.</Text>
                      </View>
                    ),
                    keyboardDismissMode: Platform.OS === "ios" ? "interactive" : "none",
                  }}
                  loadEarlierMessagesProps={{
                    isAvailable: history.hasNextPage,
                    isLoading: history.isFetchingNextPage,
                    onPress: () => void history.fetchNextPage(),
                  }}
                  renderLoadEarlier={(props) => (
                    <LoadEarlierMessages
                      {...props}
                      label="Load earlier messages"
                      wrapperStyle={styles.loadEarlier}
                      textStyle={styles.action}
                      activityIndicatorColor={palette.red}
                    />
                  )}
                  textInputProps={{
                    maxLength: 2000,
                    placeholder: "Write a message",
                    placeholderTextColor: palette.muted,
                    style: styles.composer,
                  }}
                  messageIdGenerator={createUuid}
                  renderSend={(props) => {
                    const text = props.text?.trim() ?? "";
                    const disabled = !text || send.isPending || send.isError;

                    return (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Send message"
                        accessibilityState={{ disabled, busy: send.isPending }}
                        disabled={disabled}
                        onPress={() => props.onSend?.({ text }, true)}
                        style={({ pressed }) => [styles.send, disabled && styles.sendDisabled, pressed && styles.sendPressed]}
                      >
                        <View aria-hidden pointerEvents="none" style={[styles.seal, disabled && styles.sealDisabled]} />
                        {send.isPending
                          ? <ActivityIndicator size="small" color={palette.red} />
                          : <Ionicons name="paper-plane" size={19} color={disabled ? palette.red : palette.field} />}
                      </Pressable>
                    );
                  }}
                  onSend={([message]) => {
                    if (message && !send.isPending && !send.isError) {
                      send.mutate({ clientId: String(message._id), text: message.text });
                    }
                  }}
                />
              </>
            )}
      </View>
    </SafeAreaView>
  );
}

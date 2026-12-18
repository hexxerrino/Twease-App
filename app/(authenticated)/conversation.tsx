import { useLocalSearchParams } from "expo-router";

import { ConversationScreen } from "@/components/pages/chats/ConversationScreen";

export default function Conversation() {
  const { conversationId } = useLocalSearchParams<{ conversationId?: string }>();
  const id = typeof conversationId === "string" ? conversationId : "";

  return <ConversationScreen key={id} id={id} />;
}

import { authApiFetch, responseError } from "@/helpers/api";

export interface Conversation {
  id: string;
  createdAt: number;
  peerId: string;
  peerName: string;
  readThroughSequence: number;
  peerReadThroughSequence: number;
}

export interface ConversationSummary extends Conversation {
  lastMessage: string | null;
  lastMessageId: number | null;
  lastMessageAt: number | null;
  unreadCount: number;
}

export interface ChatMessage {
  id: number;
  senderId: string;
  senderSequence: number;
  clientId: string;
  text: string;
  createdAt: number;
}

export interface MessagePage {
  conversation: Conversation;
  messages: ChatMessage[];
  nextCursor: number | null;
}

export interface OutgoingMessage {
  clientId: string;
  text: string;
}

function messagePath(conversationId: string) {
  return `/api/conversations/${encodeURIComponent(conversationId)}/messages`;
}

export async function fetchConversations(signal?: AbortSignal) {
  const response = await authApiFetch("/api/conversations", { signal });
  if (!response.ok) throw responseError(response);
  const { conversations } = await response.json() as { conversations: ConversationSummary[] };

  return conversations;
}

export async function fetchMessages(id: string, before: number | null, signal?: AbortSignal) {
  const query = before === null ? "" : `?before=${before}`;
  const response = await authApiFetch(`${messagePath(id)}${query}`, { signal });
  if (!response.ok) throw responseError(response);

  return await response.json() as MessagePage;
}

export async function sendMessage(id: string, message: OutgoingMessage) {
  const response = await authApiFetch(messagePath(id), {
    method: "POST",
    body: JSON.stringify(message),
  });
  if (!response.ok) throw responseError(response);
  const result = await response.json() as { message: ChatMessage };

  return result.message;
}

export async function markConversationRead(id: string, throughSequence: number) {
  const response = await authApiFetch(`/api/conversations/${encodeURIComponent(id)}/read`, {
    method: "POST",
    body: JSON.stringify({ throughSequence }),
  });
  if (!response.ok) throw responseError(response);
}

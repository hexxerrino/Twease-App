import { Platform } from "react-native";

import { authApiFetch, getApiUrl, responseError, SESSION_CHECK_PATH } from "@/helpers/api";
import { authTokenStorage } from "@/helpers/auth-token-storage";
import { CONVERSATIONS, conversationMessagesKey, LIKES, MATCHES, MESSAGES, queryClient } from "@/lib/query-client";

const HANDSHAKE_TIMEOUT_MS = 10_000;
const MAX_FAILURES = 10;

export type ConnectionStatus = "connected" | "connecting" | "disconnected";

async function checkSocketSession(): Promise<RequestInit["headers"]> {
  const response = await authApiFetch(SESSION_CHECK_PATH);
  if (!response.ok) throw responseError(response);
  if (Platform.OS === "web") return undefined;

  const token = await authTokenStorage.getAccessToken();
  if (!token) throw new Error("Missing WebSocket access token.");

  return { Authorization: `Bearer ${token}` };
}

function openAuthedSocket(headers: RequestInit["headers"]): WebSocket {
  const url = `${getApiUrl().replace(/^http/, "ws").replace(/\/$/, "")}/api/ws`;

  if (Platform.OS === "web") return new WebSocket(url);

  // React Native supports native upgrade request headers as a third argument.
  const NativeWebSocket = WebSocket as typeof WebSocket & {
    new (url: string, protocols: undefined, options: { headers: typeof headers }): WebSocket;
  };

  return new NativeWebSocket(url, undefined, { headers });
}

export function createRealtimeInbox(onStatusChange: (status: ConnectionStatus) => void) {
  let runId: symbol | null = null;
  let socket: WebSocket | undefined;
  let failures = 0;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let handshakeTimer: ReturnType<typeof setTimeout> | undefined;
  let likesTimer: ReturnType<typeof setTimeout> | undefined;

  function invalidateLikes() {
    void queryClient.invalidateQueries({ queryKey: LIKES });
  }

  function invalidateInbox() {
    void queryClient.invalidateQueries({ queryKey: MATCHES });
    void queryClient.invalidateQueries({ queryKey: CONVERSATIONS });
    invalidateLikes();
  }

  function handleEvent(id: symbol, data: unknown) {
    if (id !== runId || typeof data !== "string") return;

    let event: unknown;
    try {
      event = JSON.parse(data);
    } catch {
      return;
    }

    if (typeof event !== "object" || !event || !("type" in event)) return;
    if (event.type === "match" || event.type === "match_removed") {
      invalidateInbox();
    } else if (event.type === "messages_changed" && "conversationId" in event &&
      typeof event.conversationId === "string") {
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS });
      void queryClient.invalidateQueries({ queryKey: conversationMessagesKey(event.conversationId) });
    } else if (event.type === "likes_changed" && !likesTimer) {
      likesTimer = setTimeout(() => {
        if (id !== runId) return;

        likesTimer = undefined;
        invalidateLikes();
      }, 1000);
    }
  }

  function scheduleRetry(id: symbol) {
    if (id !== runId) return;

    onStatusChange("disconnected");
    failures += 1;

    if (failures >= MAX_FAILURES) return;

    const delay = Math.min(30_000, 1000 * 2 ** (failures - 1) * (1 + Math.random() * 0.25));

    retryTimer = setTimeout(() => {
      void connect(id);
    }, delay);
  }

  async function connect(id: symbol) {
    if (id !== runId) return;

    onStatusChange("connecting");

    try {
      const headers = await checkSocketSession();
      if (id !== runId) return;

      const current = openAuthedSocket(headers);
      let timedOut = false;
      socket = current;

      handshakeTimer = setTimeout(() => {
        if (id !== runId) return;

        timedOut = true;
        handshakeTimer = undefined;
        socket = undefined;
        current.close();
        scheduleRetry(id);
      }, HANDSHAKE_TIMEOUT_MS);

      current.onclose = () => {
        if (timedOut || id !== runId) return;

        clearTimeout(handshakeTimer);
        handshakeTimer = undefined;
        socket = undefined;
        scheduleRetry(id);
      };

      current.onmessage = ({ data }) => {
        if (!timedOut) handleEvent(id, data);
      };

      current.onopen = () => {
        if (timedOut || id !== runId) {
          // Android can finish a handshake after close() was called while connecting.
          current.close();

          return;
        }

        clearTimeout(handshakeTimer);

        handshakeTimer = undefined;
        failures = 0;
        onStatusChange("connected");
        invalidateInbox();
        void queryClient.invalidateQueries({ queryKey: MESSAGES });
      };
    } catch {
      scheduleRetry(id);
    }
  }

  return {
    start() {
      if (runId !== null) return;

      const id = Symbol();
      runId = id;
      void connect(id);
    },
    stop() {
      if (runId === null) return;

      const current = socket;
      runId = null;
      socket = undefined;
      failures = 0;

      clearTimeout(retryTimer);
      clearTimeout(likesTimer);
      clearTimeout(handshakeTimer);

      retryTimer = undefined;
      likesTimer = undefined;
      handshakeTimer = undefined;
      current?.close();
      onStatusChange("disconnected");
    },
  };
}

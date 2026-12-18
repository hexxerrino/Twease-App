import { onlineManager } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";

import { type ConnectionStatus, createRealtimeInbox } from "@/helpers/realtime";

export function useRealtimeConnection(): ConnectionStatus {
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");

  useEffect(() => {
    let appIsActive = false;
    const inbox = createRealtimeInbox(setStatus);

    function syncConnection() {
      if (appIsActive && onlineManager.isOnline()) {
        inbox.start();
      } else {
        inbox.stop();
      }
    }

    function setActive(active: boolean) {
      appIsActive = active;
      syncConnection();
    }

    const unsubscribe = onlineManager.subscribe(syncConnection);
    const onVisibilityChange = () => setActive(document.visibilityState === "visible");
    const subscription = Platform.OS === "web" ? undefined :
      AppState.addEventListener("change", (state) => {
        if (state === "active") setActive(true);
        if (state === "background") setActive(false);
      });

    if (Platform.OS === "web") {
      document.addEventListener("visibilitychange", onVisibilityChange);
      onVisibilityChange();
    } else {
      setActive(AppState.currentState === "active");
    }

    return () => {
      unsubscribe();
      subscription?.remove();
      inbox.stop();

      if (Platform.OS === "web") document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return status;
}

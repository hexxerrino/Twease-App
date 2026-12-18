import NetInfo from "@react-native-community/netinfo";
import { focusManager, onlineManager } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";

export function QueryEnvironment() {
  useEffect(() => {
    if (Platform.OS !== "web") {
      focusManager.setEventListener((setFocused) => {
        const subscription = AppState.addEventListener("change", (state) => {
          setFocused(state === "active");
        });

        return () => subscription.remove();
      });
    }

    onlineManager.setEventListener((setOnline) =>
      NetInfo.addEventListener((state) => {
        setOnline(state.isInternetReachable ?? Boolean(state.isConnected));
      }),
    );
  }, []);

  return null;
}

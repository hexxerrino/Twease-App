import { onlineManager } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { AppState } from "react-native";

import { authApiFetch, responseError } from "@/helpers/api";

const CHANNEL_ID = "inbox";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function useAndroidPushNotifications() {
  useEffect(() => {
    const controller = new AbortController();
    let inFlight: Promise<void> | undefined;
    let requestedPermission = false;
    let registeredToken: string | undefined;

    async function syncRegistration(updatedToken?: string) {
      if (controller.signal.aborted || !onlineManager.isOnline()) return;
      if (updatedToken && updatedToken === registeredToken) return;

      if (!updatedToken) {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
          name: "Twease activity",
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }

      let permission = await Notifications.getPermissionsAsync();

      if (!updatedToken && !permission.granted && permission.canAskAgain && !requestedPermission && !controller.signal.aborted) {
        requestedPermission = true;
        permission = await Notifications.requestPermissionsAsync();
      }

      if (!permission.granted || controller.signal.aborted) return;

      let token = updatedToken;
      if (!token) {
        const deviceToken = await Notifications.getDevicePushTokenAsync();

        if (deviceToken.type !== "android") return;

        token = deviceToken.data;
      }

      if (token === registeredToken || controller.signal.aborted || !onlineManager.isOnline()) return;

      const response = await authApiFetch("/api/push-token", {
        method: "PUT",
        body: JSON.stringify({ token }),
        signal: controller.signal,
      });

      if (!response.ok) throw responseError(response);

      registeredToken = token;
    }

    function register(updatedToken?: string) {
      if (controller.signal.aborted || !onlineManager.isOnline()) return;
      if (!updatedToken && inFlight) return inFlight;

      const next = (inFlight ?? Promise.resolve())
        .then(() => syncRegistration(updatedToken))
        .catch((error: unknown) => {
          if (!controller.signal.aborted) console.warn("Could not register Android notifications", error);
        })
        .finally(() => {
          if (inFlight === next) inFlight = undefined;
        });

      inFlight = next;

      return next;
    }

    const tokenListener = Notifications.addPushTokenListener((token) => {
      if (token.type === "android") register(token.data);
    });
    const appStateListener = AppState.addEventListener("change", (state) => {
      if (state === "active") register();
    });
    const unsubscribe = onlineManager.subscribe((online) => {
      if (online && AppState.currentState === "active") register();
    });

    if (AppState.currentState === "active") register();

    return () => {
      controller.abort();
      tokenListener.remove();
      appStateListener.remove();
      unsubscribe();
    };
  }, []);
}

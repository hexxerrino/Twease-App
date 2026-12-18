import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";

import { MatchPopupStack } from "@/components/organisms/match-popup-stack";
import { RealtimeProvider } from "@/components/providers/realtime/RealtimeProvider";
import { useAndroidPushNotifications } from "@/hooks/useAndroidPushNotifications";

export default function AuthenticatedLayout() {
  useAndroidPushNotifications();

  return (
    <RealtimeProvider>
      <View style={styles.container}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(home-tabs)" />
          <Stack.Screen name="profile-setup" />
          <Stack.Screen name="profile-edit" />
          <Stack.Screen name="conversation" options={{ headerShown: true, title: "Conversation" }} />
        </Stack>
        <MatchPopupStack />
      </View>
    </RealtimeProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});

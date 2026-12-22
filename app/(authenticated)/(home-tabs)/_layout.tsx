import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform, StyleSheet, View } from "react-native";

import { PaperBackground } from "@/components/atoms/page-artwork/PaperBackground";
import { palette } from "@/components/palette";
import { useDesktopBoard } from "@/hooks/useDesktopBoard";
import { useInboxBadge } from "@/hooks/useInboxBadge";

export default function HomeLayout() {
  const desktop = useDesktopBoard();
  const badge = useInboxBadge(!desktop);

  return (
    <View style={styles.scene}>
      {desktop ? null : <PaperBackground />}
      <Tabs
        initialRouteName="index"
        backBehavior={Platform.OS === "web" ? "fullHistory" : undefined}
        tabBar={desktop ? () => null : undefined}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: "transparent" },
          tabBarStyle: {
            backgroundColor: palette.paper,
            borderTopColor: palette.line,
          },
          tabBarActiveTintColor: palette.red,
          tabBarInactiveTintColor: palette.muted,
          tabBarLabelStyle: { fontWeight: "700" },
          tabBarBadgeStyle: {
            backgroundColor: palette.red,
            color: palette.field,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Discover",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="compass-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="chats"
          options={{
            title: "Chats",
            tabBarBadge: badge || undefined,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="chatbubbles-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen name="media" options={{ href: null }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, backgroundColor: palette.canvas },
});

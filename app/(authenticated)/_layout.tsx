import { Stack, ThemeProvider, usePathname, useRouter, useTheme } from "expo-router";
import { useEffect, useMemo } from "react";
import { Platform, StyleSheet, View } from "react-native";

import { PageArtwork } from "@/components/atoms/page-artwork/PageArtwork";
import { DesktopBoardMenu } from "@/components/organisms/desktop-board-menu/DesktopBoardMenu";
import { MatchPopupStack } from "@/components/organisms/match-popup-stack";
import { palette } from "@/components/palette";
import { RealtimeProvider } from "@/components/providers/realtime/RealtimeProvider";
import { useAndroidPushNotifications } from "@/hooks/useAndroidPushNotifications";
import { useDesktopBoard } from "@/hooks/useDesktopBoard";
import { useUserFields } from "@/hooks/useUserFields";

const PROFILE_STATUS_FIELDS = ["profileCompleted"] as const;
const isWeb = Platform.OS === "web";

function ProfileEditPreload() {
  const router = useRouter();
  const pathname = usePathname();
  const canPreload = pathname !== "/profile-edit";

  useEffect(() => {
    if (!canPreload) return;

    const preload = () => router.prefetch("/profile-edit");
    if (typeof requestIdleCallback === "function") {
      const task = requestIdleCallback(preload);

      return () => cancelIdleCallback(task);
    }

    // Let the current screen paint first on browsers without requestIdleCallback.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(preload);
    });

    return () => cancelAnimationFrame(frame);
  }, [canPreload, router]);

  return null;
}

export default function AuthenticatedLayout() {
  useAndroidPushNotifications();

  const desktop = useDesktopBoard();
  const theme = useTheme();
  const boardTheme = useMemo(
    () => ({
      ...theme,
      colors: { ...theme.colors, background: "transparent" },
    }),
    [theme],
  );
  const { data: user } = useUserFields(PROFILE_STATUS_FIELDS);
  const profileReady = Boolean(user?.profileCompleted);
  const showMenu = desktop && profileReady;

  return (
    <RealtimeProvider>
      <View style={styles.board}>
        <View style={styles.layout}>
          {showMenu ? <DesktopBoardMenu /> : null}
          <View
            role={isWeb ? "main" : undefined}
            style={[styles.outlet, showMenu && styles.desktopOutlet]}
          >
            <ThemeProvider value={boardTheme}>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: isWeb ? undefined : styles.nativeContent,
                }}
                screenLayout={({ route, children }) => route.name === "(home-tabs)" ? children : (
                  <View style={styles.scene}>
                    {route.name !== "conversation" || desktop ? (
                      <PageArtwork artwork={route.name === "profile-edit" ? "risograph" : "marbled"} />
                    ) : null}
                    {children}
                  </View>
                )}
              >
                <Stack.Protected guard={profileReady}>
                  <Stack.Screen name="(home-tabs)" />
                  <Stack.Screen name="profile-edit" />
                  <Stack.Screen name="preferences" />
                  <Stack.Screen name="conversation" />
                </Stack.Protected>
                <Stack.Protected guard={!profileReady}>
                  <Stack.Screen name="profile-setup" />
                  <Stack.Screen name="profile-setup-details" />
                </Stack.Protected>
              </Stack>
              {profileReady ? <ProfileEditPreload /> : null}
            </ThemeProvider>
          </View>
        </View>
        <MatchPopupStack />
      </View>
    </RealtimeProvider>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, backgroundColor: palette.canvas },
  layout: { flex: 1, flexDirection: "row" },
  outlet: { flex: 1, minWidth: 0 },
  desktopOutlet: { overflow: "hidden" },
  // Keep the native stack scene opaque while its artwork loads or the scene slides in.
  nativeContent: { backgroundColor: palette.canvas },
  scene: { flex: 1 },
});

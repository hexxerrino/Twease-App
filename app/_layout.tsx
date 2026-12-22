import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { palette } from "@/components/palette";
import { QueryEnvironment } from "@/components/providers/query-environment";
import { refetchAuth } from "@/helpers/auth";
import { useAuthStatus } from "@/hooks/useAuthStatus";
import { queryClient } from "@/lib/query-client";

SplashScreen.preventAutoHideAsync().catch(() => {});

function RestoreErrorScreen({ message, retry }: { message: string; retry: () => void }) {
  return (
    <View style={styles.errorContainer}>
      <Text style={styles.errorTitle}>Couldn&apos;t reach the server</Text>
      <Text style={styles.errorMessage}>{message}</Text>
      <Pressable
        onPress={retry}
        style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
      >
        <Text style={styles.retryButtonText}>Retry</Text>
      </Pressable>
    </View>
  );
}

function RootLayoutNav() {
  const state = useAuthStatus();

  useEffect(() => {
    if (state.status !== "restoring") void SplashScreen.hideAsync();
  }, [state.status]);

  // Wait to install the route guards until the session check resolves so they keep the initial URL.
  if (state.status === "restoring") {
    return (
      <View style={styles.restoringContainer}>
        <ActivityIndicator color="#FF6B5E" size="large" />
      </View>
    );
  }

  if (state.status === "error") {
    return (
      <RestoreErrorScreen
        message={state.message}
        retry={() => {
          void refetchAuth();
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={state.status === "authenticated"}>
          <Stack.Screen name="(authenticated)" />
        </Stack.Protected>

        <Stack.Protected guard={state.status !== "authenticated"}>
          <Stack.Screen name="auth" />
        </Stack.Protected>
        <Stack.Screen name="gauth-callback" />
        <Stack.Screen name="gauth-native-callback" />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <QueryEnvironment />
      <RootLayoutNav />
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  restoringContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.canvas,
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    padding: 32,
  },
  errorTitle: {
    color: "#333333",
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 12,
    textAlign: "center",
  },
  errorMessage: {
    color: "#666666",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 24,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#FF6B5E",
    borderRadius: 24,
    minWidth: 140,
    paddingHorizontal: 24,
    paddingVertical: 13,
  },
  retryButtonPressed: {
    opacity: 0.75,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
});

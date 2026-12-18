import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMagicLink } from "@/hooks/useMagicLink";
import { useMagicLinkConfirmation } from "@/hooks/useMagicLinkConfirmation";
import { magicLinkStorage } from "@/helpers/magic-link-storage";
import { useAuthStatus } from "@/hooks/useAuthStatus";

export default function MagicLinkWaitingRoom() {
  const { hash, email } = useLocalSearchParams<{ hash?: string; email?: string }>();
  const router = useRouter();
  const authState = useAuthStatus();
  const magicLink = useMagicLink();
  const { send, response, clearError, clearResponse } = magicLink;
  const confirmation = useMagicLinkConfirmation(
    typeof hash === "string" ? hash : undefined,
    authState.status === "unauthenticated" && response?.status !== "sent",
  );
  const isLoading = magicLink.isLoading || confirmation.isFetching;
  const error = magicLink.error ?? confirmation.errorMessage;
  const [storedAttempt, setStoredAttempt] = useState<Awaited<ReturnType<typeof magicLinkStorage.get>>>(null);
  const latestHash = useRef<string | null>(null);
  const [pulse] = useState(() => new Animated.Value(0));
  const [dot1] = useState(() => new Animated.Value(0));
  const [dot2] = useState(() => new Animated.Value(0));
  const [dot3] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;

    magicLinkStorage.get().then((attempt) => {
      if (active) setStoredAttempt(attempt);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1400,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1400,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [pulse]);

  useEffect(() => {
    const makeDotLoop = (value: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: -6,
            duration: 300,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 300,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay(600 - delay),
        ]),
      );
    const loops = [
      makeDotLoop(dot1, 0),
      makeDotLoop(dot2, 150),
      makeDotLoop(dot3, 300),
    ];

    loops.forEach((loop) => loop.start());

    return () => loops.forEach((loop) => loop.stop());
  }, [dot1, dot2, dot3]);

  useEffect(() => {
    if (typeof hash !== "string" || !hash || latestHash.current === hash) return;

    latestHash.current = hash;
    clearError();
    clearResponse();
  }, [hash, clearError, clearResponse]);

  useEffect(() => {
    if (response?.status !== "sent") return;

    router.setParams({ hash: undefined });
  }, [response?.status, router]);

  const hasHash = typeof hash === "string" && hash.length > 0;
  const resendEmail = typeof email === "string" && email ? email : storedAttempt?.email;
  const linkWasResent = response?.status === "sent" && response.email === resendEmail;
  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.35],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 0],
  });

  const goToLogin = () => {
    clearError();
    router.replace("/auth/login");
  };

  const resendLink = () => {
    if (!resendEmail) return;

    void send(resendEmail, storedAttempt?.email === resendEmail && storedAttempt.signOutOthers);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.blob, styles.blobTopLeft]} />
      <View style={[styles.blob, styles.blobBottomRight]} />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          <View style={styles.logoWrapper}>
            {hasHash && !error && !linkWasResent ? (
              <Animated.View
                style={[
                  styles.pulseRing,
                  { transform: [{ scale: ringScale }], opacity: ringOpacity },
                ]}
              />
            ) : null}
            <View style={styles.logoCircle}>
              <Ionicons
                name={
                  error || (!hasHash && !linkWasResent)
                    ? "alert-circle"
                    : linkWasResent
                      ? "mail"
                      : "heart"
                }
                size={40}
                color="#FF6B5E"
              />
            </View>
          </View>

          <Text style={styles.brand}>Twease</Text>

          {!hasHash && !linkWasResent ? (
            <>
              <View style={styles.messageBlock}>
                <Text style={styles.title}>Sign-in link missing</Text>
                <Text style={styles.subtitle}>
                  Open the sign-in link from your email, or return to login to
                  request a new one.
                </Text>
              </View>

              <Pressable
                onPress={goToLogin}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.pressedButton,
                ]}
              >
                <Text style={styles.secondaryButtonText}>Back to login</Text>
              </Pressable>
            </>
          ) : error ? (
            <>
              <View style={styles.messageBlock}>
                <Text style={styles.title}>Login failed</Text>
                <Text style={styles.errorMessage}>{error}</Text>
              </View>

              <View style={styles.actions}>
                <Pressable
                  disabled={!resendEmail || isLoading}
                  onPress={resendLink}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    (!resendEmail || isLoading) && styles.disabledButton,
                    pressed && styles.pressedButton,
                  ]}
                >
                  <Ionicons name="mail-outline" size={20} color="#FF6B5E" />
                  <Text style={styles.primaryButtonText}>
                    {isLoading ? "Sending…" : "Resend magic link"}
                  </Text>
                </Pressable>

                {!resendEmail ? (
                  <Text style={styles.resendUnavailable}>
                    Enter your email again to request another link.
                  </Text>
                ) : null}

                <Pressable
                  onPress={goToLogin}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    pressed && styles.pressedButton,
                  ]}
                >
                  <Text style={styles.secondaryButtonText}>Back to login</Text>
                </Pressable>
              </View>
            </>
          ) : linkWasResent ? (
            <>
              <View style={styles.messageBlock}>
                <Text style={styles.title}>Check your email</Text>
                <Text style={styles.subtitle}>
                  We sent a new sign-in link to{"\n"}
                  <Text style={styles.emailText}>{resendEmail}</Text>
                </Text>
              </View>

              <Pressable
                onPress={goToLogin}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.pressedButton,
                ]}
              >
                <Text style={styles.secondaryButtonText}>Back to login</Text>
              </Pressable>
            </>
          ) : (
            <>
              <View style={styles.messageBlock}>
                <Text style={styles.title}>Almost there</Text>
                <Text style={styles.subtitle}>We are confirming your sign-in link</Text>
              </View>

              <View style={styles.dotsRow}>
                <Animated.View
                  style={[styles.dot, { transform: [{ translateY: dot1 }] }]}
                />
                <Animated.View
                  style={[styles.dot, { transform: [{ translateY: dot2 }] }]}
                />
                <Animated.View
                  style={[styles.dot, { transform: [{ translateY: dot3 }] }]}
                />
              </View>

              <Text style={styles.hint}>
                {isLoading
                  ? "Confirming your sign-in link…"
                  : "Open the link on this device to finish signing in."}
              </Text>
            </>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "orange",
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  blob: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  blobTopLeft: {
    width: 220,
    height: 220,
    top: -60,
    left: -70,
  },
  blobBottomRight: {
    width: 280,
    height: 280,
    bottom: -90,
    right: -80,
  },
  logoWrapper: {
    width: 100,
    height: 100,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  pulseRing: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#FFFFFF",
  },
  logoCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#7A1E12",
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 6,
  },
  brand: {
    fontSize: 26,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 1,
    marginBottom: 40,
  },
  messageBlock: {
    alignItems: "center",
    marginBottom: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: "rgba(255,255,255,0.9)",
    textAlign: "center",
  },
  errorMessage: {
    fontSize: 15,
    lineHeight: 22,
    color: "#FFFFFF",
    textAlign: "center",
    maxWidth: 320,
  },
  emailText: {
    fontWeight: "700",
    color: "#FFFFFF",
  },
  dotsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 22,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: "#FFFFFF",
  },
  hint: {
    fontSize: 13,
    color: "rgba(255,255,255,0.75)",
    textAlign: "center",
    paddingHorizontal: 20,
  },
  actions: {
    width: "100%",
    maxWidth: 320,
    alignItems: "center",
    gap: 12,
  },
  primaryButton: {
    width: "100%",
    minHeight: 52,
    borderRadius: 26,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 24,
  },
  primaryButtonText: {
    color: "#FF6B5E",
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  secondaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  resendUnavailable: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    textAlign: "center",
  },
  disabledButton: {
    opacity: 0.55,
  },
  pressedButton: {
    opacity: 0.7,
  },
});

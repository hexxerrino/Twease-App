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
import { PageArtwork } from "@/components/atoms/page-artwork/PageArtwork";
import { editorial, palette } from "@/components/palette";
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
      <StatusBar barStyle="dark-content" />
      <PageArtwork artwork="marbled" />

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
                color={palette.red}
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
                  <Ionicons name="mail-outline" size={20} color={palette.red} />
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
    backgroundColor: palette.canvas,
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
    backgroundColor: palette.paper,
  },
  logoCircle: {
    width: 78,
    height: 78,
    borderRadius: 6,
    transform: [{ rotate: "-8deg" }],
    backgroundColor: palette.paper,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: palette.shadow,
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 6,
  },
  brand: {
    fontSize: 33,
    fontFamily: editorial,
    color: palette.ink,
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
    color: palette.ink,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: palette.muted,
    textAlign: "center",
  },
  errorMessage: {
    fontSize: 15,
    lineHeight: 22,
    color: palette.red,
    textAlign: "center",
    maxWidth: 320,
  },
  emailText: {
    fontWeight: "700",
    color: palette.ink,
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
    backgroundColor: palette.red,
  },
  hint: {
    fontSize: 13,
    color: palette.muted,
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
    borderRadius: 4,
    backgroundColor: palette.paper,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 24,
  },
  primaryButtonText: {
    color: palette.red,
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  secondaryButtonText: {
    color: palette.red,
    fontSize: 15,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  resendUnavailable: {
    color: palette.muted,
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

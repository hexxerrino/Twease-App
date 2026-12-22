import { Redirect, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, Text, View } from "react-native";

import { PageArtwork } from "@/components/atoms/page-artwork/PageArtwork";
import AuthButton from "@/components/auth/AuthButton";
import { palette, paperStyles } from "@/components/palette";
import { ApiError } from "@/helpers/api";
import { finishGoogleAndroidSignIn, finishGoogleWebSignIn } from "@/helpers/google-sign-in";

const FAILURE_MESSAGE = "Couldn’t complete Google sign-in. Please start again from Twease.";
const EMAIL_CODE_MESSAGE = "Use an email code to sign in with this address.";

export function GoogleCallback({ android = false }: { android?: boolean }) {
  const { state, code, status } = useLocalSearchParams<{ state?: string; code?: string; status?: string }>();
  const started = useRef(false);
  const [success, setSuccess] = useState(false);
  const [requestError, setRequestError] = useState<string>();
  const needsAppHandoff = Platform.OS === "web" && android;
  const callbackError = !android && status
    ? status === "email-code" ? EMAIL_CODE_MESSAGE : FAILURE_MESSAGE
    : undefined;
  const error = callbackError ?? requestError;

  useEffect(() => {
    if (started.current || needsAppHandoff || callbackError) return;
    started.current = true;

    const finish = android
      ? finishGoogleAndroidSignIn(typeof state === "string" ? state : undefined, typeof code === "string" ? code : undefined)
      : finishGoogleWebSignIn();

    void finish
      .then(() => setSuccess(true))
      .catch((cause: unknown) => {
        setRequestError(cause instanceof ApiError && cause.status === 409 ? EMAIL_CODE_MESSAGE : FAILURE_MESSAGE);
      });
  }, [android, callbackError, code, needsAppHandoff, state]);

  if (success) return <Redirect href="/" />;

  return (
    <View style={styles.container}>
      <PageArtwork artwork="marbled" />
      <Text accessibilityRole="header" style={[paperStyles.heading, styles.title]}>Google sign-in</Text>
      {needsAppHandoff ? (
        <>
          <Text style={styles.message}>Open the Twease Android app to complete sign-in.</Text>
          {typeof code === "string" && typeof state === "string" ? (
            <AuthButton title="Open Twease" onPress={() => {
              const params = new URLSearchParams({ code, state });
              window.location.assign(`intent://twease.app/gauth-native-callback?${params}#Intent;scheme=https;package=com.hexxerrino.twease;end`);
            }} />
          ) : null}
        </>
      ) : error ? (
        <>
          <Text style={styles.message} accessibilityLiveRegion="polite">{error}</Text>
          <AuthButton title="Back to sign-in" onPress={() => setSuccess(true)} />
        </>
      ) : <ActivityIndicator color={palette.red} accessibilityLabel="Finishing Google sign-in" />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: palette.canvas },
  title: { fontSize: 30, textAlign: "center", marginBottom: 16 },
  message: { color: palette.ink, textAlign: "center", marginBottom: 16 },
});

import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AuthButton from "@/components/auth/AuthButton";
import AuthInput from "@/components/auth/AuthInput";
import { PageArtwork } from "@/components/atoms/page-artwork/PageArtwork";
import { editorial, palette, paperStyles } from "@/components/palette";
import { getErrorMessages, getErrorStatusCode } from "@/error-messages";
import { beginGoogleSignIn, googleSignInAvailable } from "@/helpers/google-sign-in";
import { useMagicLink } from "@/hooks/useMagicLink";
import { useOtp } from "@/hooks/useOtp";
import { useSessionNotice } from "@/hooks/useSessionNotice";
import { isValidEmail } from "@/helpers/validation";

const getSendCodeError = getErrorMessages("otpSend");
const getConfirmCodeError = getErrorMessages("otpConfirm");

export default function LoginScreen() {
  const magicLink = useMagicLink();
  const otp = useOtp();
  const { notice, dismissNotice } = useSessionNotice();
  const [signOutOthers, setSignOutOthers] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [enteringCode, setEnteringCode] = useState(false);
  const [emailError, setEmailError] = useState<string>();
  const [codeError, setCodeError] = useState<string>();
  const [googleError, setGoogleError] = useState(false);
  const [openingGoogle, setOpeningGoogle] = useState(false);
  const normalizedEmail = email.trim().toLowerCase();
  const isBusy = magicLink.isLoading || otp.send.isPending || otp.confirm.isPending || openingGoogle;

  async function signInWithGoogle() {
    if (isBusy) return;

    setGoogleError(false);
    setOpeningGoogle(true);

    try {
      await beginGoogleSignIn(signOutOthers);
    } catch {
      setGoogleError(true);
    } finally {
      setOpeningGoogle(false);
    }
  }

  function validateEmail() {
    if (!isValidEmail(normalizedEmail)) {
      setEmailError("Enter a valid email address.");

      return false;
    }

    setEmailError(undefined);

    return true;
  }

  function sendLink() {
    if (isBusy || !validateEmail()) return;

    otp.send.reset();
    void magicLink.send(normalizedEmail, signOutOthers);
  }

  function sendCode() {
    if (isBusy || !validateEmail()) return;

    magicLink.clearError();
    magicLink.clearResponse();
    otp.confirm.reset();
    setCodeError(undefined);
    otp.send.mutate({ email: normalizedEmail, signOutOthers }, {
      onSuccess: () => {
        setCode("");
        setEnteringCode(true);
      },
    });
  }

  function verifyCode() {
    if (isBusy || !validateEmail()) return;
    if (!/^[0-9]{6}$/.test(code)) {
      setCodeError("Enter the six-digit code from your email.");

      return;
    }

    otp.confirm.mutate({ email: normalizedEmail, code });
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBar style="dark" />
      <PageArtwork artwork="risograph" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={[paperStyles.sheet, styles.sheet]}>
          <View pointerEvents="none" style={[paperStyles.tape, styles.tape]} />
          <View style={styles.header}>
            <View aria-hidden style={styles.mark}>
              <Ionicons name="heart-outline" size={27} color={palette.red} />
            </View>
            <Text accessibilityRole="header" style={styles.title}>Welcome to Twease</Text>
            <Text style={styles.subtitle}>
              {enteringCode ? "Enter the code from your email." : "Choose how to sign in with your email."}
            </Text>
          </View>
          {notice === "expired" ? (
            <View style={styles.sessionNotice}>
              <View style={styles.sessionNoticeContent}>
                <Text style={styles.sessionNoticeTitle}>Your session ended</Text>
                <Text style={styles.sessionNoticeMessage}>
                  Please sign in again to continue using Twease.
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Dismiss session message"
                accessibilityRole="button"
                hitSlop={8}
                onPress={dismissNotice}
              >
                <Text style={styles.sessionNoticeDismiss}>Dismiss</Text>
              </Pressable>
            </View>
          ) : null}
          <AuthInput label="Email" placeholder="Enter your email" keyboardType="email-address"
            autoCapitalize="none" autoComplete="email" editable={!isBusy} value={email} onChangeText={(value) => {
              setEmail(value);
              setCode("");
              setEnteringCode(false);
              setEmailError(undefined);
              setCodeError(undefined);
              magicLink.clearError();
              otp.send.reset();
              otp.confirm.reset();
            }} error={emailError} icon="mail-outline" />
          {enteringCode ? (
            <>
              {otp.send.data === normalizedEmail ? (
                <Text style={styles.codeSentMessage} accessibilityLiveRegion="polite">
                  Code sent to {normalizedEmail}. Use the latest code if you requested more than one.
                </Text>
              ) : null}
              <AuthInput
                label="Sign-in code"
                placeholder="Six-digit code"
                accessibilityLabel="Sign-in code"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                maxLength={6}
                editable={!isBusy}
                value={code}
                onChangeText={(value) => {
                  setCode(value.replace(/[^0-9]/g, ""));
                  setCodeError(undefined);
                  otp.confirm.reset();
                }}
                error={codeError || (otp.confirm.error ? getConfirmCodeError(getErrorStatusCode(otp.confirm.error)) : undefined)}
              />
              <AuthButton title="Verify code" onPress={verifyCode} isLoading={otp.confirm.isPending} disabled={otp.send.isPending} />
              <AuthButton
                title="Resend code"
                variant="outline"
                onPress={sendCode}
                isLoading={otp.send.isPending}
                disabled={otp.confirm.isPending}
              />
              <Pressable accessibilityRole="button" disabled={isBusy} style={styles.textButton} onPress={() => {
                setEnteringCode(false);
                setCode("");
                setEmailError(undefined);
                setCodeError(undefined);
                otp.send.reset();
                otp.confirm.reset();
              }}>
                <Text style={styles.action}>Back to sign-in options</Text>
              </Pressable>
            </>
          ) : (
            <>
              <AuthButton title="Email me a sign-in link" onPress={sendLink} isLoading={magicLink.isLoading} disabled={otp.send.isPending} />
              <AuthButton title="Email me a code" variant="outline" onPress={sendCode} isLoading={otp.send.isPending} disabled={magicLink.isLoading} />
              {googleSignInAvailable() ? (
                <AuthButton title="Continue with Google" variant="outline" onPress={signInWithGoogle}
                  isLoading={openingGoogle} disabled={magicLink.isLoading || otp.send.isPending} />
              ) : null}
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel="Sign out of all other devices"
                accessibilityHint="Other devices may stay signed in for up to 15 minutes."
                accessibilityState={{ checked: signOutOthers, disabled: isBusy }}
                disabled={isBusy}
                onPress={() => setSignOutOthers((checked) => !checked)}
                style={styles.checkbox}
              >
                <Ionicons name={signOutOthers ? "checkbox" : "square-outline"} size={24} color={palette.ink} />
                <View style={styles.checkboxText}>
                  <Text style={styles.checkboxLabel}>Sign out of all other devices</Text>
                  <Text style={styles.checkboxHint}>Other devices may stay signed in for up to 15 minutes.</Text>
                </View>
              </Pressable>
              {googleError ? (
                <Text style={styles.formError} accessibilityLiveRegion="polite">Couldn’t open Google sign-in. Please try again.</Text>
              ) : null}
              {magicLink.error ? (
                <Text style={styles.formError} accessibilityLiveRegion="polite">{magicLink.error}</Text>
              ) : null}
              {magicLink.response?.email === normalizedEmail && !magicLink.error ? (
                <Text style={styles.sentMessage} accessibilityLiveRegion="polite">
                  Check {normalizedEmail} for your sign-in link.
                </Text>
              ) : null}
            </>
          )}
          {otp.send.error ? (
            <Text style={styles.formError} accessibilityLiveRegion="polite">
              {getSendCodeError(getErrorStatusCode(otp.send.error))}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.canvas },
  content: { flexGrow: 1, padding: 20, justifyContent: "center", alignItems: "center" },
  sheet: { width: "100%", maxWidth: 470, paddingHorizontal: 22, paddingVertical: 27 },
  tape: { alignSelf: "center" },
  header: { alignItems: "center", marginBottom: 22 },
  mark: {
    width: 58,
    height: 58,
    marginBottom: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: palette.red,
    backgroundColor: palette.redWash,
    borderRadius: 4,
    transform: [{ rotate: "-8deg" }],
  },
  title: { fontSize: 33, fontFamily: editorial, textAlign: "center", color: palette.ink, marginBottom: 8 },
  subtitle: { fontSize: 16, color: palette.muted, textAlign: "center" },
  checkbox: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12 },
  checkboxText: { flex: 1 },
  checkboxLabel: { color: palette.ink, fontSize: 16 },
  checkboxHint: { color: palette.muted, marginTop: 2 },
  sessionNotice: {
    alignItems: "flex-start",
    backgroundColor: palette.redWash,
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
    padding: 14,
  },
  sessionNoticeContent: { flex: 1 },
  sessionNoticeTitle: { color: palette.ink, fontSize: 15, fontWeight: "700" },
  sessionNoticeMessage: { color: palette.ink, fontSize: 14, marginTop: 3 },
  sessionNoticeDismiss: { color: palette.red, fontSize: 14, fontWeight: "700" },
  sentMessage: { marginTop: 16, color: palette.ink, textAlign: "center" },
  codeSentMessage: { marginBottom: 16, color: palette.ink },
  formError: { marginTop: 12, color: palette.red, textAlign: "center" },
  textButton: { alignSelf: "center", padding: 12 },
  action: { color: palette.red, fontWeight: "700" },
});

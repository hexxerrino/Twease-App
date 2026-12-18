import { useMutation, useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import AuthButton from "@/components/auth/AuthButton";
import AuthInput from "@/components/auth/AuthInput";
import { ApiError, authApiFetch, responseError } from "@/helpers/api";
import type { User } from "@/helpers/user";
import { isValidEmail } from "@/helpers/validation";
import { ME, PROTECTED_QUERY_KEY, queryClient } from "@/lib/query-client";

const PATH = "/api/users/me/email-change";
type Side = "current" | "new";
type Verification = { email: string; status: "pending" | "sent" | "verified" };
type EmailChange = { current: Verification; new: Verification | null };
type ChangeStatus = { change: EmailChange | null };
type Action =
  | { kind: "send"; side: Side; email?: string; resend?: boolean }
  | { kind: "confirm"; side: Side; code: string }
  | { kind: "cancel" };

async function request(path: string, method: string, body?: object) {
  const response = await authApiFetch(path, { method, body: body && JSON.stringify(body) });
  if (!response.ok) throw responseError(response);

  return response;
}

function errorMessage(error: unknown, pendingChange: EmailChange | null | undefined) {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400: return "Enter a different, valid email address.";
      case 403: return "Sign in again before changing your email.";
      case 409: return pendingChange?.current.status === "verified" && !pendingChange.new
        ? "That email already belongs to another Twease profile."
        : "The change could not be completed. Check the current step below.";
      case 410: return "This verification has expired or changed. Check the current status below.";
      case 422: return "The code was incorrect or expired. Start a new email change to try again.";
      case 429: return "Too many attempts. Wait a while before requesting another code.";
    }
  }

  return "Couldn’t continue the email change. Try again.";
}

export default function ChangeEmailForm({ userId, currentEmail }: { userId: string; currentEmail: string }) {
  const [email, setEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState<{ side: Side; value: string }>();
  const [validationError, setValidationError] = useState<string>();
  const [completed, setCompleted] = useState(false);
  const actionInFlight = useRef(false);
  const pending = useQuery({
    queryKey: [...PROTECTED_QUERY_KEY, "email-change", userId],
    staleTime: 0,
    queryFn: async () => {
      const response = await request(PATH, "GET");

      return await response.json() as ChangeStatus;
    },
  });
  const change = useMutation({
    retry: false,
    scope: { id: "current-user" },
    mutationFn: async (action: Action) => {
      const expectedEmail = pending.data?.change?.new?.email;
      switch (action.kind) {
        case "send":
          await request(`${PATH}/send`, "POST", { side: action.side, email: action.email });

          if (action.email) setEmail("");

          setVerificationCode(undefined);

          break;
        case "confirm":
          await request(`${PATH}/confirm`, "POST", { side: action.side, code: action.code });
          setVerificationCode(undefined);

          break;
        case "cancel":
          await request(PATH, "DELETE");
          setEmail("");
          setVerificationCode(undefined);

          break;
      }

      const { data: next } = await pending.refetch({ throwOnError: true });
      if (action.kind === "confirm" && action.side === "new" && next?.change === null) {
        await queryClient.invalidateQueries({ queryKey: ME, exact: true });

        const user = queryClient.getQueryData<User | null>(ME);
        setEmail("");
        setCompleted(user?.id === userId && user.email === expectedEmail);
      }
    },
    onError: async () => {
      const { data: next } = await pending.refetch();
      if (next?.change === null) setVerificationCode(undefined);
    },
  });

  function runAction(action: Action) {
    if (actionInFlight.current) return;
    actionInFlight.current = true;
    void change.mutateAsync(action).catch(() => undefined).finally(() => {
      actionInFlight.current = false;
    });
  }

  function sendNewCode() {
    const proposed = email.trim().toLowerCase();
    if (!isValidEmail(proposed) || proposed.length > 254 || proposed === currentEmail.toLowerCase()) {
      setValidationError("Enter a different, valid email address.");

      return;
    }

    setValidationError(undefined);
    runAction({ kind: "send", side: "new", email: proposed });
  }

  function confirm(side: Side, code: string) {
    if (code.length !== 6) {
      setValidationError("Enter the six-digit verification code.");

      return;
    }

    setValidationError(undefined);
    runAction({ kind: "confirm", side, code });
  }

  const pendingChange = pending.data?.change;
  if (pending.isPending) return <Text style={styles.hint}>Checking email verification…</Text>;
  if (pending.isError && pendingChange === undefined) {
    return <AuthButton title="Retry loading email settings" variant="outline" onPress={() => void pending.refetch()} />;
  }

  const error = validationError ?? errorMessage(change.error ?? pending.error, pendingChange);
  const busy = change.isPending;
  const side = pendingChange?.current.status === "verified" ? "new" : "current";
  const verification = pendingChange?.[side];
  const code = verificationCode?.side === side ? verificationCode.value : "";
  const label = side === "current" ? "Current email" : "New email";

  return (
    <View>
      {completed && <Text style={styles.verified} accessibilityLiveRegion="polite">Your sign-in email has been changed.</Text>}
      {(validationError || change.error || pending.error) && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
      {pendingChange ? (
        <>
          {side === "new" && <Text style={styles.verified} accessibilityLiveRegion="polite">Current email verified</Text>}
          {pendingChange && !verification && (
            <>
              <AuthInput
                label="New email address"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  setValidationError(undefined);
                  change.reset();
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                maxLength={254}
                editable={!busy}
              />
              <AuthButton title="Send code to new email" onPress={sendNewCode} isLoading={busy && change.variables?.kind === "send"} disabled={busy} />
            </>
          )}
          {verification && (
            <View style={styles.address}>
              <Text style={styles.label}>Verify your {label.toLowerCase()}</Text>
              <Text style={styles.hint}>{verification.email}</Text>
              {verification.status === "sent" && (
                <AuthInput
                  key={side}
                  label={`${label} code`}
                  value={code}
                  onChangeText={(value) => {
                    setValidationError(undefined);
                    setVerificationCode({ side, value: value.replace(/[^0-9]/g, "") });
                  }}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  maxLength={6}
                  editable={!busy}
                />
              )}
            </View>
          )}
          {verification?.status === "sent" && (
            <AuthButton
              title={side === "current" ? "Verify current email" : "Verify and change email"}
              onPress={() => confirm(side, code)}
              isLoading={busy && change.variables?.kind === "confirm"}
              disabled={busy || code.length !== 6}
            />
          )}
          {verification && verification.status !== "verified" && (
            <AuthButton
              title={verification.status === "sent" ? "Resend code" : "Send code"}
              variant="outline"
              onPress={() => {
                setValidationError(undefined);
                runAction({ kind: "send", side, resend: true });
              }}
              disabled={busy}
              isLoading={busy && change.variables?.kind === "send" && change.variables.resend}
            />
          )}
          {change.isSuccess && change.variables?.kind === "send" && change.variables.resend && change.variables.side === side && (
            <Text style={styles.hint} accessibilityLiveRegion="polite">A new code was sent.</Text>
          )}
          {verification?.status === "verified" && (
            <Text style={styles.error}>That address belongs to another profile. Cancel to choose a different address.</Text>
          )}
          <AuthButton
            title="Cancel email change"
            variant="outline"
            onPress={() => {
              setValidationError(undefined);
              runAction({ kind: "cancel" });
            }}
            disabled={busy}
          />
        </>
      ) : (
        <AuthButton
          title="Change sign-in email"
          variant="outline"
          disabled={busy}
          isLoading={busy}
          onPress={() => {
            setCompleted(false);
            runAction({ kind: "send", side: "current" });
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  address: { marginBottom: 12 },
  label: { color: "#242424", fontWeight: "700" },
  hint: { color: "#5B5B5B", marginBottom: 8 },
  verified: { color: "#225C3D", fontWeight: "700", marginBottom: 8 },
  error: { color: "#B42318", marginBottom: 8 },
});

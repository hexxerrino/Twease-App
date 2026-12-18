import * as SecureStore from "expo-secure-store";
import { Linking, Platform } from "react-native";

import { apiFetch, responseError, storeResponseTokens } from "@/helpers/api";
import { authTokenStorage } from "@/helpers/auth-token-storage";
import { generatePkcePair } from "@/helpers/pkce";
import { clearSessionNotice } from "@/helpers/query-cache";
import { createUuid } from "@/helpers/uuid";
import { ME, queryClient } from "@/lib/query-client";

const CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_AUTH_CLIENT_ID;
const ATTEMPT_KEY = "google-sign-in-attempt";
const ATTEMPT_LIFETIME_MS = 10 * 60_000;
const ANDROID_CALLBACK = "https://twease.app/gauth-native-callback";

type GoogleAttempt = {
  state: string;
  nonce: string;
  verifier: string;
  expiresAt: number;
  signOutOthers?: boolean;
};

function isGoogleAttempt(value: unknown): value is GoogleAttempt {
  return typeof value === "object" && value !== null &&
    "state" in value && typeof value.state === "string" &&
    "nonce" in value && typeof value.nonce === "string" &&
    "verifier" in value && typeof value.verifier === "string" &&
    "expiresAt" in value && typeof value.expiresAt === "number";
}

export function googleSignInAvailable() {
  return Platform.OS === "web" || (Platform.OS === "android" && Boolean(CLIENT_ID));
}

export async function beginGoogleSignIn(signOutOthers: boolean) {
  if (Platform.OS === "web") {
    const path = signOutOthers ? "/api/auth/google-start?sign_out_others=true" : "/api/auth/google-start";
    const response = await apiFetch(path, { method: "POST" });

    if (!response.ok) throw responseError(response);
    const { url } = await response.json() as { url: string };
    window.location.assign(url);

    return;
  }

  if (Platform.OS !== "android" || !CLIENT_ID) {
    throw new Error("Google sign-in is unavailable here.");
  }

  const { challenge, verifier } = await generatePkcePair();
  const attempt = {
    state: createUuid(),
    nonce: createUuid(),
    verifier,
    signOutOthers,
    expiresAt: Date.now() + ATTEMPT_LIFETIME_MS,
  };
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: ANDROID_CALLBACK,
    response_type: "code",
    scope: "openid email",
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();

  await SecureStore.setItemAsync(ATTEMPT_KEY, JSON.stringify(attempt));
  await Linking.openURL(url.href);
}

export async function finishGoogleWebSignIn() {
  await queryClient.cancelQueries({ queryKey: ME, exact: true });

  await authTokenStorage.markAuthTokensPresent();

  clearSessionNotice();
  await queryClient.invalidateQueries({ queryKey: ME, exact: true }, { throwOnError: true });

  if (!queryClient.getQueryData(ME)) throw new Error("Couldn’t verify the new session. Please try again.");
}

export async function finishGoogleAndroidSignIn(state?: string, code?: string) {
  const attempt = await SecureStore.getItemAsync(ATTEMPT_KEY)
    .then((raw): unknown => raw ? JSON.parse(raw) : null)
    .catch(() => null);

  if (!isGoogleAttempt(attempt) || !state || attempt.state !== state || attempt.expiresAt <= Date.now()) {
    if (code) {
      await apiFetch("/api/auth/google-reject", {
        method: "POST",
        body: JSON.stringify({ code }),
      }).catch(() => {});
    }

    throw new Error("This Google sign-in attempt is missing or expired. Please start again.");
  }

  await SecureStore.deleteItemAsync(ATTEMPT_KEY);

  if (!code) throw new Error("Google sign-in was cancelled or declined.");

  const response = await apiFetch("/api/auth/google-confirm", {
    method: "POST",
    body: JSON.stringify({
      code,
      code_verifier: attempt.verifier,
      nonce: attempt.nonce,
      sign_out_others: attempt.signOutOthers === true,
    }),
  });

  if (!response.ok) throw responseError(response);

  await storeResponseTokens(response);
  clearSessionNotice();
  await queryClient.invalidateQueries({ queryKey: ME, exact: true }, { throwOnError: true });

  if (!queryClient.getQueryData(ME)) throw new Error("Couldn’t verify the new session. Please try again.");
}

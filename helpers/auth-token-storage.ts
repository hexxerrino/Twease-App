import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { createUuid } from "@/helpers/uuid";

const ACCESS_TOKEN_KEY = "twease_access_token";
const REFRESH_TOKEN_KEY = "twease_refresh_token";
const WEB_ACCESS_TOKEN_HINT_KEY = "twease_has_access_token";
const WEB_SESSION_HINT_KEY = "twease_has_session";
const ACCESS_TOKEN_LIFETIME_SECONDS = 15 * 60; // 0.25 hours / 0.0104 days

type AuthTokens = { accessToken: string | null; refreshToken: string | null };

let cachedAuthTokens: AuthTokens | undefined;
let authTokenHydration: Promise<AuthTokens> | null = null;

function hasWebCookie(name: string): boolean {
  return document.cookie
    .split(";")
    .some((cookie) => cookie.trim().startsWith(`${name}=`));
}

function setWebHintCookie(name: string, maxAge: number): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  document.cookie = `${name}=true; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

function removeWebHintCookie(name: string): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

function getWebSessionVersion(): string | null {
  const version = window.localStorage.getItem(WEB_SESSION_HINT_KEY);
  if (version !== null) return version;
  if (!hasWebCookie(WEB_SESSION_HINT_KEY)) return null;

  window.localStorage.setItem(WEB_SESSION_HINT_KEY, "true");
  removeWebHintCookie(WEB_SESSION_HINT_KEY);

  return "true";
}

async function hydrateAuthTokens(): Promise<AuthTokens> {
  if (Platform.OS === "web") return { accessToken: null, refreshToken: null };
  if (cachedAuthTokens) return cachedAuthTokens;
  if (!authTokenHydration) {
    authTokenHydration = Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
    ]).then(([accessToken, refreshToken]) => {
      cachedAuthTokens = { accessToken, refreshToken };

      return cachedAuthTokens;
    }).finally(() => {
      authTokenHydration = null;
    });
  }

  return authTokenHydration;
}

export const authTokenStorage = {
  getWebSessionVersion,
  async markAuthTokensPresent() {
    if (Platform.OS === "web") {
      setWebHintCookie(WEB_ACCESS_TOKEN_HINT_KEY, ACCESS_TOKEN_LIFETIME_SECONDS);
      window.localStorage.setItem(WEB_SESSION_HINT_KEY, createUuid());
      removeWebHintCookie(WEB_SESSION_HINT_KEY);
    }
  },
  async set(accessToken: string, refreshToken: string) {
    if (Platform.OS === "web") return;

    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken),
    ]);
    cachedAuthTokens = { accessToken, refreshToken };
  },
  async getAccessToken(): Promise<string | null> {
    if (Platform.OS === "web") return null;

    return (await hydrateAuthTokens()).accessToken;
  },
  async getRefreshToken(): Promise<string | null> {
    if (Platform.OS === "web") return null;

    return (await hydrateAuthTokens()).refreshToken;
  },
  async hasAccessToken(): Promise<boolean> {
    if (Platform.OS === "web") return hasWebCookie(WEB_ACCESS_TOKEN_HINT_KEY);

    return Boolean((await hydrateAuthTokens()).accessToken);
  },
  async hasRefreshToken(): Promise<boolean> {
    if (Platform.OS === "web") return getWebSessionVersion() !== null;

    return Boolean((await hydrateAuthTokens()).refreshToken);
  },
  async removeAccessToken() {
    if (Platform.OS === "web") {
      removeWebHintCookie(WEB_ACCESS_TOKEN_HINT_KEY);

      return;
    }

    const tokens = await hydrateAuthTokens();

    cachedAuthTokens = { ...tokens, accessToken: null };
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  },
  async remove() {
    if (Platform.OS === "web") {
      removeWebHintCookie(WEB_ACCESS_TOKEN_HINT_KEY);
      removeWebHintCookie(WEB_SESSION_HINT_KEY);
      window.localStorage.removeItem(WEB_SESSION_HINT_KEY);

      return;
    }

    cachedAuthTokens = { accessToken: null, refreshToken: null };
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
  },
};

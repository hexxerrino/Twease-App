import { authTokenStorage } from "@/helpers/auth-token-storage";
import { handleSessionEnd } from "@/helpers/query-cache";
import Constants from "expo-constants";
import { Platform } from "react-native";

export type RefreshResult = "refreshed" | "rejected" | "unavailable";
const CLIENT_TYPE = Platform.OS === "web" ? "web" : "native";
const REFRESH_PATH = "/api/auth/refresh";
const LOGOUT_PATH = "/api/auth/logout";
export const SESSION_CHECK_PATH = "/api/realtime/session-check";
const SESSION_LOCK = "twease:session";
const REQUEST_LOCK = "twease:authenticated-requests";
const LOGOUT_LOCK = "twease:logout";
let refreshRequest: Promise<RefreshResult> | null = null;
let logoutPromise: Promise<void> | null = null;
const activeRequests = new Set<Promise<Response>>();

function getSessionLocks() {
  return Platform.OS === "web" && typeof navigator !== "undefined"
    ? navigator.locks
    : undefined;
}

export class SessionUnavailableError extends Error {
  constructor() {
    super(
      "Your session could not be checked. Please try again when the server is available.",
    );
    this.name = "SessionUnavailableError";
  }
}

export class ApiError extends Error {
  constructor(public readonly status: number) {
    super(`Request failed with status ${status}`);
    this.name = "ApiError";
  }
}

function getDevApiUrl(): string {
  const port = process.env.EXPO_PUBLIC_DEV_PORT;

  if (Platform.OS === "web") {
    return `http://${window.location.hostname}:${port}`;
  }

  const debuggerHost = Constants.expoConfig?.hostUri?.split(":")[0];

  return debuggerHost
    ? `http://${debuggerHost}:${port}`
    : `http://localhost:${port}`;
}

export function getApiUrl(): string {
  if (__DEV__) return getDevApiUrl();
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;
  if (!apiUrl) throw new Error("EXPO_PUBLIC_API_URL is required in production");

  return apiUrl;
}

function hasFormDataBody(body: BodyInit | null | undefined): boolean {
  return typeof FormData !== "undefined" && body instanceof FormData;
}

export async function storeResponseTokens(response: Response): Promise<void> {
  if (!response.ok) {
    throw new Error(
      "Cannot store authentication tokens from an unsuccessful response.",
    );
  }

  if (Platform.OS === "web") {
    await authTokenStorage.markAuthTokensPresent();

    return;
  }

  const data = (await response
    .clone()
    .json()
    .catch(() => null)) as {
    access_token?: unknown;
    refresh_token?: unknown;
  } | null;
  if (
    typeof data?.access_token !== "string" ||
    typeof data.refresh_token !== "string"
  ) {
    throw new Error("The server returned incomplete authentication tokens.");
  }

  await authTokenStorage.set(data.access_token, data.refresh_token);
}

export async function apiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("X-Client-Type", CLIENT_TYPE);

  if (
    init.body != null &&
    !hasFormDataBody(init.body) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${getApiUrl()}${path}`, {
    ...init,
    ...(Platform.OS === "web" ? { credentials: "include" as const } : {}),
    headers,
  });
}

async function runRefresh(): Promise<RefreshResult> {
  try {
    const refreshToken = await authTokenStorage.getRefreshToken();
    const headers = new Headers();
    if (refreshToken) headers.set("Authorization", `Bearer ${refreshToken}`);
    const response = await apiFetch(REFRESH_PATH, { method: "POST", headers });
    if (response.ok) {
      await storeResponseTokens(response);

      return "refreshed";
    }

    if (response.status !== 401) return "unavailable";

    await authTokenStorage.remove();
    await handleSessionEnd("expired");

    return "rejected";
  } catch {
    return "unavailable";
  }
}

async function refreshSession(): Promise<RefreshResult> {
  const locks = getSessionLocks();
  if (locks) {
    try {
      const previousVersion = authTokenStorage.getWebSessionVersion();

      return await locks.request(
        SESSION_LOCK,
        async (): Promise<RefreshResult> => {
          const currentVersion = authTokenStorage.getWebSessionVersion();
          if (currentVersion === null) {
            await handleSessionEnd("expired");

            return "rejected";
          }

          if (currentVersion !== previousVersion) return "refreshed";

          return runRefresh();
        },
      );
    } catch {
      return "unavailable";
    }
  }

  if (!refreshRequest) {
    refreshRequest = runRefresh().finally(() => {
      refreshRequest = null;
    });
  }

  return refreshRequest;
}

function withAccessToken(
  init: RequestInit,
  accessToken: string | null,
): RequestInit {
  if (!accessToken) return init;
  const headers = new Headers(init.headers);

  headers.set("Authorization", `Bearer ${accessToken}`);

  return { ...init, headers };
}

function unauthorizedResponse(): Response {
  return new Response(null, { status: 401, statusText: "Unauthorized" });
}

async function fetchAfterRefresh(
  path: string,
  init: RequestInit,
  rejectedResponse: Response,
  missingSessionReason: "expired" | "missing",
): Promise<Response> {
  const hasRefreshToken = await authTokenStorage.hasRefreshToken();

  if (!hasRefreshToken) {
    await handleSessionEnd(missingSessionReason);

    return rejectedResponse;
  }

  const refreshResult = await refreshSession();

  if (refreshResult === "unavailable") throw new SessionUnavailableError();
  if (refreshResult === "rejected") return rejectedResponse;

  const accessToken = await authTokenStorage.getAccessToken();

  return apiFetch(path, withAccessToken(init, accessToken));
}

export async function authApiFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const locks = getSessionLocks();
  if (locks) {
    return locks.request(
      REQUEST_LOCK,
      { mode: "shared", ifAvailable: true },
      (lock) => {
        if (!lock) throw new Error("Sign-out is in progress.");

        return sendAuthenticatedRequest(path, init);
      },
    );
  }

  if (logoutPromise) throw new Error("Sign-out is in progress.");
  const request = sendAuthenticatedRequest(path, init);
  activeRequests.add(request);

  try {
    return await request;
  } finally {
    activeRequests.delete(request);
  }
}

async function sendAuthenticatedRequest(
  path: string,
  init: RequestInit,
): Promise<Response> {
  const hasAccessToken = await authTokenStorage.hasAccessToken();
  if (!hasAccessToken) {
    return fetchAfterRefresh(path, init, unauthorizedResponse(), "missing");
  }

  const accessToken = await authTokenStorage.getAccessToken();
  const webSessionVersion =
    CLIENT_TYPE === "web" ? authTokenStorage.getWebSessionVersion() : null;

  const response = await apiFetch(path, withAccessToken(init, accessToken));

  if (response.status !== 401) return response;

  if (CLIENT_TYPE === "web") {
    const currentVersion = authTokenStorage.getWebSessionVersion();
    if (currentVersion !== null && currentVersion !== webSessionVersion) {
      return apiFetch(path, init);
    }
  } else {
    const currentToken = await authTokenStorage.getAccessToken();

    if (currentToken && currentToken !== accessToken) {
      return apiFetch(path, withAccessToken(init, currentToken));
    }
  }

  await authTokenStorage.removeAccessToken();

  return fetchAfterRefresh(path, init, response, "expired");
}

export async function logoutRequest(
  refreshToken: string | null,
): Promise<void> {
  const headers = new Headers();
  if (refreshToken) headers.set("Authorization", `Bearer ${refreshToken}`);
  const response = await apiFetch(LOGOUT_PATH, { method: "POST", headers });
  if (!response.ok) throw responseError(response);
}

async function finishLogout(): Promise<void> {
  const refreshToken = await authTokenStorage.getRefreshToken();
  await logoutRequest(refreshToken);

  await authTokenStorage.remove();
  await handleSessionEnd("logout");
}

export function signOut(): Promise<void> {
  const locks = getSessionLocks();
  if (locks) {
    return locks.request(LOGOUT_LOCK, () =>
      locks.request(REQUEST_LOCK, async () => {
        if (authTokenStorage.getWebSessionVersion() === null) {
          await handleSessionEnd("logout");

          return;
        }

        await finishLogout();
      }),
    );
  }

  if (logoutPromise) return logoutPromise;
  logoutPromise = Promise.allSettled(activeRequests)
    .then(finishLogout)
    .finally(() => {
      logoutPromise = null;
    });

  return logoutPromise;
}

export function responseError(response: Response): ApiError {
  return new ApiError(response.status);
}

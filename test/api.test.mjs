import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { test } from "node:test";
import { build } from "../../twease-api/node_modules/esbuild/lib/main.js";

globalThis.__apiStorage = {
  accessToken: "access-token",
  refreshToken: "refresh-token",
  webSessionVersion: "true",
  removeCount: 0,
  sessionEndCount: 0,
  sessionEndReasons: [],
  setCount: 0,
};

const bundled = await build({
  entryPoints: ["helpers/api.ts"],
  bundle: true,
  format: "esm",
  platform: "browser",
  write: false,
  define: { __DEV__: "true" },
  plugins: [{
    name: "api-test-mocks",
    setup(buildApi) {
      buildApi.onResolve({ filter: /^expo-constants$/ }, () => ({
        path: "expo-constants",
        namespace: "mock",
      }));
      buildApi.onResolve({ filter: /^react-native$/ }, () => ({
        path: "react-native",
        namespace: "mock",
      }));
      buildApi.onResolve({ filter: /^@\/helpers\/auth-token-storage$/ }, () => ({
        path: "storage",
        namespace: "mock",
      }));
      buildApi.onResolve({ filter: /^@\/helpers\/query-cache$/ }, () => ({
        path: "query-cache",
        namespace: "mock",
      }));
      buildApi.onLoad({ filter: /.*/, namespace: "mock" }, ({ path }) => {
        if (path === "expo-constants") {
          return { contents: "export default { expoConfig: { hostUri: 'localhost:8081' } };" };
        }

        if (path === "react-native") {
          return { contents: "export const Platform = { OS: globalThis.__apiPlatform ?? 'native' };" };
        }

        if (path === "query-cache") {
          return {
            contents: `
              const state = globalThis.__apiStorage;
              export async function handleSessionEnd(reason) {
                state.sessionEndCount += 1;
                state.sessionEndReasons.push(reason);
              }
            `,
          };
        }

        return {
          contents: `
            const state = globalThis.__apiStorage;
            const web = globalThis.__apiPlatform === "web";
            export const authTokenStorage = {
              getWebSessionVersion: () => state.webSessionVersion,
              getAccessToken: async () => web ? null : state.accessToken,
              getRefreshToken: async () => web ? null : state.refreshToken,
              hasAccessToken: async () => Boolean(state.accessToken),
              hasRefreshToken: async () => Boolean(state.refreshToken),
              set: async (accessToken, refreshToken) => {
                state.accessToken = accessToken;
                state.refreshToken = refreshToken;
                state.setCount += 1;
              },
              remove: async () => {
                state.accessToken = null;
                state.refreshToken = null;
                state.webSessionVersion = null;
                state.removeCount += 1;
              },
              removeAccessToken: async () => {
                state.accessToken = null;
              },
              markAuthTokensPresent: async () => {
                state.webSessionVersion = crypto.randomUUID();
              },
            };
          `,
        };
      });
    },
  }],
});

const apiModule = `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].contents).toString("base64")}`;
const api = await import(apiModule);

function resetStorage() {
  Object.assign(globalThis.__apiStorage, {
    accessToken: "access-token",
    refreshToken: "refresh-token",
    webSessionVersion: "true",
    removeCount: 0,
    sessionEndCount: 0,
    sessionEndReasons: [],
    setCount: 0,
  });
}

function tokenResponse() {
  return Response.json({ access_token: "new-access", refresh_token: "new-refresh" });
}

async function expectRetryWithNewCredentials(client, rotate, expectedAuthHeaders) {
  resetStorage();

  const requestStarted = Promise.withResolvers();
  const firstResponse = Promise.withResolvers();
  const headers = [];
  globalThis.fetch = async (url, init) => {
    assert.ok(url.endsWith("/resource"));
    headers.push(init.headers.get("Authorization"));

    if (headers.length === 1) {
      requestStarted.resolve();

      return firstResponse.promise;
    }

    return new Response(null, { status: 204 });
  };

  const request = client.authApiFetch("/resource");
  await requestStarted.promise;
  rotate();
  firstResponse.resolve(new Response(null, { status: 401 }));

  assert.equal((await request).status, 204);
  assert.deepEqual(headers, expectedAuthHeaders);
  assert.ok(globalThis.__apiStorage.accessToken);
}

test("API session refresh behavior", async (context) => {
  await context.test("a late 401 retries with the current native access token", async () => {
    await expectRetryWithNewCredentials(api, () => {
      globalThis.__apiStorage.accessToken = "new-access";
    }, ["Bearer access-token", "Bearer new-access"]);
  });

  await context.test("returns 401 without a request when both tokens are missing", async () => {
    resetStorage();
    globalThis.__apiStorage.accessToken = null;
    globalThis.__apiStorage.refreshToken = null;

    let calls = 0;

    globalThis.fetch = async () => {
      calls += 1;

      return Response.json({ ok: true });
    };

    const response = await api.authApiFetch("/resource");

    assert.equal(response.status, 401);
    assert.equal(calls, 0);
    assert.equal(globalThis.__apiStorage.sessionEndCount, 1);
    assert.deepEqual(globalThis.__apiStorage.sessionEndReasons, ["missing"]);
  });

  await context.test("refreshes before the request when the access token is missing", async () => {
    resetStorage();
    globalThis.__apiStorage.accessToken = null;

    const calls = [];

    globalThis.fetch = async (url, init) => {
      calls.push({ url, init });

      return url.endsWith("/api/auth/refresh")
        ? tokenResponse()
        : Response.json({ ok: true });
    };

    const response = await api.authApiFetch("/resource");

    assert.equal(response.status, 200);
    assert.equal(calls[0].url.endsWith("/api/auth/refresh"), true);
    assert.equal(calls[0].init.headers.get("Authorization"), "Bearer refresh-token");
    assert.equal(calls[1].url.endsWith("/resource"), true);
    assert.equal(calls[1].init.headers.get("Authorization"), "Bearer new-access");
  });

  await context.test("does not refresh after a 401 when the refresh token is missing", async () => {
    resetStorage();
    globalThis.__apiStorage.refreshToken = null;

    let calls = 0;

    globalThis.fetch = async () => {
      calls += 1;

      return new Response(null, { status: 401 });
    };

    const response = await api.authApiFetch("/resource");

    assert.equal(response.status, 401);
    assert.equal(calls, 1);
    assert.equal(globalThis.__apiStorage.accessToken, null);
    assert.equal(globalThis.__apiStorage.sessionEndCount, 1);
    assert.deepEqual(globalThis.__apiStorage.sessionEndReasons, ["expired"]);
  });

  await context.test("leaves 408 and 429 responses with the caller", async () => {
    for (const status of [408, 429]) {
      resetStorage();

      globalThis.fetch = async () => new Response(null, { status });

      const response = await api.authApiFetch("/resource");

      assert.equal(response.status, status);
      assert.equal(globalThis.__apiStorage.sessionEndCount, 0);
      assert.equal(globalThis.__apiStorage.removeCount, 0);
    }
  });

  await context.test("retries once after a successful refresh", async () => {
    resetStorage();

    const calls = [];

    globalThis.fetch = async (url, init) => {
      calls.push({ url, init });

      if (url.endsWith("/api/auth/refresh")) return tokenResponse();

      return calls.filter((call) => call.url.endsWith("/resource")).length === 1
        ? new Response(null, { status: 401 })
        : Response.json({ ok: true });
    };

    const response = await api.authApiFetch("/resource");

    assert.equal(response.status, 200);
    assert.equal(globalThis.__apiStorage.setCount, 1);
    assert.equal(calls.filter((call) => call.url.endsWith("/api/auth/refresh")).length, 1);

    const resourceCalls = calls.filter((call) => call.url.endsWith("/resource"));

    assert.equal(resourceCalls[0].init.headers.get("Authorization"), "Bearer access-token");
    assert.equal(resourceCalls[1].init.headers.get("Authorization"), "Bearer new-access");
  });

  await context.test("returns the retry when it remains unauthorized", async () => {
    resetStorage();

    globalThis.fetch = async (url) =>
      url.endsWith("/api/auth/refresh")
        ? tokenResponse()
        : new Response(null, { status: 401 });

    const response = await api.authApiFetch("/resource");

    assert.equal(response.status, 401);
  });

  await context.test("returns the original response after refresh rejection", async () => {
    resetStorage();

    const original = new Response(null, { status: 401 });
    globalThis.fetch = async (url) =>
      url.endsWith("/api/auth/refresh")
        ? new Response(null, { status: 401 })
        : original;

    const response = await api.authApiFetch("/resource");

    assert.equal(response, original);
    assert.equal(globalThis.__apiStorage.removeCount, 1);
    assert.equal(globalThis.__apiStorage.sessionEndCount, 1);
    assert.deepEqual(globalThis.__apiStorage.sessionEndReasons, ["expired"]);
  });

  await context.test("keeps tokens and throws when refresh is unavailable", async () => {
    for (const refreshFailure of [
      () => new Response(null, { status: 403 }),
      () => new Response(null, { status: 503 }),
      () => { throw new TypeError("offline"); },
    ]) {
      resetStorage();
      globalThis.fetch = async (url) =>
        url.endsWith("/api/auth/refresh")
          ? refreshFailure()
          : new Response(null, { status: 401 });

      await assert.rejects(
        api.authApiFetch("/resource"),
        (error) => error instanceof api.SessionUnavailableError,
      );
      assert.equal(globalThis.__apiStorage.removeCount, 0);
      assert.equal(globalThis.__apiStorage.refreshToken, "refresh-token");
    }
  });

  await context.test("shares one refresh across concurrent callers", async () => {
    resetStorage();

    let refreshCalls = 0;
    const resourceCalls = new Map();

    globalThis.fetch = async (url) => {
      if (url.endsWith("/api/auth/refresh")) {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 10));

        return tokenResponse();
      }

      const count = (resourceCalls.get(url) ?? 0) + 1;

      resourceCalls.set(url, count);

      return count === 1
        ? new Response(null, { status: 401 })
        : Response.json({ ok: true });
    };

    const responses = await Promise.all([
      api.authApiFetch("/resource-a"),
      api.authApiFetch("/resource-b"),
    ]);

    assert.deepEqual(responses.map((response) => response.status), [200, 200]);
    assert.equal(refreshCalls, 1);
  });

  await context.test("sets JSON content type only for eligible bodies", async () => {
    const requests = [];

    globalThis.fetch = async (_url, init) => {
      requests.push(init);

      return Response.json({ ok: true });
    };

    await api.apiFetch("/no-body");
    await api.apiFetch("/json", { method: "POST", body: "{}" });
    await api.apiFetch(
      "/text",
      { method: "POST", body: "text", headers: { "Content-Type": "text/plain" } },
    );
    await api.apiFetch(
      "/form",
      { method: "POST", body: new FormData() },
    );

    assert.equal(requests[0].headers.get("Content-Type"), null);
    assert.equal(requests[1].headers.get("Content-Type"), "application/json");
    assert.equal(requests[2].headers.get("Content-Type"), "text/plain");
    assert.equal(requests[3].headers.get("Content-Type"), null);
    assert.equal(requests[0].headers.get("Authorization"), null);
    assert.equal("credentials" in requests[0], false);
  });

  await context.test("native logout drains concurrent requests and their refresh before revoking", async () => {
    resetStorage();

    const bothStarted = Promise.withResolvers();
    const firstResponse = Promise.withResolvers();
    const secondResponse = Promise.withResolvers();
    const networkError = new Error("offline");
    const calls = [];
    globalThis.fetch = async (url, init) => {
      const path = url.slice(url.indexOf("/api/"));
      calls.push(path);

      if (path === "/api/auth/refresh") return tokenResponse();
      if (path === "/api/auth/logout") {
        assert.equal(init.headers.get("Authorization"), "Bearer new-refresh");

        return new Response(null, { status: 204 });
      }

      if (init.headers.get("Authorization") === "Bearer new-access") {
        return new Response(null, { status: 204 });
      }

      if (calls.length === 2) bothStarted.resolve();

      return path === "/api/one" ? firstResponse.promise : secondResponse.promise;
    };

    const first = api.authApiFetch("/api/one");
    const second = assert.rejects(api.authApiFetch("/api/two"), networkError);
    await bothStarted.promise;

    const logout = api.signOut();
    assert.equal(api.signOut(), logout);
    await assert.rejects(api.authApiFetch("/api/late"), { message: "Sign-out is in progress." });
    firstResponse.resolve(new Response(null, { status: 401 }));
    assert.equal((await first).status, 204);
    assert.deepEqual(calls, ["/api/one", "/api/two", "/api/auth/refresh", "/api/one"]);
    secondResponse.reject(networkError);
    await Promise.all([second, logout]);
    assert.equal(calls.at(-1), "/api/auth/logout");
    assert.equal(globalThis.__apiStorage.refreshToken, null);
  });

  await context.test("logout still runs when the active refresh fails", async () => {
    resetStorage();
    globalThis.__apiStorage.accessToken = null;

    const refreshStarted = Promise.withResolvers();
    const finishRefresh = Promise.withResolvers();
    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push(init.headers.get("Authorization"));

      if (url.endsWith("/refresh")) {
        refreshStarted.resolve();

        return finishRefresh.promise;
      }

      return new Response(null, { status: 204 });
    };

    const failedRequest = assert.rejects(api.authApiFetch("/resource"), api.SessionUnavailableError);
    await refreshStarted.promise;

    const logout = api.signOut();
    finishRefresh.resolve(new Response(null, { status: 503 }));
    await Promise.all([failedRequest, logout]);
    assert.deepEqual(calls, ["Bearer refresh-token", "Bearer refresh-token"]);
  });

  await context.test("keeps native credentials when logout fails", async () => {
    resetStorage();

    globalThis.fetch = async (url) => new Response(null, {
      status: url.endsWith("/logout") ? 503 : 204,
    });

    await assert.rejects(api.signOut(), { status: 503 });
    assert.equal(globalThis.__apiStorage.refreshToken, "refresh-token");
    assert.equal(globalThis.__apiStorage.removeCount, 0);
    assert.equal(globalThis.__apiStorage.sessionEndCount, 0);
    assert.equal((await api.authApiFetch("/resource")).status, 204);
  });

  await context.test("passes the supplied refresh token to logout", async () => {
    resetStorage();

    let request;
    globalThis.fetch = async (_url, init) => {
      request = init;

      return Response.json({ ok: true });
    };

    await api.logoutRequest("logout-refresh-token");

    assert.equal(request.headers.get("Authorization"), "Bearer logout-refresh-token");
    assert.equal(globalThis.__apiStorage.removeCount, 0);
  });

  await context.test("represents HTTP failures with status-only API errors", () => {
    const response = Response.json(
      { error: "A server message that must not reach the UI" },
      { status: 422 },
    );
    const error = api.responseError(response);

    assert.equal(error instanceof api.ApiError, true);
    assert.equal(error.status, 422);
    assert.equal(error.message, "Request failed with status 422");
    assert.equal(error.message.includes("server message"), false);
  });
});

test("browser refresh coordination", async (context) => {
  globalThis.__apiPlatform = "web";
  globalThis.window = { location: { hostname: "localhost" } };

  const savedNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const [firstTab, secondTab] = await Promise.all([
    import(`${apiModule}#first-tab`),
    import(`${apiModule}#second-tab`),
  ]);

  context.after(() => {
    if (savedNavigator) Object.defineProperty(globalThis, "navigator", savedNavigator);
    else delete globalThis.navigator;
    delete globalThis.__apiPlatform;
    delete globalThis.window;
  });

  function setLocks(locks) {
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { locks },
    });
  }

  function mockLocks(onRequest = () => {}) {
    const resources = new Map();

    function drain(resource) {
      while (resource.queue.length && !resource.exclusive) {
        const { mode, start } = resource.queue[0];
        if (mode === "exclusive" && resource.active > 0) return;
        resource.queue.shift();
        resource.active += 1;
        resource.exclusive = mode === "exclusive";
        start();
      }
    }

    return {
      request(name, options, callback = options) {
        const { mode = "exclusive", ifAvailable } = options;
        onRequest(name, mode);

        if (!resources.has(name)) resources.set(name, { active: 0, exclusive: false, queue: [] });
        const resource = resources.get(name);
        if (ifAvailable && (resource.exclusive || resource.queue.length > 0)) {
          return Promise.resolve().then(() => callback(null));
        }

        return new Promise((resolve, reject) => {
          resource.queue.push({
            mode,
            start() {
              Promise.resolve().then(() => callback({ name, mode })).finally(() => {
                resource.active -= 1;
                resource.exclusive = false;
                drain(resource);
              }).then(resolve, reject);
            },
          });
          drain(resource);
        });
      },
    };
  }

  await context.test("a late 401 retries with newer browser credentials without taking the refresh lock", async () => {
    const locks = [];
    setLocks(mockLocks((name, mode) => locks.push([name, mode])));

    await expectRetryWithNewCredentials(firstTab, () => {
      globalThis.__apiStorage.webSessionVersion = crypto.randomUUID();
    }, [null, null]);
    assert.deepEqual(locks, [["twease:authenticated-requests", "shared"]]);
  });

  await context.test("same-tab and cross-tab callers share one rotation", async () => {
    resetStorage();
    globalThis.__apiStorage.accessToken = null;

    const lockNames = [];
    setLocks(mockLocks((name) => lockNames.push(name)));

    let refreshed = false;
    let refreshCalls = 0;
    let resourceCalls = 0;
    globalThis.fetch = async (url, init) => {
      assert.equal(init.credentials, "include");

      if (url.endsWith("/api/auth/refresh")) {
        refreshCalls += 1;
        refreshed = true;

        return new Response(null, { status: 204 });
      }

      assert.match(url, /\/(one|two|three)$/);
      resourceCalls += 1;

      return new Response(null, { status: refreshed ? 204 : 401 });
    };

    const responses = await Promise.all([
      firstTab.authApiFetch("/one"),
      firstTab.authApiFetch("/two"),
      secondTab.authApiFetch("/three"),
    ]);

    assert.deepEqual(responses.map(({ status }) => status), [204, 204, 204]);
    assert.equal(lockNames.filter((name) => name === "twease:session").length, 3);
    assert.equal(lockNames.filter((name) => name === "twease:authenticated-requests").length, 3);
    assert.equal(refreshCalls, 1);
    assert.equal(resourceCalls, 3);
    assert.equal(globalThis.__apiStorage.removeCount, 0);
  });

  await context.test("browser logout drains shared requests across tabs and lets an active request refresh", async () => {
    resetStorage();

    const drainQueued = Promise.withResolvers();
    const sessionLockRequests = [];
    setLocks(mockLocks((name, mode) => {
      if (name === "twease:authenticated-requests" && mode === "exclusive") drainQueued.resolve();
      if (name === "twease:session") sessionLockRequests.push(name);
    }));

    const bothStarted = Promise.withResolvers();
    const firstResponse = Promise.withResolvers();
    const secondResponse = Promise.withResolvers();
    const calls = [];
    globalThis.fetch = async (url) => {
      const path = url.slice(url.indexOf("/api/"));
      calls.push(path);

      if (path === "/api/auth/refresh" || path === "/api/auth/logout" || calls.length > 2) {
        return new Response(null, { status: 204 });
      }

      if (calls.length === 2) bothStarted.resolve();

      return path === "/api/one" ? firstResponse.promise : secondResponse.promise;
    };

    const first = firstTab.authApiFetch("/api/one");
    const second = secondTab.authApiFetch("/api/two");
    await bothStarted.promise;

    const logout = firstTab.signOut();
    await drainQueued.promise;

    const duplicates = Promise.all([firstTab.signOut(), secondTab.signOut()]);
    await assert.rejects(firstTab.authApiFetch("/api/late"), { message: "Sign-out is in progress." });
    await assert.rejects(secondTab.authApiFetch("/api/other-tab-late"), { message: "Sign-out is in progress." });
    firstResponse.resolve(new Response(null, { status: 401 }));
    assert.equal((await first).status, 204);
    assert.deepEqual(calls, ["/api/one", "/api/two", "/api/auth/refresh", "/api/one"]);
    secondResponse.resolve(new Response(null, { status: 204 }));
    assert.equal((await second).status, 204);
    await Promise.all([logout, duplicates]);
    assert.equal(calls.at(-1), "/api/auth/logout");
    assert.equal(calls.filter((path) => path === "/api/auth/logout").length, 1);
    assert.equal(sessionLockRequests.length, 1);
    assert.equal(globalThis.__apiStorage.webSessionVersion, null);
  });

  await context.test("duplicate browser logout waits and uses the resulting session state", async () => {
    for (const sessionAlreadyEnded of [false, true]) {
      resetStorage();

      const logoutStarted = Promise.withResolvers();
      const finishLogout = Promise.withResolvers();
      setLocks(mockLocks());

      let logoutCalls = 0;
      globalThis.fetch = async (url) => {
        assert.ok(url.endsWith("/logout"));
        logoutCalls += 1;

        if (logoutCalls > 1) return new Response(null, { status: 204 });
        logoutStarted.resolve();

        return finishLogout.promise;
      };

      const first = assert.rejects(firstTab.signOut(), { status: 503 });
      await logoutStarted.promise;

      const duplicate = secondTab.signOut();
      if (sessionAlreadyEnded) globalThis.__apiStorage.webSessionVersion = null;
      finishLogout.resolve(new Response(null, { status: 503 }));
      await Promise.all([first, duplicate]);
      assert.equal(logoutCalls, sessionAlreadyEnded ? 1 : 2);
      assert.equal(globalThis.__apiStorage.webSessionVersion, null);
    }
  });

  await context.test("a transient refresh failure preserves the session version", async () => {
    resetStorage();
    globalThis.__apiStorage.accessToken = null;
    setLocks(mockLocks());
    globalThis.fetch = async (url) => {
      assert.ok(url.endsWith("/api/auth/refresh"));

      return new Response(null, { status: 503 });
    };

    await assert.rejects(firstTab.authApiFetch("/resource"), firstTab.SessionUnavailableError);
    assert.equal(globalThis.__apiStorage.removeCount, 0);
    assert.equal(globalThis.__apiStorage.refreshToken, "refresh-token");
    assert.equal(globalThis.__apiStorage.webSessionVersion, "true");
  });

  await context.test("a cleared session version skips refresh after acquiring the lock", async () => {
    resetStorage();
    globalThis.__apiStorage.accessToken = null;
    setLocks(mockLocks((name) => {
      if (name === "twease:session") globalThis.__apiStorage.webSessionVersion = null;
    }));

    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;

      return new Response(null, { status: 401 });
    };

    assert.equal((await firstTab.authApiFetch("/resource")).status, 401);
    assert.equal(calls, 0);
    assert.equal(globalThis.__apiStorage.sessionEndCount, 1);
  });

  await context.test("falls back to a shared promise without Web Locks", async () => {
    resetStorage();
    globalThis.__apiStorage.accessToken = null;
    setLocks(undefined);

    let refreshCalls = 0;
    globalThis.fetch = async (url) => {
      if (url.endsWith("/api/auth/refresh")) refreshCalls += 1;

      return new Response(null, { status: 204 });
    };

    await Promise.all([
      firstTab.authApiFetch("/one"),
      firstTab.authApiFetch("/two"),
    ]);

    assert.equal(refreshCalls, 1);
  });
});

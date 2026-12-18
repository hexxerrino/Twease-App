import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { test } from "node:test";
import { build } from "../../twease-api/node_modules/esbuild/lib/main.js";

const bundled = await build({
  stdin: {
    contents: `
      export {
        clearSessionNotice,
        handleSessionEnd,
      } from "./helpers/query-cache";
      export {
        ME,
        PROTECTED_QUERY_KEY,
        queryClient,
        SESSION_NOTICE,
      } from "./lib/query-client";
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
});

const cache = await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].contents).toString("base64")}`
);

function resetCache() {
  cache.queryClient.clear();
}

test("session-end cache behavior", async (context) => {
  await context.test("does not show a notice when no session existed", async () => {
    resetCache();

    await cache.handleSessionEnd("missing");

    assert.equal(cache.queryClient.getQueryData(cache.ME), null);
    assert.equal(cache.queryClient.getQueryData(cache.SESSION_NOTICE), undefined);
  });

  await context.test("shows a notice when credentials disappear", async () => {
    resetCache();
    cache.queryClient.setQueryData(cache.ME, { id: "user-id" });
    cache.queryClient.setQueryData(
      [...cache.PROTECTED_QUERY_KEY, "preferences"],
      { minimumAge: 25 },
    );

    await cache.handleSessionEnd("missing");

    assert.equal(cache.queryClient.getQueryData(cache.ME), null);
    assert.equal(
      cache.queryClient.getQueryData(cache.SESSION_NOTICE),
      "expired",
    );
    assert.equal(
      cache.queryClient.getQueryData([
        ...cache.PROTECTED_QUERY_KEY,
        "preferences",
      ]),
      undefined,
    );
  });

  await context.test("shows an expiration notice during startup", async () => {
    resetCache();

    await cache.handleSessionEnd("expired");

    assert.equal(cache.queryClient.getQueryData(cache.ME), null);
    assert.equal(
      cache.queryClient.getQueryData(cache.SESSION_NOTICE),
      "expired",
    );
  });

  await context.test("preserves a notice across later missing-token calls", async () => {
    resetCache();
    await cache.handleSessionEnd("expired");
    await cache.handleSessionEnd("missing");

    assert.equal(
      cache.queryClient.getQueryData(cache.SESSION_NOTICE),
      "expired",
    );
  });

  await context.test("clears the notice on explicit logout", async () => {
    resetCache();
    await cache.handleSessionEnd("expired");
    await cache.handleSessionEnd("logout");

    assert.equal(cache.queryClient.getQueryData(cache.SESSION_NOTICE), null);
  });
});

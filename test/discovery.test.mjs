import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { test } from "node:test";
import { build } from "../../twease-api/node_modules/esbuild/lib/main.js";

globalThis.__discoveryApi = {
  call: null,
  response: null,
};

const bundled = await build({
  entryPoints: ["helpers/discovery.ts"],
  bundle: true,
  format: "esm",
  platform: "browser",
  write: false,
  plugins: [{
    name: "discovery-test-mocks",
    setup(buildApi) {
      buildApi.onResolve({ filter: /^@\/helpers\/api$/ }, () => ({
        path: "api",
        namespace: "mock",
      }));
      buildApi.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
        contents: `
          const state = globalThis.__discoveryApi;
          export async function authApiFetch(path, init) {
            state.call = { path, init };
            return state.response;
          }
          export function responseError(response) {
            return new Error(\`Request failed (\${response.status})\`);
          }
        `,
      }));
    },
  }],
});

const discovery = await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].contents).toString("base64")}`
);

const swipe = {
  profileId: "profile-1",
  direction: "right",
};

test("sendSwipes parses swipe outcomes", async (context) => {
  await context.test("returns the match flag", async () => {
    globalThis.__discoveryApi.response = Response.json({ type: "ok", matched: true });

    const matched = await discovery.sendSwipes([swipe]);

    assert.equal(matched, true);
  });

  await context.test("throws the daily-limit deadline", async () => {
    globalThis.__discoveryApi.response = Response.json({
      code: "daily_limit_reached",
      resetsInSeconds: 42,
    });

    await assert.rejects(
      discovery.sendSwipes([swipe]),
      (error) => error instanceof discovery.LimitReachedError
        && error.resetsInSeconds === 42,
    );
  });

  await context.test("defaults a missing reset duration to sixty seconds", async () => {
    globalThis.__discoveryApi.response = Response.json({
      code: "daily_limit_reached",
    });

    await assert.rejects(
      discovery.sendSwipes([swipe]),
      (error) => error instanceof discovery.LimitReachedError
        && error.resetsInSeconds === 60,
    );
  });
});

// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const stylistic = require("@stylistic/eslint-plugin");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*"],
  },
  {
    plugins: { "@stylistic": stylistic },
    rules: {
      "@stylistic/padding-line-between-statements": [
        "error",
        // blank line after any function call / expression statement...
        { blankLine: "always", prev: "expression", next: "*" },
        // ...but consecutive calls can stay grouped
        { blankLine: "any", prev: "expression", next: "expression" },
        // blank line after blocks (if, for, try, function declarations, etc.)
        { blankLine: "always", prev: "block-like", next: "*" },
        // blank line before return
        { blankLine: "always", prev: "*", next: "return" },
      ],
    },
  },
]);

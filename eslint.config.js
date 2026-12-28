import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import svelte from "eslint-plugin-svelte";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import ts from "typescript-eslint";

export default defineConfig(
  globalIgnores([
    "build/",
    ".svelte-kit/",
    ".claude/",
    ".lighthouseci/",
    "lighthouse-report/",
    "playwright-report/",
    "test-results/",
  ]),
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  prettier,
  svelte.configs.prettier,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  {
    files: ["**/*.svelte", "**/*.svelte.ts"],
    languageOptions: { parserOptions: { parser: ts.parser } },
  },
  {
    files: ["**/*.ts", "**/*.svelte"],
    // TypeScript already reports undefined names, and knows about types.
    rules: {
      "no-undef": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["**/*.svelte"],
    rules: {
      // The site is served from the domain root, so links need no base path.
      "svelte/no-navigation-without-resolve": "off",
      // {" "} keeps spaces that Svelte would otherwise trim at the edge of a block.
      "svelte/no-useless-mustaches": "off",
    },
  }
);

import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { include: ["src/**/*.test.ts"] },
  plugins: [
    tailwindcss(),
    sveltekit({
      // Fully prerendered static site (output: ./build). 404.html is served for unknown URLs
      // by GitHub Pages and most static hosts.
      adapter: adapter({ fallback: "404.html" }),
      prerender: {
        // "/posts" is linked from the home page but doesn't exist yet.
        handleHttpError: ({ path, message }) => {
          if (path === "/posts") return;
          throw new Error(message);
        },
      },
    }),
  ],
});

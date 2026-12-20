import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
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
  },
};

export default config;

# nealhorner.com

Personal site built with [SvelteKit](https://svelte.dev/docs/kit), Svelte 5, and Tailwind CSS 4,
prerendered to static files with `@sveltejs/adapter-static`.

```bash
npm install
npm run dev      # http://localhost:5173
npm run check    # type-check
npm run build    # static site in ./build
npm run preview  # serve the build locally
```

The hero is a canvas-rendered isometric city (`src/lib/city/`, `src/lib/components/IsometricCity.svelte`).
`static/CNAME` keeps the custom domain when deploying to GitHub Pages.

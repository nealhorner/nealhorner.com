// Lighthouse CI: https://googlechrome.github.io/lighthouse-ci/docs/configuration.html
// Run with `npm run test:lighthouse` after `npm run build`.
const origin = "http://localhost:4175";
const KiB = 1024;

/** Checks for the pages matching `pattern`, which may transfer up to `maxSize` bytes. */
const checks = (pattern, maxSize) => ({
  matchingUrlPattern: pattern,
  aggregationMethod: "median",
  assertions: {
    "categories:accessibility": ["error", { minScore: 1 }],
    "categories:best-practices": ["error", { minScore: 1 }],
    "categories:seo": ["error", { minScore: 1 }],
    "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
    // Uncompressed, as the preview server doesn't compress. Production transfers less.
    "total-byte-weight": ["error", { maxNumericValue: maxSize }],
    // Timings vary between CI machines, so these only warn.
    "categories:performance": ["warn", { minScore: 0.9 }],
    "largest-contentful-paint": ["warn", { maxNumericValue: 2500 }],
    "total-blocking-time": ["warn", { maxNumericValue: 200 }],
  },
});

module.exports = {
  ci: {
    collect: {
      startServerCommand: "npm run preview -- --port 4175 --strictPort",
      startServerReadyPattern: "localhost:4175",
      url: [
        "/",
        "/posts",
        "/posts/country-identification",
        "/posts/geography-quiz",
        "/posts/mapping-the-seafloor",
        "/recipes",
        "/recipes/home-style-pork-carnitas",
      ].map((path) => origin + path),
      numberOfRuns: 3,
      settings: {
        // Keeps test visits out of the analytics, and Google's script size out of the limits.
        blockedUrlPatterns: ["*googletagmanager.com*"],
      },
    },
    assert: {
      assertMatrix: [
        checks("^(?!.*/(country-identification|mapping-the-seafloor)$).*$", 200 * KiB),
        // Loads a world map.
        checks("/country-identification$", 350 * KiB),
        // Loads a map library, about 1.2 MB of basemap and 0.5 MB of data tiles.
        checks("/mapping-the-seafloor$", 2560 * KiB),
      ],
    },
    upload: { target: "filesystem", outputDir: "lighthouse-report" },
  },
};

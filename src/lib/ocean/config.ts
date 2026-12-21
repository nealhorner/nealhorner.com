// The ocean-mapping data pipeline lives in its own repo and publishes its outputs to this
// public Cloudflare R2 bucket. The site only reads them.
const DATA_BASE_URL = "https://pub-ca240402cdca4f5ababc31099da64e0a.r2.dev";

// The e2e tests build the site against fixed stats served locally (see playwright.config.ts),
// so they don't depend on what the pipeline last published. The map tiles always come from R2.
const STATS_BASE_URL: string = import.meta.env.VITE_OCEAN_STATS_BASE_URL || DATA_BASE_URL;

export const STATS_URL = `${STATS_BASE_URL}/stats.json`;
export const REGION_STATS_URL = `${STATS_BASE_URL}/region_stats.json`;
export const DEPTH_PMTILES_URL = `${DATA_BASE_URL}/depth.pmtiles`;
export const COVERAGE_PMTILES_URL = `${DATA_BASE_URL}/coverage_year.pmtiles`;

// GEBCO TID-grid release years the pipeline processes. Update alongside the pipeline's
// backfill range.
export const MIN_YEAR = 2019;
export const MAX_YEAR = 2026;

// Viridis, one step per release year. Must match YEAR_COLORS in the pipeline's
// coverage_tiles.py, which bakes these colours into the coverage tiles; here they drive
// the legend. Year is ordinal, so this stays a sequential ramp rather than unrelated hues.
export const YEAR_COLOR_STOPS: [number, string][] = [
  [2019, "#440154"],
  [2020, "#46327e"],
  [2021, "#365c8d"],
  [2022, "#277f8e"],
  [2023, "#1fa187"],
  [2024, "#4ac16d"],
  [2025, "#a0da39"],
  [2026, "#fde725"],
];

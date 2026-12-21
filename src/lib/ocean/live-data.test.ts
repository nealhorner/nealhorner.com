// Checks the stats the pipeline has published to R2, which the site builds from. Skipped in
// the normal test run so it never depends on the network; run with `npm run test:live-data`.
import { describe, expect, it } from "vitest";
import { MAX_YEAR } from "./config.ts";
import { loadRegionStats, loadStats } from "./data.ts";

describe.runIf(process.env.OCEAN_LIVE_DATA)("published ocean stats", () => {
  it("cover every release year up to MAX_YEAR", async () => {
    const stats = await loadStats();
    expect(stats.years.length).toBeGreaterThan(1);
    expect(stats.years.at(-1)?.year).toBe(MAX_YEAR);
    for (const year of stats.years) {
      expect(year.direct_pct).toBeGreaterThan(0);
      expect(year.direct_pct).toBeLessThanOrEqual(100);
    }
  });

  it("include per-year figures for every region", async () => {
    const { regions } = await loadRegionStats();
    expect(regions.length).toBeGreaterThan(0);
    for (const region of regions) {
      expect(region.by_year?.length, `${region.name} has no by_year figures`).toBeGreaterThan(1);
    }
  });
});

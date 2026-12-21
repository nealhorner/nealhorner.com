// Checks the stats the pipeline has published to R2, which the site builds from. Skipped in
// the normal test run so it never depends on the network; run with `npm run test:live-data`.
import { describe, expect, it } from "vitest";
import { MAX_YEAR, MIN_YEAR } from "./config.ts";
import { loadRegionStats, loadStats } from "./data.ts";

describe.runIf(process.env.OCEAN_LIVE_DATA)("published ocean stats", () => {
  it("cover every release year from MIN_YEAR to MAX_YEAR, in order", async () => {
    const stats = await loadStats();
    const expected = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i);
    // Catches missing, duplicate and out-of-order releases, not just the last year.
    expect(stats.years.map(({ year }) => year)).toEqual(expected);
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

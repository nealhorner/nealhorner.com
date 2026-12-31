import { describe, expect, it } from "vitest";
import type { Stats, YearStat } from "./data.ts";
import { FALLBACK_DESCRIPTION, coverageSummary, metaDescription } from "./summary.ts";

const year = (y: number, direct_pct: number): YearStat => ({
  year: y,
  ocean_area_km2: 1,
  direct_area_km2: 1,
  direct_pct,
  delta_area_km2: null,
  delta_pct: null,
});

const stats: Stats = {
  years: [year(2019, 12.44), year(2026, 29.91)],
  forecast: { projected_completion_year: 2056, annual_pct_gain: 2.5, caveat: "" },
};

describe("coverage summary", () => {
  it("takes the first and latest years and the forecast", () => {
    expect(coverageSummary(stats)).toEqual({
      firstYear: 2019,
      firstPct: "12.4",
      latestYear: 2026,
      latestPct: "29.9",
      forecastYear: 2056,
    });
  });

  it("is null without data", () => {
    expect(coverageSummary(null)).toBeNull();
    expect(coverageSummary({ ...stats, years: [] })).toBeNull();
  });

  it("puts the latest figure in a search-length description", () => {
    const description = metaDescription(coverageSummary(stats));
    expect(description).toContain("29.9% of the ocean floor");
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it("falls back to a fixed description without data", () => {
    expect(metaDescription(null)).toBe(FALLBACK_DESCRIPTION);
  });
});

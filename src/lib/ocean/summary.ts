import type { Stats } from "./data.ts";

export const FALLBACK_DESCRIPTION =
  "How much of the ocean floor has been directly measured, year by year, and how long until it is all mapped.";

export interface CoverageSummary {
  firstYear: number;
  firstPct: string;
  latestYear: number;
  latestPct: string;
  forecastYear: number | null;
}

const pct = (value: number) => value.toFixed(1);

/** The headline figures for the page's lead and meta description, or null with no data. */
export function coverageSummary(stats: Stats | null): CoverageSummary | null {
  const first = stats?.years[0];
  const latest = stats?.years.at(-1);
  if (!stats || !first || !latest) return null;
  return {
    firstYear: first.year,
    firstPct: pct(first.direct_pct),
    latestYear: latest.year,
    latestPct: pct(latest.direct_pct),
    forecastYear: stats.forecast?.projected_completion_year ?? null,
  };
}

/** A meta description that leads with the latest figure, so search results show it. */
export function metaDescription(summary: CoverageSummary | null): string {
  if (!summary) return FALLBACK_DESCRIPTION;
  return (
    `As of GEBCO's ${summary.latestYear} release, ${summary.latestPct}% of the ocean floor ` +
    `has been directly measured. See progress by year and ocean region, and when it might all be mapped.`
  );
}

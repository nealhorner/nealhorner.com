import { REGION_STATS_URL, STATS_URL } from "./config.ts";

export interface YearStat {
  year: number;
  ocean_area_km2: number;
  direct_area_km2: number;
  direct_pct: number;
  delta_area_km2: number | null;
  delta_pct: number | null;
}

export interface Forecast {
  projected_completion_year: number | null;
  annual_pct_gain: number;
  caveat: string;
}

export interface Stats {
  years: YearStat[];
  forecast: Forecast;
}

export interface RegionYearStat {
  year: number;
  /** Cumulative directly-measured area as of this release year. */
  direct_area_km2: number;
}

export interface RegionStat {
  name: string;
  ocean_area_km2: number;
  direct_area_km2: number;
  direct_pct: number;
  /** Absent in region_stats.json files written before per-year stats were added. */
  by_year?: RegionYearStat[];
}

export interface RegionStats {
  regions: RegionStat[];
}

async function loadJson<T>(fetchFn: typeof fetch, url: string, what: string): Promise<T> {
  const res = await fetchFn(url);
  if (!res.ok) throw new Error(`Failed to load ${what} from ${url}: ${res.status}`);
  return res.json();
}

export function loadStats(fetchFn: typeof fetch = fetch): Promise<Stats> {
  return loadJson(fetchFn, STATS_URL, "stats");
}

export function loadRegionStats(fetchFn: typeof fetch = fetch): Promise<RegionStats> {
  return loadJson(fetchFn, REGION_STATS_URL, "region stats");
}

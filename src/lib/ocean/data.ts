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
  /** When the pipeline last published stats.json (YYYY-MM-DD), from its Last-Modified header. */
  updated?: string;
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

async function fetchOk(fetchFn: typeof fetch, url: string, what: string): Promise<Response> {
  const res = await fetchFn(url);
  if (!res.ok) throw new Error(`Failed to load ${what} from ${url}: ${res.status}`);
  return res;
}

/** A Last-Modified header as YYYY-MM-DD, or undefined if it's missing or unreadable. */
export function lastModifiedDate(res: Response): string | undefined {
  const time = Date.parse(res.headers.get("last-modified") ?? "");
  return Number.isNaN(time) ? undefined : new Date(time).toISOString().slice(0, 10);
}

export async function loadStats(fetchFn: typeof fetch = fetch): Promise<Stats> {
  const res = await fetchOk(fetchFn, STATS_URL, "stats");
  const stats: Stats = await res.json();
  const updated = lastModifiedDate(res);
  return updated ? { ...stats, updated } : stats;
}

export async function loadRegionStats(fetchFn: typeof fetch = fetch): Promise<RegionStats> {
  return (await fetchOk(fetchFn, REGION_STATS_URL, "region stats")).json();
}

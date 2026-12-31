import { loadRegionStats, loadStats } from "#lib/ocean/data.ts";
import type { PageLoad } from "./$types";

// Runs at build time when the page is prerendered, and again in the browser on client-side
// navigation. A failed fetch shows an error in place of that chart instead of failing the page.
export const load: PageLoad = async ({ fetch }) => {
  const [stats, regionStats] = await Promise.allSettled([loadStats(fetch), loadRegionStats(fetch)]);

  return {
    stats: stats.status === "fulfilled" ? stats.value : null,
    error: stats.status === "rejected" ? String(stats.reason) : null,
    regionStats: regionStats.status === "fulfilled" ? regionStats.value : null,
    regionError: regionStats.status === "rejected" ? String(regionStats.reason) : null,
  };
};

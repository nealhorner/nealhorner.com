import { describe, expect, it } from "vitest";
import { REGION_STATS_URL, STATS_URL } from "./config.ts";
import { lastModifiedDate, loadRegionStats, loadStats } from "./data.ts";

function recordingFetch(body: unknown, calls: string[]) {
  return (async (url: string | URL) => {
    calls.push(String(url));
    return new Response(JSON.stringify(body));
  }) as typeof fetch;
}

describe("ocean data loaders", () => {
  it("loads stats from the published stats URL", async () => {
    const calls: string[] = [];
    const stats = await loadStats(recordingFetch({ years: [], forecast: null }, calls));
    expect(calls).toEqual([STATS_URL]);
    expect(stats.years).toEqual([]);
  });

  it("loads region stats from the published region stats URL", async () => {
    const calls: string[] = [];
    const stats = await loadRegionStats(recordingFetch({ regions: [] }, calls));
    expect(calls).toEqual([REGION_STATS_URL]);
    expect(stats.regions).toEqual([]);
  });

  it("records when the stats were published from Last-Modified", async () => {
    const fetchWithDate = (async () =>
      new Response(JSON.stringify({ years: [], forecast: null }), {
        headers: { "Last-Modified": "Fri, 13 Nov 2026 20:36:44 GMT" },
      })) as typeof fetch;
    expect((await loadStats(fetchWithDate)).updated).toBe("2026-11-13");
  });

  it("ignores a missing or unreadable Last-Modified", () => {
    expect(lastModifiedDate(new Response(""))).toBeUndefined();
    const bad = new Response("", { headers: { "Last-Modified": "soon" } });
    expect(lastModifiedDate(bad)).toBeUndefined();
  });

  it("throws a descriptive error on a non-ok response", async () => {
    const failingFetch = (async () => new Response("", { status: 500 })) as typeof fetch;
    await expect(loadStats(failingFetch)).rejects.toThrow(/stats.*500/);
  });
});

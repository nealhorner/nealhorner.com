<script lang="ts">
  import { scaleLinear } from "d3-scale";
  import { area as d3area, line as d3line } from "d3-shape";
  import { format } from "d3-format";
  import ChartCard from "./ChartCard.svelte";
  import type { RegionStats } from "#lib/ocean/data.ts";

  let { stats }: { stats: RegionStats } = $props();

  const compactKm2 = format(".2~s");

  // One small panel per region rather than one multi-line chart: ten lines on one plot
  // can't be told apart by colour. All panels share one y scale so heights compare directly.
  const panels = $derived(
    stats.regions
      .filter((r) => r.by_year && r.by_year.length > 1)
      .map((r) => {
        const series = r.by_year!;
        const base = series[0].direct_area_km2;
        const points = series.map((d) => ({ year: d.year, added: d.direct_area_km2 - base }));
        return { name: r.name, points, total: points[points.length - 1].added };
      })
      .sort((a, b) => b.total - a.total)
  );

  const years = $derived(panels[0]?.points.map((p) => p.year) ?? []);
  const firstYear = $derived(years[0]);
  const lastYear = $derived(years[years.length - 1]);

  const w = 180;
  const h = 110;
  const m = { top: 8, right: 8, bottom: 18, left: 32 };
  const innerW = w - m.left - m.right;
  const innerH = h - m.top - m.bottom;

  const x = $derived(scaleLinear().domain([firstYear, lastYear]).range([0, innerW]));
  const y = $derived(
    scaleLinear()
      .domain([0, Math.max(1, ...panels.map((p) => p.total))])
      .range([innerH, 0])
      .nice(2)
  );
  const yTicks = $derived(y.ticks(2));

  type Point = { year: number; added: number };
  const areaGen = $derived(
    d3area<Point>()
      .x((d) => x(d.year))
      .y0(innerH)
      .y1((d) => y(d.added))
  );
  const lineGen = $derived(
    d3line<Point>()
      .x((d) => x(d.year))
      .y((d) => y(d.added))
  );

  // Hovering any panel picks a year for all of them, so regions can be compared at the same
  // point in time. Figures update in place, with no tooltip box.
  let hoverYear: number | null = $state(null);
  const shownYear = $derived(hoverYear ?? lastYear);

  function onMove(e: PointerEvent) {
    const svg = e.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * w - m.left;
    const target = x.invert(px);
    hoverYear = years.reduce((best, yr) =>
      Math.abs(yr - target) < Math.abs(best - target) ? yr : best
    );
  }

  function addedAt(points: Point[], year: number) {
    return points.find((p) => p.year === year)?.added ?? 0;
  }
</script>

{#if panels.length}
  <ChartCard title="Newly mapped area by ocean region">
    {#snippet description()}
      Cumulative area directly measured for the first time since {firstYear}, by release year. All
      panels share one scale. Hover a panel to compare regions in the same year.
    {/snippet}

    <div class="grid">
      {#each panels as p (p.name)}
        {@const value = addedAt(p.points, shownYear)}
        <figure class="panel">
          <figcaption>
            <span class="region-name">{p.name}</span>
            <span class="figure"
              ><strong>+{compactKm2(value)} km²</strong>
              <span class="figure-year">by {shownYear}</span></span
            >
          </figcaption>
          <svg
            viewBox="0 0 {w} {h}"
            role="img"
            aria-label="{p.name}: {compactKm2(
              p.total
            )} square kilometers newly mapped between {firstYear} and {lastYear}"
            onpointermove={onMove}
            onpointerleave={() => (hoverYear = null)}
          >
            <g transform="translate({m.left},{m.top})">
              {#each yTicks as t (t)}
                <line x1={0} x2={innerW} y1={y(t)} y2={y(t)} class="gridline" />
                <text
                  x={-4}
                  y={y(t)}
                  class="axis-label"
                  text-anchor="end"
                  dominant-baseline="middle">{t === 0 ? "0" : compactKm2(t)}</text
                >
              {/each}
              <text x={0} y={innerH + 13} class="axis-label">{firstYear}</text>
              <text x={innerW} y={innerH + 13} class="axis-label" text-anchor="end">{lastYear}</text
              >

              <path d={areaGen(p.points)} class="area" />
              <path d={lineGen(p.points)} class="line" />

              {#if hoverYear !== null}
                <line x1={x(hoverYear)} x2={x(hoverYear)} y1={0} y2={innerH} class="crosshair" />
              {/if}
              <circle cx={x(shownYear)} cy={y(value)} r="3.5" class="dot" />
            </g>
          </svg>
        </figure>
      {/each}
    </div>

    <p class="caveat">
      Panels start at zero in {firstYear}; area already measured by then isn't shown. A sudden step
      can mean GEBCO relabelled an existing grid as direct measurement rather than new surveys. For
      example, most of the Baltic Sea switched to direct measurement in the 2022 release.
    </p>

    <details class="table-view">
      <summary>Show as a table</summary>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Region</th>
              {#each years as yr (yr)}
                <th scope="col">{yr}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each panels as p (p.name)}
              <tr>
                <th scope="row">{p.name}</th>
                {#each p.points as pt (pt.year)}
                  <td>{compactKm2(pt.added)}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="table-note">Square kilometres newly mapped since {firstYear}.</p>
    </details>
  </ChartCard>
{/if}

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
    gap: 16px 14px;
  }
  .panel {
    margin: 0;
    min-width: 0;
  }
  figcaption {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-bottom: 4px;
  }
  .region-name {
    color: var(--text-secondary);
    font-size: 0.8rem;
    line-height: 1.2;
    /* Keep panels aligned when one name wraps to two lines. */
    min-height: 2.4em;
  }
  .figure {
    color: var(--text-primary);
    font-size: 0.85rem;
  }
  .figure-year {
    color: var(--text-muted);
    font-size: 0.75rem;
  }
  svg {
    width: 100%;
    height: auto;
    display: block;
    touch-action: none;
  }
  .gridline {
    stroke: var(--gridline);
    stroke-width: 1;
  }
  .axis-label {
    fill: var(--text-muted);
    font-size: 10px;
  }
  .area {
    fill: var(--series-1-fill);
  }
  .line {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 2;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .crosshair {
    stroke: var(--text-muted);
    stroke-width: 1;
    stroke-dasharray: 2 2;
  }
  .dot {
    fill: var(--series-1);
    stroke: var(--surface-1);
    stroke-width: 2;
  }
  .caveat {
    font-size: 0.75rem;
    color: var(--text-muted);
  }
  .table-view {
    font-size: 0.8rem;
    color: var(--text-secondary);
  }
  .table-view summary {
    cursor: pointer;
  }
  .table-scroll {
    overflow-x: auto;
    margin-top: 8px;
  }
  table {
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    padding: 4px 8px;
    text-align: right;
    border-bottom: 1px solid var(--gridline);
    white-space: nowrap;
  }
  th[scope="row"] {
    text-align: left;
    font-weight: normal;
    color: var(--text-primary);
  }
  .table-note {
    margin: 6px 0 0;
    color: var(--text-muted);
  }
</style>

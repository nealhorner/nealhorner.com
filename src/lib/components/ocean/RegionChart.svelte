<script lang="ts">
  import { scaleBand, scaleLinear } from "d3-scale";
  import { format } from "d3-format";
  import ChartCard from "./ChartCard.svelte";
  import ChartTable from "./ChartTable.svelte";
  import TextLink from "#lib/components/ui/TextLink.svelte";
  import type { RegionStats } from "#lib/ocean/data.ts";

  let { stats }: { stats: RegionStats } = $props();

  const compactKm2 = format(".2~s");
  const pctFmt = format(".1f");

  const regions = $derived(stats.regions);

  const width = 640;
  const barThickness = 22;
  const barGap = 10;
  const m = { top: 18, right: 44, bottom: 8, left: 220 };
  const innerW = width - m.left - m.right;
  const height = $derived(regions.length * (barThickness + barGap) - barGap + m.top + m.bottom);
  const innerH = $derived(height - m.top - m.bottom);

  const y = $derived(
    scaleBand<string>()
      .domain(regions.map((r) => r.name))
      .range([0, innerH])
      .paddingInner(barGap / (barThickness + barGap))
  );
  const x = $derived(scaleLinear().domain([0, 100]).range([0, innerW]));
  const xTicks = [0, 25, 50, 75, 100];

  let hoverName: string | null = $state(null);
  const hovered = $derived(hoverName ? (regions.find((r) => r.name === hoverName) ?? null) : null);
  // The tooltip keeps its text in the DOM and toggles `visibility` (see ProgressChart).
  const tip = $derived(hovered ?? regions[0] ?? null);
</script>

<ChartCard title="Direct-Measurement Coverage by Ocean Region">
  {#snippet description()}
    Percent of each ocean basin's area directly measured, by
    <TextLink href="https://www.marineregions.org/">Marine Regions' Global Oceans and Seas</TextLink
    >
    boundaries
  {/snippet}

  <svg
    viewBox="0 0 {width} {height}"
    role="img"
    aria-label="Horizontal bar chart of direct-measurement coverage percentage by ocean region"
    onpointerleave={() => (hoverName = null)}
  >
    <g transform="translate({m.left},{m.top})">
      {#each xTicks as t (t)}
        <line x1={x(t)} x2={x(t)} y1={0} y2={innerH} class="gridline" />
        <text x={x(t)} y={-4} class="axis-label" text-anchor="middle">{t}%</text>
      {/each}

      {#each regions as r (r.name)}
        {@const barY = y(r.name) ?? 0}
        {@const barW = x(r.direct_pct)}
        <text
          x={-8}
          y={barY + y.bandwidth() / 2}
          class="axis-label region-label"
          text-anchor="end"
          dominant-baseline="middle"
        >
          {r.name}
        </text>
        <rect
          x={0}
          y={barY}
          width={Math.max(barW, 0)}
          height={y.bandwidth()}
          rx="4"
          class="bar"
          class:bar-hover={hoverName === r.name}
          onpointerenter={() => (hoverName = r.name)}
          onpointerleave={() => (hoverName = null)}
          role="presentation"
        />
        <text
          x={barW + 6}
          y={barY + y.bandwidth() / 2}
          class="end-label"
          dominant-baseline="middle"
        >
          {pctFmt(r.direct_pct)}%
        </text>
      {/each}
    </g>
  </svg>

  <div class="tooltip" class:tooltip-hidden={!hovered} aria-hidden={!hovered}>
    {#if tip}
      <strong>{pctFmt(tip.direct_pct)}%</strong> of {tip.name} directly mapped ({compactKm2(
        tip.direct_area_km2
      )} of {compactKm2(tip.ocean_area_km2)} km²)
    {/if}
  </div>

  <ChartTable
    columns={["Region", "Directly mapped (%)", "Mapped (km²)", "Ocean area (km²)"]}
    rows={regions.map((r) => [
      r.name,
      pctFmt(r.direct_pct),
      compactKm2(r.direct_area_km2),
      compactKm2(r.ocean_area_km2),
    ])}
  />
</ChartCard>

<style>
  svg {
    width: 100%;
    height: auto;
    display: block;
  }
  .gridline {
    stroke: var(--gridline);
    stroke-width: 1;
  }
  .axis-label {
    fill: var(--text-muted);
    font-size: 11px;
  }
  .region-label {
    fill: var(--text-secondary);
  }
  .end-label {
    fill: var(--text-secondary);
    font-size: 11px;
  }
  .bar {
    fill: var(--series-1);
    cursor: pointer;
  }
  .bar-hover {
    fill: var(--series-1-dim);
  }
  .tooltip-hidden {
    visibility: hidden;
  }
  .tooltip {
    min-height: 1.2em;
    font-size: 0.85rem;
    color: var(--text-primary);
  }
</style>

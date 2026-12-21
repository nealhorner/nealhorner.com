<script lang="ts">
  import { scaleLinear, scaleBand } from "d3-scale";
  import { line as d3line, curveMonotoneX } from "d3-shape";
  import { format } from "d3-format";
  import ChartCard from "./ChartCard.svelte";
  import ChartTable from "./ChartTable.svelte";
  import type { Stats } from "#lib/ocean/data.ts";
  import { YEAR_COLOR_STOPS } from "#lib/ocean/config.ts";

  let { stats }: { stats: Stats } = $props();

  const compactKm2 = format(".2~s");
  const pctFmt = format(".1f");

  // --- Cumulative % mapped (line) ---------------------------------------

  const lineWidth = 640;
  const lineHeight = 280;
  // The left margin fits the widest hover readout, "100.0%".
  const lm = { top: 24, right: 20, bottom: 28, left: 50 };
  const lineInnerW = lineWidth - lm.left - lm.right;
  const lineInnerH = lineHeight - lm.top - lm.bottom;

  const years = $derived(stats.years.map((d) => d.year));
  const lastReal = $derived(stats.years[stats.years.length - 1]);
  const forecastYear = $derived(stats.forecast.projected_completion_year);
  const xDomainMax = $derived(
    forecastYear ? Math.max(forecastYear, years[years.length - 1]) : years[years.length - 1]
  );

  const lx = $derived(scaleLinear().domain([years[0], xDomainMax]).range([0, lineInnerW]));
  const ly = $derived(scaleLinear().domain([0, 100]).range([lineInnerH, 0]));

  const lineGen = $derived(
    d3line<{ year: number; direct_pct: number }>()
      .x((d) => lx(d.year))
      .y((d) => ly(d.direct_pct))
      .curve(curveMonotoneX)
  );

  const historicalPath = $derived(
    lineGen(stats.years.map((d) => ({ year: d.year, direct_pct: d.direct_pct })))
  );

  const forecastPath = $derived(
    forecastYear && lastReal
      ? lineGen([
          { year: lastReal.year, direct_pct: lastReal.direct_pct },
          { year: forecastYear, direct_pct: 100 },
        ])
      : null
  );

  const yTicks = [0, 20, 40, 60, 80, 100];
  const lxTicks = $derived(lx.ticks(Math.min(years.length + 2, 8)));

  // The points hover can land on: each measured release year, then each whole year along the
  // projected line up to full coverage. One point per year across both lines keeps the hover
  // stepping at the same pace as it crosses from one to the other.
  type HoverPoint = { year: number; pct: number; projected: boolean };

  const hoverPoints: HoverPoint[] = $derived.by(() => {
    const points: HoverPoint[] = stats.years.map((d) => ({
      year: d.year,
      pct: d.direct_pct,
      projected: false,
    }));
    if (forecastYear && lastReal && forecastYear > lastReal.year) {
      // The projected line is straight, from the last measured year to 100% at forecastYear.
      const perYear = (100 - lastReal.direct_pct) / (forecastYear - lastReal.year);
      for (let year = lastReal.year + 1; year <= forecastYear; year++) {
        points.push({
          year,
          pct: lastReal.direct_pct + perYear * (year - lastReal.year),
          projected: true,
        });
      }
    }
    return points;
  });

  let hoverIdx: number | null = $state(null);

  function onLineMove(e: PointerEvent) {
    const svg = e.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    // Convert from screen pixels to viewBox units, since the SVG scales with its container.
    const px = ((e.clientX - rect.left) / rect.width) * lineWidth - lm.left;
    const yearAtPointer = lx.invert(px);
    let idx = 0;
    let best = Infinity;
    hoverPoints.forEach((d, i) => {
      const diff = Math.abs(d.year - yearAtPointer);
      if (diff < best) {
        best = diff;
        idx = i;
      }
    });
    hoverIdx = idx;
  }

  const hovered = $derived(hoverIdx !== null ? (hoverPoints[hoverIdx] ?? null) : null);
  const hoveredCx = $derived(hovered ? lx(hovered.year) : 0);
  const hoveredCy = $derived(hovered ? ly(hovered.pct) : 0);

  // Size of the year and percent readouts shown on the axes while hovering.
  const axisPillW = 44;
  const axisPillH = 17;

  // --- Year-over-year newly mapped area (bar) ---------------------------

  const barWidth = 640;
  const barHeight = 240;
  const bm = { top: 24, right: 20, bottom: 28, left: 56 };
  const barInnerW = barWidth - bm.left - bm.right;
  const barInnerH = barHeight - bm.top - bm.bottom;

  const deltaYears = $derived(stats.years.filter((d) => d.delta_area_km2 !== null));

  const bx = $derived(
    scaleBand<number>()
      .domain(deltaYears.map((d) => d.year))
      .range([0, barInnerW])
      .padding(0.3)
  );

  const byMax = $derived(Math.max(1, ...deltaYears.map((d) => d.delta_area_km2 ?? 0)));
  const by = $derived(scaleLinear().domain([0, byMax]).range([barInnerH, 0]).nice());
  const byTicks = $derived(by.ticks(4));

  // Each bar is the area the map's coverage-year layer shades with that year's color.
  const yearColor = new Map(YEAR_COLOR_STOPS);

  let hoverBarYear: number | null = $state(null);
  const hoveredBar = $derived(
    hoverBarYear !== null ? (deltaYears.find((d) => d.year === hoverBarYear) ?? null) : null
  );

  // Tooltips keep their text in the DOM and toggle `visibility` rather than adding/removing
  // it with {#if hovered}: Safari sometimes fails to repaint when inline text is removed from
  // a fixed-height box, leaving stale text on screen. While hidden, they hold placeholder
  // content.
  const barTip = $derived(hoveredBar ?? deltaYears[0] ?? null);
  const lineTip = $derived(hovered ?? hoverPoints[0] ?? null);
</script>

<ChartCard title="Newly Mapped Area per Year">
  {#snippet description()}
    Additional ocean area directly measured for the first time, by release year. Colors match the
    map's coverage-year layer.
  {/snippet}

  <svg
    viewBox="0 0 {barWidth} {barHeight}"
    role="img"
    aria-label="Bar chart of newly directly-mapped ocean area in square kilometers, by year"
    onpointerleave={() => (hoverBarYear = null)}
  >
    <g transform="translate({bm.left},{bm.top})">
      {#each byTicks as t (t)}
        <line x1={0} x2={barInnerW} y1={by(t)} y2={by(t)} class="gridline" />
        <text x={-8} y={by(t)} class="axis-label" text-anchor="end" dominant-baseline="middle">
          {compactKm2(t)}
        </text>
      {/each}

      {#each deltaYears as d (d.year)}
        {@const barX = bx(d.year) ?? 0}
        {@const barW = bx.bandwidth()}
        {@const barY = by(d.delta_area_km2 ?? 0)}
        {@const barH = barInnerH - barY}
        <rect
          x={barX}
          y={barY}
          width={barW}
          height={Math.max(barH, 0)}
          rx="4"
          class="bar"
          class:bar-hover={hoverBarYear === d.year}
          style:fill={yearColor.get(d.year) ?? "var(--series-1)"}
          onpointerenter={() => (hoverBarYear = d.year)}
          onpointerleave={() => (hoverBarYear = null)}
          role="presentation"
        />
        <text x={barX + barW / 2} y={barInnerH + 18} class="axis-label" text-anchor="middle">
          {d.year}
        </text>
      {/each}
    </g>
  </svg>

  <div class="tooltip" class:tooltip-hidden={!hoveredBar} aria-hidden={!hoveredBar}>
    {#if barTip}
      <strong>{compactKm2(barTip.delta_area_km2 ?? 0)} km²</strong>
      newly mapped in {barTip.year}
      ({pctFmt(barTip.delta_pct ?? 0)} pts)
    {/if}
  </div>

  <ChartTable
    columns={["Year", "Newly mapped (km²)", "Change (pts)"]}
    rows={deltaYears.map((d) => [
      d.year,
      compactKm2(d.delta_area_km2 ?? 0),
      pctFmt(d.delta_pct ?? 0),
    ])}
  />
</ChartCard>

<ChartCard title="Direct-Measurement Ocean Coverage">
  {#snippet description()}
    Percent of ocean area mapped using direct measurements (sonar, lidar, etc.)
  {/snippet}

  <svg
    viewBox="0 0 {lineWidth} {lineHeight}"
    role="img"
    aria-label="Line chart of direct-measurement ocean coverage percentage by year, with a forecast to full coverage"
    onpointermove={onLineMove}
    onpointerleave={() => (hoverIdx = null)}
  >
    <g transform="translate({lm.left},{lm.top})">
      {#each yTicks as t (t)}
        <line x1={0} x2={lineInnerW} y1={ly(t)} y2={ly(t)} class="gridline" />
        <text
          x={-8}
          y={ly(t)}
          class="axis-label"
          class:covered={hovered && Math.abs(ly(t) - hoveredCy) < axisPillH / 2 + 8}
          text-anchor="end"
          dominant-baseline="middle">{t}%</text
        >
      {/each}
      {#each lxTicks as t (t)}
        <text
          x={lx(t)}
          y={lineInnerH + 18}
          class="axis-label"
          class:covered={hovered && Math.abs(lx(t) - hoveredCx) < axisPillW / 2 + 16}
          text-anchor="middle">{Math.round(t)}</text
        >
      {/each}

      {#if forecastPath}
        <path d={forecastPath} class="line-forecast" />
      {/if}
      <path d={historicalPath} class="line-historical" />

      {#if lastReal}
        <circle cx={lx(lastReal.year)} cy={ly(lastReal.direct_pct)} r="4" class="end-dot" />
        <text x={lx(lastReal.year) + 8} y={ly(lastReal.direct_pct) - 8} class="end-label">
          {pctFmt(lastReal.direct_pct)}%
        </text>
      {/if}

      {#if forecastYear}
        <circle cx={lx(forecastYear)} cy={ly(100)} r="4" class="forecast-dot" />
        <text x={lx(forecastYear) - 8} y={ly(100) - 8} class="end-label" text-anchor="end">
          ~{forecastYear}
        </text>
      {/if}

      {#if hovered}
        <line x1={hoveredCx} x2={hoveredCx} y1={hoveredCy} y2={lineInnerH} class="crosshair" />
        <line x1={0} x2={hoveredCx} y1={hoveredCy} y2={hoveredCy} class="crosshair" />
        <circle cx={hoveredCx} cy={hoveredCy} r="4" class="hover-dot" />

        <!-- Axis readouts at the hovered point. They sit over the tick labels they overlap, and
             are lighter on the projected line, so a projection doesn't read as a measurement. -->
        <g
          class="axis-readout"
          class:projected={hovered.projected}
          transform="translate({-axisPillW / 2 - 4},{hoveredCy})"
        >
          <rect x={-axisPillW / 2} y={-axisPillH / 2} width={axisPillW} height={axisPillH} rx="3" />
          <text text-anchor="middle" dominant-baseline="central">{pctFmt(hovered.pct)}%</text>
        </g>
        <g
          class="axis-readout"
          class:projected={hovered.projected}
          transform="translate({hoveredCx},{lineInnerH + 14})"
        >
          <rect x={-axisPillW / 2} y={-axisPillH / 2} width={axisPillW} height={axisPillH} rx="3" />
          <text text-anchor="middle" dominant-baseline="central">{hovered.year}</text>
        </g>
      {/if}
    </g>
  </svg>

  <div class="tooltip" class:tooltip-hidden={!hovered} aria-hidden={!hovered}>
    {#if lineTip}
      {#if lineTip.projected}
        <strong>~{pctFmt(lineTip.pct)}%</strong> projected for {lineTip.year}
      {:else}
        <strong>{pctFmt(lineTip.pct)}%</strong> directly mapped in {lineTip.year}
      {/if}
    {/if}
  </div>

  <ChartTable
    columns={["Year", "Directly mapped (%)"]}
    rows={[
      ...stats.years.map((d) => [d.year, pctFmt(d.direct_pct)]),
      ...(forecastYear ? [[`${forecastYear} (forecast)`, "100.0"]] : []),
    ]}
  />

  {#if stats.forecast.projected_completion_year}
    <p class="caveat">{stats.forecast.caveat}</p>
  {/if}
</ChartCard>

<style>
  svg {
    width: 100%;
    height: auto;
    display: block;
    /* Let touch gestures that start on the chart still scroll and zoom the page. */
    touch-action: pan-y pinch-zoom;
  }
  .gridline {
    stroke: var(--gridline);
    stroke-width: 1;
  }
  .axis-label {
    fill: var(--text-muted);
    font-size: 11px;
  }
  .line-historical {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 2;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .line-forecast {
    fill: none;
    stroke: var(--series-1);
    stroke-width: 2;
    stroke-dasharray: 5 4;
    stroke-linecap: round;
    opacity: 0.7;
  }
  .end-dot,
  .forecast-dot,
  .hover-dot {
    fill: var(--series-1);
    stroke: var(--surface-1);
    stroke-width: 2;
  }
  .forecast-dot {
    opacity: 0.7;
  }
  .end-label {
    fill: var(--text-secondary);
    font-size: 11px;
  }
  .crosshair {
    stroke: var(--text-muted);
    stroke-width: 1;
    stroke-dasharray: 2 2;
  }
  /* Tick labels that a hover readout would partly cover. */
  .covered {
    visibility: hidden;
  }
  .axis-readout rect {
    fill: var(--text-primary);
  }
  .axis-readout.projected rect {
    fill: var(--text-secondary);
  }
  .axis-readout text {
    fill: var(--surface-1);
    font-size: 11px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .bar {
    /* The outline keeps the palette's ends visible: yellow on the light card, purple on the
       dark one. */
    stroke: var(--text-muted);
    stroke-width: 1;
    cursor: pointer;
  }
  .bar-hover {
    stroke: var(--text-primary);
    stroke-width: 2;
  }
  .tooltip-hidden {
    visibility: hidden;
  }
  .tooltip {
    min-height: 2.4em;
    font-size: 0.85rem;
    color: var(--text-primary);
  }
  .caveat {
    font-size: 0.75rem;
    color: var(--text-muted);
  }
</style>

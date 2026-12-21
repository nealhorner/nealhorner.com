<script lang="ts">
  import PostLayout from "#lib/components/PostLayout.svelte";
  import TextLink from "#lib/components/ui/TextLink.svelte";
  import OceanMap from "#lib/components/ocean/OceanMap.svelte";
  import ProgressChart from "#lib/components/ocean/ProgressChart.svelte";
  import RegionChart from "#lib/components/ocean/RegionChart.svelte";
  import RegionGrowthChart from "#lib/components/ocean/RegionGrowthChart.svelte";
  import { coverageSummary, metaDescription } from "#lib/ocean/summary.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  // The headline figures come from the published stats, so they update with each deploy.
  const summary = $derived(coverageSummary(data.stats));
</script>

<PostLayout
  title="Mapping the Seafloor"
  date="2026-11-11"
  description={metaDescription(summary)}
  updated={data.stats?.updated}
  image={{
    src: "/images/mapping-the-seafloor.jpg",
    alt: "World map of the seafloor, shaded by the year each area was first directly measured",
  }}
  width="narrow"
>
  {#if summary}
    <p class="text-lg text-stone-900 dark:text-stone-100">
      As of GEBCO's {summary.latestYear} release,
      <strong>{summary.latestPct}% of the ocean floor</strong> has been directly measured, up from
      {summary.firstPct}% in {summary.firstYear}.
      {#if summary.forecastYear}
        A straight-line projection of that pace reaches the whole seafloor around
        <strong>{summary.forecastYear}</strong>.
      {/if}
    </p>
  {/if}
  <p>
    Tracking Seabed 2030 and GEBCO's progress mapping the ocean floor with
    <strong>direct measurements</strong> (sonar, lidar and similar surveys), excluding satellite-derived
    or interpolated estimates.
  </p>

  <section class="space-y-3">
    <h2 class="text-xl font-semibold text-stone-900 dark:text-stone-100">
      What "ocean mapping" means here
    </h2>
    <p>
      "Ocean mapping" can mean a lot of things: tracking currents, cataloging marine life, charting
      shipping lanes. This page is about one specific kind:
      <strong>directly measuring the terrain of the ocean floor itself</strong>, the same way a
      topographic survey maps land. A ship's sonar, an aircraft's bathymetric lidar and similar
      <em>direct</em> methods produce real depth soundings; satellite-derived gravity models and interpolation
      only estimate depth indirectly. The charts and maps below count only the former.
    </p>
    <p>
      That distinction matters because it's exactly what
      <TextLink href="https://seabed2030.org/" target="_blank" rel="noopener">Seabed 2030</TextLink
      >, a collaboration between the Nippon Foundation and GEBCO, tracks: their goal is a complete,
      high-resolution map of the entire ocean floor, built from real soundings rather than
      estimates.
    </p>
  </section>

  <OceanMap />

  {#if data.error}
    <p class="text-red-600 dark:text-red-400">Couldn't load stats: {data.error}</p>
  {:else if data.stats}
    <ProgressChart stats={data.stats} />
  {/if}

  {#if data.regionError}
    <p class="text-red-600 dark:text-red-400">Couldn't load region stats: {data.regionError}</p>
  {:else if data.regionStats}
    <RegionChart stats={data.regionStats} />
    <RegionGrowthChart stats={data.regionStats} />
  {/if}

  <p class="text-sm text-stone-500 dark:text-stone-400">
    Data:
    <TextLink href="https://www.gebco.net/" target="_blank" rel="noopener"
      >GEBCO Compilation Group</TextLink
    >, placed in the public domain by the Nippon Foundation–GEBCO Seabed 2030 Project. Ocean region
    boundaries: Flanders Marine Institute (2021),
    <TextLink href="https://www.marineregions.org/" target="_blank" rel="noopener"
      >Global Oceans and Seas, version 1</TextLink
    >, CC-BY 4.0. Basemap:
    <TextLink href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</TextLink>,
    with map data © OpenStreetMap contributors.
  </p>
</PostLayout>

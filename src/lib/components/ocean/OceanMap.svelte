<script lang="ts">
  import { onMount } from "svelte";
  import type { MapLibreMap } from "maplibre-gl";
  import { COVERAGE_PMTILES_URL, DEPTH_PMTILES_URL, YEAR_COLOR_STOPS } from "#lib/ocean/config.ts";

  type Layer = "coverage" | "depth";
  const firstYear = YEAR_COLOR_STOPS[0][0];
  const lastYear = YEAR_COLOR_STOPS[YEAR_COLOR_STOPS.length - 1][0];

  const LAYER_IDS: Record<Layer, string> = {
    coverage: "coverage-year-layer",
    depth: "depth-layer",
  };

  let container: HTMLDivElement;
  let map: MapLibreMap | undefined;

  // Why the map couldn't be shown, if it couldn't. MapLibre needs WebGL2, which some browsers
  // and devices lack or turn off, and it throws when the map is created without it.
  let unavailable: "webgl" | "error" | undefined = $state();

  // Only one data layer is shown at a time.
  let activeLayer: Layer = $state("coverage");

  const visibility = (layer: Layer) => (layer === activeLayer ? "visible" : "none");

  function applyLayerVisibility() {
    // Check for the layers themselves rather than isStyleLoaded(): that stays false while
    // the new sources fetch their metadata, which would drop a selection made meanwhile.
    for (const [layer, id] of Object.entries(LAYER_IDS) as [Layer, string][]) {
      if (map?.getLayer(id)) map.setLayoutProperty(id, "visibility", visibility(layer));
    }
  }

  function selectLayer(layer: Layer) {
    activeLayer = layer;
    applyLayerVisibility();
  }

  // MapLibre and its tile protocol are most of this page's JavaScript, so they load only
  // once the page is up. The text and charts are prerendered and don't wait for them.
  async function createMap() {
    const [maplibre, { Protocol }, { default: workerUrl }] = await Promise.all([
      import("maplibre-gl"),
      import("pmtiles"),
      // Vite doesn't resolve MapLibre's worker script URL in a bundled build; the `?url`
      // import gives the real built path to point MapLibre at.
      import("maplibre-gl/dist/maplibre-gl-worker.mjs?url"),
      import("maplibre-gl/dist/maplibre-gl.css"),
    ]);
    const { MapLibreMap, NavigationControl, AttributionControl, addProtocol, setWorkerUrl } =
      maplibre;

    setWorkerUrl(workerUrl);
    addProtocol("pmtiles", new Protocol().tile);

    let m: MapLibreMap;
    try {
      m = new MapLibreMap({
        container,
        style: "https://tiles.openfreemap.org/styles/positron",
        center: [0, 20],
        zoom: 1.5,
        // Data tiles go to zoom 9 (~300 m/px, finer than GEBCO's ~460 m cells). One level
        // past that makes individual cells easy to see; further only enlarges them.
        maxZoom: 10,
        attributionControl: false,
      });
    } catch (error) {
      maplibre.removeProtocol("pmtiles");
      throw error;
    }

    m.addControl(new AttributionControl({ compact: true }));
    m.addControl(new NavigationControl(), "top-right");

    m.on("load", () => {
      // Insert the data layers below the basemap's labels so place names stay legible.
      const firstSymbolId = m.getStyle()?.layers?.find((l) => l.type === "symbol")?.id;

      // Both layers are rasters. The coverage tiles are pre-coloured by the pipeline with
      // YEAR_COLOR_STOPS, and their alpha is the share of each pixel measured, so sparse
      // ship-track coverage stays faint when zoomed out.
      const sources: [Layer, string, string][] = [
        ["depth", "depth", DEPTH_PMTILES_URL],
        ["coverage", "coverage-year", COVERAGE_PMTILES_URL],
      ];
      for (const [layer, source, url] of sources) {
        m.addSource(source, { type: "raster", url: `pmtiles://${url}`, tileSize: 256 });
        m.addLayer(
          {
            id: LAYER_IDS[layer],
            type: "raster",
            source,
            layout: { visibility: visibility(layer) },
            // Nearest keeps each GEBCO cell a crisp square when enlarged, rather than
            // smoothing neighbouring cells into a blur.
            paint: { "raster-opacity": 0.9, "raster-resampling": "nearest" },
          },
          firstSymbolId
        );
      }
    });

    return { map: m, removeProtocol: () => maplibre.removeProtocol("pmtiles") };
  }

  onMount(() => {
    let destroyed = false;
    let cleanup: (() => void) | undefined;
    createMap()
      .then((created) => {
        const teardown = () => {
          created.map.remove();
          created.removeProtocol();
        };
        // The component may have been destroyed while the library was loading.
        if (destroyed) return teardown();
        map = created.map;
        applyLayerVisibility();
        cleanup = teardown;
      })
      .catch((error: unknown) => {
        if (destroyed) return;
        unavailable = error instanceof Error && /WebGL/.test(error.message) ? "webgl" : "error";
      });

    return () => {
      destroyed = true;
      cleanup?.();
      map = undefined;
    };
  });
</script>

<div class={["map-shell", unavailable && "map-unavailable bg-stone-100 dark:bg-stone-900"]}>
  <div bind:this={container} class="map" role="region" aria-label="Map of seafloor coverage">
    {#if unavailable}
      <p class="mx-auto max-w-md text-stone-700 dark:text-stone-300">
        {#if unavailable === "webgl"}
          This map needs WebGL2, which this browser doesn't support or has turned off. The charts
          below work without it.
        {:else}
          The map couldn't load. Try reloading the page.
        {/if}
      </p>
    {/if}
  </div>

  <!-- The layer toggle and the legend stack in the top-left corner. The attribution along the
       bottom opens wide enough on phones to cover anything placed there. -->
  <div class="map-overlay" hidden={!!unavailable}>
    <div class="layer-toggle" role="group" aria-label="Map layer">
      <button
        type="button"
        aria-pressed={activeLayer === "coverage"}
        onclick={() => selectLayer("coverage")}
      >
        Coverage year
      </button>
      <button
        type="button"
        aria-pressed={activeLayer === "depth"}
        onclick={() => selectLayer("depth")}
      >
        Depth
      </button>
    </div>

    {#if activeLayer === "coverage"}
      <!-- One block per release year, since the tiles use one flat color per year, not a blend. -->
      <div class="legend">
        <span>{firstYear}</span>
        <div
          class="legend-ramp"
          role="img"
          aria-label="Year first directly measured: one color per release year, from {firstYear} to {lastYear}"
        >
          {#each YEAR_COLOR_STOPS as [year, color] (year)}
            <span style:background={color} title={String(year)}></span>
          {/each}
        </div>
        <span>{lastYear}</span>
      </div>
    {/if}
  </div>
</div>

<style>
  .map-shell {
    position: relative;
    width: 100%;
    height: 480px;
    border-radius: 8px;
    overflow: hidden;
  }
  .map {
    width: 100%;
    height: 100%;
  }
  .map-unavailable {
    height: auto;
  }
  .map-unavailable .map {
    padding: 2rem 1.5rem;
    text-align: center;
  }
  .map-overlay {
    position: absolute;
    top: 8px;
    left: 8px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
  /* Its display: flex would otherwise override the hidden attribute. */
  .map-overlay[hidden] {
    display: none;
  }
  .layer-toggle {
    display: flex;
    gap: 2px;
    padding: 2px;
    background: rgba(0, 0, 0, 0.6);
    border-radius: 4px;
  }
  .layer-toggle button {
    border: none;
    background: transparent;
    color: #fff;
    font-size: 0.7rem;
    padding: 4px 8px;
    border-radius: 3px;
    cursor: pointer;
  }
  .layer-toggle button[aria-pressed="true"] {
    background: rgba(255, 255, 255, 0.25);
  }
  .legend {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 8px;
    background: rgba(0, 0, 0, 0.6);
    color: #fff;
    font-size: 0.7rem;
    border-radius: 4px;
  }
  .legend-ramp {
    display: flex;
    border-radius: 2px;
    overflow: hidden;
  }
  .legend-ramp span {
    width: 14px;
    height: 10px;
  }
</style>

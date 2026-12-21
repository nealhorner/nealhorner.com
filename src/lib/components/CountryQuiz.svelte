<script lang="ts">
  import "leaflet/dist/leaflet.css";
  import { onMount } from "svelte";
  import type { Map as LeafletMap, Layer, Path, Popup, LatLngBoundsExpression } from "leaflet";
  import {
    ROUNDS,
    countryCenter,
    countryNames,
    isCorrectGuess,
    pickCountry,
    scorePercent,
    type CountryFeature,
  } from "#lib/quiz/country-game.ts";

  type Phase = "loading" | "error" | "idle" | "asking" | "result" | "finished";

  const BASE_COLOR = "#5bb4cc";
  const SELECTED_COLOR = "#cc735b";
  const CORRECT_COLOR = "green";
  const WRONG_COLOR = "red";
  const WORLD_BOUNDS: LatLngBoundsExpression = [
    [-50, 160],
    [75, -160],
  ];

  let mapElement: HTMLDivElement;
  let panelElement: HTMLDivElement;

  let phase = $state<Phase>("loading");
  let round = $state(1);
  let score = $state(0);
  let target = $state("");
  let selectedName = $state<string | null>(null);
  let resultCorrect = $state(false);
  let resultMessage = $state("");

  // Leaflet objects live outside Svelte's reactivity.
  let map: LeafletMap;
  let features: CountryFeature[] = [];
  let names: string[] = [];
  let layersByName = new Map<string, Path[]>();
  let selectedLayer: Path | null = null;
  let popups: Popup[] = [];
  let played: string[] = [];
  let leaflet: typeof import("leaflet");

  const resetStyles = () => {
    for (const layers of layersByName.values()) {
      for (const layer of layers) layer.setStyle({ fillColor: BASE_COLOR });
    }
  };

  const clearPopups = () => {
    for (const popup of popups) map.closePopup(popup);
    popups = [];
  };

  const featuresNamed = (name: string) =>
    features.filter((feature) => feature.properties.name === name);

  const showPopup = (name: string) => {
    const [lat, lng] = countryCenter(featuresNamed(name));
    const popup = leaflet
      .popup({ closeButton: false, closeOnClick: false })
      .setLatLng([lat, lng])
      .setContent(`<div style="text-align:center">${name}</div>`)
      .addTo(map);
    popups.push(popup);
    return [lat, lng] as [number, number];
  };

  const askNext = () => {
    const next = pickCountry(names, played);
    if (!next) {
      phase = "finished";
      return;
    }
    played.push(next);
    target = next;
    selectedName = null;
    selectedLayer = null;
    phase = "asking";
  };

  const start = () => {
    clearPopups();
    resetStyles();
    played = [];
    score = 0;
    round = 1;
    map.fitBounds(WORLD_BOUNDS);
    askNext();
  };

  const disposeMap = () => {
    if (!map) return;
    map.remove();
    map = undefined as unknown as LeafletMap;
  };

  const select = (layer: Path, name: string) => {
    if (phase !== "asking") return;
    resetStyles();
    layer.setStyle({ fillColor: SELECTED_COLOR });
    selectedLayer = layer;
    selectedName = name;
  };

  const submit = () => {
    if (phase !== "asking" || selectedName === null || !selectedLayer) return;
    const correctLayers = layersByName.get(target) ?? [];
    resetStyles();
    resultCorrect = isCorrectGuess(target, selectedName);
    if (resultCorrect) {
      score += 1;
      for (const layer of correctLayers) layer.setStyle({ fillColor: CORRECT_COLOR });
      resultMessage = "Correct Answer";
      map.setView(showPopup(target));
    } else {
      selectedLayer.setStyle({ fillColor: WRONG_COLOR });
      for (const layer of correctLayers) layer.setStyle({ fillColor: CORRECT_COLOR });
      resultMessage = `Incorrect Answer. You were asked to identify ${target}, but you chose ${selectedName}.`;
      const chosen = showPopup(selectedName);
      const answer = showPopup(target);
      map.fitBounds([chosen, answer], { animate: true, padding: [150, 150] });
    }
    phase = "result";
  };

  const next = () => {
    clearPopups();
    resetStyles();
    map.fitBounds(WORLD_BOUNDS);
    if (round >= ROUNDS) {
      phase = "finished";
      return;
    }
    round += 1;
    askNext();
  };

  onMount(() => {
    let disposed = false;

    (async () => {
      try {
        leaflet = (await import("leaflet")).default;
        const data = (await import("#lib/data/countries.geo.json")).default as unknown as {
          features: CountryFeature[];
        };
        if (disposed) return;

        features = data.features;
        names = countryNames(features);

        // Assign before configuring, so a throw below still leaves a map to dispose.
        map = leaflet.map(mapElement, { minZoom: 2, maxZoom: 8, zoomControl: false });
        map.fitBounds(WORLD_BOUNDS).setMaxBounds([
          [-180, 360],
          [180, -360],
        ]);
        leaflet.control.zoom({ position: "topright" }).addTo(map);
        leaflet.DomEvent.disableClickPropagation(panelElement);
        leaflet.DomEvent.disableScrollPropagation(panelElement);

        leaflet
          .geoJSON(data as never, {
            style: () => ({
              fillColor: BASE_COLOR,
              weight: 2,
              opacity: 1,
              color: "#fff",
              fillOpacity: 1,
            }),
            onEachFeature: (feature: CountryFeature, layer: Layer) => {
              const path = layer as Path;
              const name = feature.properties.name;
              layersByName.set(name, [...(layersByName.get(name) ?? []), path]);
              path.on({
                mouseover: () => path.setStyle({ fillOpacity: 0.8 }),
                mouseout: () => path.setStyle({ fillOpacity: 1 }),
                click: () => select(path, name),
              });
            },
          })
          .addTo(map);

        // Leaflet's SVG paths aren't focusable, so make each country keyboard-operable.
        for (const [name, paths] of layersByName) {
          for (const path of paths) {
            const element = path.getElement() as SVGElement | undefined;
            if (!element) continue;
            element.setAttribute("tabindex", "0");
            element.setAttribute("role", "button");
            element.setAttribute("aria-label", name);
            element.addEventListener("keydown", (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                select(path, name);
              }
            });
          }
        }

        phase = "idle";
      } catch {
        disposeMap();
        if (!disposed) phase = "error";
      }
    })();

    return () => {
      disposed = true;
      disposeMap();
    };
  });

  const buttonClass =
    "rounded-full border border-stone-300 bg-stone-100 px-4 py-1.5 text-sm font-medium text-stone-900 transition hover:bg-stone-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700";
</script>

<div class="relative">
  <div
    bind:this={mapElement}
    class="country-map h-[600px] min-h-[600px] w-full min-w-[300px] rounded-lg border border-stone-300 dark:border-stone-700"
    aria-label="World map. Click a country to select it."
  ></div>

  <div
    bind:this={panelElement}
    class="absolute top-3 left-3 z-[1000] max-w-[min(500px,calc(100%-6rem))] space-y-3 rounded-lg border border-stone-200 bg-white p-4 text-left text-stone-800 shadow-md dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
  >
    <p class="text-xl font-bold">Country Quiz</p>

    {#if phase === "loading"}
      <p class="text-sm" role="status">Loading map…</p>
    {:else if phase === "error"}
      <div class="space-y-3" role="alert">
        <p class="text-sm">The map couldn't be loaded.</p>
        <button type="button" class={buttonClass} onclick={() => location.reload()}>Reload</button>
      </div>
    {:else if phase === "idle"}
      <button type="button" class={buttonClass} onclick={start}>Start Game</button>
    {:else if phase === "asking"}
      <div class="space-y-3" role="status">
        <p class="text-sm text-stone-500 dark:text-stone-400">Question {round} of {ROUNDS}</p>
        <p>
          <span class="text-lg">Identify</span>
          <strong class="text-xl" data-testid="target-country">{target}</strong>
        </p>
        <button type="button" class={buttonClass} disabled={selectedName === null} onclick={submit}>
          Submit
        </button>
      </div>
    {:else if phase === "result"}
      <div class="space-y-3" role="status">
        <p class="font-bold" class:text-green-700={resultCorrect} data-testid="result">
          {resultMessage}
        </p>
        <button type="button" class={buttonClass} onclick={next}>
          {round >= ROUNDS ? "See score" : "Next"}
        </button>
      </div>
    {:else}
      <div class="space-y-3" role="status">
        <p data-testid="final-score">Your score: {scorePercent(score)}%</p>
        <button type="button" class={buttonClass} onclick={start}>New Game</button>
      </div>
    {/if}
  </div>
</div>

<style>
  .country-map :global(.leaflet-container),
  .country-map:global(.leaflet-container) {
    background: #eef6f9;
  }
  @media (prefers-color-scheme: dark) {
    .country-map:global(.leaflet-container) {
      background: #0f1a22;
    }
  }
</style>

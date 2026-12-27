<script lang="ts">
  import { onMount } from "svelte";
  import { clamp } from "#lib/utilities.ts";
  import {
    generateCity,
    GRID_WIDTH,
    GRID_HEIGHT,
    createRoutingNetwork,
  } from "#lib/city/city-generator.ts";
  import {
    renderBasemap,
    renderForeground,
    renderWalkers,
    createWalkers,
    TILE_WIDTH,
    TILE_HEIGHT,
  } from "#lib/city/city-renderer.ts";
  import { updateWalkers } from "#lib/city/walkers.ts";

  // The city is drawn at this size, then scaled down to fit narrower containers.
  const SCENE_WIDTH = ((GRID_WIDTH + GRID_HEIGHT) * TILE_WIDTH) / 2 + 24;
  const SCENE_HEIGHT = 600;

  let canvas: HTMLCanvasElement;

  onMount(() => {
    const context = canvas.getContext("2d");
    if (!context) return;

    const state = {
      width: canvas.clientWidth,
      height: canvas.clientHeight,
      originX: 0,
      originY: -200,
    };

    let dpr = window.devicePixelRatio || 1;

    const { basemap, foreground } = generateCity();
    const routingNetwork = createRoutingNetwork(basemap);
    let walkers = createWalkers(routingNetwork, 0, 0);

    const maxTilt = 4;
    const perspective = 1200;
    let tiltFrame: number | null = null;
    let tiltX = 0;
    let tiltY = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      dpr = window.devicePixelRatio || 1;
      const { clientWidth, clientHeight } = parent;
      if (clientWidth === 0) return;
      const scale = Math.min(1, clientWidth / SCENE_WIDTH);
      state.width = clientWidth / scale;
      state.height = clientHeight / scale;
      canvas.width = Math.floor(clientWidth * dpr);
      canvas.height = Math.floor(clientHeight * dpr);
      canvas.style.width = `${clientWidth}px`;
      canvas.style.height = `${clientHeight}px`;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.scale(dpr * scale, dpr * scale);

      const isoHeight = ((GRID_WIDTH + GRID_HEIGHT) * TILE_HEIGHT) / 2;
      state.originX = state.width / 2;
      state.originY = Math.max(60, state.height - isoHeight - 80);

      walkers = createWalkers(routingNetwork, state.originX, state.originY);
      // Spray particles hold absolute coordinates, so drop them when the origin moves.
      for (const element of foreground) {
        if (element.fountainAnimations) element.fountainAnimations.length = 0;
      }
      renderBasemap(context, basemap, routingNetwork, state.originX, state.originY);
      renderForeground(context, foreground, state.originX, state.originY, tiltX, tiltY);
    };

    const resizeObserver = new ResizeObserver(() => resize());
    if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);

    const applyTilt = (x: number, y: number) => {
      if (tiltFrame !== null) cancelAnimationFrame(tiltFrame);
      tiltFrame = requestAnimationFrame(() => {
        canvas.style.transform = `perspective(${perspective}px) rotateX(${x}deg) rotateY(${y}deg)`;
        tiltFrame = null;
      });
    };

    canvas.style.willChange = "transform";
    canvas.style.transition = "transform 180ms ease-out";
    canvas.style.transformStyle = "preserve-3d";

    const handlePointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const relativeX = (event.clientX - rect.left) / rect.width - 0.5;
      const relativeY = (event.clientY - rect.top) / rect.height - 0.5;

      tiltY = clamp(relativeX * maxTilt * 2, -maxTilt, maxTilt);
      tiltX = clamp(-relativeY * maxTilt * 2, -maxTilt, maxTilt);
      applyTilt(tiltX, tiltY);
    };

    const resetTilt = () => {
      tiltX = 0;
      tiltY = 0;
      applyTilt(0, 0);
    };

    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerleave", resetTilt);

    resize();

    let lastTime = performance.now();
    let animationFrame = 0;

    const step = (time: number) => {
      const delta = clamp((time - lastTime) / 1000, 0, 0.1);
      lastTime = time;

      renderBasemap(context, basemap, routingNetwork, state.originX, state.originY);
      walkers = updateWalkers(
        walkers,
        basemap,
        routingNetwork,
        state.originX,
        state.originY,
        delta
      );
      renderWalkers(context, walkers);
      renderForeground(context, foreground, state.originX, state.originY, tiltX, tiltY);
      animationFrame = requestAnimationFrame(step);
    };

    animationFrame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      if (tiltFrame !== null) cancelAnimationFrame(tiltFrame);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerleave", resetTilt);
    };
  });
</script>

<section
  class="w-full overflow-hidden"
  style="perspective: 1200px; aspect-ratio: {SCENE_WIDTH} / {SCENE_HEIGHT}; max-height: {SCENE_HEIGHT}px"
>
  <!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role -->
  <canvas
    bind:this={canvas}
    class="block h-full w-full"
    role="img"
    aria-label="An isometric canvas rendering of a stylized city with animated walkers leaving light trails."
  ></canvas>
</section>

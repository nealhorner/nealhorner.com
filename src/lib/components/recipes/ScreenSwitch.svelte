<!--
  Keeps the screen from sleeping while a recipe page is showing. Off by default; the choice is
  saved. The browser drops the lock when the tab is hidden or closed, and leaving the recipe
  pages releases it.
-->
<script lang="ts">
  import { onMount } from "svelte";
  import Switch from "#lib/components/ui/Switch.svelte";
  import { preferences } from "#lib/recipes/preferences.svelte.ts";
  import { keepScreenOn, type LockStatus } from "#lib/recipes/wake-lock.ts";

  let supported = $state(true);
  let status = $state<LockStatus>("off");

  onMount(() => (supported = "wakeLock" in navigator));

  $effect(() => {
    if (preferences.keepScreenOn) return keepScreenOn((next) => (status = next));
  });

  const label = $derived(
    !supported
      ? "Keep screen on (not supported)"
      : preferences.keepScreenOn && status === "refused"
        ? "Keep screen on (blocked by browser)"
        : "Keep screen on"
  );
</script>

<Switch
  {label}
  checked={supported && preferences.keepScreenOn}
  disabled={!supported}
  onchange={(on) => preferences.setKeepScreenOn(on)}
/>

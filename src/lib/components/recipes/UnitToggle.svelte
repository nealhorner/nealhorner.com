<!-- The site-wide metric/imperial switch. The choice is shared by every recipe and saved. -->
<script lang="ts">
  import SegmentedControl from "#lib/components/ui/SegmentedControl.svelte";
  import { preferences } from "#lib/recipes/preferences.svelte.ts";
  import type { UnitSystem } from "#lib/recipes/types.ts";

  let { showLabel = false }: { showLabel?: boolean } = $props();

  const options: { value: UnitSystem; label: string; title: string }[] = [
    { value: "imperial", label: "Imperial", title: "Cups, ounces, pounds, °F" },
    { value: "metric", label: "Metric", title: "Millilitres, grams, °C" },
  ];
</script>

<SegmentedControl
  label="Units"
  name="unit-system"
  {options}
  {showLabel}
  value={preferences.unitSystem}
  onchange={(system) => preferences.setUnitSystem(system)}
/>

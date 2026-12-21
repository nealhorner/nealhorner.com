<!-- Chooses how many batches of a recipe to make: ½×, 1×, 2×, 3× or 4×. -->
<script lang="ts" module>
  export const SCALES = [0.5, 1, 2, 3, 4] as const;
</script>

<script lang="ts">
  import SegmentedControl from "#lib/components/ui/SegmentedControl.svelte";

  let { value, onchange }: { value: number; onchange: (scale: number) => void } = $props();

  const options = SCALES.map((scale) => ({
    value: scale,
    label: scale === 0.5 ? "½×" : `${scale}×`,
    title:
      scale === 1 ? "As written" : scale === 0.5 ? "Half the recipe" : `${scale} times the recipe`,
  }));
</script>

<SegmentedControl label="Quantity" name="recipe-scale" showLabel {options} {value} {onchange} />

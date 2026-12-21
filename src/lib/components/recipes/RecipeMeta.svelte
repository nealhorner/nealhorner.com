<!-- Type, cuisine, times and yield for a recipe, as a row of small facts. -->
<script lang="ts">
  import AnimatedValue from "./AnimatedValue.svelte";
  import { formatMinutes, formatServings } from "#lib/recipes/format.ts";
  import { RECIPE_TYPES, type Recipe } from "#lib/recipes/types.ts";

  let { recipe, scale = 1 }: { recipe: Recipe; scale?: number } = $props();

  const facts = $derived(
    [
      ["Course", RECIPE_TYPES.find((t) => t.id === recipe.type)?.label.replace(/s$/, "")],
      ["Cuisine", recipe.cuisine],
      ["Prep", recipe.time?.prep && formatMinutes(recipe.time.prep)],
      ["Cook", recipe.time?.cook && formatMinutes(recipe.time.cook)],
      ["Total", recipe.time?.total && formatMinutes(recipe.time.total)],
    ].filter((fact): fact is [string, string] => Boolean(fact[1]))
  );
</script>

<dl class="flex flex-wrap gap-x-8 gap-y-3 text-sm">
  {#each facts as [term, detail] (term)}
    <div>
      <dt class="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
        {term}
      </dt>
      <dd class="text-stone-900 dark:text-stone-100">{detail}</dd>
    </div>
  {/each}
  <div>
    <dt class="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
      Yield
    </dt>
    <dd class="text-stone-900 dark:text-stone-100">
      <AnimatedValue value={formatServings(recipe.servings, recipe.servingsLabel, scale)} />
    </dd>
  </div>
</dl>

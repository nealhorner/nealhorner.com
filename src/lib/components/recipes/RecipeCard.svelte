<!-- A recipe in the recipe list, linking to its page. -->
<script lang="ts">
  import Card from "#lib/components/ui/Card.svelte";
  import Eyebrow from "#lib/components/ui/Eyebrow.svelte";
  import { formatMinutes } from "#lib/recipes/format.ts";
  import { RECIPE_TYPES, type Recipe } from "#lib/recipes/types.ts";

  let { recipe }: { recipe: Recipe } = $props();

  const type = $derived(RECIPE_TYPES.find((t) => t.id === recipe.type)?.label.replace(/s$/, ""));
  const total = $derived(recipe.time?.total ? formatMinutes(recipe.time.total) : undefined);
</script>

<Card href={`/recipes/${recipe.slug}`} class="flex h-full flex-col gap-3">
  <Eyebrow>{type}</Eyebrow>
  <h2
    class="text-xl font-semibold text-stone-900 transition-colors group-hover:text-stone-600 dark:text-stone-50 dark:group-hover:text-stone-300"
  >
    {recipe.title}
  </h2>
  <p class="flex-1 leading-7 text-stone-600 dark:text-stone-400">{recipe.description}</p>
  {#if total}
    <p class="text-sm text-stone-500 dark:text-stone-400">{total}</p>
  {/if}
</Card>

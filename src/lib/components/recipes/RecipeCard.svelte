<!-- A recipe in the recipe list, linking to its page. -->
<script lang="ts">
  import { formatMinutes } from "#lib/recipes/format.ts";
  import { RECIPE_TYPES, type Recipe } from "#lib/recipes/types.ts";

  let { recipe }: { recipe: Recipe } = $props();

  const type = $derived(RECIPE_TYPES.find((t) => t.id === recipe.type)?.label.replace(/s$/, ""));
  const details = $derived(
    [recipe.cuisine, recipe.time?.total && formatMinutes(recipe.time.total)].filter(Boolean)
  );
</script>

<a
  href={`/recipes/${recipe.slug}`}
  class="group flex h-full flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:border-stone-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-950 dark:hover:border-stone-700"
>
  <p class="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
    {type}
  </p>
  <h2
    class="text-xl font-semibold text-stone-900 transition-colors group-hover:text-stone-600 dark:text-stone-50 dark:group-hover:text-stone-300"
  >
    {recipe.title}
  </h2>
  <p class="flex-1 leading-7 text-stone-600 dark:text-stone-400">{recipe.description}</p>
  {#if details.length}
    <p class="text-sm text-stone-500 dark:text-stone-400">{details.join(" · ")}</p>
  {/if}
</a>

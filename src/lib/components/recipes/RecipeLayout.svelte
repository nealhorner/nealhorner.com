<!--
  The page for any recipe: header, quantity control, ingredients and instructions. Every recipe page
  renders through this layout from its data file; there are no per-recipe pages.
-->
<script lang="ts">
  import Card from "#lib/components/ui/Card.svelte";
  import IngredientList from "./IngredientList.svelte";
  import InstructionSteps from "./InstructionSteps.svelte";
  import RecipeMeta from "./RecipeMeta.svelte";
  import RecipeSource from "./RecipeSource.svelte";
  import ScaleControl from "./ScaleControl.svelte";
  import { formatText, ingredientsOf } from "#lib/recipes/format.ts";
  import { preferences } from "#lib/recipes/preferences.svelte.ts";
  import { recipeJsonLd } from "#lib/recipes/structured-data.ts";
  import type { Recipe } from "#lib/recipes/types.ts";

  let { recipe }: { recipe: Recipe } = $props();

  let scale = $state(1);
  const system = $derived(preferences.unitSystem);
</script>

<svelte:head>
  <title>{recipe.title} · Recipes · nealhorner.com</title>
  <meta name="description" content={recipe.description} />
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- safe: recipeJsonLd escapes "<" -->
  {@html `<script type="application/ld+json">${recipeJsonLd(recipe)}</script>`}
</svelte:head>

<article class="space-y-10">
  <header class="space-y-5">
    <div class="space-y-3">
      <h1 class="text-4xl text-balance text-stone-900 sm:text-5xl dark:text-stone-100">
        {recipe.title}
      </h1>
      <p class="max-w-2xl text-lg leading-8 text-stone-600 dark:text-stone-400">
        {recipe.description}
      </p>
    </div>
    <RecipeMeta {recipe} {scale} />
  </header>

  <div class="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
    <Card
      as="section"
      compact
      aria-labelledby="ingredients-heading"
      class="space-y-5 self-start lg:sticky lg:top-20"
    >
      <div class="flex flex-wrap items-end justify-between gap-4">
        <h2 id="ingredients-heading" class="text-2xl text-stone-900 dark:text-stone-100">
          Ingredients
        </h2>
        <ScaleControl value={scale} onchange={(value) => (scale = value)} />
      </div>
      <IngredientList groups={recipe.ingredients} {scale} {system} />
    </Card>

    <section aria-labelledby="instructions-heading" class="space-y-6">
      <h2 id="instructions-heading" class="text-2xl text-stone-900 dark:text-stone-100">
        Instructions
      </h2>
      <InstructionSteps {recipe} {scale} {system} />

      {#if recipe.notes?.length}
        <aside class="space-y-2 rounded-2xl bg-stone-100 p-4 sm:p-6 dark:bg-stone-900">
          <h2 class="text-lg font-semibold text-stone-900 dark:text-stone-100">Notes</h2>
          <ul class="list-disc space-y-1.5 pl-5 leading-7 text-stone-700 dark:text-stone-300">
            {#each recipe.notes as note, i (i)}
              <li>{formatText(note, scale, system, ingredientsOf(recipe))}</li>
            {/each}
          </ul>
        </aside>
      {/if}
    </section>
  </div>

  <footer class="border-t border-stone-200 pt-6 dark:border-stone-800">
    <RecipeSource source={recipe.source} />
  </footer>
</article>

<!--
  The recipe list: fuzzy search plus a course filter. Both are mirrored in the URL
  (?q=…&type=…) so a filtered list can be bookmarked and survives the back button.
-->
<script lang="ts">
  import { afterNavigate, replaceState } from "$app/navigation";
  import RecipeCard from "./RecipeCard.svelte";
  import Button from "#lib/components/ui/Button.svelte";
  import SearchInput from "#lib/components/ui/SearchInput.svelte";
  import SegmentedControl from "#lib/components/ui/SegmentedControl.svelte";
  import { indexRecipe, searchRecipes } from "#lib/recipes/search.ts";
  import { RECIPE_TYPES, type Recipe, type RecipeType } from "#lib/recipes/types.ts";

  let { recipes }: { recipes: Recipe[] } = $props();

  type Filter = RecipeType | "all";

  let query = $state("");
  let type = $state<Filter>("all");
  let ready = false;

  const indexes = $derived(recipes.map(indexRecipe));
  const matches = $derived(searchRecipes(indexes, query));
  const shown = $derived(type === "all" ? matches : matches.filter((r) => r.type === type));

  const options = $derived<{ value: Filter; label: string }[]>([
    { value: "all", label: `All ${matches.length}` },
    // Courses with no recipes at all are left out; they come back once a recipe uses them.
    ...RECIPE_TYPES.filter((t) => t.id === type || recipes.some((r) => r.type === t.id)).map(
      (t) => ({
        value: t.id,
        label: `${t.label} ${matches.filter((r) => r.type === t.id).length}`,
      })
    ),
  ]);

  // Read the filters from the URL on load and after every navigation, including to this same
  // page (the Recipes breadcrumb), where the component is kept and onMount would not run again.
  afterNavigate(({ to }) => {
    const params = (to?.url ?? new URL(location.href)).searchParams;
    query = params.get("q") ?? "";
    const saved = params.get("type");
    type = RECIPE_TYPES.some((t) => t.id === saved) ? (saved as RecipeType) : "all";
    ready = true;
  });

  $effect(() => {
    const url = new URL(location.href);
    const params = { q: query.trim(), type: type === "all" ? "" : type };
    for (const [key, value] of Object.entries(params)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (ready && url.href !== location.href) replaceState(url, {});
  });
</script>

<div class="space-y-6">
  <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <SearchInput
      label="Search recipes"
      bind:value={query}
      placeholder="Search by name, ingredient or cuisine"
      class="sm:max-w-sm"
    />
    <SegmentedControl
      label="Course"
      name="recipe-type"
      {options}
      value={type}
      onchange={(value) => (type = value)}
    />
  </div>

  <p class="sr-only" role="status">
    {shown.length}
    {shown.length === 1 ? "recipe" : "recipes"}
  </p>

  {#if shown.length}
    <ul class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {#each shown as recipe (recipe.slug)}
        <li><RecipeCard {recipe} /></li>
      {/each}
    </ul>
  {:else}
    <div
      class="rounded-2xl border border-dashed border-stone-300 p-10 text-center text-stone-500 dark:border-stone-700 dark:text-stone-400"
    >
      <p>No recipes match{query.trim() ? ` “${query.trim()}”` : ""}.</p>
      <Button
        variant="text"
        class="mt-3"
        onclick={() => {
          query = "";
          type = "all";
        }}>Clear search and filters</Button
      >
    </div>
  {/if}
</div>

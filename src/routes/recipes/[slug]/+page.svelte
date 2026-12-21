<script lang="ts">
  import RecipeLayout from "#lib/components/recipes/RecipeLayout.svelte";

  let { data } = $props();
</script>

<!-- Keyed so the quantity resets when moving between recipes. -->
{#key data.recipe.slug}
  <RecipeLayout recipe={data.recipe} />
{/key}

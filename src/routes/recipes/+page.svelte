<script lang="ts">
  import RecipeBrowser from "#lib/components/recipes/RecipeBrowser.svelte";

  let { data } = $props();
</script>

<svelte:head>
  <title>Recipes · nealhorner.com</title>
  <meta
    name="description"
    content="A recipe collection with adjustable quantities and metric or imperial measurements."
  />
</svelte:head>

<div class="space-y-8">
  <header class="space-y-2">
    <h1 class="text-4xl text-stone-900 sm:text-5xl dark:text-stone-100">Recipes</h1>
    <p class="max-w-2xl text-lg text-stone-600 dark:text-stone-400">
      A recipe collection. Every recipe scales from half to four times, in metric or imperial.
    </p>
  </header>
  <RecipeBrowser recipes={data.recipes} />
</div>

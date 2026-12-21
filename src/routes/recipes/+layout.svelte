<!-- Shared frame for the recipe list and every recipe: navigation and the units switch. -->
<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import UnitToggle from "#lib/components/recipes/UnitToggle.svelte";
  import { preferences } from "#lib/recipes/preferences.svelte.ts";

  let { children } = $props();

  onMount(() => preferences.restore());

  const linkClass =
    "font-medium text-stone-600 underline decoration-stone-400 underline-offset-4 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100";
</script>

<div
  class="sticky top-0 z-10 border-b border-stone-200/70 bg-background/85 backdrop-blur dark:border-stone-800/70"
>
  <nav
    aria-label="Breadcrumb"
    class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3"
  >
    <ol class="flex items-center gap-2 text-sm">
      <li><a href="/" class={linkClass}>Neal Horner</a></li>
      <li aria-hidden="true" class="text-stone-400">/</li>
      <li>
        <a
          href="/recipes"
          class={linkClass}
          aria-current={page.url.pathname === "/recipes" ? "page" : undefined}>Recipes</a
        >
      </li>
    </ol>
    <UnitToggle />
  </nav>
</div>

<main class="mx-auto max-w-6xl px-4 py-8">
  {@render children()}
</main>

<!-- Shared frame for the recipe list and every recipe: navigation, the screen and units switches. -->
<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import TextLink from "#lib/components/ui/TextLink.svelte";
  import ScreenSwitch from "#lib/components/recipes/ScreenSwitch.svelte";
  import UnitToggle from "#lib/components/recipes/UnitToggle.svelte";
  import { preferences } from "#lib/recipes/preferences.svelte.ts";

  let { children } = $props();

  onMount(() => preferences.restore());
</script>

<div
  class="sticky top-0 z-10 border-b border-stone-200/70 bg-background/85 backdrop-blur dark:border-stone-800/70"
>
  <nav
    aria-label="Breadcrumb"
    class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3"
  >
    <ol class="flex items-center gap-2 text-sm">
      <li><TextLink variant="nav" href="/">Neal Horner</TextLink></li>
      <li aria-hidden="true" class="text-stone-400">/</li>
      <li>
        <TextLink
          variant="nav"
          href="/recipes"
          aria-current={page.url.pathname === "/recipes" ? "page" : undefined}>Recipes</TextLink
        >
      </li>
    </ol>
    <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
      <ScreenSwitch />
      <UnitToggle />
    </div>
  </nav>
</div>

<main class="mx-auto max-w-6xl px-4 py-8">
  {@render children()}
</main>

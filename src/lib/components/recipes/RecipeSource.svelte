<!-- Credits the recipe this page was adapted from. -->
<script lang="ts">
  import type { Recipe } from "#lib/recipes/types.ts";

  let { source }: { source: Recipe["source"] } = $props();

  const credit = $derived([source.author, source.publication].filter(Boolean).join(", "));
</script>

<p class="text-sm text-stone-500 dark:text-stone-400">
  Adapted from
  <a
    href={source.url}
    target="_blank"
    rel="noopener noreferrer"
    class="font-medium text-stone-700 underline decoration-stone-300 underline-offset-4 hover:text-stone-900 dark:text-stone-300 dark:decoration-stone-600 dark:hover:text-stone-100"
    >{source.title}</a
  >{#if credit}{" "}by {credit}{/if}. The instructions here are a summary; see the original for the
  author's full notes.
</p>

<!-- Credits the recipe this page was adapted from. -->
<script lang="ts">
  import TextLink from "#lib/components/ui/TextLink.svelte";
  import type { Recipe } from "#lib/recipes/types.ts";

  let { source }: { source: Recipe["source"] } = $props();

  const credit = $derived([source.author, source.publication].filter(Boolean).join(", "));
</script>

<p class="text-sm text-stone-500 dark:text-stone-400">
  Adapted from
  <TextLink
    href={source.url}
    target="_blank"
    rel="noopener noreferrer"
    class="font-medium text-stone-700 dark:text-stone-300">{source.title}</TextLink
  >{#if credit}{" "}by {credit}{/if}. The instructions here are a summary; see the original for the
  author's full notes.
</p>

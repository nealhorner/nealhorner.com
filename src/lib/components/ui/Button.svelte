<!--
  A pill-shaped button, or a link styled as one when given `href`.
  - `solid` (default): a filled pill for the main action in a panel.
  - `outline`: a quieter bordered pill.
  - `text`: an underlined text button, for minor actions such as "Clear filters".
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";

  type Props = (HTMLButtonAttributes & HTMLAnchorAttributes) & {
    variant?: "solid" | "outline" | "text";
    href?: string;
    class?: string;
    children: Snippet;
  };

  let {
    variant = "solid",
    href,
    type = "button",
    class: className,
    children,
    ...rest
  }: Props = $props();

  const variants = {
    solid:
      "rounded-full border border-stone-300 bg-stone-100 px-4 py-1.5 text-stone-900 hover:bg-stone-200 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700",
    outline:
      "rounded-full border border-stone-300 px-4 py-1.5 text-stone-900 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-100 dark:hover:bg-stone-800/60",
    text: "text-stone-700 underline underline-offset-4 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-100",
  };

  const classes = $derived([
    "inline-flex items-center gap-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-500 disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
    className,
  ]);
</script>

{#if href}
  <a {href} {...rest} class={classes}>{@render children()}</a>
{:else}
  <button {type} {...rest} class={classes}>{@render children()}</button>
{/if}

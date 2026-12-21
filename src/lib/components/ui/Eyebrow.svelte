<!-- The small uppercase label above a title, a fact or a control ("Main", "Prep", "Quantity"). -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    as = "p",
    class: className,
    children,
    ...rest
  }: HTMLAttributes<HTMLElement> & {
    as?: "p" | "span" | "dt" | "div";
    class?: string;
    children: Snippet;
  } = $props();
</script>

<svelte:element
  this={as}
  {...rest}
  class={[
    "text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400",
    className,
  ]}
>
  {@render children()}
</svelte:element>

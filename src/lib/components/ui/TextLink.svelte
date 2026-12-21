<!--
  An underlined text link.
  - `inline` (default): inside running text; takes the surrounding size and colour.
  - `nav`: a small muted link for breadcrumbs and "back" links.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes } from "svelte/elements";

  let {
    variant = "inline",
    class: className,
    children,
    ...rest
  }: HTMLAnchorAttributes & {
    variant?: "inline" | "nav";
    class?: string;
    children: Snippet;
  } = $props();

  const variants = {
    inline: "hover:text-stone-900 dark:hover:text-stone-100",
    nav: "text-sm font-medium text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100",
  };
</script>

<a
  {...rest}
  class={[
    "underline decoration-stone-400 underline-offset-4 transition-colors hover:decoration-stone-600",
    variants[variant],
    className,
  ]}>{@render children()}</a
>

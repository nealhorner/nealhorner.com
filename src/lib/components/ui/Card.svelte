<!--
  The site's raised surface: rounded, bordered and lightly shadowed. Pass `href` to make the
  whole card a link; it then lifts on hover and is a `group`, so children can react with
  `group-hover:`.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    href,
    as = "div",
    compact = false,
    class: className,
    children,
    ...rest
  }: HTMLAttributes<HTMLElement> & {
    /** Makes the card a link. */
    href?: string;
    /** Element to render when the card is not a link. */
    as?: "div" | "section" | "article" | "aside";
    /** Less padding on small screens, for cards holding dense content. */
    compact?: boolean;
    class?: string;
    children: Snippet;
  } = $props();
</script>

<svelte:element
  this={href ? "a" : as}
  {href}
  {...rest}
  class={[
    "rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-950",
    compact ? "p-4 sm:p-6" : "p-6",
    href &&
      "group block transition hover:border-stone-300 hover:shadow-md dark:hover:border-stone-700",
    className,
  ]}
>
  {@render children()}
</svelte:element>

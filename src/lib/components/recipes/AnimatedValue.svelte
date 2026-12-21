<!--
  Text that eases in with a brief highlight whenever its value changes (a new quantity or
  unit). Transitions are local, so nothing moves on first render; nor when the saved unit
  choice is applied on page load, or for visitors who prefer reduced motion.
-->
<script lang="ts">
  import { cubicOut } from "svelte/easing";
  import { prefersReducedMotion } from "svelte/motion";
  import { preferences } from "#lib/recipes/preferences.svelte.ts";

  let {
    value,
    inline = false,
    class: className = "",
  }: {
    value: string;
    /** Wrap like normal text (for long names); fades without the slide. */
    inline?: boolean;
    class?: string;
  } = $props();

  function changed(_node: HTMLElement) {
    if (prefersReducedMotion.current || !preferences.settled) return { duration: 0 };
    return {
      duration: 600,
      css: (t: number, u: number) => {
        const settle = 1 - cubicOut(Math.min(1, t * 2.5));
        const slide = inline ? "" : `transform: translateY(${-6 * settle}px);`;
        return `${slide} opacity: ${1 - settle}; background-color: rgb(251 191 36 / ${0.35 * u});`;
      },
    };
  }
</script>

{#key value}
  <span class={["rounded-sm", inline ? "inline" : "inline-block", className]} in:changed
    >{value}</span
  >
{/key}

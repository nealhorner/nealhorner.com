<script lang="ts">
  import { ThemeType } from "$lib/theme";
  import { themeState } from "$lib/theme.svelte";

  let { class: className = "" }: { class?: string } = $props();

  const isDark = $derived(themeState.current === ThemeType.Dark);
</script>

<button
  type="button"
  onclick={() => themeState.toggle()}
  disabled={!themeState.hasMounted}
  aria-pressed={isDark}
  aria-label={`Switch to ${isDark ? ThemeType.Light : ThemeType.Dark} theme`}
  class={[
    "inline-flex items-center gap-3 rounded-full border px-3 py-1 text-sm font-medium transition-all",
    "border-stone-300 bg-stone-100 text-stone-800 hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-500",
    "disabled:cursor-not-allowed disabled:opacity-60",
    "dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700 dark:focus-visible:outline-stone-300",
    className,
  ]}
>
  <span
    aria-hidden="true"
    class={[
      "relative inline-flex h-5 w-10 items-center rounded-full transition-colors",
      isDark ? "bg-stone-700" : "bg-amber-300",
      "dark:bg-stone-700",
    ]}
  >
    <span
      class={[
        "absolute h-4 w-4 rounded-full bg-white shadow transition-transform",
        isDark ? "translate-x-[22px]" : "translate-x-[2px]",
      ]}
    ></span>
  </span>
  <span class="sr-only">{isDark ? "Switch to light theme" : "Switch to dark theme"}</span>
  <span aria-hidden="true">{isDark ? "Dark" : "Light"}</span>
</button>

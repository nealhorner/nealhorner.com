<script lang="ts">
  import type { Snippet } from "svelte";

  let { title, description, children }: { title: string; description: Snippet; children: Snippet } =
    $props();
</script>

<!-- Sets the chart palette as CSS custom properties, which the chart components' own
     styles read. They inherit into child components, unlike scoped class rules. -->
<section class="chart-card space-y-3 rounded-lg px-5 py-4">
  <header class="space-y-1">
    <h2 class="text-base font-semibold text-stone-900 dark:text-stone-100">{title}</h2>
    <p class="text-sm text-stone-600 dark:text-stone-400">{@render description()}</p>
  </header>
  {@render children()}
</section>

<style>
  .chart-card {
    --surface-1: #f0efec;
    --text-primary: #0b0b0b;
    --text-secondary: #52514e;
    --text-muted: #898781;
    --gridline: #e1e0d9;
    --series-1: #2a78d6;
    --series-1-dim: #86b6ef;
    --series-1-fill: rgba(42, 120, 214, 0.18);
    background: var(--surface-1);
    color: var(--text-primary);
  }

  @media (prefers-color-scheme: dark) {
    .chart-card {
      --surface-1: #1c1917;
      --text-primary: #f5f5f4;
      --text-secondary: #a8a29e;
      --text-muted: #78716c;
      --gridline: #292524;
      --series-1: #5b9ced;
      --series-1-dim: #2f5f9a;
      --series-1-fill: rgba(91, 156, 237, 0.22);
    }
  }
</style>

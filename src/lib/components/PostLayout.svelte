<script lang="ts">
  import type { Snippet } from "svelte";

  let {
    title,
    date,
    description,
    children,
  }: { title: string; date: string; description: string; children: Snippet } = $props();

  const formatted = $derived(
    new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    })
  );
</script>

<svelte:head>
  <title>{title} · nealhorner.com</title>
  <meta name="description" content={description} />
</svelte:head>

<main class="mx-auto max-w-full space-y-8 px-4 py-6 lg:max-w-[90vw] xl:max-w-[80vw]">
  <header class="space-y-2">
    <a
      href="/"
      class="text-sm font-medium text-stone-600 underline decoration-stone-400 underline-offset-4 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
      >← Neal Horner</a
    >
    <h1 class="text-4xl text-stone-900 dark:text-stone-100">{title}</h1>
    <p class="text-sm text-stone-500 dark:text-stone-400">
      by Neal Horner · <time datetime={date}>{formatted}</time>
    </p>
  </header>
  <div class="space-y-6 text-stone-700 dark:text-stone-300">
    {@render children()}
  </div>
</main>

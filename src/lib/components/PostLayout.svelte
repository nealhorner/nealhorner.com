<script lang="ts">
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import { baseUrl } from "#lib/site.ts";

  let {
    title,
    date,
    description,
    children,
  }: { title: string; date: string; description: string; children: Snippet } = $props();

  const linkClass =
    "text-sm font-medium text-stone-600 underline decoration-stone-400 underline-offset-4 transition-colors hover:text-stone-900 hover:decoration-stone-600 dark:text-stone-400 dark:hover:text-stone-100";

  const formatted = $derived(
    new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    })
  );

  const jsonLd = $derived(
    JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: title,
      description,
      datePublished: date,
      url: `${baseUrl}${page.url.pathname}`,
      author: { "@type": "Person", name: "Neal Horner", url: `${baseUrl}/` },
    }).replace(/</g, "\\u003c")
  );
</script>

<svelte:head>
  <title>{title} · nealhorner.com</title>
  <meta name="description" content={description} />
  {@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<div
  class="sticky top-0 z-10 border-b border-stone-200/70 bg-background/85 backdrop-blur dark:border-stone-800/70"
>
  <nav aria-label="Breadcrumb" class="mx-auto max-w-full px-4 py-3 lg:max-w-[90vw] xl:max-w-[80vw]">
    <ol class="flex items-center gap-2 text-sm">
      <li>
        <a href="/" class={linkClass}>Neal Horner</a>
      </li>
      <li aria-hidden="true" class="text-stone-400">/</li>
      <li>
        <a href={page.url.pathname} aria-current="page" class={linkClass}>{title}</a>
      </li>
    </ol>
  </nav>
</div>

<main class="mx-auto max-w-full space-y-8 px-4 py-6 lg:max-w-[90vw] xl:max-w-[80vw]">
  <header class="space-y-2">
    <h1 class="text-4xl text-stone-900 dark:text-stone-100">{title}</h1>
    <p class="text-sm text-stone-500 dark:text-stone-400">
      by Neal Horner · <time datetime={date}>{formatted}</time>
    </p>
  </header>
  <div class="space-y-6 text-stone-700 dark:text-stone-300">
    {@render children()}
  </div>
</main>

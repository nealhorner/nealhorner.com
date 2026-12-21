<script lang="ts">
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import TextLink from "./ui/TextLink.svelte";
  import { baseUrl } from "#lib/site.ts";

  let {
    title,
    date,
    description,
    width = "wide",
    children,
  }: {
    title: string;
    date: string;
    description: string;
    /** `wide` for full-bleed games and maps; `narrow` centres a reading-width column. */
    width?: "wide" | "narrow";
    children: Snippet;
  } = $props();

  // Shared by the breadcrumb bar and the main column so their left edges line up.
  const column = $derived(
    width === "narrow" ? "max-w-4xl" : "max-w-full lg:max-w-[90vw] xl:max-w-[80vw]"
  );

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
  <nav aria-label="Breadcrumb" class={["mx-auto px-4 py-3", column]}>
    <ol class="flex items-center gap-2 text-sm">
      <li>
        <TextLink variant="nav" href="/">Neal Horner</TextLink>
      </li>
      <li aria-hidden="true" class="text-stone-400">/</li>
      <li>
        <TextLink variant="nav" href={page.url.pathname} aria-current="page">{title}</TextLink>
      </li>
    </ol>
  </nav>
</div>

<main class={["mx-auto space-y-8 px-4 py-6", column]}>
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

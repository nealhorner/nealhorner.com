<script lang="ts">
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import TextLink from "./ui/TextLink.svelte";
  import { baseUrl, siteName } from "#lib/site.ts";

  let {
    title,
    date,
    description,
    updated,
    image,
    width = "wide",
    children,
  }: {
    title: string;
    date: string;
    description: string;
    /** When the content last changed (YYYY-MM-DD), if later than `date`. */
    updated?: string;
    /** A social preview image: a path under static/, ideally 1200×630. */
    image?: { src: string; alt: string };
    /** `wide` for games and maps; `narrow` centres a reading-width column. */
    width?: "wide" | "narrow";
    children: Snippet;
  } = $props();

  // Shared by the breadcrumb bar and the main column so their left edges line up.
  const column = $derived(width === "narrow" ? "max-w-4xl" : "max-w-6xl");

  const formatDate = (value: string) =>
    new Date(`${value}T12:00:00Z`).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });

  const url = $derived(`${baseUrl}${page.url.pathname}`);
  const modified = $derived(updated && updated > date ? updated : undefined);
  const imageUrl = $derived(image && `${baseUrl}${image.src}`);

  const jsonLd = $derived(
    JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: title,
      description,
      datePublished: date,
      ...(modified && { dateModified: modified }),
      ...(imageUrl && { image: imageUrl }),
      url,
      author: { "@type": "Person", name: "Neal Horner", url: `${baseUrl}/` },
    }).replace(/</g, "\\u003c")
  );
</script>

<svelte:head>
  <title>{title} · nealhorner.com</title>
  <meta name="description" content={description} />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content={siteName} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={url} />
  <meta property="article:published_time" content={date} />
  {#if modified}
    <meta property="article:modified_time" content={modified} />
  {/if}
  {#if image && imageUrl}
    <meta property="og:image" content={imageUrl} />
    <meta property="og:image:alt" content={image.alt} />
    <meta name="twitter:card" content="summary_large_image" />
  {:else}
    <meta name="twitter:card" content="summary" />
  {/if}
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- safe: jsonLd escapes "<" -->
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
      by Neal Horner · <time datetime={date}>{formatDate(date)}</time>
      {#if modified}
        · Updated <time datetime={modified}>{formatDate(modified)}</time>
      {/if}
    </p>
  </header>
  <div class="space-y-6 text-stone-700 dark:text-stone-300">
    {@render children()}
  </div>
</main>

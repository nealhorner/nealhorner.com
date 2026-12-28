<script lang="ts">
  import Heading from "#lib/components/Heading.svelte";
  import IsometricCity from "#lib/components/IsometricCity.svelte";
  import Biography from "#lib/components/Biography.svelte";
  import Projects from "#lib/components/Projects.svelte";
  import { baseUrl } from "#lib/site.ts";

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        name: "nealhorner.com",
        url: `${baseUrl}/`,
        publisher: { "@id": `${baseUrl}/#person` },
      },
      { "@type": "Person", "@id": `${baseUrl}/#person`, name: "Neal Horner", url: `${baseUrl}/` },
    ],
  }).replace(/</g, "\\u003c");
</script>

<svelte:head>
  <title>Neal Horner · nealhorner.com</title>
  <meta
    name="description"
    content="Neal Horner's personal website: an interactive isometric city, a short bio, and small projects and experiments."
  />
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- safe: jsonLd escapes "<" -->
  {@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<main class="mx-auto max-w-6xl space-y-16">
  <Heading />
  <IsometricCity />
  <div class="space-y-16 px-4">
    <Biography />
    <Projects />
  </div>
</main>

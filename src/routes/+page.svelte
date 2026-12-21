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
  {@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<main class="space-y-16 max-w-full lg:max-w-[90vw] xl:max-w-[80vw] mx-auto">
  <Heading />
  <IsometricCity />
  <Biography />
  <Projects />
</main>

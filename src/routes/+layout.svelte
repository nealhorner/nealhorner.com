<script lang="ts">
  import "@fontsource-variable/geist";
  import "@fontsource-variable/geist-mono";
  import "../app.css";
  import geistUrl from "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url";
  import Footer from "#lib/components/Footer.svelte";
  import { page } from "$app/state";
  import { baseUrl } from "#lib/site.ts";

  let { children } = $props();

  const GA_ID = "G-YFBQ26G722";
</script>

<svelte:head>
  <!-- Text rewraps when the font arrives, so fetch it early enough to be there at first paint. -->
  <link rel="preload" href={geistUrl} as="font" type="font/woff2" crossorigin="anonymous" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <meta name="theme-color" content="#0a0a0a" />
  <meta name="author" content="Neal Horner" />
  {#if page.status < 400}
    <link rel="canonical" href={`${baseUrl}${page.url.pathname}`} />
  {/if}
  <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}></script>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- safe: a fixed string -->
  {@html `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}');</script>`}
</svelte:head>

<div class="antialiased">
  {@render children()}
  <Footer />
</div>

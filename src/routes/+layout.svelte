<script lang="ts">
  import "@fontsource-variable/geist";
  import "@fontsource-variable/geist-mono";
  import "../app.css";
  import { onMount } from "svelte";
  import { themeState } from "$lib/theme.svelte";
  import Footer from "$lib/components/Footer.svelte";

  let { children } = $props();

  const GA_ID = "G-YFBQ26G722";

  onMount(() => themeState.init());
</script>

<svelte:head>
  <title>nealhorner.com</title>
  <meta name="description" content="Neal Horner's personal website" />
  <script async src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}></script>
  {@html `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA_ID}');</script>`}
</svelte:head>

<div class="antialiased">
  {@render children()}
  <Footer />
</div>

<script lang="ts">
  import { page } from "$app/state";
  import Button from "#lib/components/ui/Button.svelte";
  import Eyebrow from "#lib/components/ui/Eyebrow.svelte";
</script>

<svelte:head>
  <title>{page.status === 404 ? "Page not found" : "Error"} · nealhorner.com</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main class="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center px-6">
  <div class="space-y-2">
    <Eyebrow>HTTP {page.status}</Eyebrow>
    <h1 class="text-4xl sm:text-5xl font-semibold text-stone-900 dark:text-stone-100">
      {page.status === 404 ? "This page could not be found." : "Something went wrong."}
    </h1>
    {#if page.status === 404}
      <p class="text-base text-stone-600 dark:text-stone-400">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <img
        src="/images/404.gif"
        alt="A comedic GIF showing awkward eye contact"
        width="400"
        height="400"
        class="mx-auto"
      />
    {/if}
  </div>
  <Button variant="outline" href="/">Go back home</Button>
</main>

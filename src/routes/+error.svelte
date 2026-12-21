<script lang="ts">
  import { page } from "$app/state";
</script>

<svelte:head>
  <title>{page.status === 404 ? "Page not found" : "Error"} · nealhorner.com</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main class="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center px-6">
  <div class="space-y-2">
    <p
      class="text-sm font-semibold uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400"
    >
      HTTP {page.status}
    </p>
    <h1 class="text-4xl sm:text-5xl font-semibold text-stone-900 dark:text-stone-100">
      {page.status === 404 ? "This page could not be found." : "Something went wrong."}
    </h1>
    {#if page.status === 404}
      <p class="text-base text-neutral-600 dark:text-neutral-400">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <img
        src="/images/404.gif"
        alt="A comedic GIF showing award eye contact because the page that could not be found"
        width="400"
        height="400"
        class="mx-auto"
      />
    {/if}
  </div>
  <a
    href="/"
    class="inline-flex items-center gap-2 rounded-full border border-neutral-300 px-5 py-2 text-sm font-medium text-neutral-900 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800/60"
  >
    Go back home
  </a>
</main>

<script lang="ts">
  import Card from "#lib/components/ui/Card.svelte";
  import TextLink from "#lib/components/ui/TextLink.svelte";
  import { posts } from "#lib/site.ts";
</script>

<svelte:head>
  <title>Posts · nealhorner.com</title>
  <meta name="description" content="Small projects and experiments by Neal Horner." />
</svelte:head>

<main class="mx-auto max-w-3xl space-y-8 px-4 py-6">
  <header class="space-y-2">
    <TextLink variant="nav" href="/">← Neal Horner</TextLink>
    <h1 class="text-4xl text-stone-900 dark:text-stone-100">Posts</h1>
  </header>
  <ul class="space-y-6">
    {#each posts as post (post.href)}
      <li>
        <Card href={post.href}>
          <h2 class="text-xl font-semibold text-stone-900 dark:text-stone-50">{post.title}</h2>
          <p class="text-sm text-stone-500 dark:text-stone-400">
            <time datetime={post.date}>{post.date}</time>
          </p>
          <p class="mt-2 text-stone-600 dark:text-stone-400">{post.description}</p>
        </Card>
      </li>
    {/each}
  </ul>
</main>

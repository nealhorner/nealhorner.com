<script lang="ts">
  const posts = [
    {
      title: "Country Identification",
      href: "/posts/Country_Identification",
      date: "2015-08-17",
      description: "A ten-round map game: find the country you're asked about.",
    },
    {
      title: "Geography Quiz",
      href: "/posts/Geography_Quiz",
      date: "2015-08-23",
      description: "Name the capital of each Canadian province and territory.",
    },
  ];
</script>

<svelte:head>
  <title>Posts · nealhorner.com</title>
  <meta name="description" content="Small projects and experiments by Neal Horner." />
</svelte:head>

<main class="mx-auto max-w-3xl space-y-8 px-4 py-6">
  <header class="space-y-2">
    <a
      href="/"
      class="text-sm font-medium text-stone-600 underline decoration-stone-400 underline-offset-4 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
      >← Neal Horner</a
    >
    <h1 class="text-4xl text-stone-900 dark:text-stone-100">Posts</h1>
  </header>
  <ul class="space-y-6">
    {#each posts as post (post.href)}
      <li>
        <a
          href={post.href}
          class="group block rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:border-stone-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-950"
        >
          <h2 class="text-xl font-semibold text-stone-900 dark:text-stone-50">{post.title}</h2>
          <p class="text-sm text-stone-500 dark:text-stone-400">
            <time datetime={post.date}>{post.date}</time>
          </p>
          <p class="mt-2 text-stone-600 dark:text-stone-400">{post.description}</p>
        </a>
      </li>
    {/each}
  </ul>
</main>

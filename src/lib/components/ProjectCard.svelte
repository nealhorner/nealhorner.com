<script lang="ts" module>
  export type Project = {
    title: string;
    description: string;
    href: string;
    meta?: string;
  };
</script>

<script lang="ts">
  let { project }: { project: Project } = $props();
</script>

<a
  href={project.href}
  class="group flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:scale-101 hover:border-stone-300 hover:shadow-md dark:border-stone-800 dark:bg-stone-950 dark:hover:border-stone-700"
>
  <div class="space-y-2">
    <h3
      class="text-xl font-semibold text-stone-900 transition-colors group-hover:text-stone-700 dark:text-stone-50 dark:group-hover:text-stone-200"
    >
      {project.title}
    </h3>
    {#if project.meta}
      <p class="text-sm font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">
        {project.meta}
      </p>
    {/if}
  </div>
  <p class="text-base leading-7 text-stone-600 dark:text-stone-400">{project.description}</p>
  <span
    class="text-sm font-semibold text-stone-900 transition-colors group-hover:text-stone-600 dark:text-stone-100 dark:group-hover:text-stone-300"
  >
    Visit project →
  </span>
</a>

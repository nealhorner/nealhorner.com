<script lang="ts" module>
  export type Project = {
    title: string;
    description: string;
    href: string;
    meta?: string;
  };
</script>

<script lang="ts">
  import Card from "./ui/Card.svelte";
  import Eyebrow from "./ui/Eyebrow.svelte";

  let { project }: { project: Project } = $props();
</script>

<Card href={project.href} class="flex flex-col gap-4">
  <div class="space-y-2">
    <h3
      class="text-xl font-semibold text-stone-900 transition-colors group-hover:text-stone-700 dark:text-stone-50 dark:group-hover:text-stone-200"
    >
      {project.title}
    </h3>
    {#if project.meta}
      <Eyebrow>{project.meta}</Eyebrow>
    {/if}
  </div>
  <p class="text-base leading-7 text-stone-600 dark:text-stone-400">{project.description}</p>
  <span
    class="text-sm font-semibold text-stone-900 transition-colors group-hover:text-stone-600 dark:text-stone-100 dark:group-hover:text-stone-300"
  >
    Visit project →
  </span>
</Card>

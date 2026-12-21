<script lang="ts">
  import ProjectCard, { type Project } from "./ProjectCard.svelte";

  const projects: Project[] = [
    {
      title: "Country Identification",
      description:
        "A ten-round map game: pan and zoom a world map to find the country you're asked about, then lock in your answer.",
      href: "/posts/Country_Identification",
      meta: "Leaflet · GeoJSON · Game",
    },
    {
      title: "Geography Quiz",
      description:
        "Name the capital of each Canadian province and territory, with autocomplete suggestions and a ten-strike limit.",
      href: "/posts/Geography_Quiz",
      meta: "Svelte · Quiz",
    },
    {
      title: "Recipes",
      description:
        "A searchable recipe collection. Scale any recipe from half to four times and switch between metric and imperial.",
      href: "/recipes",
      meta: "Svelte · Cooking",
    },
  ];
</script>

<section class="space-y-6">
  <div class="grid gap-6 sm:grid-cols-2">
    {#each projects as project (project.title)}
      <ProjectCard {project} />
    {/each}
  </div>
</section>

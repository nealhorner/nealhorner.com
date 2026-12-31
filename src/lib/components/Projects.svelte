<script lang="ts">
  import ProjectCard, { type Project } from "./ProjectCard.svelte";

  const projects: Project[] = [
    {
      title: "Country Identification",
      description:
        "A ten-round map game: pan and zoom a world map to find the country you're asked about, then lock in your answer.",
      href: "/posts/country-identification",
    },
    {
      title: "Geography Quiz",
      description:
        "Name the capital of each Canadian province and territory, with autocomplete suggestions and a ten-strike limit.",
      href: "/posts/geography-quiz",
    },
    {
      title: "Recipes",
      description:
        "A searchable recipe collection. Scale any recipe from half to four times and switch between metric and imperial.",
      href: "/recipes",
    },
    {
      title: "Mapping the Seafloor",
      description:
        "How much of the ocean floor has been directly measured by sonar and lidar, year by year, on an interactive map with charts by ocean region.",
      href: "/posts/mapping-the-seafloor",
    },
  ];
</script>

<section class="space-y-6" aria-labelledby="projects-heading">
  <h2 id="projects-heading" class="sr-only">Projects</h2>
  <!-- In two columns, an odd last card spans the row so it leaves no gap. -->
  <div
    class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 sm:max-lg:[&>*:last-child:nth-child(odd)]:col-span-2"
  >
    {#each projects as project (project.title)}
      <ProjectCard {project} />
    {/each}
  </div>
</section>

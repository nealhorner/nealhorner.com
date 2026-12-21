<script lang="ts">
  import PostLayout from "#lib/components/PostLayout.svelte";
  import CountryQuiz from "#lib/components/CountryQuiz.svelte";
</script>

<PostLayout
  title="Country Identification"
  date="2015-08-17"
  description="A ten-round map game: find the country you're asked about."
>
  <CountryQuiz />
  <p>
    <strong>Instructions:</strong> Start the game with the menu in the upper left corner. Pan and zoom
    around the map to find the country you're asked about, then click it to select it. When you're confident
    in your choice, click Submit. The game lasts ten turns.
  </p>
  <p>
    Country data from
    <a
      class="underline decoration-stone-400 underline-offset-4"
      href="https://github.com/johan/world.geo.json">johan/world.geo.json</a
    >.
  </p>
</PostLayout>

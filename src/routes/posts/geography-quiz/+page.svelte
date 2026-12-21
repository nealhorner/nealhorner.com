<script lang="ts">
  import PostLayout from "#lib/components/PostLayout.svelte";
  import GeographyQuiz from "#lib/components/GeographyQuiz.svelte";
</script>

<PostLayout
  title="Geography Quiz"
  date="2015-08-23"
  description="Name the capital of each Canadian province and territory."
>
  <GeographyQuiz />
  <p>Pick from the suggestions or type your own answer. The game ends after ten wrong answers.</p>
</PostLayout>

<script lang="ts">
  import TextLink from "./ui/TextLink.svelte";
</script>

<section class="space-y-6 text-left">
  <div class="max-w-3xl space-y-2 text-lg text-stone-700 dark:text-stone-300">
    <p>
      I'm a geographer and software engineer based in the San Francisco Bay Area. This site is a
      home for projects I'm building, ideas I'm exploring, and things I find interesting.
    </p>
    <p>
      I earned my B.S. in
      <TextLink href="https://geography.uoregon.edu/">Geography</TextLink>
      from the
      <TextLink href="https://uoregon.edu/">University of Oregon</TextLink>, with minors in
      <TextLink href="https://www.cs.uoregon.edu/">Computer Information Technology</TextLink>
      and
      <TextLink href="http://envs.uoregon.edu/">Environmental Studies</TextLink>.
    </p>
    <p>
      Want to collaborate or just say hi?
      <TextLink
        href="mailto:thenealhorner@gmail.com"
        class="font-medium text-stone-900 dark:text-stone-100">Send me an email</TextLink
      >.
    </p>
  </div>
</section>

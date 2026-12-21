<!--
  Numbered instruction steps. Ingredient amounts, temperatures and sizes in the text follow the
  quantity and units, so cooks need not look back at the ingredient list.
-->
<script lang="ts">
  import AnimatedValue from "./AnimatedValue.svelte";
  import { formatStep, ingredientsOf } from "#lib/recipes/format.ts";
  import type { Recipe, UnitSystem } from "#lib/recipes/types.ts";

  let { recipe, scale, system }: { recipe: Recipe; scale: number; system: UnitSystem } = $props();

  const groups = $derived(recipe.instructions);
  const ingredients = $derived(ingredientsOf(recipe));

  // Steps are numbered continuously across groups.
  const offsets = $derived(
    groups.map((_, g) => groups.slice(0, g).reduce((n, group) => n + group.steps.length, 0))
  );
</script>

<div class="space-y-8">
  {#each groups as group, g (g)}
    <div class="space-y-4">
      {#if group.title}
        <h3
          class="text-sm font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400"
        >
          {group.title}
        </h3>
      {/if}
      <ol class="space-y-5" start={offsets[g] + 1}>
        {#each group.steps as step, s (s)}
          <li class="flex gap-4">
            <span
              aria-hidden="true"
              class="flex size-7 shrink-0 items-center justify-center rounded-full bg-stone-900 text-sm font-semibold text-white tabular-nums dark:bg-stone-100 dark:text-stone-900"
            >
              {offsets[g] + s + 1}
            </span>
            <p class="pt-0.5 leading-7 text-stone-700 dark:text-stone-300">
              {#each formatStep(step, scale, system, ingredients) as segment, i (i)}
                {#if "name" in segment}
                  <span class="text-stone-950 dark:text-white"
                    ><AnimatedValue
                      value={segment.value}
                      class="font-semibold whitespace-nowrap"
                    />{" "}<AnimatedValue value={segment.name} inline /></span
                  >
                {:else if "value" in segment}
                  <AnimatedValue
                    value={segment.value}
                    class="font-semibold whitespace-nowrap text-stone-950 dark:text-white"
                  />
                {:else}
                  {segment.text}
                {/if}
              {/each}
            </p>
          </li>
        {/each}
      </ol>
    </div>
  {/each}
</div>

<!--
  Numbered instruction steps. Ingredient amounts, temperatures and sizes in the text follow the
  quantity and units, so cooks need not look back at the ingredient list. Tapping a
  step highlights it, to keep your place; tapping it again clears it.
-->
<script lang="ts">
  import AnimatedValue from "./AnimatedValue.svelte";
  import { formatStep, ingredientsOf } from "#lib/recipes/format.ts";
  import type { Recipe, UnitSystem } from "#lib/recipes/types.ts";

  let { recipe, scale, system }: { recipe: Recipe; scale: number; system: UnitSystem } = $props();

  const badge =
    "flex size-7 shrink-0 items-center justify-center rounded-full bg-stone-900 text-sm font-semibold text-white tabular-nums dark:bg-stone-100 dark:text-stone-900";

  const groups = $derived(recipe.instructions);
  const ingredients = $derived(ingredientsOf(recipe));

  // Steps are numbered continuously across groups.
  const offsets = $derived(
    groups.map((_, g) => groups.slice(0, g).reduce((n, group) => n + group.steps.length, 0))
  );

  /** The highlighted step, counted from zero across groups. */
  let selected = $state<number | null>(null);

  function toggle(event: MouseEvent, step: number) {
    // Dragging to select text also ends in a click; leave the highlight alone then. Clicks from
    // the keyboard (detail 0) always count, even with text still selected.
    if (event.detail > 0 && getSelection()?.type === "Range") return;
    selected = selected === step ? null : step;
  }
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
          {@const n = offsets[g] + s}
          {@const current = n === selected}
          <!-- The button inside handles the keyboard; its clicks reach this same handler. -->
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
          <li
            onclick={(event) => toggle(event, n)}
            aria-current={current ? "step" : undefined}
            class={[
              // The ring is drawn outside the text, so steps do not shift when it appears.
              "flex cursor-pointer gap-4 rounded-lg transition",
              current &&
                "bg-amber-50 ring-8 ring-amber-50 outline-2 outline-offset-8 outline-amber-400 dark:bg-stone-900 dark:ring-stone-900 dark:outline-amber-600",
              selected !== null && n < selected && "opacity-60",
            ]}
          >
            <button
              type="button"
              aria-label={`Step ${n + 1}`}
              aria-pressed={current}
              class={[
                badge,
                "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-500",
              ]}>{n + 1}</button
            >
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

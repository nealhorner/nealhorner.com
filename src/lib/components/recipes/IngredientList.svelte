<!-- Ingredients, scaled and converted. Each line can be ticked off while shopping or cooking. -->
<script lang="ts">
  import AnimatedValue from "./AnimatedValue.svelte";
  import { formatIngredient } from "#lib/recipes/format.ts";
  import type { Recipe, UnitSystem } from "#lib/recipes/types.ts";

  let {
    groups,
    scale,
    system,
  }: { groups: Recipe["ingredients"]; scale: number; system: UnitSystem } = $props();
</script>

<div class="space-y-6">
  {#each groups as group, g (g)}
    <div class="space-y-2">
      {#if group.title}
        <h3
          class="text-sm font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400"
        >
          {group.title}
        </h3>
      {/if}
      <ul class="divide-y divide-stone-100 dark:divide-stone-800/70">
        {#each group.items as item, i (i)}
          {@const line = formatIngredient(item, scale, system)}
          <li>
            <label class="group flex cursor-pointer items-baseline gap-3 py-2">
              <input
                type="checkbox"
                class="peer relative top-0.5 size-4 shrink-0 accent-stone-700 dark:accent-stone-300"
              />
              <span
                class="leading-6 text-stone-800 transition-colors peer-checked:text-stone-400 peer-checked:line-through dark:text-stone-200 dark:peer-checked:text-stone-600"
              >
                {#if line.quantity}
                  <AnimatedValue
                    value={line.quantity}
                    class="font-semibold text-stone-950 tabular-nums dark:text-white"
                  />
                {/if}
                <AnimatedValue value={line.name} inline />{#if line.note}<span
                    class="text-stone-500 dark:text-stone-400">, {line.note}</span
                  >{/if}
                {#if line.optional}
                  <span
                    class="ml-1 rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-500 dark:bg-stone-800 dark:text-stone-400"
                    >optional</span
                  >
                {/if}
              </span>
            </label>
          </li>
        {/each}
      </ul>
    </div>
  {/each}
</div>

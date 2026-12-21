<!--
  A row of mutually exclusive choices built on native radio inputs, so arrow keys, focus and
  screen readers behave as they would for any radio group.
-->
<script lang="ts" generics="T extends string | number">
  type Option = { value: T; label: string; title?: string };

  let {
    label,
    name,
    options,
    value,
    onchange,
    showLabel = false,
  }: {
    /** Accessible name for the group; shown above it when `showLabel` is set. */
    label: string;
    /** Radio group name; must be unique on the page. */
    name: string;
    options: Option[];
    value: T;
    onchange: (value: T) => void;
    showLabel?: boolean;
  } = $props();

  const id = $props.id();
</script>

<div class="flex max-w-full min-w-0 flex-col gap-1.5">
  {#if showLabel}
    <span
      id={`${id}-label`}
      class="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400"
    >
      {label}
    </span>
  {/if}
  <div
    role="radiogroup"
    aria-label={showLabel ? undefined : label}
    aria-labelledby={showLabel ? `${id}-label` : undefined}
    class="inline-flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-stone-200 bg-stone-50 p-1 [scrollbar-width:none] dark:border-stone-800 dark:bg-stone-900"
  >
    {#each options as option (option.value)}
      <label
        title={option.title}
        class="shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium text-stone-600 transition-colors select-none hover:text-stone-900 has-checked:bg-stone-900 has-checked:text-white has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-stone-500 dark:text-stone-400 dark:hover:text-stone-100 dark:has-checked:bg-stone-100 dark:has-checked:text-stone-900"
      >
        <input
          type="radio"
          class="sr-only"
          {name}
          value={option.value}
          checked={value === option.value}
          onchange={() => onchange(option.value)}
        />
        {option.label}
      </label>
    {/each}
  </div>
</div>

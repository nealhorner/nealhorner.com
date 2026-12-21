<!-- A rounded search field with a magnifier icon. Bind `value` to read what is typed. -->
<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";

  let {
    value = $bindable(""),
    label,
    class: className,
    ...rest
  }: Omit<HTMLInputAttributes, "value" | "type"> & {
    value?: string;
    /** Accessible name; visually hidden. */
    label: string;
    class?: string;
  } = $props();
</script>

<label class={["relative block w-full", className]}>
  <span class="sr-only">{label}</span>
  <svg
    aria-hidden="true"
    viewBox="0 0 20 20"
    fill="currentColor"
    class="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone-400"
  >
    <path
      fill-rule="evenodd"
      d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z"
      clip-rule="evenodd"
    />
  </svg>
  <input
    type="search"
    autocomplete="off"
    {...rest}
    bind:value
    class="w-full rounded-full border border-stone-200 bg-white py-2 pr-4 pl-10 text-stone-900 shadow-sm placeholder:text-stone-400 focus:border-stone-400 focus:outline-none dark:border-stone-800 dark:bg-stone-950 dark:text-stone-100 dark:focus:border-stone-600"
  />
</label>

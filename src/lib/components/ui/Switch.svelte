<!-- An on/off switch with its label, for a setting that applies straight away. -->
<script lang="ts">
  let {
    label,
    checked,
    onchange,
    disabled = false,
  }: {
    label: string;
    checked: boolean;
    onchange: (checked: boolean) => void;
    disabled?: boolean;
  } = $props();
</script>

<label
  class={[
    "inline-flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300",
    disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
  ]}
>
  <input
    type="checkbox"
    role="switch"
    class="peer sr-only"
    {disabled}
    bind:checked={() => checked, onchange}
  />
  <span
    aria-hidden="true"
    class="relative h-6 w-10 shrink-0 rounded-full bg-stone-300 transition-colors peer-checked:bg-stone-900 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-stone-500 after:absolute after:top-1 after:left-1 after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4 dark:bg-stone-700 dark:peer-checked:bg-stone-100 dark:peer-checked:after:bg-stone-900"
  ></span>
  {label}
</label>

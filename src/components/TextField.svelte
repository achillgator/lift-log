<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  interface Props extends Omit<HTMLInputAttributes, 'value'> { label: string; value?: string | number; hideLabel?: boolean; oncommit?: (value: string) => void; }
  let { label, value = $bindable(''), hideLabel = false, oncommit, ...rest }: Props = $props();
</script>

<label class="field">
  <span class:visually-hidden={hideLabel}>{label}</span>
  <input bind:value onchange={(e) => oncommit?.((e.currentTarget as HTMLInputElement).value)} {...rest} />
</label>

<style>
  .field { display: flex; flex-direction: column; gap: var(--gap-1); }
  input::placeholder { color: var(--text-3); opacity: 1; }
  span { font-size: 0.8125rem; color: var(--text-2); }
  /* Filled one surface step up, like iOS, with no border. */
  input {
    min-height: 44px;
    box-sizing: border-box;
    width: 100%;
    padding: 0 var(--gap-3);
    border: 0;
    border-radius: var(--radius-tile);
    background: var(--surface-2);
    color: var(--text);
    font: inherit;
    font-size: max(16px, 1rem);
  }
</style>

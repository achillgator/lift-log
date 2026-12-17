<!-- A square icon button; the active one is a step lighter with a 2 px underline. -->
<script lang="ts">
  import type { Component } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  interface Props extends HTMLButtonAttributes {
    icon: Component<{ size?: number; strokeWidth?: number; 'aria-hidden'?: string }>;
    label: string;
    /** Set (true or false) for a toggle; leave out for a plain button. */
    active?: boolean;
  }
  let { icon: Icon, label, active, type = 'button', ...rest }: Props = $props();
</script>

<button {type} class="square" aria-label={label} aria-pressed={active} {...rest}><Icon size={24} strokeWidth={1.5} aria-hidden="true" /></button>

<style>
  .square {
    display: grid; place-items: center; flex: none; width: 56px; height: 56px; padding: 0; border: 0; border-radius: 0;
    background: var(--surface); color: var(--text-2); cursor: pointer; transition: transform calc(var(--motion) * 0.4) ease-out;
  }
  .square[aria-pressed='true'] { background: var(--surface-2); color: var(--text); box-shadow: inset 0 -2px 0 var(--text); }
  .square:active:not(:disabled) { transform: scale(0.97); background: var(--surface-2); }
  .square:disabled { opacity: 0.45; cursor: default; }
</style>

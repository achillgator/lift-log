<!-- A square key: flat and dark, with a faint lower edge; the active one is lit, with a bright 2 px lower edge. -->
<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';
  // Every Lucide icon shares this type.
  import type LucideIcon from 'lucide-svelte/icons/plus';

  interface Props extends HTMLButtonAttributes {
    icon: typeof LucideIcon;
    label: string;
    /** Set (true or false) for a toggle; leave out for a plain button. */
    active?: boolean;
  }
  let { icon: Icon, label, active, type = 'button', ...rest }: Props = $props();
</script>

<button {type} class="square" aria-label={label} aria-pressed={active} {...rest}><Icon size={24} strokeWidth={1.5} aria-hidden="true" /></button>

<style>
  .square {
    display: grid; place-items: center; flex: none; width: 56px; height: 56px; padding: 0; border: 0; border-radius: var(--radius);
    background: var(--surface); color: var(--text); cursor: pointer; transition: transform calc(var(--motion) * 0.4) ease-out;
    box-shadow: inset 0 -1px 0 color-mix(in srgb, var(--text) 22%, transparent);
  }
  .square[aria-pressed='true'] {
    background: linear-gradient(var(--surface-2), color-mix(in srgb, var(--key-light) var(--falloff), var(--surface-2)));
    box-shadow: inset 0 -2px 0 var(--text);
  }
  .square:active:not(:disabled) { transform: scale(0.97); background: var(--surface-2); }
  .square:disabled { opacity: 0.45; cursor: default; }
</style>

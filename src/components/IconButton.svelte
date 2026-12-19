<!-- A round 44 pt icon button on the card surface, for a header action (Home's "+"). Set `active` for a toggle. -->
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

<button {type} class="icon-btn" aria-label={label} aria-pressed={active} {...rest}><Icon size={24} strokeWidth={1.5} aria-hidden="true" /></button>

<style>
  .icon-btn {
    display: grid; place-items: center; flex: none; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%;
    background: var(--surface); color: var(--text); cursor: pointer;
    transition: transform calc(var(--motion) * 0.4) ease-out, background-color calc(var(--motion) * 0.4);
  }
  .icon-btn[aria-pressed='true'] { background: var(--text); color: var(--bg); }
  .icon-btn:active:not(:disabled) { transform: scale(0.97); background: var(--surface-2); }
  .icon-btn[aria-pressed='true']:active:not(:disabled) { background: var(--text-2); }
  .icon-btn:disabled { color: var(--text-2); cursor: default; }
</style>

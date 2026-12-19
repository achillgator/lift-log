<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  interface Props extends HTMLButtonAttributes {
    /** start: the one accent button, only for Start or Resume. primary: the main action anywhere else (off-white). */
    variant?: 'start' | 'primary' | 'secondary' | 'plain' | 'danger';
    size?: 'regular' | 'small';
    block?: boolean;
    children: Snippet;
  }
  let { variant = 'secondary', size = 'regular', block = false, type = 'button', children, ...rest }: Props = $props();
</script>

<button {type} class="btn {variant} {size}" class:block {...rest}>{@render children()}</button>

<style>
  .btn {
    min-height: 44px;
    min-width: 44px;
    padding: 0 var(--gap-3);
    border: 0;
    border-radius: var(--radius-tile);
    font: inherit;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--gap-2);
    cursor: pointer;
    transition: transform calc(var(--motion) * 0.4) ease-out, opacity calc(var(--motion) * 0.4);
  }
  .btn:active:not(:disabled) { transform: scale(0.97); }
  .btn:disabled { opacity: 0.45; cursor: default; }
  /* Filled buttons go grey when disabled, so neither the accent nor white shows in a second shade. */
  .start:disabled, .primary:disabled { opacity: 1; background: var(--surface-2); color: var(--text-2); }
  /* Start / Resume: 52 pt, filled with the accent, a black label. */
  .start { min-height: 52px; background: var(--accent); color: var(--on-accent); font-size: 1.0625rem; }
  .primary { background: var(--text); color: var(--bg); }
  .secondary { background: var(--surface-2); color: var(--text); }
  .plain { background: transparent; color: var(--text); }
  .danger { background: transparent; color: var(--danger); }
  .small { padding: 0 var(--gap-3); font-size: 0.9375rem; }
  .regular.start { padding: 0 var(--gap-4); }
  .block { display: flex; width: 100%; }
</style>

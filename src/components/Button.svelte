<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  interface Props extends HTMLButtonAttributes {
    /** start: the lit key, only for Start or Resume. primary: the main action anywhere else. */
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
    padding: 0 var(--space);
    border: 0;
    border-radius: var(--radius);
    font: inherit;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--gap-2);
    cursor: pointer;
    transition: transform calc(var(--motion) * 0.4) ease-out, opacity calc(var(--motion) * 0.4);
  }
  .btn:active:not(:disabled) { transform: scale(0.97); }
  .btn:disabled { opacity: 0.45; cursor: default; }
  .start {
    min-height: 56px; color: var(--text); font-size: 1.0625rem;
    background: linear-gradient(var(--surface-2), color-mix(in srgb, var(--key-light) var(--falloff), var(--surface-2)));
    box-shadow: inset 0 -2px 0 var(--text), inset 0 1px 0 color-mix(in srgb, var(--text) 12%, transparent);
  }
  .primary { background: var(--text); color: var(--bg); }
  .secondary { background: var(--surface-2); color: var(--text); }
  .plain { background: transparent; color: var(--text); }
  .danger { background: transparent; color: var(--danger); }
  .small { padding: 0 12px; font-size: 0.9375rem; }
  .block { display: flex; width: 100%; }
</style>

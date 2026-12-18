<script lang="ts">
  import type { Snippet } from 'svelte';
  import Button from './Button.svelte';

  interface Props { message: string; actionLabel?: string; onaction?: () => void; children?: Snippet; }
  let { message, actionLabel, onaction, children }: Props = $props();
</script>

<div class="empty">
  <p>{message}</p>
  {#if actionLabel && onaction}<Button onclick={onaction}>{actionLabel}</Button>{/if}
  {#if children}{@render children()}{/if}
</div>

<style>
  .empty { display: flex; flex-direction: column; align-items: flex-start; gap: var(--gap-3); padding: var(--gap-4) var(--space); text-align: left; }
  p { margin: 0; color: var(--text-2); }
</style>

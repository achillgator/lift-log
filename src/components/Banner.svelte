<script lang="ts">
  // The tone shows as an icon (and red text for a failure), never as a colored stripe.
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
  import X from 'lucide-svelte/icons/x';
  import Button from './Button.svelte';

  interface Props {
    title: string;
    message?: string;
    tone?: 'info' | 'warning' | 'danger';
    actionLabel?: string;
    onaction?: () => void;
    ondismiss?: () => void;
  }
  let { title, message, tone = 'info', actionLabel, onaction, ondismiss }: Props = $props();
</script>

<div class="banner {tone}" role={tone === 'danger' ? 'alert' : 'status'}>
  {#if tone !== 'info'}<span class="tone"><TriangleAlert size={20} strokeWidth={1.5} aria-hidden="true" /></span>{/if}
  <div class="text">
    <strong>{title}</strong>
    {#if message}<span>{message}</span>{/if}
  </div>
  {#if actionLabel && onaction}<Button size="small" onclick={onaction}>{actionLabel}</Button>{/if}
  {#if ondismiss}
    <button type="button" class="dismiss" aria-label="Dismiss" onclick={ondismiss}><X size={20} strokeWidth={1.5} aria-hidden="true" /></button>
  {/if}
</div>

<style>
  .banner {
    display: flex;
    align-items: center;
    gap: var(--gap-2);
    min-height: 56px;
    padding: var(--gap-2) var(--gap-2) var(--gap-2) var(--space);
    margin-bottom: var(--gap-3);
    background: var(--surface);
    border-radius: var(--panel-radius);
  }
  .tone { flex: none; display: grid; margin-right: var(--gap-1); color: var(--text-2); }
  .danger .tone, .danger strong { color: var(--danger); }
  .text { flex: 1; display: flex; flex-direction: column; gap: 2px; font-size: 0.9375rem; }
  strong { font-weight: 600; }
  .text span { color: var(--text-2); }
  .dismiss { flex: none; width: 44px; height: 44px; display: grid; place-items: center; border: 0; background: none; color: var(--text-2); cursor: pointer; transition: transform calc(var(--motion) * 0.4) ease-out; }
  .dismiss:active { transform: scale(0.92); }
</style>

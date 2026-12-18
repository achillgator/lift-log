<script lang="ts">
  interface Props { message: string; tone?: 'default' | 'error'; onundo?: () => void; ondismiss?: () => void; }
  let { message, tone = 'default', onundo, ondismiss }: Props = $props();
</script>

<div class="toast {tone}" role={tone === 'error' ? 'alert' : 'status'}>
  <span class="msg">{message}</span>
  {#if onundo}<button type="button" class="act" onclick={onundo}>Undo</button>{/if}
  {#if ondismiss}<button type="button" class="act close" aria-label="Dismiss" onclick={ondismiss}>OK</button>{/if}
</div>

<style>
  .toast {
    display: flex;
    align-items: center;
    gap: var(--gap-1);
    padding: var(--gap-1) var(--gap-1) var(--gap-1) var(--space);
    border: 1px solid var(--tick);
    border-radius: var(--radius);
    background: var(--surface-2);
    color: var(--text);
    font-size: 0.9375rem;
  }
  .error { border-color: var(--danger); }
  .error .msg { color: var(--danger); }
  .msg { flex: 1; padding: var(--gap-2) 0; }
  .act { min-height: 44px; min-width: 44px; padding: 0 12px; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
  .close { font-weight: 400; color: var(--text-2); }
</style>

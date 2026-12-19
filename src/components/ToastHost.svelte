<script lang="ts">
  import Toast from './Toast.svelte';
  import { rise } from './motion';
  import { toasts } from './toasts.svelte';
</script>

<div class="host" aria-live="polite">
  {#each toasts.items as item (item.id)}
    <div in:rise out:rise={{ close: true }}>
      <Toast
        message={item.message}
        tone={item.tone}
        onundo={item.undo ? () => toasts.undo(item.id) : undefined}
        ondismiss={() => toasts.dismiss(item.id)}
      />
    </div>
  {/each}
</div>

<style>
  .host {
    position: fixed;
    left: var(--space);
    right: var(--space);
    bottom: calc(var(--tab-height) + var(--gap-2) + var(--pinned-bar, 0px) + env(safe-area-inset-bottom));
    z-index: 60;
    display: flex;
    flex-direction: column;
    gap: var(--gap-2);
    pointer-events: none;
  }
  .host > :global(*) { pointer-events: auto; }
</style>

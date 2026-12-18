<!-- The tabs as a tray of square keys: each a flat dark tile, the active one lit with a bright lower edge. -->
<script lang="ts">
  import type { Component } from 'svelte';
  interface Tab { id: string; label: string; icon?: Component<{ size?: number; strokeWidth?: number; 'aria-hidden'?: string }> }
  interface Props { tabs: Tab[]; active: string; onselect: (id: string) => void; }
  let { tabs, active, onselect }: Props = $props();
</script>

<nav class="tabbar" aria-label="Main">
  {#each tabs as tab (tab.id)}
    <button type="button" aria-current={tab.id === active ? 'page' : undefined} onclick={() => onselect(tab.id)}>
      {#if tab.icon}<tab.icon size={24} strokeWidth={1.5} aria-hidden="true" />{/if}
      <span>{tab.label}</span>
    </button>
  {/each}
</nav>

<style>
  .tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 30;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 4px;
    padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
    background: var(--bg);
    border-top: 1px solid var(--separator);
  }
  button {
    min-width: 0;
    height: calc(var(--tab-height) - 12px);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--gap-1);
    padding: 0;
    border: 0;
    border-radius: var(--radius);
    background: var(--surface);
    box-shadow: inset 0 -1px 0 color-mix(in srgb, var(--text) 16%, transparent);
    color: var(--text-2);
    font: inherit;
    font-size: 0.6875rem;
    line-height: 1;
    cursor: pointer;
    transition: transform calc(var(--motion) * 0.4) ease-out;
  }
  button:active { transform: scale(0.97); }
  button[aria-current='page'] {
    color: var(--text);
    font-weight: 500;
    background: linear-gradient(var(--surface-2), color-mix(in srgb, var(--key-light) var(--falloff), var(--surface-2)));
    box-shadow: inset 0 -2px 0 var(--text);
  }
  button:focus-visible { outline-offset: -4px; }
</style>

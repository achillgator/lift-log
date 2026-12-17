<script lang="ts">
  import type { Component } from 'svelte';
  interface Tab { id: string; label: string; icon?: Component<{ size?: number; strokeWidth?: number; 'aria-hidden'?: string }> }
  interface Props { tabs: Tab[]; active: string; onselect: (id: string) => void; }
  let { tabs, active, onselect }: Props = $props();
  const index = $derived(tabs.findIndex((t) => t.id === active));
</script>

<nav class="tabbar" aria-label="Main">
  {#each tabs as tab (tab.id)}
    <button type="button" aria-current={tab.id === active ? 'page' : undefined} onclick={() => onselect(tab.id)}>
      {#if tab.icon}<tab.icon size={24} strokeWidth={1.5} aria-hidden="true" />{/if}
      <span>{tab.label}</span>
    </button>
  {/each}
  {#if index >= 0}
    <span class="underline" aria-hidden="true" style:width="{100 / tabs.length}%" style:transform="translateX({index * 100}%)"></span>
  {/if}
</nav>

<style>
  .tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 30;
    display: flex;
    padding-bottom: env(safe-area-inset-bottom);
    background: var(--surface);
    border-top: 1px solid var(--separator);
  }
  button {
    flex: 1 1 0;
    min-width: 0;
    height: var(--tab-height);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--gap-1);
    padding: 0;
    border: 0;
    border-left: 1px solid var(--separator);
    background: none;
    color: var(--text-2);
    font: inherit;
    font-size: 0.6875rem;
    font-weight: 400;
    line-height: 1;
    cursor: pointer;
  }
  button:first-child { border-left: 0; }
  button:active { background: var(--surface-2); }
  button[aria-current='page'] { color: var(--text); font-weight: 500; background: linear-gradient(var(--surface), color-mix(in srgb, var(--falloff-end) var(--falloff), var(--surface-2))); }
  button:focus-visible { outline-offset: -4px; }
  .underline {
    position: absolute;
    top: calc(var(--tab-height) - 2px);
    left: 0;
    height: 2px;
    background: var(--text);
    transition: transform calc(var(--motion) * 0.9) cubic-bezier(0.22, 1, 0.36, 1);
    pointer-events: none;
  }
</style>

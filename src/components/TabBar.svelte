<!-- The standard iOS tab bar: full width, translucent material with a hairline on top, each tab an icon over its label.
     The active tab is in --text, the others in --text-2; no tiles, keys, strips or accent. Opaque under Reduce
     Transparency and where backdrop-filter isn't supported. -->
<script lang="ts">
  import type { Component } from 'svelte';
  interface Tab { id: string; label: string; icon?: Component<{ size?: number; strokeWidth?: number; 'aria-hidden'?: string }> }
  interface Props { tabs: Tab[]; active: string; onselect: (id: string) => void; }
  let { tabs, active, onselect }: Props = $props();
</script>

<nav class="tabbar" aria-label="Main">
  <div class="items">
    {#each tabs as tab (tab.id)}
      <button type="button" aria-current={tab.id === active ? 'page' : undefined} onclick={() => onselect(tab.id)}>
        {#if tab.icon}<tab.icon size={24} strokeWidth={1.5} aria-hidden="true" />{/if}
        <span>{tab.label}</span>
      </button>
    {/each}
  </div>
</nav>

<style>
  .tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 30;
    padding-bottom: env(safe-area-inset-bottom);
    border-top: 0.5px solid var(--separator);
    background: var(--tabbar-bg);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
    backdrop-filter: blur(20px) saturate(180%);
  }
  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .tabbar { background: var(--tabbar-solid); }
  }
  @media (prefers-reduced-transparency: reduce) {
    .tabbar { background: var(--tabbar-solid); -webkit-backdrop-filter: none; backdrop-filter: none; }
  }
  .items { display: grid; grid-template-columns: repeat(4, 1fr); height: var(--tab-height); max-width: 640px; margin: 0 auto; }
  button {
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--gap-1);
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-2);
    font: inherit;
    font-size: 0.6875rem;
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0.01em;
    cursor: pointer;
  }
  button[aria-current='page'] { color: var(--text); }
  button:focus-visible { outline-offset: -4px; }
</style>

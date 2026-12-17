<!-- What sits under one planned lift: the change since last time, the last result, and a stall flag. -->
<script lang="ts">
  import type { HomeExtras, PlanLine } from '../../db/types';
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
  import { lineExtras } from './home';

  interface Props { line: PlanLine; extras: HomeExtras; }
  let { line, extras }: Props = $props();
  const x = $derived(lineExtras(line, extras));
</script>

{#if x.change || x.last}
  <span class="extra num">
    {#if x.change}<span class="up">{x.change}</span>{/if}
    {#if x.last}<span>{x.last}</span>{/if}
  </span>
{/if}
{#if x.stall}<span class="extra stall"><TriangleAlert size={16} strokeWidth={1.5} aria-hidden="true" />{x.stall}</span>{/if}

<style>
  .extra { display: flex; flex-wrap: wrap; gap: 2px 10px; margin-top: var(--gap-1); font-size: 0.8125rem; color: var(--text-2); }
  .up { color: var(--text); font-weight: 500; }
  .stall { flex-wrap: nowrap; align-items: center; gap: 6px; color: var(--text); }
</style>

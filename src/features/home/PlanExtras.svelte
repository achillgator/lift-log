<!-- What sits under one planned lift: the change since last time, the last result, and a stall flag. -->
<script lang="ts">
  import type { HomeExtras, PlanLine } from '../../db/types';
  import TriangleAlert from 'lucide-svelte/icons/triangle-alert';
  import { lineExtras } from './home';

  interface Props { line: PlanLine; extras: HomeExtras; }
  let { line, extras }: Props = $props();
  const x = $derived(lineExtras(line, extras));
  // Labels are bare: "last 175 × 5,5,5", never "last: ".
  const bare = (text: string) => text.replace(/^last: /, 'last ');
</script>

{#if x.change || x.last}
  <span class="extra num">
    {#if x.change}<span class="up">{x.change}</span>{/if}
    {#if x.last}<span>{bare(x.last)}</span>{/if}
  </span>
{/if}
{#if x.stall}<span class="extra stall"><TriangleAlert size={16} strokeWidth={1.5} aria-hidden="true" />{x.stall}</span>{/if}

<style>
  .extra { display: flex; flex-wrap: wrap; gap: 0 var(--gap-2); margin-top: var(--gap-1); font-size: 0.8125rem; color: var(--text-2); }
  .up { color: var(--good); font-weight: 600; }
  .stall { flex-wrap: nowrap; align-items: center; gap: var(--gap-1); color: var(--text); }
  .stall :global(svg) { flex: none; color: var(--text-2); }
</style>

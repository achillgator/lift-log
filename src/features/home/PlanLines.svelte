<!--
  A routine's plan as read-only lines: name + today's sets, with the optional extras under each lift
  (change vs last time, last result in this routine, stall flag). Tapping a lift opens its chart in Progress.
  `limit` shows that many lines and a "+N more" button that expands the rest.
-->
<script lang="ts">
  import type { HomeExtras, PlanLine } from '../../db/types';
  import { go } from '../../lib/router';
  import PlanExtras from './PlanExtras.svelte';
  import { openLine, planText, splitPlan } from './home';

  interface Props { lines: PlanLine[]; name: (exerciseId: string) => string; extras: HomeExtras; limit?: number; }
  let { lines, name, extras, limit }: Props = $props();

  let expanded = $state(false);
  const split = $derived(splitPlan(lines, expanded || limit === undefined, limit));
  // The numbers lead: units and the @ are small and muted, like a set row.
  const parts = (text: string) => text.split(/(@|\b(?:lb|mi|m|s|reps?)\b)/).filter(Boolean);
  const isUnit = (part: string) => /^(@|lb|mi|m|s|reps?)$/.test(part);
</script>

<ul class="plan">
  {#each split.shown as line, i (`${line.exerciseId}-${i}`)}
    {@const text = planText(line)}
    <li>
      {#if line.kind === 'checklist'}
        <div class="line"><span class="name">{name(line.exerciseId)}</span></div>
      {:else}
        <button type="button" class="line" onclick={() => go(openLine(line))} aria-label="{name(line.exerciseId)}{text ? `, ${text}` : ''}. Open chart.">
          <span class="name">{name(line.exerciseId)}</span>
          {#if text}<span class="sets num">{#each parts(text) as part, p (p)}{#if isUnit(part)}<span class="u">{part}</span>{:else}{part}{/if}{/each}</span>{/if}
          <span class="extras"><PlanExtras {line} {extras} /></span>
        </button>
      {/if}
    </li>
  {/each}
</ul>
{#if split.more}
  <button type="button" class="more" onclick={() => (expanded = true)}>+{split.more} more</button>
{/if}

<style>
  .plan { list-style: none; margin: 0; padding: 0; }
  .plan li + li { border-top: 0.5px solid var(--separator); }
  .line {
    display: grid; grid-template-columns: 1fr auto; column-gap: var(--gap-3); align-items: baseline; align-content: center; width: 100%; min-height: 52px;
    padding: var(--gap-2) 0; border: 0; background: none; color: var(--text); font: inherit; text-align: left; cursor: pointer;
  }
  div.line { cursor: default; }
  button.line:active { opacity: 0.6; }
  .sets { text-align: right; white-space: pre; }
  .u { font-size: 0.8125rem; color: var(--text-2); }
  .extras { grid-column: 1 / -1; }
  .more {
    min-height: 44px; width: 100%; padding: 0; border: 0; border-top: 0.5px solid var(--separator); background: none;
    color: var(--text-2); font: inherit; font-size: 0.9375rem; text-align: left; cursor: pointer;
  }
</style>

<!--
  The first lift of today's plan as the screen's main reading: the weight large with its unit, sets and reps beside it,
  the same extras as the other lines, and the sets as a ruler. Tapping it opens the lift's chart in Progress.
-->
<script lang="ts">
  import type { HomeExtras, PlanLine } from '../../db/types';
  import SetRuler from '../../components/SetRuler.svelte';
  import PlanExtras from './PlanExtras.svelte';
  import { openLine, planText, type LeadReading } from './home';
  import { go } from '../../lib/router';

  interface Props { line: PlanLine; lead: LeadReading; name: string; extras: HomeExtras; }
  let { line, lead, name, extras }: Props = $props();
</script>

<button type="button" class="panel lit" onclick={() => go(openLine(line))} aria-label="{name}, {planText(line)}. Open chart.">
  <span class="name">{name}</span>
  <span class="reading">
    <span class="value"><span class="hero-number">{lead.value}</span><span class="num-unit">{lead.unit}</span></span>
    {#each lead.columns as c (c.label)}
      <span class="col"><span class="label">{c.label}</span><span class="num">{c.value}</span></span>
    {/each}
  </span>
  {#if lead.detail}<span class="detail num">{lead.detail}</span>{/if}
  <PlanExtras {line} {extras} />
  {#if lead.reps.length > 1}<span class="sets"><SetRuler reps={lead.reps} /></span>{/if}
</button>

<style>
  button {
    display: flex; flex-direction: column; width: 100%; border: 0; border-radius: 0;
    color: var(--text); font: inherit; text-align: left; cursor: pointer;
  }
  button:active { opacity: 0.8; }
  button:focus-visible { outline-offset: -4px; }
  .name { font-size: 1.0625rem; }
  .reading { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--gap-2) var(--gap-4); margin: var(--gap-4) 0 var(--gap-2); }
  .value { flex: 1; white-space: nowrap; }
  .hero-number { margin-left: -0.04em; }
  .num-unit { color: var(--text); }
  .col { display: flex; flex-direction: column; gap: var(--gap-1); padding-bottom: 4px; white-space: nowrap; line-height: 1; }
  .label { font-size: 0.75rem; font-weight: 300; color: var(--text-2); }
  .detail { font-size: 0.9375rem; }
  .sets { display: block; margin-top: var(--gap-4); }
</style>

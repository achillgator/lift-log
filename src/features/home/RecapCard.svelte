<!--
  Recap of one finished workout as a panel: date, duration and effort as readings; PRs hit; top set per lift; pain flag
  and note. Tapping it opens the workout in History. `lit` makes it the screen's main reading.
-->
<script lang="ts">
  import { api } from '../../db';
  import type { ExerciseKind, SessionRecap } from '../../db/types';
  import { go } from '../../lib/router';
  import ChevronRight from 'lucide-svelte/icons/chevron-right';
  import { formatDate } from '../../components/format';
  import { refetch } from '../../components/query.svelte';
  import { prSummary, recapDetail, topSets } from './home';

  interface Props {
    sessionId: string; heading: string; routineName: string; lit?: boolean;
    /** Changes whenever finished workouts change (Home passes its live list), so the recap re-reads. */
    stamp?: unknown;
    name: (exerciseId: string) => string; kindOf: (exerciseId: string) => ExerciseKind | undefined;
  }
  let { sessionId, heading, routineName, lit = false, stamp, name, kindOf }: Props = $props();

  const recap = refetch<SessionRecap | undefined>(() => [sessionId, stamp], () => api.sessionRecap(sessionId), undefined);
  const tops = $derived(recap.value ? topSets(recap.value.sets, kindOf) : []);
  const prs = $derived(recap.value ? prSummary(recap.value.prs) : []);
</script>

{#if recap.value}
  {@const s = recap.value.session}
  {@const detail = recapDetail(s)}
  <button type="button" class="panel" class:lit onclick={() => go(`log/${s.id}/history`)} aria-label="{heading}: {routineName}, {formatDate(s.date)}{detail ? `, ${detail}` : ''}. Open in History.">
    <span class="head"><span class="heading">{heading}</span><span class="footnote">{formatDate(s.date)}</span><ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" /></span>
    {#if s.durationMin || s.effort}
      <span class="readings">
        {#if s.durationMin}<span class="value"><span class={lit ? 'hero-number' : 'big-number'}>{s.durationMin}</span><span class="num-unit">min</span></span>{/if}
        {#if s.effort}<span class="col"><span class="label">Effort</span><span class="num">{s.effort}</span></span>{/if}
      </span>
    {/if}
    {#if prs.length}
      <span class="prs num">PR · {prs.map((p) => `${name(p.exerciseId)} ${p.text}`).join(' · ')}</span>
    {/if}
    {#if tops.length}
      <span class="tops">
        {#each tops as t (t.exerciseId)}<span class="top"><span>{name(t.exerciseId)}</span><span class="num">{t.text}</span></span>{/each}
      </span>
    {/if}
    {#if s.painFlag}<span class="note">Pain flagged</span>{/if}
    {#if s.note}<span class="note">{s.note}</span>{/if}
  </button>
{/if}

<style>
  .panel {
    display: flex; flex-direction: column; gap: var(--gap-2); width: 100%; border: 0; color: var(--text); font: inherit; text-align: left; cursor: pointer;
    transition: transform calc(var(--motion) * 0.4) ease-out;
  }
  .panel:active { transform: scale(0.98); }
  .panel:focus-visible { outline-offset: -4px; }
  .head { display: flex; align-items: center; gap: var(--gap-2); }
  .head .footnote { margin-left: auto; }
  .head :global(svg) { flex: none; margin-right: calc(-1 * var(--gap-1)); color: var(--text-2); }
  .heading { font-size: 1.0625rem; font-weight: 600; }
  .readings { display: flex; align-items: flex-end; gap: var(--gap-4); margin: var(--gap-2) 0 var(--gap-1); }
  .value { flex: 1; white-space: nowrap; }
  .num-unit { color: var(--text); }
  .col { display: flex; flex-direction: column; align-items: flex-end; gap: var(--gap-1); padding-bottom: var(--gap-1); line-height: 1; }
  .label { font-size: 0.8125rem; color: var(--text-2); }
  .prs { margin-bottom: var(--gap-1); color: var(--pr); font-size: 0.8125rem; font-weight: 600; }
  .tops { display: flex; flex-direction: column; gap: var(--gap-1); font-size: 0.8125rem; }
  .top { display: flex; justify-content: space-between; gap: var(--gap-3); }
  .top > :first-child { color: var(--text-2); }
  .note { font-size: 0.8125rem; color: var(--text-2); }
</style>

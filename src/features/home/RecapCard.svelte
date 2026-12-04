<!--
  Recap of one finished workout: date, routine, duration; PRs hit; top set per lift; effort, pain flag and note.
  Tapping it opens the workout in History.
-->
<script lang="ts">
  import { api } from '../../db';
  import type { ExerciseKind, SessionRecap } from '../../db/types';
  import { go } from '../../lib/router';
  import { formatDate } from '../../components/format';
  import { refetch } from '../../components/query.svelte';
  import { prSummary, recapDetail, topSets } from './home';

  interface Props {
    sessionId: string; heading: string; routineName: string;
    /** Changes whenever finished workouts change (Home passes its live list), so the recap re-reads. */
    stamp?: unknown;
    name: (exerciseId: string) => string; kindOf: (exerciseId: string) => ExerciseKind | undefined;
  }
  let { sessionId, heading, routineName, stamp, name, kindOf }: Props = $props();

  const recap = refetch<SessionRecap | undefined>(() => [sessionId, stamp], () => api.sessionRecap(sessionId), undefined);
  const tops = $derived(recap.value ? topSets(recap.value.sets, kindOf) : []);
  const prs = $derived(recap.value ? prSummary(recap.value.prs) : []);
  const detail = $derived(recap.value ? recapDetail(recap.value.session) : '');
</script>

{#if recap.value}
  {@const s = recap.value.session}
  <section class="recap" aria-label={heading}>
    <h2 class="label">{heading}</h2>
    <button type="button" class="card" onclick={() => go(`log/${s.id}/history`)} aria-label="{heading}: {routineName}, {formatDate(s.date)}. Open in History.">
      <span class="head"><span class="headline">{routineName}</span><span class="footnote">{formatDate(s.date)}</span></span>
      {#if detail}<span class="footnote">{detail}</span>{/if}
      {#if prs.length}
        <span class="prs">PR · {prs.map((p) => `${name(p.exerciseId)} ${p.text}`).join(' · ')}</span>
      {/if}
      {#if tops.length}
        <span class="tops">
          {#each tops as t (t.exerciseId)}<span class="top"><span>{name(t.exerciseId)}</span><span class="num">{t.text}</span></span>{/each}
        </span>
      {/if}
      {#if s.note}<span class="note">{s.note}</span>{/if}
    </button>
  </section>
{/if}

<style>
  .recap { margin-bottom: 24px; }
  .label { margin: 0 0 6px; padding: 0 var(--space); font-size: 0.8125rem; font-weight: 400; text-transform: uppercase; letter-spacing: 0.02em; color: var(--text-2); }
  .card {
    display: flex; flex-direction: column; gap: 6px; width: 100%; padding: 12px var(--space); border: 0; border-radius: var(--radius);
    background: var(--surface); color: var(--text); font: inherit; text-align: left; cursor: pointer;
  }
  .card:active { transform: scale(0.98); }
  .head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .prs { color: var(--pr); font-size: 0.875rem; font-weight: 600; }
  .tops { display: flex; flex-direction: column; gap: 2px; }
  .top { display: flex; justify-content: space-between; gap: 12px; font-size: 0.9375rem; }
  .top .num { color: var(--text-2); }
  .note { font-size: 0.875rem; color: var(--text-2); font-style: italic; }
</style>

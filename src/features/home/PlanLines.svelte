<!--
  A routine's plan as read-only lines: name + today's sets, with the optional extras under each lift
  (change vs last time, last result in this routine, stall flag). Tapping a lift opens its chart in Progress.
  `limit` shows the first lines and a "+N more" button that expands the rest.
-->
<script lang="ts">
  import type { HomeExtras, PlanLine } from '../../db/types';
  import { go } from '../../lib/router';
  import { lineExtras, planText, splitPlan } from './home';

  interface Props { lines: PlanLine[]; name: (exerciseId: string) => string; extras: HomeExtras; limit?: boolean; }
  let { lines, name, extras, limit = false }: Props = $props();

  let expanded = $state(false);
  const split = $derived(splitPlan(lines, expanded || !limit));

  function open(line: PlanLine) {
    if (line.kind === 'run') go('progress/runs');
    else go(`progress/lift/${encodeURIComponent(line.exerciseId)}`);
  }
</script>

<ul class="plan">
  {#each split.shown as line, i (`${line.exerciseId}-${i}`)}
    {@const x = lineExtras(line, extras)}
    {@const text = planText(line)}
    <li>
      {#if line.kind === 'checklist'}
        <div class="line"><span class="name">{name(line.exerciseId)}</span></div>
      {:else}
        <button type="button" class="line" onclick={() => open(line)} aria-label="{name(line.exerciseId)}{text ? `, ${text}` : ''}. Open chart.">
          <span class="name">{name(line.exerciseId)}</span>
          {#if text}<span class="sets num">{text}</span>{/if}
          {#if x.change || x.last}
            <span class="extra num">
              {#if x.change}<span class="up">{x.change}</span>{/if}
              {#if x.last}<span>{x.last}</span>{/if}
            </span>
          {/if}
          {#if x.stall}<span class="extra stall">{x.stall}</span>{/if}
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
  .plan li + li { border-top: 1px solid var(--separator); }
  .line {
    display: grid; grid-template-columns: 1fr auto; column-gap: 12px; align-items: baseline; width: 100%; min-height: 44px;
    padding: 10px 0; border: 0; background: none; color: var(--text); font: inherit; text-align: left; cursor: pointer;
  }
  button.line:active { opacity: 0.7; }
  .name { font-weight: 600; }
  .sets { text-align: right; }
  .extra { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 4px 10px; margin-top: 2px; font-size: 0.8125rem; color: var(--text-2); }
  .up { color: var(--accent); font-weight: 600; }
  .stall { color: var(--danger); }
  .more { min-height: 44px; padding: 0; border: 0; background: none; color: var(--accent); font: inherit; cursor: pointer; }
</style>

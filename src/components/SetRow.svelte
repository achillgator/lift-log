<script lang="ts">
  import Check from 'lucide-svelte/icons/check';
  import ChevronDown from 'lucide-svelte/icons/chevron-down';
  import type { ExerciseKind, LoggedSet } from '../db/types';
  import Button from './Button.svelte';
  import RepTicks from './RepTicks.svelte';
  import Stepper from './Stepper.svelte';
  import { formatClock, formatLb, metersToMiles, milesToMeters, parseClock } from './format';
  import { doneAsPlanned, setState, setSummary, toggleSet, typoGuard } from './setrow';

  interface Props {
    set: LoggedSet;
    kind?: ExerciseKind;
    /** Weight stepper step in lb (the exercise's rounding). */
    weightStep?: number;
    /** Start with the editor open (kitchen sink, tests). */
    expanded?: boolean;
    onchange?: (next: LoggedSet) => void;
    onskip?: () => void;
    onremove?: () => void;
  }
  let { set, kind = 'barbell', weightStep = 5, expanded = false, onchange, onskip, onremove }: Props = $props();

  // svelte-ignore state_referenced_locally
  let open = $state(expanded);
  let keptWeight = $state<number | undefined>();

  const state = $derived(setState(set, kind));
  const summary = $derived(setSummary(set, kind));
  const weighted = $derived(kind === 'barbell' || kind === 'dumbbell');
  const counted = $derived(weighted || kind === 'bodyweight');
  // The same one-line summary, split so the numbers are big and their units small.
  const parts = $derived(summary.split(/(\b(?:lb|reps|strict|mi|s)\b)/).filter(Boolean));
  const isUnit = (part: string) => /^(lb|reps|strict|mi|s)$/.test(part);
  const suggestion = $derived(weighted && !set.skipped && set.weightLb !== keptWeight ? typoGuard(set.weightLb, set.targetWeightLb, weightStep) : undefined);
  const stateLabel = { planned: 'Planned', done: 'Done', edited: 'Done, edited', skipped: 'Skipped' } as const;

  // Changing a value means the set happened with that value, so it becomes done.
  function patch(p: Partial<LoggedSet>) {
    onchange?.({ ...doneAsPlanned(set, kind), ...p });
  }
</script>

<div class="setrow {state}">
  <div class="main">
    <button
      type="button"
      class="toggle"
      aria-pressed={set.done}
      aria-label="Set {set.setNo}: {summary}. {stateLabel[state]}. Tap to {set.done ? 'mark not done' : 'mark done as planned'}."
      onclick={() => onchange?.(toggleSet(set, kind))}
    >
      <span class="check" aria-hidden="true">
        {#if set.done}<Check size={20} strokeWidth={2} />{:else}{set.setNo}{/if}
      </span>
      <span class="reading">
        <span class="summary num">{#each parts as part, i (i)}{#if isUnit(part)}<span class="u">{part}</span>{:else}{part}{/if}{/each}</span>
        {#if counted}<RepTicks target={set.targetReps} reps={set.reps} strict={set.strictReps} done={set.done} skipped={set.skipped} />{/if}
      </span>
      {#if state === 'edited'}<span class="tag">Edited</span>{/if}
      {#if state === 'skipped'}<span class="tag">Skipped</span>{/if}
    </button>
    <button type="button" class="more" aria-expanded={open} aria-label="Edit set {set.setNo}" onclick={() => (open = !open)}>
      <span class="chev" class:open><ChevronDown size={20} strokeWidth={1.5} aria-hidden="true" /></span>
    </button>
  </div>

  {#if suggestion !== undefined}
    <div class="guard" role="status">
      <span>Did you mean {formatLb(suggestion)} lb?</span>
      <Button size="small" variant="plain" onclick={() => patch({ weightLb: suggestion })}>Use {formatLb(suggestion)}</Button>
      <Button size="small" variant="plain" onclick={() => (keptWeight = set.weightLb)}>Keep</Button>
    </div>
  {/if}

  {#if open}
    <div class="editor">
      {#if kind === 'barbell' || kind === 'dumbbell'}
        <Stepper label="Weight" unit="lb" step={weightStep} value={set.weightLb} placeholder={set.targetWeightLb} format={formatLb} onchange={(v) => patch({ weightLb: v })} />
        <Stepper label="Reps" step={1} value={set.reps} placeholder={set.targetReps} onchange={(v) => patch({ reps: v })} />
      {:else if kind === 'bodyweight'}
        <Stepper label="Reps" step={1} value={set.reps} placeholder={set.targetReps} onchange={(v) => patch({ reps: v })} />
        {#if set.strictReps !== undefined}
          <Stepper label="Strict reps" step={1} value={set.strictReps} onchange={(v) => patch({ strictReps: v })} />
        {/if}
        <Stepper label="Added weight" unit="lb" step={weightStep} value={set.weightLb} placeholder={0} format={formatLb} onchange={(v) => patch({ weightLb: v })} />
      {:else if kind === 'hold'}
        <Stepper label="Seconds" unit="s" step={5} value={set.holdSec} placeholder={set.targetReps} onchange={(v) => patch({ holdSec: v })} />
      {:else if kind === 'run'}
        <Stepper label="Distance" unit="mi" step={0.1} value={metersToMiles(set.distanceM)} onchange={(v) => patch({ distanceM: milesToMeters(v) })} />
        <Stepper label="Time" step={5} value={set.timeSec} format={formatClock} parse={parseClock} onchange={(v) => patch({ timeSec: v })} />
      {/if}
      <div class="actions">
        {#if onskip}
          <Button size="small" variant="plain" onclick={onskip}>{set.skipped ? 'Unskip' : 'Skip set'}</Button>
        {/if}
        {#if onremove}
          <Button size="small" variant="danger" onclick={onremove}>Remove set</Button>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .setrow { position: relative; }
  .setrow::before { content: ''; position: absolute; top: 0; left: var(--space); right: 0; border-top: 0.5px solid var(--separator); }
  .main { display: flex; align-items: center; min-height: var(--row-height); }
  .toggle {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: var(--gap-3);
    min-height: var(--row-height);
    padding: var(--gap-2) 0 var(--gap-2) var(--space);
    border: 0;
    background: transparent;
    color: var(--text);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .check {
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: var(--radius-tile);
    display: grid;
    place-items: center;
    font-size: 0.8125rem;
    color: var(--text-2);
    border: 1.5px solid var(--tick);
    transition: transform calc(var(--motion) * 0.4) ease-out;
  }
  .toggle:active .check { transform: scale(0.92); }
  .done .check, .edited .check { background: var(--text); border-color: var(--text); color: var(--bg); }
  .skipped .check { border-style: dashed; }
  /* The check draws itself in; the state itself changes at once. */
  .check :global(svg path) { stroke-dasharray: 24; animation: draw calc(var(--motion) * 0.6) ease-out both; }
  @keyframes draw { from { stroke-dashoffset: 24; } to { stroke-dashoffset: 0; } }
  .reading { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--gap-2); }
  .summary { font-size: 1.375rem; line-height: 1.1; font-weight: 600; letter-spacing: -0.01em; white-space: pre-wrap; }
  .u { font-size: 0.8125rem; font-weight: 400; letter-spacing: 0; color: var(--text-2); }
  .planned .summary { color: var(--text-2); font-weight: 400; }
  .skipped .summary { color: var(--text-3); font-weight: 400; }
  .tag { font-size: 0.8125rem; color: var(--text-2); padding-right: var(--gap-1); }
  .more {
    flex: none;
    width: 44px;
    height: 44px;
    margin-right: var(--gap-2);
    display: grid;
    place-items: center;
    border: 0;
    background: transparent;
    color: var(--text-3);
    border-radius: var(--radius-tile);
    cursor: pointer;
  }
  .chev { display: grid; transition: transform calc(var(--motion) * 0.8) cubic-bezier(0.22, 1, 0.36, 1); }
  .chev.open { transform: rotate(180deg); }
  .guard {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    padding: 0 var(--gap-2) var(--gap-2) calc(var(--space) + 44px);
    color: var(--danger);
    font-size: 0.9375rem;
  }
  .editor {
    display: flex;
    flex-wrap: wrap;
    gap: var(--gap-2);
    padding: var(--gap-1) var(--space) var(--gap-3) calc(var(--space) + 44px);
  }
  .actions { display: flex; gap: var(--gap-1); width: 100%; }
</style>

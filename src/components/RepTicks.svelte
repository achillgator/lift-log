<!-- One tick per rep along a hairline: outlines while planned, filling left to right when the set is done.
     Missed reps stay short; on a drop set, strict reps are solid and banded reps are outlines. -->
<script lang="ts">
  interface Props { target?: number; reps?: number; strict?: number; done?: boolean; skipped?: boolean }
  let { target, reps, strict, done = false, skipped = false }: Props = $props();

  const MAX = 24;
  const count = $derived(Math.min(MAX, Math.max(target ?? 0, reps ?? 0)));
  const made = $derived(done ? Math.min(MAX, reps ?? target ?? 0) : 0);
  const solid = $derived(done && strict !== undefined ? Math.min(made, strict) : made);
  const kind = (i: number) => (skipped ? 'skipped' : i < solid ? 'solid' : i < made ? 'banded' : done ? 'short' : 'planned');
</script>

{#if count > 0}
  <span class="ticks" aria-hidden="true">
    {#each { length: count } as _, i (i)}<span class="tick {kind(i)}" style:--i={i}></span>{/each}
  </span>
{/if}

<style>
  .ticks { display: flex; align-items: flex-end; gap: 4px; width: fit-content; height: 9px; padding-right: 4px; border-bottom: 1px solid var(--separator); }
  .tick { width: 4px; height: 8px; border: 1px solid var(--tick); border-bottom: 0; background: transparent; }
  .solid { background: var(--text); border-color: var(--text); transition: background 60ms linear calc(var(--i) * 8ms), border-color 60ms linear calc(var(--i) * 8ms); }
  .banded { border-color: var(--text); }
  .short { height: 3px; }
  .skipped { width: 1px; height: 3px; margin-right: 3px; border: 0; background: var(--tick); }
</style>

<!-- The sets ahead as a ruler: a labelled major tick where each set ends, a minor tick per rep in between. Sets already
     done are drawn brighter and denser, so the ruler shows how far the lift has got. It stops short of the edge so the
     last number has room. Decorative: the sets and reps are always written next to it. -->
<script lang="ts">
  interface Props {
    /** Planned reps of each set; 0 for sets without reps (holds, intervals), which get no minor ticks. */
    reps: number[];
    /** Sets finished so far. */
    done?: number;
  }
  let { reps, done = 0 }: Props = $props();
  // Past this many, minor ticks blur into a bar.
  const minor = $derived(reps.reduce((a, b) => a + b, 0) <= 60);
  // With many sets, only every second or third number fits.
  const every = $derived(Math.ceil(reps.length / 10));
</script>

{#if reps.length}
  <div class="ruler" class:started={done > 0} aria-hidden="true">
    <span class="start">Set</span>
    {#each reps as n, i (i)}
      <span class="set" class:done={i < done} style:flex-grow={n || 1}>
        {#if (i + 1) % every === 0}<span class="no num">{i + 1}</span>{/if}
        {#if minor}{#each { length: Math.max(0, n - 1) } as _, r (r)}<span class="rep" style:left="{((r + 1) / n) * 100}%"></span>{/each}{/if}
      </span>
    {/each}
  </div>
{/if}

<style>
  .ruler { position: relative; display: flex; height: 36px; margin-right: 12%; font-size: 0.8125rem; line-height: 1; color: var(--text-2); }
  .ruler::before { content: ''; position: absolute; left: 0; bottom: 0; width: 1px; height: 12px; background: var(--text); }
  .start { position: absolute; top: 0; left: 0; }
  .set { position: relative; flex: 1 1 0; border-bottom: 1px solid var(--tick); transition: opacity calc(var(--motion) * 0.6); }
  .set::after { content: ''; position: absolute; right: 0; bottom: 0; width: 1px; height: 12px; background: var(--tick); }
  .no { position: absolute; top: 0; right: 0; transform: translateX(50%); color: var(--text-2); }
  .rep { position: absolute; bottom: 1px; width: 1px; height: 4px; background: var(--tick); }
  /* Logged sets: a heavier baseline, taller and brighter ticks. Once one is logged, the sets ahead fade back. */
  .done { border-bottom: 2px solid var(--text); }
  .done::after { width: 2px; height: 16px; background: var(--text); }
  .done .no { color: var(--text); font-weight: 600; }
  .done .rep { bottom: 2px; height: 8px; background: var(--text); }
  .started .set:not(.done) { opacity: 0.5; }
</style>

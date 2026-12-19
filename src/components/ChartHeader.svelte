<!-- The line above a chart: what it reads now, then what comes next ("Now 216 lb", "Next Gold at 238"). -->
<script lang="ts">
  interface Props {
    label?: string;
    /** Already formatted; undefined shows a dash. */
    now?: string;
    unit?: string;
    nextLabel?: string;
    next?: string;
    /** The current reading is a PR. */
    pr?: boolean;
  }
  let { label = 'Now', now, unit, nextLabel = 'Next', next, pr = false }: Props = $props();
</script>

<div class="head">
  <div>
    <p class="colon-label">{label}{#if pr}<span class="pr">PR</span>{/if}</p>
    <p class="value"><span class="big-number" class:none={!now}>{now || '—'}</span>{#if now && unit}<span class="num-unit">{unit}</span>{/if}</p>
  </div>
  {#if next}
    <div class="next">
      <p class="colon-label">{nextLabel}</p>
      <p class="second num">{next}</p>
    </div>
  {/if}
</div>

<style>
  .head { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--gap-3); margin-bottom: var(--gap-2); }
  .value { margin: var(--gap-1) 0 0; white-space: nowrap; }
  .none { color: var(--text-3); }
  .pr { margin-left: var(--gap-2); color: var(--pr); font-weight: 600; }
  .next { padding-left: var(--gap-3); border-left: 1px dashed var(--tick); text-align: right; }
  .second { margin: var(--gap-1) 0 0; font-size: 1.0625rem; }
</style>

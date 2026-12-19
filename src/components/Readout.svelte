<!-- One reading: a short label over a number with a small unit on its baseline. -->
<script lang="ts">
  interface Props {
    label: string;
    /** Already formatted; empty or undefined shows a dash. */
    value?: string;
    unit?: string;
    caption?: string;
    size?: 'default' | 'hero';
    /** Marks the reading as a PR (the PR color, with the word written). */
    pr?: boolean;
  }
  let { label, value, unit, caption, size = 'default', pr = false }: Props = $props();
</script>

<div class="readout">
  <p class="colon-label">{label}{#if pr}<span class="pr">PR</span>{/if}</p>
  <p class="value">
    <span class={size === 'hero' ? 'hero-number' : 'big-number'} class:none={!value}>{value || '—'}</span>{#if value && unit}<span class="num-unit">{unit}</span>{/if}
  </p>
  {#if caption}<p class="footnote num">{caption}</p>{/if}
</div>

<style>
  .readout { display: flex; flex-direction: column; gap: var(--gap-1); min-width: 0; }
  .value { margin: 0; white-space: nowrap; }
  .pr { margin-left: var(--gap-2); color: var(--pr); font-weight: 600; }
  .none { color: var(--text-3); }
  .footnote { margin-top: var(--gap-1); }
  .value .hero-number + :global(.num-unit) { color: var(--text); }
</style>

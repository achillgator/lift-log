<!--
  The week as a measurement, Sunday to Saturday: one vertical line per finished session, its height the session's length
  against a scale marked at the top. Rest days stay empty; a planned day is a faint dashed slot, a missed one a small
  hollow square on the baseline. Today's letter is bold and underlined.
-->
<script lang="ts" module>
  export interface WeekDay {
    date: string;
    letter: string;
    isToday: boolean;
    /** Minutes of each session finished that day, in order (0 when a session has no length). */
    minutes: number[];
    planned: boolean;
    missed: boolean;
  }
</script>

<script lang="ts">
  import { formatDate } from './format';

  interface Props {
    days: WeekDay[];
    onselect?: (date: string) => void;
    /** Which days open something (all of them when onselect is set and this is not). */
    selectable?: (date: string) => boolean;
  }
  let { days, onselect, selectable = () => true }: Props = $props();

  // The scale grows in steps of 30 minutes so weeks stay comparable; never under an hour.
  const scale = $derived(Math.max(60, Math.ceil(Math.max(0, ...days.flatMap((d) => d.minutes)) / 30) * 30));
  const height = (m: number) => `${Math.max(8, Math.min(100, (m / scale) * 100))}%`;
  const label = (d: WeekDay) => {
    const n = d.minutes.length;
    const what = n
      ? `${n === 1 ? 'workout' : `${n} workouts`} logged, ${d.minutes.map((m) => (m ? `${m} min` : 'no time')).join(' and ')}`
      : d.missed ? 'planned workout missed' : d.planned ? 'routine planned' : 'rest day';
    return `${formatDate(d.date)}${d.isToday ? ', today' : ''}, ${what}`;
  };
</script>

{#snippet cell(d: WeekDay)}
  <span class="plot" aria-hidden="true">
    {#each d.minutes as m, i (i)}<span class="line" style:height={height(m)}></span>{/each}
    {#if !d.minutes.length && d.planned}<span class="planned-slot"></span>{/if}
    {#if !d.minutes.length && d.missed}<span class="missed"></span>{/if}
  </span>
  <span class="letter" class:now={d.isToday} aria-hidden="true">{d.letter}</span>
{/snippet}

<div class="week">
  <p class="scale num" aria-hidden="true">{scale} min</p>
  <ol>
    {#each days as d (d.date)}
      <li>
        {#if onselect && selectable(d.date)}
          <button type="button" aria-label="{label(d)}. Open." onclick={() => onselect(d.date)}>{@render cell(d)}</button>
        {:else}
          <div class="cell" role="img" aria-label={label(d)}>{@render cell(d)}</div>
        {/if}
      </li>
    {/each}
  </ol>
</div>

<style>
  .week { position: relative; padding-top: var(--gap-3); }
  .scale { position: absolute; top: 0; right: 0; margin: 0; font-size: 0.8125rem; line-height: 1; color: var(--text-2); }
  /* The scale line: dotted, at the top of the plot, with its label sitting on it. */
  .week::before { content: ''; position: absolute; top: var(--gap-3); left: 0; right: 0; border-top: 1px dotted var(--tick); }
  ol { display: grid; grid-template-columns: repeat(7, 1fr); margin: 0; padding: 0; list-style: none; }
  button, .cell { display: flex; flex-direction: column; gap: var(--gap-2); width: 100%; min-height: 44px; padding: 0; border: 0; background: none; color: inherit; font: inherit; }
  button { cursor: pointer; }
  button:active { opacity: 0.6; }
  .plot { display: flex; align-items: flex-end; justify-content: center; gap: var(--gap-1); height: 64px; border-bottom: 1px solid var(--tick); }
  .line {
    width: 1px; background: var(--text); transform-origin: bottom;
    transition: height calc(var(--motion) * 1.2) cubic-bezier(0.22, 1, 0.36, 1);
  }
  .planned-slot { width: 0; height: 100%; border-left: 1px dashed var(--tick); }
  .missed { width: 8px; height: 8px; margin-bottom: var(--gap-1); border: 1px solid var(--tick); }
  .letter { align-self: center; padding-bottom: 2px; font-size: 0.8125rem; line-height: 1; color: var(--text-2); }
  .now { color: var(--text); font-weight: 600; box-shadow: inset 0 -1px 0 var(--text); }
</style>

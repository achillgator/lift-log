<!--
  The week as a barcode, Sunday to Saturday: a solid block is a finished workout, a bright cluster of ticks a planned one,
  a hollow block a missed one, faint ticks a rest day, and one thick tick is today (a block once today's workout is finished).
-->
<script lang="ts" module>
  export interface BarcodeDay {
    date: string;
    letter: string;
    isToday: boolean;
    done: boolean;
    planned: boolean;
    missed: boolean;
  }
</script>

<script lang="ts">
  import { formatDate } from './format';

  interface Props {
    days: BarcodeDay[];
    /** "2 of 3 sessions · 97 min" */
    summary?: string;
    onselect?: (date: string) => void;
    /** Which days open something (all of them when onselect is set and this is not). */
    selectable?: (date: string) => boolean;
  }
  let { days, summary, onselect, selectable = () => true }: Props = $props();

  const stateOf = (d: BarcodeDay) => (d.done ? 'done' : d.missed ? 'missed' : d.planned ? 'planned' : 'rest');
  const words = { done: 'workout logged', missed: 'planned workout missed', planned: 'routine planned', rest: 'rest day' };
  const label = (d: BarcodeDay) => `${formatDate(d.date)}${d.isToday ? ', today' : ''}, ${words[stateOf(d)]}`;
</script>

{#snippet cell(d: BarcodeDay)}
  <span class="code {stateOf(d)}" class:today={d.isToday} aria-hidden="true">
    <span class="block"></span>
    {#each { length: 5 } as _, i (i)}<span class="tick" class:mid={i === 2}></span>{/each}
  </span>
  <span class="letter" class:now={d.isToday} aria-hidden="true">{d.letter}</span>
{/snippet}

<div class="week">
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
  {#if summary}<p class="footnote num">{summary}</p>{/if}
</div>

<style>
  ol { display: grid; grid-template-columns: repeat(7, 1fr); margin: 0; padding: 0; list-style: none; }
  button, .cell { display: flex; flex-direction: column; gap: var(--gap-2); width: 100%; min-height: 44px; padding: 0; border: 0; background: none; color: inherit; font: inherit; }
  button { cursor: pointer; }
  button:active { opacity: 0.6; }
  /* A printed code: every tick runs the full height; rest days are faint, a planned day is a brighter cluster. */
  .code { position: relative; display: flex; align-items: stretch; justify-content: space-around; width: 100%; height: 40px; }
  .tick { width: 1px; background: color-mix(in srgb, var(--tick) 55%, transparent); }
  .planned { justify-content: center; gap: 4px; }
  .planned .tick { width: 2px; background: var(--text); }
  .block {
    position: absolute; inset: 0 calc(50% - 12px); border: 1px solid transparent; transform-origin: bottom; transform: scaleY(0.15); opacity: 0;
    transition: transform calc(var(--motion) * 1.2) cubic-bezier(0.22, 1, 0.36, 1), opacity calc(var(--motion) * 0.6);
  }
  .done .block, .missed .block { transform: none; opacity: 1; }
  .done .block { background: var(--text); }
  .missed .block { border-color: var(--tick); }
  .done .tick:nth-child(n + 3):nth-child(-n + 5), .missed .tick:nth-child(n + 3):nth-child(-n + 5) { visibility: hidden; }
  .today .mid { width: 4px; background: color-mix(in srgb, var(--accent) var(--today-tick), var(--text)); }
  .letter { text-align: center; font-size: 0.75rem; line-height: 1; color: var(--text-2); }
  .now { color: var(--text); font-weight: 600; }
  .footnote { margin-top: 12px; }
</style>

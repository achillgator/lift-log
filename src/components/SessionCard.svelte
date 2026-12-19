<!-- One logged session: weekday, date, routine, the time / sets / volume line, then what was lifted. -->
<script lang="ts">
  import { formatDate } from './format';

  interface Props {
    /** YYYY-MM-DD */
    date: string;
    routine: string;
    /** "46 min · 18 sets · 6,950 lb" */
    detail?: string;
    /** The heaviest done set per exercise. */
    tops?: { name: string; set: string; pr?: boolean }[];
    pain?: boolean;
    /** Still in progress. */
    draft?: boolean;
    href?: string;
    onclick?: () => void;
  }
  let { date, routine, detail, tops = [], pain = false, draft = false, href, onclick }: Props = $props();

  const parts = $derived(formatDate(date).split(' '));
</script>

{#snippet content()}
  <span class="eyebrow">{parts[0]}{#if draft}<span class="flag">In progress</span>{:else if pain}<span class="flag">Pain noted</span>{/if}</span>
  <span class="day">{parts.slice(1).join(' ')}<span class="routine">{routine}</span></span>
  {#if detail}<span class="footnote num">{detail}</span>{/if}
  {#if tops.length}
    <span class="tops">
      {#each tops as t, i (i)}
        <span class="top"><span class="name">{t.name}</span>{#if t.pr}<span class="pr">PR</span>{/if}<span class="num set">{t.set}</span></span>
      {/each}
    </span>
  {/if}
{/snippet}

{#if href}<a class="card" {href}>{@render content()}</a>
{:else if onclick}<button type="button" class="card" {onclick}>{@render content()}</button>
{:else}<div class="card">{@render content()}</div>{/if}

<style>
  .card {
    display: flex; flex-direction: column; width: 100%; padding: var(--gap-3) var(--space); border: 0; border-radius: var(--radius-card);
    background: var(--surface); color: var(--text); font: inherit; text-align: left; text-decoration: none;
    transition: transform calc(var(--motion) * 0.4) ease-out;
  }
  a.card, button.card { cursor: pointer; }
  a.card:active, button.card:active { transform: scale(0.98); }
  .eyebrow { display: flex; justify-content: space-between; font-size: 0.8125rem; color: var(--text-2); }
  .flag { color: var(--text); font-weight: 600; }
  .day { margin: var(--gap-1) 0; font-size: 1.375rem; font-weight: 600; letter-spacing: -0.01em; }
  .routine { margin-left: var(--gap-2); font-weight: 400; color: var(--text-2); }
  .tops { display: flex; flex-direction: column; gap: var(--gap-2); margin-top: var(--gap-3); padding-top: var(--gap-3); border-top: 1px dashed var(--tick); }
  .top { display: flex; align-items: baseline; gap: var(--gap-2); }
  .name { flex: 1; min-width: 0; color: var(--text-2); }
  .pr { color: var(--pr); font-size: 0.8125rem; font-weight: 600; }
  .set { font-size: 1.375rem; font-weight: 600; letter-spacing: -0.01em; }
</style>

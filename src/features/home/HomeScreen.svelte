<!--
  Home v2: a plan to read before training. Training day: title, missed-session offer, today's plan, the week,
  the last session of today's routine, the next session, habits. Rest day: title, next session, the last
  workout, the week, "Log anyway". Start (or Resume, during a session) is pinned above the tab bar.
-->
<script lang="ts">
  import { api } from '../../db';
  import type { Exercise, Habit, HabitLog, PlanPreview, Routine, Session, Settings } from '../../db/types';
  import { go } from '../../lib/router';
  import Banner from '../../components/Banner.svelte';
  import Button from '../../components/Button.svelte';
  import { formatDate, todayISO, weekdayName, parseDate } from '../../components/format';
  import { query, refetch } from '../../components/query.svelte';
  import { showError, toasts } from '../../components/toasts.svelte';
  import StartSheet from '../log/StartSheet.svelte';
  import { exportBackup } from '../settings/files';
  import { tierUpsToday, type TierUp } from '../trophies/trophy';
  import PlanLines from './PlanLines.svelte';
  import PlanSheet from './PlanSheet.svelte';
  import RecapCard from './RecapCard.svelte';
  import {
    daysSince, homeExtras, lastFinished, missedSession, needsBackup, nextSession, resumeDraft, stripTarget, weekStrip,
    weekSummary, weekSummaryText, type StripDay,
  } from './home';

  const today = todayISO();
  const settings = query<Settings | undefined>(() => api.getSettings(), undefined);
  const planned = query<Routine | undefined>(() => api.routineForDate(today), undefined);
  const routines = query<Routine[]>(() => api.listRoutines(), []);
  const exercises = query<Exercise[]>(() => api.listExercises(true), []);
  const finished = query<Session[]>(() => api.listSessions('done'), []);
  const drafts = query<Session[]>(() => api.listSessions('draft'), []);
  // Read-only: what Start would pre-fill. Never creates a draft. Re-read when the plan's inputs change.
  const preview = refetch<PlanPreview | undefined>(
    () => [planned.value, finished.value, settings.value, exercises.value],
    () => (planned.value ? api.previewPlan(today, planned.value.id) : Promise.resolve(undefined)),
    undefined,
  );
  const habits = query<Habit[]>(() => api.listHabits(), []);
  const habitLogs = query<HabitLog[]>(() => api.listHabitLogs(today, today), []);
  const tierUps = refetch<TierUp[]>(() => [finished.value, settings.value], async () => {
    const [all, s, weighIns] = await Promise.all([api.listExercises(), api.getSettings(), api.listBodyweight()]);
    const mains = all.filter((e) => e.isMain);
    const histories = await Promise.all(mains.map((e) => api.setHistory(e.id)));
    return tierUpsToday(mains.map((exercise, i) => ({ exercise, history: histories[i] })), weighIns, s.trophyTiers, today);
  }, []);

  let picking = $state(false);
  let starting = $state(false);
  let backupHidden = $state(false);
  let previewing = $state<{ date: string; routineId: string } | undefined>();
  let missedDismissed = $state(readDismissed());

  const loadError = $derived(settings.error ?? planned.error ?? routines.error ?? finished.error ?? drafts.error ?? preview.error);
  const extras = $derived(homeExtras(settings.value));
  const strip = $derived(weekStrip(today, finished.value, routines.value));
  const week = $derived(weekSummary(today, finished.value, routines.value));
  const showBackup = $derived(!backupHidden && settings.loaded && !settings.error && needsBackup(settings.value?.lastExportAt, finished.value.length > 0));
  const draft = $derived(resumeDraft(drafts.value));
  const otherDrafts = $derived(drafts.value.filter((d) => d.id !== draft?.id));
  const doneToday = $derived(planned.value ? finished.value.find((s) => s.date === today && s.routineId === planned.value?.id) : undefined);
  // Hidden while a workout is in progress (its Start would open a second one on top).
  const missedRaw = $derived(planned.value && drafts.loaded && !draft ? missedSession(today, routines.value, finished.value) : undefined);
  const missed = $derived(missedRaw && missedDismissed !== missedKey(missedRaw.routine.id, missedRaw.date) ? missedRaw : undefined);
  const next = $derived(nextSession(today, routines.value));
  const recap = $derived(planned.value ? lastFinished(finished.value, planned.value.id) : lastFinished(finished.value));
  const doneHabits = $derived(new Set(habitLogs.value.filter((l) => l.done).map((l) => l.habitId)));

  const exerciseName = (id: string) => exercises.value.find((e) => e.id === id)?.name ?? 'Exercise';
  const exerciseKind = (id: string) => exercises.value.find((e) => e.id === id)?.kind;
  const routineName = (id?: string) => (id ? routines.value.find((r) => r.id === id)?.name : undefined) ?? 'Workout';
  const shortDay = (iso: string) => weekdayName(parseDate(iso).getDay(), true);

  // A dismissed missed-session offer stays dismissed for that routine and date (a UI pref, so localStorage).
  const MISSED_PREF = 'lift-log:missed-dismissed';
  function missedKey(routineId: string, date: string) {
    return `${routineId}@${date}`;
  }
  function readDismissed(): string | undefined {
    try {
      return localStorage.getItem(MISSED_PREF) ?? undefined;
    } catch {
      return undefined;
    }
  }
  function dismissMissed(routineId: string, date: string) {
    missedDismissed = missedKey(routineId, date);
    try {
      localStorage.setItem(MISSED_PREF, missedDismissed);
    } catch {
      // Storage blocked: dismissed for this visit only.
    }
  }

  async function start(routineId?: string) {
    if (starting) return;
    starting = true;
    picking = false;
    try {
      const session = await api.startSession(today, routineId);
      go(`log/${session.id}`);
    } catch (err) {
      showError("Couldn't start the workout.", err);
    } finally {
      starting = false;
    }
  }

  function tapDay(date: string) {
    const target = stripTarget(date, today, finished.value, routines.value);
    if (!target) return;
    if ('open' in target) go(`log/${target.open}/history`);
    else previewing = target.plan;
  }

  async function toggleHabit(habitId: string) {
    try {
      await api.setHabitDone(today, habitId, !doneHabits.has(habitId));
    } catch (err) {
      showError("Couldn't save that habit.", err);
    }
  }

  async function backup() {
    try {
      if (await exportBackup()) {
        backupHidden = true;
        toasts.show('Backup exported.');
      }
    } catch (err) {
      showError("Couldn't export the backup.", err, 'Try again from Settings → Export.');
    }
  }
</script>

<div class="screen home" class:pinned-space={!!draft || !!planned.value}>
  {#if showBackup}
    <Banner
      tone="warning"
      title="Back up your log"
      message={settings.value?.lastExportAt ? `Last export was ${daysSince(settings.value.lastExportAt)} days ago.` : 'You have never exported a backup.'}
      actionLabel="Export"
      onaction={backup}
      ondismiss={() => (backupHidden = true)}
    />
  {/if}

  {#if loadError}
    <Banner tone="danger" title="Couldn't load your log" message="Nothing was lost. Close and reopen the app; if it keeps happening, export a backup in Settings. ({loadError})" />
  {/if}

  {#each otherDrafts as d (d.id)}
    <Banner title="Workout in progress" message="{routineName(d.routineId)} · {formatDate(d.date)}" actionLabel="Resume" onaction={() => go(`log/${d.id}`)} />
  {/each}

  <p class="footnote date">{formatDate(today)}{doneToday ? ' · Logged today' : ''}</p>
  <h1 class="title-large">{planned.value ? planned.value.name : planned.loaded ? 'Rest day' : ''}</h1>

  {#each tierUps.value as t (t.exerciseId)}
    <button type="button" class="tier-note" onclick={() => go('progress')}>{t.name} reached {t.tierName}</button>
  {/each}

  {#if planned.value}
    {#if missed}
      {@const m = missed}
      <Banner
        title="Missed {m.routine.name} {shortDay(m.date)}"
        message="Do it today?"
        actionLabel="Start"
        onaction={() => start(m.routine.id)}
        ondismiss={() => dismissMissed(m.routine.id, m.date)}
      />
    {/if}

    {#if doneToday}
      <!-- What was logged, not the plan: a preview now would show next time's raised targets. -->
      {@const t = doneToday}
      {#key t.id}<RecapCard sessionId={t.id} heading="Today's workout" routineName={routineName(t.routineId)} stamp={finished.value} name={exerciseName} kindOf={exerciseKind} />{/key}
    {:else}
      <section class="today" aria-label="Today's plan">
        {#if preview.value?.lines.length}
          <PlanLines lines={preview.value.lines} name={exerciseName} {extras} limit />
        {:else if preview.loaded && !preview.error}
          <p class="footnote empty">No exercises in {planned.value.name} yet. Add some in Settings → Routines.</p>
        {/if}
      </section>
    {/if}
    <button type="button" class="quiet" onclick={() => (picking = true)}>Log something else</button>
  {:else if planned.loaded}
    {@render nextLine()}
    {#if recap}
      {#key recap.id}<RecapCard sessionId={recap.id} heading="Last workout" routineName={routineName(recap.routineId)} stamp={finished.value} name={exerciseName} kindOf={exerciseKind} />{/key}
    {/if}
  {/if}

  <section class="week" aria-label="This week">
    <ol class="strip">
      {#each strip as d (d.date)}
        {@const label = `${formatDate(d.date)}${d.done ? ', workout logged' : d.missed ? ', planned workout missed' : d.planned ? ', routine planned' : ''}`}
        {@const tappable = !!stripTarget(d.date, today, finished.value, routines.value)}
        <li class:today={d.isToday}>
          {#if tappable}
            <button type="button" class="day-btn" aria-label="{label}. {d.date > today ? 'Show plan' : 'Open workout'}." onclick={() => tapDay(d.date)}>
              {@render day(d)}
            </button>
          {:else}
            <div class="day-btn" aria-label={label} role="img">{@render day(d)}</div>
          {/if}
        </li>
      {/each}
    </ol>
    <p class="footnote week-sum num">{weekSummaryText(week)}</p>
  </section>

  {#if planned.value}
    {#if recap && !doneToday}
      {#key recap.id}<RecapCard sessionId={recap.id} heading="Last {planned.value.name}" routineName={routineName(recap.routineId)} stamp={finished.value} name={exerciseName} kindOf={exerciseKind} />{/key}
    {/if}
    {@render nextLine()}
  {:else if planned.loaded}
    <button type="button" class="quiet" onclick={() => (picking = true)}>Log anyway</button>
  {/if}

  {#if habits.value.length}
    <!-- TODO (SPEC): the habits heatmap this row opens comes with v1.1's calendar heatmap. -->
    <section class="habits" aria-label="Today's habits">
      {#each habits.value as h (h.id)}
        <button type="button" class="habit" aria-pressed={doneHabits.has(h.id)} onclick={() => toggleHabit(h.id)}>{h.name}</button>
      {/each}
    </section>
  {/if}
</div>

{#snippet day(d: StripDay)}
  <span class="letter" aria-hidden="true">{d.letter}</span>
  <span class="day num" aria-hidden="true">{d.day}</span>
  <span class="mark" class:done={d.done} class:planned={d.planned && !d.done} class:missed={d.missed} aria-hidden="true"></span>
{/snippet}

{#snippet nextLine()}
  {#if next}
    {@const n = next}
    <button type="button" class="next" onclick={() => (previewing = { date: n.date, routineId: n.routine.id })}>
      Next: {n.routine.name} · {shortDay(n.date)}
    </button>
  {:else if routines.loaded}
    <button type="button" class="next" onclick={() => go('settings/routines')}>Nothing planned this week. Give a routine a weekday.</button>
  {/if}
{/snippet}

{#if draft}
  {@const d = draft}
  <div class="pinned"><div class="pinned-inner">
    <Button variant="start" block onclick={() => go(`log/${d.id}`)}>Resume {routineName(d.routineId)}</Button>
  </div></div>
{:else if planned.value}
  {@const p = planned.value}
  <div class="pinned"><div class="pinned-inner">
    {#if doneToday}
      {@const t = doneToday}
      <Button block onclick={() => go(`log/${t.id}/history`)}>View today's workout</Button>
    {:else}
      <Button variant="start" block disabled={starting} onclick={() => start(p.id)}>Start {p.name}</Button>
    {/if}
  </div></div>
{/if}

{#if picking}
  <StartSheet routines={routines.value} onpick={start} onclose={() => (picking = false)} />
{/if}

{#if previewing}
  {@const pv = previewing}
  <PlanSheet date={pv.date} routineId={pv.routineId} title={routineName(pv.routineId)} name={exerciseName} {extras} onclose={() => (previewing = undefined)} />
{/if}

<style>
  /* Room for the pinned Start above the tab bar. */
  .home.pinned-space { padding-bottom: calc(96px + 64px + env(safe-area-inset-bottom)); }
  .date { margin: 0; }
  .title-large { min-height: 1.15em; margin-bottom: 8px; }
  .tier-note {
    display: block; min-height: 44px; padding: 0; border: 0; background: none; color: var(--accent);
    font: inherit; font-weight: 600; text-align: left; cursor: pointer;
  }
  .today { padding: 2px var(--space); margin: 8px 0 4px; background: var(--surface); border-radius: var(--radius); }
  .today:empty { display: none; }
  .empty { margin: 12px 0; }
  .quiet {
    display: block; min-height: 44px; margin: 0 0 16px; padding: 0; border: 0; background: none;
    color: var(--text-2); font: inherit; font-size: 0.9375rem; cursor: pointer;
  }
  .next {
    display: block; width: 100%; min-height: 44px; margin: 0 0 24px; padding: 0 var(--space); border: 0; border-radius: var(--radius);
    background: var(--surface); color: var(--text); font: inherit; text-align: left; cursor: pointer;
  }
  .week { margin: 8px 0 24px; }
  .strip { list-style: none; display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin: 0; padding: 0; }
  .strip li { border-radius: var(--radius); }
  .strip li.today { background: var(--surface); box-shadow: inset 0 0 0 2px var(--accent); }
  .day-btn {
    display: flex; flex-direction: column; align-items: center; gap: 4px; width: 100%; min-height: 44px; padding: 8px 0;
    border: 0; background: none; color: var(--text); font: inherit;
  }
  button.day-btn { cursor: pointer; }
  button.day-btn:active { opacity: 0.6; }
  .letter { font-size: 0.75rem; color: var(--text-2); }
  .day { font-weight: 600; }
  .mark { width: 8px; height: 8px; border-radius: 50%; }
  .mark.done { background: var(--accent); }
  .mark.planned { box-shadow: inset 0 0 0 1.5px var(--text-2); }
  .mark.missed { height: 2px; margin: 3px 0; border-radius: 1px; background: var(--text-2); }
  .week-sum { margin: 8px 0 0; text-align: center; }
  .habits { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px; }
  .habit {
    min-height: 44px; padding: 0 14px; border: 0; border-radius: 22px; background: var(--surface);
    color: var(--text); font: inherit; font-size: 0.9375rem; cursor: pointer;
  }
  .habit[aria-pressed='true'] { background: var(--accent); color: var(--bg); font-weight: 600; }
  .pinned {
    position: fixed; left: 0; right: 0; z-index: 20;
    bottom: calc(var(--tab-height) + 1px + env(safe-area-inset-bottom));
    padding: 8px var(--space);
    background: var(--bg);
  }
  .pinned-inner { max-width: 640px; margin: 0 auto; }
</style>

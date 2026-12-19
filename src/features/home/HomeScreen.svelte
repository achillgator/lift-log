<!--
  Home v2: a plan to read before training. Training day: title, missed-session offer, today's plan, the week,
  the last session of today's routine, the next session, habits. Rest day: title, next session, the last
  workout, the week, "Log anyway". Start (or Resume, during a session) is pinned above the tab bar.
-->
<script lang="ts">
  import { api } from '../../db';
  import { liveKeyed } from '../../db/live.svelte';
  import type { Exercise, Habit, HabitLog, LoggedSet, PlanPreview, Routine, Session, Settings } from '../../db/types';
  import { go } from '../../lib/router';
  import IconButton from '../../components/IconButton.svelte';
  import WeekChart from '../../components/WeekChart.svelte';
  import Plus from 'lucide-svelte/icons/plus';
  import CircleCheck from 'lucide-svelte/icons/circle-check';
  import Circle from 'lucide-svelte/icons/circle';
  import Banner from '../../components/Banner.svelte';
  import Button from '../../components/Button.svelte';
  import { formatDate, todayISO, weekdayName, parseDate } from '../../components/format';
  import { query, refetch } from '../../components/query.svelte';
  import { showError, toasts } from '../../components/toasts.svelte';
  import Readout from '../../components/Readout.svelte';
  import ChevronRight from 'lucide-svelte/icons/chevron-right';
  import StartSheet from '../log/StartSheet.svelte';
  import { exportBackup } from '../settings/files';
  import { tierUpsToday, type TierUp } from '../trophies/trophy';
  import PlanLead from './PlanLead.svelte';
  import PlanLines from './PlanLines.svelte';
  import PlanSheet from './PlanSheet.svelte';
  import RecapCard from './RecapCard.svelte';
  import {
    PLAN_PREVIEW_LINES, daysSince, homeExtras, lastFinished, leadReading, missedSession, needsBackup, nextSession, resumeDraft,
    stripTarget, weekStrip, weekSummary, weekSummaryText,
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
  // The plan's first line is the screen's main reading; the others follow as rows.
  const lines = $derived(preview.value?.lines ?? []);
  const lead = $derived(lines.length ? leadReading(lines[0]) : undefined);
  // Sets of the lead lift already done in today's workout, so its ruler shows how far it has got.
  const draftSets = liveKeyed<string, LoggedSet[]>(
    () => (draft && draft.date === today && draft.routineId === planned.value?.id ? draft.id : undefined),
    (id) => api.listSets(id),
    [],
  );
  const leadDone = $derived(lines.length ? draftSets.value.filter((x) => x.exerciseId === lines[0].exerciseId && x.done).length : 0);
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

  <header class="head">
    <p class="footnote date">{formatDate(today)}{doneToday ? ' · Logged today' : ''}</p>
    <div class="title-row">
      <h1 class="title-large">{planned.value ? planned.value.name : planned.loaded ? 'Rest day' : ''}</h1>
      {#if planned.loaded}
        <IconButton icon={Plus} label={planned.value ? 'Log something else' : 'Log anyway'} onclick={() => (picking = true)} />
      {/if}
    </div>
  </header>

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

    <div class="panels">
      {#if doneToday}
        <!-- What was logged, not the plan: a preview now would show next time's raised targets. -->
        {@const t = doneToday}
        {#key t.id}<RecapCard lit sessionId={t.id} heading="Today" routineName={routineName(t.routineId)} stamp={finished.value} name={exerciseName} kindOf={exerciseKind} />{/key}
      {:else if lines.length}
        <section class="panels-in" aria-label="Today's plan">
          {#if lead}<PlanLead line={lines[0]} {lead} name={exerciseName(lines[0].exerciseId)} {extras} done={leadDone} />{/if}
          {#if lines.length > (lead ? 1 : 0)}
            <div class="panel rest">
              <PlanLines lines={lead ? lines.slice(1) : lines} name={exerciseName} {extras} limit={PLAN_PREVIEW_LINES - (lead ? 1 : 0)} />
            </div>
          {/if}
        </section>
      {:else if preview.loaded && !preview.error}
        <p class="footnote empty">No exercises in {planned.value.name} yet. Add some in Settings → Routines.</p>
      {/if}
      {@render weekPanel()}
      {#if recap && !doneToday}
        {#key recap.id}<RecapCard sessionId={recap.id} heading="Last {planned.value.name}" routineName={routineName(recap.routineId)} stamp={finished.value} name={exerciseName} kindOf={exerciseKind} />{/key}
      {/if}
      {@render nextLine()}
    </div>
  {:else if planned.loaded}
    <div class="panels">
      {@render nextLine()}
      {#if recap}
        {#key recap.id}<RecapCard lit sessionId={recap.id} heading="Last workout, {routineName(recap.routineId)}" routineName={routineName(recap.routineId)} stamp={finished.value} name={exerciseName} kindOf={exerciseKind} />{/key}
      {/if}
      {@render weekPanel()}
    </div>
  {/if}

  {#if habits.value.length}
    <!-- TODO (SPEC): the habits heatmap this row opens comes with v1.1's calendar heatmap. -->
    <section class="habits" aria-label="Today's habits">
      {#each habits.value as h (h.id)}
        <button type="button" class="habit" aria-pressed={doneHabits.has(h.id)} onclick={() => toggleHabit(h.id)}>{#if doneHabits.has(h.id)}<CircleCheck size={20} strokeWidth={1.5} aria-hidden="true" />{:else}<Circle size={20} strokeWidth={1.5} aria-hidden="true" />{/if}{h.name}</button>
      {/each}
    </section>
  {/if}
</div>

{#snippet weekPanel()}
  <section class="panel week" aria-label="This week: {weekSummaryText(week)}">
    <p class="heading">This week</p>
    <WeekChart days={strip} onselect={tapDay} selectable={(date) => !!stripTarget(date, today, finished.value, routines.value)} />
    <div class="split">
      <Readout label="Sessions" value={week.planned ? `${week.done} / ${week.planned}` : String(week.done)} />
      <Readout label="Time" value={String(week.minutes)} unit="min" />
    </div>
  </section>
{/snippet}

{#snippet nextLine()}
  {#if next}
    {@const n = next}
    <button type="button" class="panel next" onclick={() => (previewing = { date: n.date, routineId: n.routine.id })}>
      <span><span class="muted">Next</span>&ensp;{n.routine.name} · {shortDay(n.date)}</span><ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" />
    </button>
  {:else if routines.loaded}
    <button type="button" class="panel next" onclick={() => go('settings/routines')}>
      <span>Nothing planned this week. Give a routine a weekday.</span><ChevronRight size={20} strokeWidth={1.5} aria-hidden="true" />
    </button>
  {/if}
{/snippet}

{#if draft}
  {@const d = draft}
  <div class="pinned-bar"><div>
    <Button variant="start" block onclick={() => go(`log/${d.id}`)}>Resume {routineName(d.routineId)}</Button>
  </div></div>
{:else if planned.value}
  {@const p = planned.value}
  <div class="pinned-bar"><div>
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
  /* Good news on Home (a weight going up, a PR) is green. */
  .home { --pr: var(--good); }
  /* Room for the pinned Start (its fade, 52 pt, the gap above the tab bar) so the last card clears it. */
  .home.pinned-space { padding-bottom: calc(var(--tab-height) + env(safe-area-inset-bottom) + 100px); }
  .head { margin-bottom: var(--gap-4); }
  .date { margin: 0 0 var(--gap-1); }
  .title-row { display: flex; align-items: center; justify-content: space-between; gap: var(--gap-3); }
  .title-large { min-height: 1.15em; min-width: 0; overflow-wrap: anywhere; }
  .panels { margin-bottom: var(--gap-card); }
  .tier-note {
    display: block; min-height: 44px; margin-bottom: var(--gap-3); padding: 0; border: 0; background: none; color: var(--text);
    font: inherit; text-align: left; text-decoration: underline; text-decoration-color: var(--tick); text-underline-offset: 4px; cursor: pointer;
  }
  .panels-in { display: contents; }
  .rest { padding-block: var(--gap-1); }
  .empty { margin: 0; padding: var(--gap-3) var(--space); }
  .next {
    display: flex; align-items: center; justify-content: space-between; gap: var(--gap-2); width: 100%; min-height: 56px;
    border: 0; color: var(--text); font: inherit; text-align: left; cursor: pointer;
  }
  .next :global(svg) { flex: none; color: var(--text-2); }
  .next:active { background: var(--surface-2); }
  .next:focus-visible { outline-offset: -4px; }
  .muted { color: var(--text-2); }
  .week { display: flex; flex-direction: column; gap: var(--gap-2); }
  .heading { margin: 0; font-size: 1.0625rem; font-weight: 600; }
  .split { display: grid; grid-template-columns: 2fr 3fr; margin-top: var(--gap-2); padding-top: var(--gap-3); border-top: 0.5px solid var(--separator); }
  .split > :global(:last-child) { padding-left: var(--space); border-left: 1px dashed var(--tick); }
  .habits { display: flex; flex-wrap: wrap; gap: var(--gap-2); margin: var(--gap-card) 0 0; }
  .habit {
    display: inline-flex; align-items: center; gap: var(--gap-2); min-height: 44px; padding: 0 var(--gap-3) 0 var(--gap-2); border: 0;
    border-radius: var(--radius-tile); background: var(--surface); color: var(--text); font: inherit; font-size: 0.9375rem; cursor: pointer;
  }
  .habit:active { transform: scale(0.97); }
  .habit :global(svg) { flex: none; color: var(--tick); }
  .habit[aria-pressed='true'] { background: var(--surface-2); }
  .habit[aria-pressed='true'] :global(svg) { color: var(--text); }
</style>

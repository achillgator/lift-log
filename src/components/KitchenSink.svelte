<script lang="ts">
  // #/kitchen-sink: every primitive in every state, with made-up data. Reached from Settings → Components.
  import type { HomeExtras, LoggedSet, PlanLine } from '../db/types';
  import type { Tiers } from '../lib/stats';
  import BarChart from '../features/progress/BarChart.svelte';
  import ChartCard from '../features/progress/ChartCard.svelte';
  import LineChart, { type ChartSeries } from '../features/progress/LineChart.svelte';
  import Banner from './Banner.svelte';
  import Button from './Button.svelte';
  import ChartHeader from './ChartHeader.svelte';
  import EmptyState from './EmptyState.svelte';
  import ListGroup from './ListGroup.svelte';
  import ListRow from './ListRow.svelte';
  import IconButton from './IconButton.svelte';
  import Readout from './Readout.svelte';
  import PlanLead from '../features/home/PlanLead.svelte';
  import PlanLines from '../features/home/PlanLines.svelte';
  import { leadReading } from '../features/home/home';
  import RepTicks from './RepTicks.svelte';
  import SegmentedControl from './SegmentedControl.svelte';
  import SessionCard from './SessionCard.svelte';
  import SetRow from './SetRow.svelte';
  import SetRuler from './SetRuler.svelte';
  import Sheet from './Sheet.svelte';
  import Stepper from './Stepper.svelte';
  import Switch from './Switch.svelte';
  import TabBar from './TabBar.svelte';
  import TextField from './TextField.svelte';
  import TickRuler from './TickRuler.svelte';
  import Toast from './Toast.svelte';
  import TrophyGlyph from './TrophyGlyph.svelte';
  import TrophySprite from './TrophySprite.svelte';
  import TweaksPanel from './TweaksPanel.svelte';
  import WeekChart, { type WeekDay } from './WeekChart.svelte';
  import { addDays } from './format';
  import { tierColor } from './tiers';
  import { toasts } from './toasts.svelte';
  import House from 'lucide-svelte/icons/house';
  import ChartLine from 'lucide-svelte/icons/chart-line';
  import History from 'lucide-svelte/icons/history';
  import Settings from 'lucide-svelte/icons/settings';
  import Plus from 'lucide-svelte/icons/plus';
  import SlidersHorizontal from 'lucide-svelte/icons/sliders-horizontal';

  // Made-up sample sets (CLAUDE.md rule 11).
  const base: LoggedSet = { id: 'k', sessionId: 'demo', exerciseId: 'demo', order: 0, setNo: 1, targetWeightLb: 95, targetReps: 8, done: false, skipped: false };
  let sets = $state<LoggedSet[]>([
    { ...base, id: 'k1', setNo: 1 },
    { ...base, id: 'k2', setNo: 2, done: true, weightLb: 95, reps: 8 },
    { ...base, id: 'k3', setNo: 3, done: true, weightLb: 100, reps: 6 },
    { ...base, id: 'k4', setNo: 4, skipped: true },
    { ...base, id: 'k5', setNo: 5, done: true, weightLb: 950, reps: 8 },
  ]);
  const others: { label: string; kind: 'bodyweight' | 'hold' | 'run' | 'checklist'; set: LoggedSet }[] = [
    { label: 'Bodyweight, strict + banded', kind: 'bodyweight', set: { ...base, id: 'o1', targetWeightLb: undefined, targetReps: 10, reps: 10, strictReps: 6, done: true } },
    { label: 'Hold', kind: 'hold', set: { ...base, id: 'o2', targetWeightLb: undefined, targetReps: 40 } },
    { label: 'Run', kind: 'run', set: { ...base, id: 'o3', targetWeightLb: undefined, targetReps: undefined, distanceM: 3219, timeSec: 1290, done: true } },
    { label: 'Checklist', kind: 'checklist', set: { ...base, id: 'o4', targetWeightLb: undefined, targetReps: undefined } },
  ];

  let weight = $state<number | undefined>(62.5);
  let reps = $state<number | undefined>();
  let range = $state<'4w' | '3m' | 'all'>('3m');
  let effort = $state<number | undefined>(7);
  let on = $state(true);
  let name = $state('Sample routine');
  let bottomOpen = $state(false);
  let fullOpen = $state(false);
  let tab = $state('home');
  let filtering = $state(true);
  let leadDone = $state(0);
  let tierUpRun = $state(0);

  // Made-up trophies at a made-up 158.4 lb: one per tier, plus the states without a rank.
  const BW = 158.4;
  const SQUAT: Tiers = [1, 1.25, 1.5, 1.75, 2];
  const trophies: { name: string; e1rmLb?: number; bodyweightLb?: number; tiers: Tiers }[] = [
    { name: 'Overhead press', e1rmLb: 93, bodyweightLb: BW, tiers: [0.5, 0.6, 0.75, 0.9, 1.05] },
    { name: 'Squat', e1rmLb: 216, bodyweightLb: BW, tiers: SQUAT },
    { name: 'Deadlift', e1rmLb: 286, bodyweightLb: BW, tiers: [1.25, 1.5, 1.75, 2, 2.5] },
    { name: 'Platinum sample', e1rmLb: 290, bodyweightLb: BW, tiers: SQUAT },
    { name: 'Diamond sample', e1rmLb: 331, bodyweightLb: BW, tiers: SQUAT },
    { name: 'Unranked sample', e1rmLb: 135, bodyweightLb: BW, tiers: SQUAT },
    { name: 'No bodyweight', e1rmLb: 169, tiers: SQUAT },
    { name: 'Front squat', bodyweightLb: BW, tiers: SQUAT },
  ];
  const tierNames = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Unranked'];

  // A made-up week, Sunday Nov 8 to Saturday Nov 14: one entry per day. A number is a finished workout of that many
  // minutes ("45+20" is two), p planned, m missed, . rest; "today" is the index of the current day.
  const week = (marks: string[], today: number): WeekDay[] =>
    marks.map((m, i) => ({
      date: addDays('2026-11-08', i), letter: 'SMTWTFS'[i], isToday: i === today,
      minutes: /^\d/.test(m) ? m.split('+').map(Number) : [], planned: m === 'p', missed: m === 'm',
    }));

  // A made-up squat history with a break of over three weeks.
  const D = '2026-11-13';
  const lift: [string, number, number][] = [
    ['2026-08-17', 175, 150], ['2026-08-21', 181, 155], ['2026-08-24', 187, 160], ['2026-08-27', 193, 165],
    ['2026-09-28', 175, 150], ['2026-10-05', 181, 155], ['2026-10-12', 178, 155], ['2026-10-19', 187, 160], ['2026-10-26', 192, 165],
    ['2026-11-04', 198, 170], ['2026-11-06', 204, 175], ['2026-11-09', 210, 180], ['2026-11-11', 216, 185],
  ];
  const prs = ['2026-11-04', '2026-11-06', '2026-11-09', '2026-11-11'];
  const liftSeries: ChartSeries[] = [
    { key: 'top', name: 'Top set', tone: 'secondary', points: lift.map(([date, , w]) => ({ date, value: w })) },
    { key: 'e1rm', name: 'e1RM', tone: 'main', markers: prs, points: lift.map(([date, e]) => ({ date, value: e })) },
  ];
  const describeLift = (date: string) => {
    const p = lift.find(([d]) => d === date);
    return p ? [`Top set ${p[2]} × 5`, `e1RM ${p[1]} lb`, ...(prs.includes(date) ? ['PR'] : [])] : [];
  };
  const bwPoints = Array.from({ length: 12 }, (_, i) => ({ date: addDays('2026-10-28', Math.round(i * 1.45)), value: 156.8 + i * 0.145 }));
  const bwSeries: ChartSeries[] = [
    { key: 'raw', tone: 'faint', points: bwPoints.map((p, i) => ({ date: p.date, value: p.value + [0.6, -0.4, 0.3, -0.7, 0.5][i % 5] })) },
    { key: 'avg', tone: 'main', points: bwPoints },
  ];
  // Made-up Day C plan (the shared sample set): the lead lift, then the next lines with their extras.
  const extrasOn: HomeExtras = { change: true, lastResult: true, stall: true };
  const plannedSets = (n: number, w: number | undefined, r: number) => Array.from({ length: n }, (_, i) => ({ exerciseId: 'x', setNo: i + 1, targetWeightLb: w, targetReps: r, weightLb: w, reps: r, done: false, skipped: false }));
  const lastSets = (reps: number[], w?: number) => reps.map((r, i) => ({ ...base, id: `l${i}`, setNo: i + 1, weightLb: w, reps: r, done: true }));
  const planLine = (exerciseId: string, w: number | undefined, n: number, r: number, last?: number[], lastW?: number, kind: PlanLine['kind'] = 'barbell'): PlanLine =>
    ({ exerciseId, kind, item: { exerciseId, sets: n, reps: r }, sets: plannedSets(n, w, r).map((x) => ({ ...x, exerciseId })), last: last ? { sessionId: 's', date: '2026-11-06', sets: lastSets(last, lastW ?? w) } : undefined });
  const squat = planLine('Squat', 190, 3, 5, [5, 5, 5], 175);
  const plan: PlanLine[] = [
    { ...planLine('Bench press', 150, 3, 5, [5, 5, 4]), stall: { exerciseId: 'Bench press', stalled: true, weeks: 3, lastWeightLb: 150, suggestedWeightLb: 135 } },
    planLine('Row', 95, 3, 8, [7, 7, 7]),
    planLine('Hanging leg raise', undefined, 3, 10, undefined, undefined, 'bodyweight'),
    planLine('Dead hang', undefined, 3, 40, undefined, undefined, 'hold'),
  ];
  const squatLead = leadReading(squat)!;
  const kitchenName = (id: string) => id;

  const volume = [12400, 13100, 12800, 0, 0, 11200, 13900, 14600, 14100, 15800, 16400, 14070].map((value, i) => ({ date: addDays('2026-08-23', i * 7), value }));
</script>

<div class="screen">
  <div class="screen-head"><a class="back" href="#/settings">‹ Settings</a></div>
  <h1 class="title-large">Components</h1>
  <p class="footnote intro">Every primitive in every state, with made-up data. Dev only.</p>

  <TweaksPanel />

  <h3 class="section">Header: date, large title, the round "+" (default, toggled, disabled)</h3>
  <div class="demo-head">
    <p class="footnote">Fri Nov 13</p>
    <div class="title-row">
      <h2 class="title-large">Day C</h2>
      <div class="row-gap">
        <IconButton icon={SlidersHorizontal} label="Filter (toggle)" active={filtering} onclick={() => (filtering = !filtering)} />
        <IconButton icon={Plus} label="Disabled" disabled />
        <IconButton icon={Plus} label="Log something else" onclick={() => {}} />
      </div>
    </div>
  </div>

  <h3 class="section">Button: Start, Resume, then the rest</h3>
  <div class="stack buttons">
    <Button variant="start" block>Start Day C</Button>
    <Button variant="start" block>Resume Day C</Button>
    <Button variant="start" block disabled>Start Day C, disabled</Button>
    <Button block>View today's workout</Button>
    <div class="row-gap">
      <Button variant="primary">Primary</Button>
      <Button>Secondary</Button>
      <Button variant="plain">Plain</Button>
      <Button variant="danger">Delete</Button>
      <Button variant="primary" disabled>Disabled</Button>
      <Button size="small">Small</Button>
    </div>
  </div>

  <h3 class="section">Card: lit (the one focal reading), then flat. Tap the ruler buttons to log sets.</h3>
  <div class="panels">
    <PlanLead line={squat} lead={squatLead} name="Squat" extras={extrasOn} done={leadDone} />
    <div class="panel plan-rest"><PlanLines lines={plan} name={kitchenName} extras={extrasOn} limit={3} /></div>
  </div>
  <div class="row-gap replay">
    {#each [0, 1, 2, 3] as n (n)}<Button size="small" variant={leadDone === n ? 'primary' : 'secondary'} onclick={() => (leadDone = n)}>{n} logged</Button>{/each}
  </div>

  <h3 class="section">Readout: hero, default, PR, empty</h3>
  <div class="panels">
    <div class="panel"><Readout size="hero" label="Volume" value="7,380" unit="lb" caption="48 min · 18 sets" /></div>
    <div class="panel columns">
      <Readout label="Time" value="48" unit="min" />
      <Readout label="Sets" value="18" />
    </div>
    <div class="panel columns">
      <Readout label="Squat" value="222" unit="lb" caption="190 × 5" pr />
      <Readout label="Calories" />
    </div>
  </div>

  <h3 class="section">TickRuler: each tier, Unranked, no bodyweight, no sets</h3>
  <div class="panels">
    {#each trophies as t (t.name)}<div class="panel"><TickRuler {...t} /></div>{/each}
  </div>

  <h3 class="section">TickRuler: tier-up (plays once)</h3>
  <div class="panels">
    {#key tierUpRun}<div class="panel"><TickRuler name="Bench press" fromLb={194} e1rmLb={201} bodyweightLb={BW} tiers={[0.75, 1, 1.25, 1.5, 1.75]} /></div>{/key}
  </div>
  <div class="replay"><Button size="small" onclick={() => (tierUpRun += 1)}>Play the tier-up again</Button></div>

  <h3 class="section">Trophy art: line art, then pixels</h3>
  <div class="panels">
    {#each [TrophyGlyph, TrophySprite] as Art}
      <div class="panel art">
        {#each tierNames as name, i (name)}
          <div style:color={tierColor(i < 5 ? i : -1)}><Art size={32} /><span class="caption">{name}</span></div>
        {/each}
      </div>
    {/each}
  </div>

  <h3 class="section">WeekChart: an empty week, before today's workout, after it, a missed day, two in a day, a long one</h3>
  <div class="panels">
    <div class="panel week-card">
      <WeekChart days={week(['.', '.', '.', '.', '.', 'p', '.'], 5)} />
      <div class="columns split"><Readout label="Sessions" value="0 / 3" /><Readout label="Time" value="0" unit="min" /></div>
    </div>
    <div class="panel week-card">
      <WeekChart days={week(['.', '51', '.', '46', '.', 'p', '.'], 5)} onselect={() => {}} selectable={(date) => date <= D} />
      <div class="columns split"><Readout label="Sessions" value="2 / 3" /><Readout label="Time" value="97" unit="min" /></div>
    </div>
    <div class="panel"><WeekChart days={week(['.', '51', '.', '46', '.', '48', '.'], 5)} /></div>
    <div class="panel"><WeekChart days={week(['.', '51', '.', 'm', 'p', '.', '.'], 4)} /></div>
    <div class="panel"><WeekChart days={week(['.', '45+20', '.', '0', '.', '.', '.'], 4)} /></div>
    <div class="panel"><WeekChart days={week(['30', '.', '.', '95', '.', '.', 'p'], 4)} /></div>
  </div>

  <h3 class="section">SetRuler: planned, 1 set done, mixed reps, holds, many sets</h3>
  <div class="panels">
    {#each [{ reps: [5, 5, 5] }, { reps: [5, 5, 5], done: 1 }, { reps: [5, 5, 12], done: 2 }, { reps: [0, 0, 0] }, { reps: Array.from({ length: 12 }, () => 3), done: 5 }] as r, i (i)}<div class="panel"><SetRuler {...r} /></div>{/each}
  </div>

  <h3 class="section">RepTicks</h3>
  <div class="panels">
    <div class="panel tick-states">
      {#each [
        { label: 'Planned', p: { target: 5 } },
        { label: 'Done', p: { target: 5, reps: 5, done: true } },
        { label: 'Fewer reps', p: { target: 8, reps: 6, done: true } },
        { label: 'Extra reps', p: { target: 8, reps: 10, done: true } },
        { label: 'Skipped', p: { target: 5, skipped: true } },
        { label: 'Drop set, 4 strict', p: { target: 8, reps: 8, strict: 4, done: true } },
      ] as t (t.label)}
        <div><span class="colon-label">{t.label}</span><RepTicks {...t.p} /></div>
      {/each}
    </div>
  </div>

  <h3 class="section">ChartHeader: e1RM, top set, PR now, no data</h3>
  <div class="panels">
    <div class="panel"><ChartHeader now="216" unit="lb" next="Gold at 238" /></div>
    <div class="panel"><ChartHeader now="180 × 5" nextLabel="Best" next="185 × 5" /></div>
    <div class="panel"><ChartHeader now="185 × 5" pr nextLabel="Last best" next="180 × 5" /></div>
    <div class="panel"><ChartHeader /></div>
  </div>

  <h3 class="section">Charts</h3>
  <ChartCard title="Squat">
    <ChartHeader now="216" unit="lb" next="Gold at 238" pr />
    <LineChart series={liftSeries} from="2026-08-13" to={D} today={D} describe={describeLift} summary={['Latest top set 185 × 5']} label="Sample squat chart. Use arrow keys to step through sessions." height={200} />
  </ChartCard>
  <ChartCard title="Bodyweight">
    <LineChart series={bwSeries} from="2026-10-28" to={D} today={D} describe={(date) => [`Average ${(bwPoints.find((p) => p.date === date)?.value ?? 0).toFixed(1)} lb`]} summary={['7-day average 158.4 lb']} yFormat={(v) => v.toFixed(1)} label="Sample bodyweight chart. Use arrow keys to step through weigh-ins." />
  </ChartCard>
  <ChartCard title="Weekly volume">
    <BarChart bars={volume} today={D} describe={(i) => [`Week ${i + 1}`, `${volume[i].value.toLocaleString('en-US')} lb`]} summary={['This week 14,070 lb']} yFormat={(v) => `${(v / 1000).toFixed(1)}k`} label="Sample weekly volume. Use arrow keys to step through weeks." />
  </ChartCard>
  <ChartCard title="Empty chart" empty="Nothing logged for Row yet. Log a session with Row to see your top set and e1RM." />

  <h3 class="section">SessionCard: PR, normal, pain noted, in progress</h3>
  <div class="stack cards">
    <SessionCard date="2026-11-11" routine="Day B" detail="46 min · 18 sets · 6,950 lb" tops={[{ name: 'Squat', set: '185 × 5', pr: true }, { name: 'Overhead press', set: '80 × 5' }]} onclick={() => {}} />
    <SessionCard date="2026-11-09" routine="Day A" detail="51 min · 17 sets · 7,120 lb" tops={[{ name: 'Deadlift', set: '245 × 5' }]} />
    <SessionCard date="2026-11-06" routine="Day C" detail="49 min · 18 sets · 6,880 lb" pain />
    <SessionCard date="2026-11-13" routine="Day C" detail="2 of 18 sets" draft onclick={() => {}} />
  </div>

  <ListGroup header="Stepper (press and hold to speed up)">
    <div class="pad row-gap">
      <Stepper label="Weight" unit="lb" step={2.5} bind:value={weight} />
      <Stepper label="Reps" placeholder={8} bind:value={reps} />
      <Stepper label="Disabled" value={3} disabled />
    </div>
  </ListGroup>

  <ListGroup header="SetRow: planned, done, edited, skipped, typo guard">
    {#each sets as s, i (s.id)}
      <SetRow
        set={s}
        weightStep={2.5}
        onchange={(next) => (sets[i] = next)}
        onskip={() => (sets[i] = { ...s, skipped: !s.skipped, done: false })}
        onremove={() => toasts.show('Set removed', { undo: () => {} })}
      />
    {/each}
  </ListGroup>

  <ListGroup header="SetRow: other kinds">
    {#each others as o (o.set.id)}
      <SetRow set={o.set} kind={o.kind} />
    {/each}
  </ListGroup>

  <ListGroup header="SetRow: editor open">
    <SetRow set={{ ...base, id: 'e1', setNo: 2 }} expanded onskip={() => {}} onremove={() => {}} />
  </ListGroup>

  <ListGroup header="ListRow" footer="A footer explains the group in one sentence.">
    <ListRow label="Plain row" value="42" />
    <ListRow label="With detail" detail="Second line of detail" onclick={() => {}} />
    <ListRow label="Link row" href="#/kitchen-sink" value="3" />
    <ListRow label="Accent action" tone="accent" onclick={() => {}} chevron={false} />
    <ListRow label="Destructive action" tone="danger" onclick={() => {}} chevron={false} />
    <ListRow label="With a switch">
      {#snippet trailing()}<Switch label="With a switch" bind:checked={on} />{/snippet}
    </ListRow>
    <ListRow label="Disabled switch">
      {#snippet trailing()}<Switch label="Disabled switch" disabled />{/snippet}
    </ListRow>
  </ListGroup>

  <ListGroup header="SegmentedControl">
    <div class="pad stack">
      <SegmentedControl label="Range" bind:value={range} options={[{ value: '4w', label: '4W' }, { value: '3m', label: '3M' }, { value: 'all', label: 'All' }]} />
      <SegmentedControl label="Effort" bind:value={effort} options={Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: String(i + 1) }))} />
    </div>
  </ListGroup>

  <ListGroup header="TextField">
    <div class="pad stack">
      <TextField label="Name" bind:value={name} />
      <TextField label="Calories" inputmode="numeric" placeholder="Optional" />
    </div>
  </ListGroup>

  <h3 class="section">Banner</h3>
  <Banner title="Back up your log" message="Last export was 9 days ago." actionLabel="Export" onaction={() => {}} ondismiss={() => {}} />
  <Banner tone="warning" title="Missed reps two weeks running" message="Try 10% lighter next time?" actionLabel="Accept" onaction={() => {}} ondismiss={() => {}} />
  <Banner tone="danger" title="Couldn't read that file" message="Nothing was imported. Your data is safe." />

  <ListGroup header="EmptyState">
    <EmptyState message="No workouts yet." actionLabel="Log today" onaction={() => {}} />
  </ListGroup>

  <h3 class="section">Toast</h3>
  <div class="stack toasts">
    <Toast message="Set removed" onundo={() => {}} ondismiss={() => {}} />
    <Toast message="Workout saved" />
    <Toast tone="error" message="Couldn't save that set. Data already saved is safe. Try again." ondismiss={() => {}} />
    <Button onclick={() => toasts.show('Sample toast with Undo', { undo: () => toasts.show('Undone') })}>Show a live toast</Button>
  </div>

  <h3 class="section">TabBar, over a list scrolled under it</h3>
  <div class="tabbar-demo">
    <div class="behind" aria-hidden="true">
      <p class="num">Squat 190 × 5</p><p class="num">Bench press 150 × 5</p><p class="num">Row 95 × 8</p>
    </div>
    <TabBar
      active={tab}
      onselect={(id) => (tab = id)}
      tabs={[
        { id: 'home', label: 'Home', icon: House },
        { id: 'progress', label: 'Progress', icon: ChartLine },
        { id: 'history', label: 'History', icon: History },
        { id: 'settings', label: 'Settings', icon: Settings },
      ]}
    />
  </div>

  <h3 class="section">Sheet</h3>
  <div class="row-gap">
    <Button onclick={() => (bottomOpen = true)}>Open bottom sheet</Button>
    <Button onclick={() => (fullOpen = true)}>Open full sheet</Button>
  </div>
</div>

{#if bottomOpen}
  <Sheet title="Add exercise" onclose={() => (bottomOpen = false)}>
    <p>Drag the handle down, tap the backdrop or press Escape to close.</p>
    <ListGroup>
      <ListRow label="Sample exercise A" onclick={() => (bottomOpen = false)} />
      <ListRow label="Sample exercise B" onclick={() => (bottomOpen = false)} />
    </ListGroup>
  </Sheet>
{/if}
{#if fullOpen}
  <Sheet title="Sample log" variant="full" onclose={() => (fullOpen = false)}>
    {#snippet trailing()}<Button size="small" variant="primary" onclick={() => (fullOpen = false)}>Finish</Button>{/snippet}
    <EmptyState message="A full-screen sheet, like the Log sheet." />
  </Sheet>
{/if}

<style>
  .back { display: inline-flex; align-items: center; min-height: 44px; color: var(--text); text-decoration: none; }
  .intro { margin: var(--gap-1) 0 var(--gap-4); }
  .pad { padding: var(--gap-2) var(--space); }
  .section { margin: var(--gap-5) 0 var(--gap-2); padding: 0 var(--space); font-size: 0.8125rem; font-weight: 400; color: var(--text-2); }
  .demo-head .title-row { display: flex; align-items: center; justify-content: space-between; gap: var(--gap-3); margin-top: var(--gap-1); }
  .buttons { gap: var(--gap-2); }
  .plan-rest { padding-block: var(--gap-1); }
  .columns { display: grid; grid-template-columns: 1fr 1fr; }
  .columns > :global(:last-child) { padding-left: var(--space); border-left: 1px dashed var(--tick); }
  .week-card { display: flex; flex-direction: column; gap: var(--gap-2); }
  .split { grid-template-columns: 2fr 3fr; margin-top: var(--gap-2); padding-top: var(--gap-3); border-top: 0.5px solid var(--separator); }
  .replay { margin: var(--gap-2) 0 0; }
  .art { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--gap-3); }
  .art > div { display: flex; flex-direction: column; align-items: center; gap: var(--gap-2); }
  .tick-states { display: flex; flex-direction: column; gap: var(--gap-3); }
  .tick-states > div { display: flex; align-items: center; justify-content: space-between; }
  .cards { margin-bottom: var(--gap-4); }
  .toasts { margin-bottom: var(--gap-4); }
  /* Show the tab bar in place instead of fixed to the screen bottom, over some rows, so the material shows. */
  .tabbar-demo { position: relative; height: 128px; margin-bottom: var(--gap-4); transform: translateZ(0); overflow: hidden; border-radius: var(--radius-card); background: var(--bg); }
  /* The rows sit where the bar is, so the material has something to cover. */
  .behind { position: absolute; left: 0; right: 0; bottom: 0; padding: 0 var(--space); font-size: 1.375rem; font-weight: 600; }
  .behind p { margin: 0 0 var(--gap-1); }
</style>

// Server-render the primitives to check their markup: states, labels and roles.
import { describe, expect, test } from 'vitest';
import { render } from 'svelte/server';
import type { LoggedSet } from '../db/types';
import Banner from './Banner.svelte';
import ChartHeader from './ChartHeader.svelte';
import EmptyState from './EmptyState.svelte';
import ListRow from './ListRow.svelte';
import Readout from './Readout.svelte';
import RepTicks from './RepTicks.svelte';
import SegmentedControl from './SegmentedControl.svelte';
import SessionCard from './SessionCard.svelte';
import SetRow from './SetRow.svelte';
import SetRuler from './SetRuler.svelte';
import Stepper from './Stepper.svelte';
import Switch from './Switch.svelte';
import TickRuler from './TickRuler.svelte';
import Toast from './Toast.svelte';
import WeekChart from './WeekChart.svelte';

const set: LoggedSet = {
  id: 's1', sessionId: 'x', exerciseId: 'e', order: 0, setNo: 2,
  targetWeightLb: 135, targetReps: 5, done: false, skipped: false,
};

describe('SetRow', () => {
  test('planned shows the target and offers done as planned', () => {
    const { body } = render(SetRow, { props: { set } });
    expect(body).toContain('135 lb × 5');
    expect(body).toContain('aria-pressed="false"');
    expect(body).toContain('mark done as planned');
    expect(body).toContain('class="setrow planned');
  });
  test('edited and skipped are labelled', () => {
    expect(render(SetRow, { props: { set: { ...set, done: true, weightLb: 140, reps: 5 } } }).body).toContain('Edited');
    expect(render(SetRow, { props: { set: { ...set, skipped: true } } }).body).toContain('Skipped');
  });
  test('typo guard asks "Did you mean"', () => {
    const { body } = render(SetRow, { props: { set: { ...set, done: true, weightLb: 1350, reps: 5 } } });
    expect(body).toContain('Did you mean 135 lb?');
  });
  test('expanded editor has steppers and set actions', () => {
    const { body } = render(SetRow, { props: { set, expanded: true, onskip: () => {}, onremove: () => {} } });
    expect(body).toContain('Decrease Weight');
    expect(body).toContain('Skip set');
    expect(body).toContain('Remove set');
  });
});

describe('other primitives', () => {
  test('Stepper labels both buttons', () => {
    const { body } = render(Stepper, { props: { label: 'Reps', value: 5 } });
    expect(body).toContain('aria-label="Decrease Reps"');
    expect(body).toContain('aria-label="Increase Reps"');
    expect(body).toContain('value="5"');
  });
  test('SegmentedControl is a radio group', () => {
    const { body } = render(SegmentedControl, { props: { label: 'Range', value: 'b', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] } });
    expect(body).toContain('role="radiogroup"');
    expect(body.match(/aria-checked="true"/g)?.length).toBe(1);
  });
  test('Switch exposes its state', () => {
    expect(render(Switch, { props: { label: 'Auto-increase', checked: true } }).body).toContain('aria-checked="true"');
  });
  test('Toast shows Undo only with a handler', () => {
    expect(render(Toast, { props: { message: 'Set removed', onundo: () => {} } }).body).toContain('Undo');
    expect(render(Toast, { props: { message: 'Saved' } }).body).not.toContain('Undo');
  });
  test('Banner, EmptyState and ListRow render their text', () => {
    expect(render(Banner, { props: { title: 'Back up your log', actionLabel: 'Export', onaction: () => {} } }).body).toContain('Export');
    expect(render(EmptyState, { props: { message: 'No workouts yet.' } }).body).toContain('No workouts yet.');
    expect(render(ListRow, { props: { label: 'Routines', href: '#/settings/routines' } }).body).toContain('href="#/settings/routines"');
  });
});

describe('data graphics', () => {
  const tiers: [number, number, number, number, number] = [1, 1.25, 1.5, 1.75, 2];
  const count = (body: string, re: RegExp) => body.match(re)?.length ?? 0;

  test('TickRuler writes the tier, the distance to the next one, and a label that adds up', () => {
    const { body } = render(TickRuler, { props: { name: 'Squat', e1rmLb: 93, bodyweightLb: 158.4, tiers: [0.5, 0.6, 0.75, 0.9, 1.05] } });
    expect(body).toContain('Bronze');
    expect(body).toContain('3 lb to Silver');
    expect(body).toContain('>96<');
  });
  test('TickRuler covers Unranked, Diamond, no bodyweight and no sets', () => {
    expect(render(TickRuler, { props: { name: 'Squat', e1rmLb: 135, bodyweightLb: 158.4, tiers } }).body).toContain('Unranked');
    expect(render(TickRuler, { props: { name: 'Squat', e1rmLb: 331, bodyweightLb: 158.4, tiers } }).body).toContain('Top tier');
    expect(render(TickRuler, { props: { name: 'Squat', e1rmLb: 169, tiers } }).body).toContain('Add bodyweight to rank');
    expect(render(TickRuler, { props: { name: 'Squat', bodyweightLb: 158.4, tiers } }).body).toContain('Log Squat to rank');
  });
  test('RepTicks splits strict from banded reps and shows the missed ones', () => {
    const drop = render(RepTicks, { props: { target: 8, reps: 8, strict: 5, done: true } }).body;
    expect(count(drop, /tick solid/g)).toBe(5);
    expect(count(drop, /tick banded/g)).toBe(3);
    const short = render(RepTicks, { props: { target: 8, reps: 6, done: true } }).body;
    expect(count(short, /tick short/g)).toBe(2);
    expect(count(render(RepTicks, { props: { target: 5 } }).body, /tick planned/g)).toBe(5);
  });
  test('SetRuler numbers each set and ticks the reps between', () => {
    const { body } = render(SetRuler, { props: { reps: [5, 5, 8] } });
    expect(count(body, /class="no num/g)).toBe(3);
    expect(count(body, /class="rep/g)).toBe(4 + 4 + 7);
    expect(count(render(SetRuler, { props: { reps: [0, 0] } }).body, /class="rep/g)).toBe(0);
    expect(count(render(SetRuler, { props: { reps: [5, 5, 5], done: 2 } }).body, /class="set[^"]*done/g)).toBe(2);
  });
  test('WeekChart draws a line per workout, scaled to its length, and names every day', () => {
    const day = { letter: 'M', isToday: false, minutes: [] as number[], planned: false, missed: false };
    const { body } = render(WeekChart, { props: { days: [
      { ...day, date: '2026-11-09', minutes: [45, 90] },
      { ...day, date: '2026-11-11', missed: true },
      { ...day, date: '2026-11-13', isToday: true, planned: true },
    ] } });
    expect(body).toContain('Mon Nov 9, 2 workouts logged, 45 min and 90 min');
    expect(body).toContain('Wed Nov 11, planned workout missed');
    expect(body).toContain('Fri Nov 13, today, routine planned');
    expect(body).toContain('>90 min<');
    expect(body).toContain('height: 50%');
    expect(body).toContain('height: 100%');
  });
  test('Readout and ChartHeader show a dash without a value, and write PR out', () => {
    expect(render(Readout, { props: { label: 'Calories', unit: 'kcal' } }).body).toContain('—');
    expect(render(Readout, { props: { label: 'Calories', unit: 'kcal' } }).body).not.toContain('kcal');
    expect(render(Readout, { props: { label: 'Squat', value: '222', pr: true } }).body).toContain('PR');
    expect(render(ChartHeader, { props: {} }).body).toContain('—');
  });
  test('SessionCard shows what was lifted and flags', () => {
    const { body } = render(SessionCard, { props: { date: '2026-11-11', routine: 'Day B', tops: [{ name: 'Squat', set: '185 × 5', pr: true }], pain: true } });
    expect(body).toContain('185 × 5');
    expect(body).toContain('Pain noted');
  });
});

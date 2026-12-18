import { describe, expect, test } from 'vitest';
import type { PlanLine, Routine, Session } from '../../db/types';
import {
  changeText, homeExtras, lastFinished, lastText, leadReading, lineExtras, missedSession, needsBackup, nextSession, planText, prSummary,
  recapDetail, resultText, resumeDraft, splitPlan, stallText, stripTarget, topSets, weekStrip, weekSummary, weekSummaryText,
} from './home';

// Made-up sample data only.
const DAY = 86_400_000;
const now = Date.UTC(2026, 10, 5, 12);

test('backup banner after 7 days, or after the first workout if never exported', () => {
  expect(needsBackup(now - 3 * DAY, true, now)).toBe(false);
  expect(needsBackup(now - 8 * DAY, true, now)).toBe(true);
  expect(needsBackup(undefined, false, now)).toBe(false);
  expect(needsBackup(undefined, true, now)).toBe(true);
});

test('week strip marks today, finished days and planned weekdays', () => {
  const strip = weekStrip(
    '2026-11-05',
    [{ date: '2026-11-03', status: 'done' }, { date: '2026-11-04', status: 'draft' }],
    [rt('A', 4), rt('B', 6), rt('C', 5, 0, true)],
  );
  expect(strip.map((d) => d.letter).join('')).toBe('SMTWTFS');
  expect(strip.find((d) => d.isToday)?.date).toBe('2026-11-05');
  expect(strip.filter((d) => d.done).map((d) => d.date)).toEqual(['2026-11-03']);
  expect(strip.filter((d) => d.planned).map((d) => d.date)).toEqual(['2026-11-05', '2026-11-07']);
  expect(strip.filter((d) => d.missed)).toEqual([]);
});

test('week strip lists the minutes of each finished workout per day, in the order they started', () => {
  const strip = weekStrip('2026-11-05', [
    { date: '2026-11-03', status: 'done', durationMin: 30, startedAt: 2 },
    { date: '2026-11-03', status: 'done', durationMin: 45, startedAt: 1 },
    { date: '2026-11-04', status: 'done' },
    { date: '2026-11-05', status: 'draft', durationMin: 10 },
  ], []);
  expect(strip.map((d) => d.minutes)).toEqual([[], [], [45, 30], [0], [], [], []]);
});

describe('week strip: missed days', () => {
  const missedDays = (today: string, sessions: Session[], routines = plan) => weekStrip(today, sessions, routines).filter((d) => d.missed).map((d) => d.date);

  test('a planned day that passed without a workout is missed, and no longer counts as planned', () => {
    const strip = weekStrip('2026-11-05', [done('2026-10-30', 'C')], plan);
    expect(strip.filter((d) => d.missed).map((d) => d.date)).toEqual(['2026-11-02', '2026-11-04']);
    expect(strip.filter((d) => d.planned).map((d) => d.date)).toEqual(['2026-11-06']);
  });

  test('today is never missed, and neither is a day with any finished workout', () => {
    expect(missedDays('2026-11-04', [done('2026-10-30', 'C'), done('2026-11-02')])).toEqual([]);
  });

  test('a routine made up later that week clears its missed day', () => {
    expect(missedDays('2026-11-05', [done('2026-10-30', 'C'), done('2026-11-03', 'A')])).toEqual(['2026-11-04']);
  });

  test('nothing is missed before the first finished workout, or for archived routines', () => {
    expect(missedDays('2026-11-05', [])).toEqual([]);
    expect(missedDays('2026-11-05', [done('2026-11-03', 'B')])).toEqual(['2026-11-04']);
    expect(missedDays('2026-11-05', [done('2026-10-30', 'C')], [rt('A', 1, 0, true)])).toEqual([]);
  });
});

test('extras switches default to on', () => {
  expect(homeExtras(undefined)).toEqual({ change: true, lastResult: true, stall: true });
  expect(homeExtras({ homeExtras: { stall: false } })).toEqual({ change: true, lastResult: true, stall: false });
});

// A Mon/Wed/Fri plan. 2026-11-02 is a Monday.
const rt = (id: string, weekday: number | undefined, order = 0, archived = false): Routine => ({ id, name: id, weekday, order, archived, items: [] });
const plan = [rt('A', 1), rt('B', 3), rt('C', 5)];
const done = (date: string, routineId?: string, extra: Partial<Session> = {}): Session => ({
  id: `s-${date}-${routineId}`, date, routineId, status: 'done', startedAt: Date.parse(`${date}T10:00:00`), painFlag: false, note: '', ...extra,
});

describe('missed session', () => {
  test('offers the planned day skipped since the last finished workout', () => {
    // Did A on Monday, skipped B on Wednesday, today is Friday (C).
    expect(missedSession('2026-11-06', plan, [done('2026-11-02', 'A')])).toMatchObject({ routine: { id: 'B' }, date: '2026-11-04' });
  });

  test('nothing when the last planned day was done, or something was finished since, or today', () => {
    expect(missedSession('2026-11-06', plan, [done('2026-11-02', 'A'), done('2026-11-04', 'B')])).toBeUndefined();
    // A workout on Thursday (unplanned) counts as finished since Wednesday.
    expect(missedSession('2026-11-06', plan, [done('2026-11-02', 'A'), done('2026-11-05')])).toBeUndefined();
    expect(missedSession('2026-11-06', plan, [done('2026-11-02', 'A'), done('2026-11-06', 'C')])).toBeUndefined();
  });

  test('nothing before the first finished workout, and drafts do not count as finished', () => {
    expect(missedSession('2026-11-06', plan, [])).toBeUndefined();
    expect(missedSession('2026-11-06', plan, [{ ...done('2026-11-02', 'A'), status: 'draft' }])).toBeUndefined();
  });

  test('picks the most recent missed day, skips today\'s own routine, and looks back at most a week', () => {
    // Last finished the Friday before; Monday and Wednesday both missed: offer Wednesday's B.
    expect(missedSession('2026-11-06', plan, [done('2026-10-30', 'C')])).toMatchObject({ routine: { id: 'B' } });
    // Same routine on Mon and Fri: Monday's miss is not offered on Friday.
    const twice = [rt('A', 1), rt('A2', 3, 0, true), { ...rt('A', 5) }];
    expect(missedSession('2026-11-06', twice, [done('2026-10-30', 'A')])).toBeUndefined();
    // Last workout three weeks ago: only the past week is searched, newest first.
    expect(missedSession('2026-11-06', plan, [done('2026-10-16', 'C')])).toMatchObject({ date: '2026-11-04' });
    expect(missedSession('2026-11-06', plan, [done('2026-10-16', 'C')], 1)).toBeUndefined();
  });

  test('archived routines are never offered', () => {
    expect(missedSession('2026-11-06', [rt('A', 1), rt('B', 3, 0, true), rt('C', 5)], [done('2026-11-02', 'A')])).toBeUndefined();
  });
});

test('next session is the next planned day within a week', () => {
  expect(nextSession('2026-11-06', plan)).toMatchObject({ routine: { id: 'A' }, date: '2026-11-09' });
  expect(nextSession('2026-11-02', plan)).toMatchObject({ routine: { id: 'B' }, date: '2026-11-04' });
  expect(nextSession('2026-11-02', [rt('X', undefined)])).toBeUndefined();
  // Two routines on one weekday: the first by order, like routineForDate.
  expect(nextSession('2026-11-02', [rt('late', 3, 2), rt('early', 3, 1)])?.routine.id).toBe('early');
});

test('last finished and the draft to resume are the newest', () => {
  const sessions = [done('2026-11-02', 'A'), done('2026-11-04', 'B'), done('2026-10-28', 'B'), { ...done('2026-11-06', 'C'), status: 'draft' as const }];
  expect(lastFinished(sessions)?.date).toBe('2026-11-04');
  expect(lastFinished(sessions, 'A')?.date).toBe('2026-11-02');
  expect(lastFinished(sessions, 'C')).toBeUndefined();
  expect(resumeDraft(sessions)?.routineId).toBe('C');
  expect(resumeDraft(sessions.filter((s) => s.status === 'done'))).toBeUndefined();
});

test('week summary counts sessions against planned days and sums minutes', () => {
  const sessions = [done('2026-11-02', 'A', { durationMin: 50 }), done('2026-11-04', 'B', { durationMin: 45 }), done('2026-10-31', 'C', { durationMin: 60 })];
  const w = weekSummary('2026-11-05', sessions, plan);
  expect(w).toEqual({ done: 2, planned: 3, minutes: 95 });
  expect(weekSummaryText(w)).toBe('2 of 3 sessions · 95 min');
  expect(weekSummaryText(weekSummary('2026-11-05', [], []))).toBe('0 sessions · 0 min');
});

test('strip taps open a finished workout or preview a future plan', () => {
  const sessions = [done('2026-11-02', 'A')];
  expect(stripTarget('2026-11-02', '2026-11-05', sessions, plan)).toEqual({ open: 's-2026-11-02-A' });
  expect(stripTarget('2026-11-04', '2026-11-05', sessions, plan)).toBeUndefined();
  expect(stripTarget('2026-11-06', '2026-11-05', sessions, plan)).toEqual({ plan: { date: '2026-11-06', routineId: 'C' } });
  expect(stripTarget('2026-11-07', '2026-11-05', sessions, plan)).toBeUndefined();
});

// Plan lines.
const lift = (w: number | undefined, reps: number[], extra: Partial<PlanLine> = {}): PlanLine => ({
  exerciseId: 'sq', kind: 'barbell', item: { exerciseId: 'sq', sets: reps.length, reps: reps[0] },
  sets: reps.map((r, i) => ({ exerciseId: 'sq', setNo: i + 1, targetWeightLb: w, weightLb: w, targetReps: r, reps: r, done: false, skipped: false })),
  ...extra,
});
const last = (w: number | undefined, reps: number[], targetReps = reps[0]) => ({
  sessionId: 'old', date: '2026-11-02',
  sets: reps.map((r, i) => ({ id: `l${i}`, sessionId: 'old', exerciseId: 'sq', order: 0, setNo: i + 1, weightLb: w, targetWeightLb: w, targetReps, reps: r, done: true, skipped: false })),
});

describe('plan lines', () => {
  test('plan text for lifts, bodyweight, holds and runs', () => {
    expect(planText(lift(225, [5, 5, 5]))).toBe('3 × 5 @ 225 lb');
    expect(planText(lift(undefined, [8, 8]))).toBe('2 × 8');
    expect(planText(lift(132.5, [5]))).toBe('1 × 5 @ 132.5 lb');
    const hold: PlanLine = { exerciseId: 'h', kind: 'hold', item: { exerciseId: 'h', sets: 2, reps: 40 }, sets: [1, 2].map((n) => ({ exerciseId: 'h', setNo: n, holdSec: 40, done: false, skipped: false })) };
    expect(planText(hold)).toBe('2 × 40 s');
    const run: PlanLine = { exerciseId: 'r', kind: 'run', item: { exerciseId: 'r', sets: 1, reps: 1 }, sets: [{ exerciseId: 'r', setNo: 1, distanceM: 2414, done: false, skipped: false }] };
    expect(planText(run)).toBe('1.5 mi');
    const intervals: PlanLine = {
      exerciseId: 'r', kind: 'run', item: { exerciseId: 'r', sets: 6, reps: 1, distanceM: 400, targetTimeSec: 90, targetTimeMaxSec: 100 },
      sets: Array.from({ length: 6 }, (_, i) => ({ exerciseId: 'r', setNo: i + 1, distanceM: 400, timeSec: 90, done: false, skipped: false })),
    };
    expect(planText(intervals)).toBe('6 × 400 m · 1:30–1:40');
    expect(planText({ ...intervals, item: { ...intervals.item, targetTimeSec: undefined } })).toBe('6 × 400 m');
    expect(planText({ ...lift(1, [1]), kind: 'checklist' })).toBe('');
  });

  test('lead reading: heaviest weight, else reps, hold or distance; nothing for checklists', () => {
    expect(leadReading(lift(225, [5, 5, 5]))).toEqual({
      value: '225', unit: 'lb', columns: [{ label: 'Sets', value: '3' }, { label: 'Reps', value: '5' }], detail: undefined, reps: [5, 5, 5],
    });
    // Sets that differ: no single rep count, and the full list is written out.
    const mixed = leadReading(lift(225, [5, 5, 8]));
    expect(mixed?.columns).toEqual([{ label: 'Sets', value: '3' }]);
    expect(mixed?.detail).toBe('2 × 5 @ 225 lb, 1 × 8 @ 225 lb');
    expect(leadReading(lift(undefined, [8, 8]))).toMatchObject({ value: '8', unit: 'reps', columns: [{ label: 'Sets', value: '2' }] });
    const hold: PlanLine = { exerciseId: 'h', kind: 'hold', item: { exerciseId: 'h', sets: 2, reps: 40 }, sets: [40, 30].map((holdSec, i) => ({ exerciseId: 'h', setNo: i + 1, holdSec, done: false, skipped: false })) };
    expect(leadReading(hold)).toMatchObject({ value: '40', unit: 's', detail: '1 × 40 s, 1 × 30 s', reps: [0, 0] });
    const run: PlanLine = { exerciseId: 'r', kind: 'run', item: { exerciseId: 'r', sets: 1, reps: 1 }, sets: [{ exerciseId: 'r', setNo: 1, distanceM: 2414, done: false, skipped: false }] };
    expect(leadReading(run)).toMatchObject({ value: '1.5', unit: 'mi', columns: [] });
    const intervals: PlanLine = {
      exerciseId: 'r', kind: 'run', item: { exerciseId: 'r', sets: 6, reps: 1, distanceM: 400, targetTimeSec: 90, targetTimeMaxSec: 100 },
      sets: Array.from({ length: 6 }, (_, i) => ({ exerciseId: 'r', setNo: i + 1, distanceM: 400, done: false, skipped: false })),
    };
    expect(leadReading(intervals)).toMatchObject({ value: '6 × 400', unit: 'm', columns: [{ label: 'Target', value: '1:30–1:40' }] });
    expect(leadReading({ ...lift(1, [1]), kind: 'checklist' })).toBeUndefined();
    expect(leadReading(lift(225, []))).toBeUndefined();
  });

  test('change vs last time shows only increases: weight first, else reps at the same weight', () => {
    expect(changeText(lift(215, [5, 5, 5], { last: last(210, [5, 5, 5]) }))).toBe('+5 lb');
    expect(changeText(lift(210, [9, 9], { last: last(210, [8, 8]) }))).toBe('+1 rep');
    expect(changeText(lift(210, [10, 10], { last: last(210, [8, 8]) }))).toBe('+2 reps');
    // Rep range topped out: weight up, reps reset; the weight is the change.
    expect(changeText(lift(215, [8, 8], { last: last(210, [12, 12]) }))).toBe('+5 lb');
    // Held after a miss (target reps unchanged), a deload, or no history: nothing.
    expect(changeText(lift(210, [5, 5, 5], { last: last(210, [5, 5, 4], 5) }))).toBeUndefined();
    expect(changeText(lift(190, [5, 5, 5], { last: last(210, [5, 5, 5]) }))).toBeUndefined();
    expect(changeText(lift(210, [5, 5, 5]))).toBeUndefined();
    // Bodyweight lifts with no weight compare reps.
    expect(changeText(lift(undefined, [9], { kind: 'bodyweight', last: last(undefined, [8]) }))).toBe('+1 rep');
  });

  test('last result and stall flag', () => {
    expect(lastText(lift(210, [5], { last: last(210, [5, 5, 4]) }))).toBe('last: 210 × 5,5,4');
    expect(resultText('barbell', [{ weightLb: 210, reps: 5 }, { weightLb: 210, reps: 5 }, { weightLb: 190, reps: 8 }])).toBe('210 × 5,5 · 190 × 8');
    expect(resultText('bodyweight', [{ reps: 8 }, { reps: 7 }])).toBe('8,7');
    expect(resultText('hold', [{ holdSec: 40 }, { holdSec: 35 }])).toBe('40,35 s');
    expect(lastText(lift(210, [5]))).toBeUndefined();
    expect(lastText({ kind: 'run', last: last(1, [1]) })).toBeUndefined();

    expect(stallText({ stall: { exerciseId: 'sq', stalled: true, weeks: 2, lastWeightLb: 200, suggestedWeightLb: 180 } })).toBe('Stalled 2 weeks · try 180 lb');
    expect(stallText({ stall: { exerciseId: 'sq', stalled: true, weeks: 2 } })).toBe('Stalled 2 weeks · consider a deload');
    expect(stallText({ stall: { exerciseId: 'sq', stalled: false, weeks: 1 } })).toBeUndefined();
  });

  test('each extra follows its own switch', () => {
    const line = lift(215, [5, 5, 5], { last: last(210, [5, 5, 5]), stall: { exerciseId: 'sq', stalled: true, weeks: 2, suggestedWeightLb: 190 } });
    expect(lineExtras(line, { change: true, lastResult: true, stall: true })).toEqual({ change: '+5 lb', last: 'last: 210 × 5,5,5', stall: 'Stalled 2 weeks · try 190 lb' });
    expect(lineExtras(line, { change: false, lastResult: true, stall: false })).toEqual({ change: undefined, last: 'last: 210 × 5,5,5', stall: undefined });
  });

  test('the plan shows four lines, then "+N more" until expanded', () => {
    const lines = [1, 2, 3, 4, 5, 6];
    expect(splitPlan(lines, false)).toEqual({ shown: [1, 2, 3, 4], more: 2 });
    expect(splitPlan(lines, true)).toEqual({ shown: lines, more: 0 });
    expect(splitPlan([1, 2, 3, 4], false)).toEqual({ shown: [1, 2, 3, 4], more: 0 });
  });
});

describe('recap', () => {
  test('top set per exercise in session order', () => {
    const kinds: Record<string, 'barbell' | 'hold' | 'run' | 'bodyweight' | 'checklist'> = { sq: 'barbell', h: 'hold', r: 'run', pu: 'bodyweight', c: 'checklist' };
    const s = (exerciseId: string, order: number, x: object) => ({ exerciseId, order, ...x });
    const tops = topSets([
      s('h', 1, { holdSec: 30 }), s('h', 1, { holdSec: 45 }),
      s('sq', 0, { weightLb: 200, reps: 8 }), s('sq', 0, { weightLb: 225, reps: 3 }), s('sq', 0, { weightLb: 225, reps: 5 }),
      s('pu', 2, { reps: 8 }), s('pu', 2, { reps: 10 }),
      s('r', 3, { distanceM: 2414, timeSec: 750 }),
      s('c', 4, {}),
    ], (id) => kinds[id]);
    expect(tops).toEqual([
      { exerciseId: 'sq', text: '225 × 5' }, { exerciseId: 'h', text: '45 s' }, { exerciseId: 'pu', text: '10 reps' }, { exerciseId: 'r', text: '1.5 mi · 12:30' },
    ]);
  });

  test('one PR line per exercise, weight first', () => {
    expect(prSummary([
      { exerciseId: 'sq', kind: 'e1rm', value: 262.4 }, { exerciseId: 'sq', kind: 'weight', value: 225 },
      { exerciseId: 'b', kind: 'e1rm', value: 180.2 }, { exerciseId: 'pu', kind: 'reps', value: 12 }, { exerciseId: 'h', kind: 'hold', value: 45 },
    ])).toEqual([
      { exerciseId: 'sq', text: '225 lb' }, { exerciseId: 'b', text: 'e1RM 180' }, { exerciseId: 'pu', text: '12 reps' }, { exerciseId: 'h', text: '45 s' },
    ]);
  });

  test('recap detail lists duration, effort and pain', () => {
    expect(recapDetail({ durationMin: 45, effort: 7, painFlag: true })).toBe('45 min · Effort 7 · Pain flagged');
    expect(recapDetail({ painFlag: false })).toBe('');
  });
});

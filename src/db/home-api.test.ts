// Read-only previews behind Home v2 (previewPlan, sessionRecap) and the Home settings switches. Made-up data only.
import { describe, expect, test } from 'vitest';
import { exerciseByName, logRoutine, makeApi } from './test-helpers';
import { SETTINGS_KEY } from './schema';
import { TABLES } from './schema';

async function snapshot(db: ReturnType<typeof makeApi>['db']) {
  const out: Record<string, unknown[]> = {};
  for (const t of TABLES) out[t] = t === 'settings' ? [await db.settings.get(SETTINGS_KEY)] : await db.table(t).toArray();
  return out;
}

describe('previewPlan', () => {
  test('matches what startSession would pre-fill, including auto-increase, and writes nothing', async () => {
    const { api, db } = makeApi();
    const [routine] = await api.listRoutines();
    const squat = await exerciseByName(api, 'Squat');
    const first = await api.startSession('2024-03-04', routine.id);
    for (const s of await api.listSets(first.id)) await api.saveSet({ ...s, weightLb: 135, targetWeightLb: 135, done: true });
    await api.finishSession(first.id, { durationMin: 40, effort: 7 });

    const before = await snapshot(db);
    const preview = await api.previewPlan('2024-03-06', routine.id);
    expect(await snapshot(db)).toEqual(before);
    expect(await api.listSessions('draft')).toEqual([]);

    const squatLine = preview.lines.find((l) => l.exerciseId === squat.id)!;
    expect(squatLine.kind).toBe('barbell');
    expect(squatLine.sets.map((s) => s.targetWeightLb)).toEqual([140, 140, 140]);
    expect(squatLine.last).toMatchObject({ sessionId: first.id, date: '2024-03-04' });
    expect(squatLine.last!.sets.map((s) => s.weightLb)).toEqual([135, 135, 135]);
    expect(squatLine.stall).toMatchObject({ stalled: false });

    // Same targets as the draft startSession then creates, line by line.
    const draft = await api.startSession('2024-03-06', routine.id);
    const sets = await api.listSets(draft.id);
    for (const [i, line] of preview.lines.entries()) {
      const own = sets.filter((s) => s.order === i);
      expect(own.map((s) => [s.exerciseId, s.targetWeightLb, s.targetReps])).toEqual(line.sets.map((s) => [s.exerciseId, s.targetWeightLb, s.targetReps]));
    }
  });

  test('derived lifts follow their source; last result is only from the same routine', async () => {
    const { api } = makeApi();
    const [routine] = await api.listRoutines();
    const squat = await exerciseByName(api, 'Squat');
    const pause = await exerciseByName(api, 'Pause squat');
    const first = await api.startSession('2024-03-04', routine.id);
    for (const s of await api.listSets(first.id)) await api.saveSet({ ...s, weightLb: 225, done: true });
    await api.finishSession(first.id, { durationMin: 40 });

    await api.saveExercise({ ...pause, derivedFrom: { exerciseId: squat.id, routineId: routine.id, pct: 80 } });
    await api.saveRoutine({ id: 'light', name: 'Light day', order: 1, archived: false, items: [{ exerciseId: pause.id, sets: 2, reps: 3 }, { exerciseId: squat.id, sets: 1, reps: 3 }] });
    const preview = await api.previewPlan('2024-03-06', 'light');
    expect(preview.lines[0].sets.map((s) => s.targetWeightLb)).toEqual([180, 180]);
    expect(preview.lines[0].last).toBeUndefined();
    // Squat was done, but in another routine: held weight, no "last" for this routine.
    expect(preview.lines[1].sets[0].targetWeightLb).toBe(225);
    expect(preview.lines[1].last).toBeUndefined();
  });

  test('flags a stall within the routine', async () => {
    const { api } = makeApi();
    const [routine] = await api.listRoutines();
    const squat = await exerciseByName(api, 'Squat');
    for (const date of ['2024-03-04', '2024-03-11']) {
      await logRoutine(api, date, routine.id, { reps: (s) => (s.exerciseId === squat.id ? 3 : s.reps) });
      const done = (await api.listSessions('done'))[0];
      for (const s of await api.listSets(done.id)) await api.saveSet({ ...s, weightLb: 200, targetWeightLb: 200 });
    }
    const line = (await api.previewPlan('2024-03-18', routine.id)).lines.find((l) => l.exerciseId === squat.id)!;
    expect(line.stall).toMatchObject({ stalled: true, weeks: 2, suggestedWeightLb: 180 });
  });

  test('throws for a routine that does not exist', async () => {
    const { api } = makeApi();
    await expect(api.previewPlan('2024-03-04', 'nope')).rejects.toThrow(/not found/);
  });
});

describe('sessionRecap', () => {
  test('returns done sets and PRs against earlier sessions only', async () => {
    const { api } = makeApi();
    const [routine] = await api.listRoutines();
    const squat = await exerciseByName(api, 'Squat');
    const set = async (sessionId: string, w: number) => {
      for (const s of await api.listSets(sessionId)) await api.saveSet({ ...s, weightLb: s.exerciseId === squat.id ? w : 50 });
    };
    const a = await logRoutine(api, '2024-03-04', routine.id);
    await set(a.session.id, 100);
    const b = await logRoutine(api, '2024-03-06', routine.id);
    await set(b.session.id, 110);
    const c = await logRoutine(api, '2024-03-08', routine.id);
    await set(c.session.id, 105);

    const first = await api.sessionRecap(a.session.id);
    expect(first?.prs).toEqual([]);
    expect(first?.sets).toHaveLength(9);
    const second = await api.sessionRecap(b.session.id);
    expect(second?.prs.filter((p) => p.exerciseId === squat.id).map((p) => p.kind).sort()).toEqual(['e1rm', 'weight']);
    expect(second?.prs.every((p) => p.exerciseId === squat.id)).toBe(true);
    expect((await api.sessionRecap(c.session.id))?.prs).toEqual([]);
  });

  test('skips skipped sets and is undefined for drafts', async () => {
    const { api } = makeApi();
    const [routine] = await api.listRoutines();
    const draft = await api.startSession('2024-03-04', routine.id);
    expect(await api.sessionRecap(draft.id)).toBeUndefined();
    const sets = await api.listSets(draft.id);
    for (const [i, s] of sets.entries()) await api.saveSet({ ...s, done: i > 0, skipped: i === 0 });
    await api.finishSession(draft.id, { durationMin: 30 });
    expect((await api.sessionRecap(draft.id))?.sets).toHaveLength(8);
  });
});

describe('Home settings switches', () => {
  test('default to on, also for a settings row saved before they existed (no schema change needed)', async () => {
    const { api, db } = makeApi();
    expect((await api.getSettings()).homeExtras).toEqual({ change: true, lastResult: true, stall: true });
    // A row as written by an earlier build: no homeExtras field at all.
    const old = (await db.settings.get(SETTINGS_KEY))!;
    delete old.homeExtras;
    await db.settings.put(old, SETTINGS_KEY);
    expect((await api.getSettings()).homeExtras).toEqual({ change: true, lastResult: true, stall: true });

    await api.updateSettings({ homeExtras: { change: false } });
    expect((await api.getSettings()).homeExtras).toEqual({ change: false, lastResult: true, stall: true });
  });

  test('travel in the JSON backup; an older backup without them imports with the defaults', async () => {
    const a = makeApi();
    await a.api.updateSettings({ homeExtras: { change: true, lastResult: false, stall: true } });
    const backup = await a.api.exportJson();
    const b = makeApi();
    await b.api.importJson(backup, 'replace');
    expect((await b.api.getSettings()).homeExtras).toEqual({ change: true, lastResult: false, stall: true });

    const file = JSON.parse(await backup.text());
    delete file.data.settings.homeExtras;
    const c = makeApi();
    await c.api.importJson(new Blob([JSON.stringify(file)]), 'replace');
    expect((await c.api.getSettings()).homeExtras).toEqual({ change: true, lastResult: true, stall: true });

    file.data.settings.homeExtras = { stall: 'yes' };
    expect((await c.api.previewImport(new Blob([JSON.stringify(file)]))).errors).toEqual(['settings.homeExtras.stall should be true or false']);
  });

  test('are a device preference, so the program file leaves them out', async () => {
    const { api } = makeApi();
    await api.updateSettings({ homeExtras: { change: false, lastResult: false, stall: false } });
    const program = JSON.parse(await (await api.exportProgram()).text());
    expect(program.settings.homeExtras).toBeUndefined();
  });
});

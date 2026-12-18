// Pure rules for the Home screen. Nothing here reads the database; HomeScreen passes in what api returns.
import type { ExerciseKind, HomeExtras, LoggedSet, PlanLine, RecapPr, Routine, Session, Settings } from '../../db/types';
import { addDays, formatClock, formatLb, metersToMiles, parseDate, weekOf } from '../../components/format';

export const BACKUP_AFTER_DAYS = 7;
const DAY_MS = 86_400_000;
/** Plan lines shown before "+N more". */
export const PLAN_PREVIEW_LINES = 4;
/** How far back a skipped planned session is still offered. */
export const MISSED_LOOKBACK_DAYS = 7;

/**
 * Backup banner: the last export is over 7 days old. Someone who never exported sees it once
 * they have finished a workout (an empty app has nothing to back up).
 */
export function needsBackup(lastExportAt: number | undefined, hasFinishedWorkout: boolean, now = Date.now()): boolean {
  if (lastExportAt === undefined) return hasFinishedWorkout;
  return now - lastExportAt > BACKUP_AFTER_DAYS * DAY_MS;
}

export function daysSince(ts: number, now = Date.now()): number {
  return Math.floor((now - ts) / DAY_MS);
}

export interface StripDay {
  date: string;
  letter: string;
  day: number;
  isToday: boolean;
  done: boolean;
  /** A routine is planned, today or later. */
  planned: boolean;
  /** A planned day that passed without its workout. */
  missed: boolean;
  /** Minutes of each workout finished that day, in the order they started (0 without a length). */
  minutes: number[];
}

/**
 * Sunday-to-Saturday strip for the current week. A past planned day is missed unless something was finished
 * that day, or its routine was made up later that week. Nothing is missed before the first finished workout.
 */
export function weekStrip(
  today: string, sessions: (Pick<Session, 'date' | 'status' | 'routineId'> & Partial<Pick<Session, 'durationMin' | 'startedAt'>>)[], routines: RoutineLike[],
): StripDay[] {
  const finished = sessions.filter((s) => s.status === 'done');
  const doneDates = new Set(finished.map((s) => s.date));
  const firstDone = [...doneDates].sort()[0];
  const days = weekOf(today);
  return days.map((date, i) => {
    const routine = routineOnWeekday(routines, i);
    const done = doneDates.has(date);
    const madeUp = !!routine && finished.some((s) => s.routineId === routine.id && s.date > date && s.date <= days[6]);
    return {
      date,
      letter: 'SMTWTFS'[i],
      day: parseDate(date).getDate(),
      isToday: date === today,
      done,
      planned: !!routine && date >= today,
      missed: !!routine && date < today && !done && !madeUp && firstDone !== undefined && date > firstDone,
      minutes: finished.filter((s) => s.date === date).sort((a, b) => (a.startedAt ?? 0) - (b.startedAt ?? 0)).map((s) => s.durationMin ?? 0),
    };
  });
}

/** The three plan extras from Settings; a missing switch is on. */
export function homeExtras(settings: Pick<Settings, 'homeExtras'> | undefined): HomeExtras {
  const s = settings?.homeExtras;
  return { change: s?.change ?? true, lastResult: s?.lastResult ?? true, stall: s?.stall ?? true };
}

// ---------------------------------------------------------------------------
// Which routine when
// ---------------------------------------------------------------------------

type RoutineLike = Pick<Routine, 'id' | 'weekday' | 'archived' | 'order'>;
const newestFirst = <T extends Pick<Session, 'date' | 'startedAt'>>(a: T, b: T) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt;

/** The routine planned on a weekday, the same rule as api.routineForDate: the first active one by order. */
export function routineOnWeekday<R extends RoutineLike>(routines: R[], weekday: number): R | undefined {
  return routines.filter((r) => !r.archived && r.weekday === weekday).sort((a, b) => a.order - b.order)[0];
}

const weekdayOf = (iso: string) => parseDate(iso).getDay();

export interface DatedRoutine<R> { routine: R; date: string }

/**
 * Missed-session offer: the most recent planned day, after the last finished workout and before today
 * (within MISSED_LOOKBACK_DAYS), whose routine is not today's. Nothing before the first finished workout,
 * and nothing once a workout is finished today. Home also hides it while a workout is in progress.
 */
export function missedSession<R extends RoutineLike>(
  today: string, routines: R[], finished: Pick<Session, 'date' | 'status'>[], lookbackDays = MISSED_LOOKBACK_DAYS,
): DatedRoutine<R> | undefined {
  const lastDone = finished.filter((s) => s.status === 'done' && s.date <= today).reduce<string | undefined>((m, s) => (!m || s.date > m ? s.date : m), undefined);
  if (!lastDone || lastDone >= today) return undefined;
  const todays = routineOnWeekday(routines, weekdayOf(today));
  for (let i = 1; i <= lookbackDays; i++) {
    const date = addDays(today, -i);
    if (date <= lastDone) break;
    const routine = routineOnWeekday(routines, weekdayOf(date));
    if (routine && routine.id !== todays?.id) return { routine, date };
  }
  return undefined;
}

/** The next planned session after today, within a week. */
export function nextSession<R extends RoutineLike>(today: string, routines: R[]): DatedRoutine<R> | undefined {
  for (let i = 1; i <= 7; i++) {
    const date = addDays(today, i);
    const routine = routineOnWeekday(routines, weekdayOf(date));
    if (routine) return { routine, date };
  }
  return undefined;
}

/** The newest finished session, of one routine when given. */
export function lastFinished<S extends Pick<Session, 'date' | 'startedAt' | 'status' | 'routineId'>>(sessions: S[], routineId?: string): S | undefined {
  return sessions.filter((s) => s.status === 'done' && (!routineId || s.routineId === routineId)).sort(newestFirst)[0];
}

/** The draft to resume: the newest one. */
export function resumeDraft<S extends Pick<Session, 'date' | 'startedAt' | 'status'>>(sessions: S[]): S | undefined {
  return sessions.filter((s) => s.status === 'draft').sort(newestFirst)[0];
}

// ---------------------------------------------------------------------------
// The week
// ---------------------------------------------------------------------------

export interface WeekSummary { done: number; planned: number; minutes: number }

/** "N of M sessions" and minutes trained in the Sunday-to-Saturday week holding today. */
export function weekSummary(
  today: string, finished: Pick<Session, 'date' | 'status' | 'durationMin'>[], routines: Pick<Routine, 'weekday' | 'archived'>[],
): WeekSummary {
  const days = weekOf(today);
  const inWeek = finished.filter((s) => s.status === 'done' && s.date >= days[0] && s.date <= days[6]);
  const planned = new Set(routines.filter((r) => !r.archived && r.weekday !== undefined).map((r) => r.weekday)).size;
  return { done: inWeek.length, planned, minutes: inWeek.reduce((n, s) => n + (s.durationMin ?? 0), 0) };
}

export function weekSummaryText(w: WeekSummary): string {
  const sessions = w.planned ? `${w.done} of ${w.planned} sessions` : `${w.done} session${w.done === 1 ? '' : 's'}`;
  return `${sessions} · ${w.minutes} min`;
}

export type StripTarget = { open: string } | { plan: { date: string; routineId: string } };

/**
 * What tapping a strip day does: a past day (or today) with a finished workout opens it; a future day with
 * a routine shows its plan. Anything else does nothing.
 */
export function stripTarget<R extends RoutineLike>(
  date: string, today: string, finished: Pick<Session, 'id' | 'date' | 'startedAt' | 'status' | 'routineId'>[], routines: R[],
): StripTarget | undefined {
  if (date <= today) {
    const s = lastFinished(finished.filter((x) => x.date === date));
    return s ? { open: s.id } : undefined;
  }
  const routine = routineOnWeekday(routines, weekdayOf(date));
  return routine ? { plan: { date, routineId: routine.id } } : undefined;
}

// ---------------------------------------------------------------------------
// Plan lines
// ---------------------------------------------------------------------------

const isLift = (kind: ExerciseKind) => kind === 'barbell' || kind === 'dumbbell' || kind === 'bodyweight';
const maxOf = (xs: (number | undefined)[]) => {
  const nums = xs.filter((x): x is number => typeof x === 'number');
  return nums.length ? Math.max(...nums) : undefined;
};

/** The first PLAN_PREVIEW_LINES lines and how many more are hidden ("+N more"). */
export function splitPlan<T>(lines: T[], expanded: boolean, limit = PLAN_PREVIEW_LINES): { shown: T[]; more: number } {
  if (expanded || lines.length <= limit) return { shown: lines, more: 0 };
  return { shown: lines.slice(0, limit), more: lines.length - limit };
}

/** Consecutive runs of equal values: [5,5,4] -> [[5,2],[4,1]]. */
function runs<T>(xs: T[]): [T, number][] {
  const out: [T, number][] = [];
  for (const x of xs) {
    const last = out[out.length - 1];
    if (last && last[0] === x) last[1]++;
    else out.push([x, 1]);
  }
  return out;
}

/** "6 × 400 m · 1:30–1:40" for interval reps, "1.5 mi" for a single run. */
function runText(line: Pick<PlanLine, 'item' | 'sets'>): string {
  const { item, sets } = line;
  if (sets.length > 1) {
    const m = item.distanceM ?? sets[0]?.distanceM;
    let text = `${sets.length} × ${m ? `${formatLb(m)} m` : 'reps'}`;
    if (item.targetTimeSec) text += ` · ${formatClock(item.targetTimeSec)}${item.targetTimeMaxSec ? `–${formatClock(item.targetTimeMaxSec)}` : ''}`;
    return text;
  }
  const mi = metersToMiles(sets[0]?.distanceM);
  return mi ? `${formatLb(mi)} mi` : '';
}

/**
 * Today's sets as pre-filled: "3 × 5 @ 225 lb", "3 × 8" (bodyweight), "2 × 40 s" (holds), runs per runText.
 * Sets that differ are listed in order: "2 × 5 @ 225 lb, 1 × 5 @ 205 lb".
 */
export function planText(line: Pick<PlanLine, 'kind' | 'item' | 'sets'>): string {
  const { kind, sets } = line;
  if (!sets.length || kind === 'checklist') return '';
  if (kind === 'run') return runText(line);
  if (kind === 'hold') {
    return runs(sets.map((s) => s.holdSec ?? 0)).map(([sec, n]) => `${n} × ${sec} s`).join(', ');
  }
  return runs(sets.map((s) => `${s.targetReps ?? s.reps ?? 0}|${s.targetWeightLb ?? ''}`))
    .map(([key, n]) => {
      const [reps, w] = key.split('|');
      return `${n} × ${reps}${w ? ` @ ${formatLb(Number(w))} lb` : ''}`;
    })
    .join(', ');
}

/** Where tapping a plan line goes: the lift's chart, or the runs. */
export function openLine(line: Pick<PlanLine, 'kind' | 'exerciseId'>): string {
  return line.kind === 'run' ? 'progress/runs' : `progress/lift/${encodeURIComponent(line.exerciseId)}`;
}

export interface LeadReading {
  value: string;
  unit: string;
  columns: { label: string; value: string }[];
  /** The full set list, only when the sets differ. */
  detail?: string;
  /** Planned reps of each set, for the ruler; 0 when a set has none. */
  reps: number[];
}

/**
 * The plan's first line as one large reading: the heaviest weight, else the reps, hold or distance. Nothing for
 * checklists and lines without sets; Home then lists every line the same way.
 */
export function leadReading(line: Pick<PlanLine, 'kind' | 'item' | 'sets'>): LeadReading | undefined {
  const { kind, item, sets } = line;
  if (!sets.length || kind === 'checklist') return undefined;
  const noReps = sets.map(() => 0);
  const count = { label: 'Sets', value: String(sets.length) };
  if (kind === 'run') {
    if (sets.length > 1) {
      const m = item.distanceM ?? sets[0].distanceM;
      if (!m) return undefined;
      const target = item.targetTimeSec ? `${formatClock(item.targetTimeSec)}${item.targetTimeMaxSec ? `–${formatClock(item.targetTimeMaxSec)}` : ''}` : undefined;
      return { value: `${sets.length} × ${formatLb(m)}`, unit: 'm', columns: target ? [{ label: 'Target', value: target }] : [], reps: noReps };
    }
    const mi = metersToMiles(sets[0].distanceM);
    return mi ? { value: formatLb(mi), unit: 'mi', columns: [], reps: noReps } : undefined;
  }
  if (kind === 'hold') {
    const secs = sets.map((s) => s.holdSec ?? 0);
    const longest = Math.max(...secs);
    if (!longest) return undefined;
    return { value: String(longest), unit: 's', columns: [count], detail: secs.some((s) => s !== longest) ? planText(line) : undefined, reps: noReps };
  }
  const reps = sets.map((s) => s.targetReps ?? s.reps ?? 0);
  const top = maxOf(sets.map((s) => s.targetWeightLb));
  const same = sets.every((s, i) => s.targetWeightLb === sets[0].targetWeightLb && reps[i] === reps[0]);
  const detail = same ? undefined : planText(line);
  if (top) return { value: formatLb(top), unit: 'lb', columns: same && reps[0] ? [count, { label: 'Reps', value: String(reps[0]) }] : [count], detail, reps };
  const most = Math.max(...reps);
  return most ? { value: String(most), unit: most === 1 ? 'rep' : 'reps', columns: [count], detail, reps } : undefined;
}

/** Change vs last time in this routine, only when it went up: "+5 lb", else "+1 rep" at the same weight. */
export function changeText(line: Pick<PlanLine, 'kind' | 'sets' | 'last'>): string | undefined {
  if (!isLift(line.kind) || !line.last?.sets.length) return undefined;
  const now = maxOf(line.sets.map((s) => s.targetWeightLb));
  const before = maxOf(line.last.sets.map((s) => s.weightLb));
  if (now !== undefined && before !== undefined) {
    if (now > before + 1e-9) return `+${formatLb(now - before)} lb`;
    if (now < before - 1e-9) return undefined;
  } else if (now !== before) {
    return undefined;
  }
  // Same weight (or none): did the target reps go up?
  const repsNow = maxOf(line.sets.map((s) => s.targetReps));
  const repsBefore = maxOf(line.last.sets.map((s) => s.targetReps ?? s.reps));
  if (repsNow !== undefined && repsBefore !== undefined && repsNow > repsBefore) {
    const d = repsNow - repsBefore;
    return `+${d} rep${d === 1 ? '' : 's'}`;
  }
  return undefined;
}

/** Done sets as "210 × 5,5,4" (lifts), "5,5,4" (no weight), "40,35 s" (holds). */
export function resultText(kind: ExerciseKind, sets: Pick<LoggedSet, 'weightLb' | 'reps' | 'holdSec'>[]): string {
  if (!sets.length) return '';
  if (kind === 'hold') return `${sets.map((s) => s.holdSec ?? 0).join(',')} s`;
  // Consecutive sets at the same weight share one group.
  const groups: { w?: number; reps: number[] }[] = [];
  for (const s of sets) {
    const last = groups[groups.length - 1];
    if (last && last.w === s.weightLb) last.reps.push(s.reps ?? 0);
    else groups.push({ w: s.weightLb, reps: [s.reps ?? 0] });
  }
  return groups.map(({ w, reps }) => `${w ? `${formatLb(w)} × ` : ''}${reps.join(',')}`).join(' · ');
}

/** "last: 210 × 5,5,4", for lifts and holds with a last result in this routine. */
export function lastText(line: Pick<PlanLine, 'kind' | 'last'>): string | undefined {
  if (!(isLift(line.kind) || line.kind === 'hold') || !line.last?.sets.length) return undefined;
  return `last: ${resultText(line.kind, line.last.sets)}`;
}

/** "Stalled 2 weeks · try 190 lb", only on stalled lifts. */
export function stallText(line: Pick<PlanLine, 'stall'>): string | undefined {
  const s = line.stall;
  if (!s?.stalled) return undefined;
  const weeks = `Stalled ${s.weeks} week${s.weeks === 1 ? '' : 's'}`;
  return s.suggestedWeightLb !== undefined ? `${weeks} · try ${formatLb(s.suggestedWeightLb)} lb` : `${weeks} · consider a deload`;
}

/** The extras under one plan line, each behind its Settings switch. */
export function lineExtras(line: Pick<PlanLine, 'kind' | 'sets' | 'last' | 'stall'>, extras: HomeExtras): { change?: string; last?: string; stall?: string } {
  return {
    change: extras.change ? changeText(line) : undefined,
    last: extras.lastResult ? lastText(line) : undefined,
    stall: extras.stall ? stallText(line) : undefined,
  };
}

// ---------------------------------------------------------------------------
// Recap
// ---------------------------------------------------------------------------

/** Top set per exercise, in session order: heaviest (then most reps), longest hold, or the run. */
export function topSets(
  sets: Pick<LoggedSet, 'exerciseId' | 'order' | 'weightLb' | 'reps' | 'holdSec' | 'distanceM' | 'timeSec'>[], kindOf: (exerciseId: string) => ExerciseKind | undefined,
): { exerciseId: string; text: string }[] {
  const ids = [...new Set([...sets].sort((a, b) => a.order - b.order).map((s) => s.exerciseId))];
  const out: { exerciseId: string; text: string }[] = [];
  for (const id of ids) {
    const own = sets.filter((s) => s.exerciseId === id);
    const kind = kindOf(id);
    if (kind === 'checklist') continue;
    if (kind === 'hold') {
      const sec = maxOf(own.map((s) => s.holdSec));
      if (sec !== undefined) out.push({ exerciseId: id, text: `${sec} s` });
      continue;
    }
    if (kind === 'run') {
      const total = own.reduce((n, s) => n + (s.distanceM ?? 0), 0);
      const time = own.reduce((n, s) => n + (s.timeSec ?? 0), 0);
      const dist = own.length > 1 ? `${own.length} × ${formatLb(own[0].distanceM ?? 0)} m` : `${formatLb(metersToMiles(total) ?? 0)} mi`;
      if (total) out.push({ exerciseId: id, text: time ? `${dist} · ${formatClock(time)}` : dist });
      continue;
    }
    const top = [...own].sort((a, b) => (b.weightLb ?? 0) - (a.weightLb ?? 0) || (b.reps ?? 0) - (a.reps ?? 0))[0];
    if (!top) continue;
    out.push({ exerciseId: id, text: top.weightLb ? `${formatLb(top.weightLb)} × ${top.reps ?? 0}` : `${top.reps ?? 0} reps` });
  }
  return out;
}

const PR_ORDER: RecapPr['kind'][] = ['weight', 'e1rm', 'reps', 'hold'];

/** One PR per exercise (heaviest weight first, then e1RM, reps, hold): "225 lb", "e1RM 262", "12 reps", "45 s". */
export function prSummary(prs: RecapPr[]): { exerciseId: string; text: string }[] {
  const ids = [...new Set(prs.map((p) => p.exerciseId))];
  return ids.map((exerciseId) => {
    const pr = prs.filter((p) => p.exerciseId === exerciseId).sort((a, b) => PR_ORDER.indexOf(a.kind) - PR_ORDER.indexOf(b.kind))[0];
    const v = formatLb(Math.round(pr.value * 10) / 10);
    const text = pr.kind === 'weight' ? `${v} lb` : pr.kind === 'e1rm' ? `e1RM ${Math.round(pr.value)}` : pr.kind === 'reps' ? `${v} reps` : `${v} s`;
    return { exerciseId, text };
  });
}

/** "45 min · Effort 7 · Pain flagged" for the recap header. */
export function recapDetail(s: Pick<Session, 'durationMin' | 'effort' | 'painFlag'>): string {
  const parts: string[] = [];
  if (s.durationMin) parts.push(`${s.durationMin} min`);
  if (s.effort) parts.push(`Effort ${s.effort}`);
  if (s.painFlag) parts.push('Pain flagged');
  return parts.join(' · ');
}

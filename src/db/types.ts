// Shared data model from SPEC.md. All weights are lb; dates are local YYYY-MM-DD; timestamps are epoch ms.
export type ExerciseKind = 'barbell' | 'dumbbell' | 'bodyweight' | 'hold' | 'run' | 'checklist';

export interface Exercise {
  id: string; name: string; kind: ExerciseKind; incrementLb: number; roundToLb: number;
  repMin?: number; repMax?: number; autoIncrease: boolean;
  derivedFrom?: { exerciseId: string; routineId: string; pct: number };
  isMain: boolean; archived: boolean;
}
export interface RoutineItem {
  exerciseId: string; sets: number; reps: number; repsMax?: number; superset?: 'a' | 'b';
  // Optional extras (additive). Holds use `reps` as seconds. Runs use the routine's distanceProgression,
  // or distanceM here; interval reps use sets as the default count and distanceM per rep.
  distanceM?: number; targetTimeSec?: number; targetTimeMaxSec?: number; note?: string;
}
export interface Routine {
  id: string; name: string; weekday?: number; order: number; isTest?: boolean;
  distanceProgression?: { startMi: number; stepMi: number; everyWeeks: number; fromDate: string; capMi: number };
  archived: boolean; items: RoutineItem[];
}
export interface QuickAdd {
  id: string; name: string; order: number;
  source: { routineId: string } | { items: RoutineItem[] } | { lines: string[] };
}
export interface Session {
  id: string; date: string; routineId?: string; status: 'draft' | 'done';
  startedAt: number; endedAt?: number; durationMin?: number; calories?: number;
  effort?: number; painFlag: boolean; note: string;
}
export interface LoggedSet {
  id: string; sessionId: string; exerciseId: string; order: number; setNo: number;
  targetWeightLb?: number; targetReps?: number; weightLb?: number; reps?: number;
  strictReps?: number; band?: string; holdSec?: number; distanceM?: number; timeSec?: number;
  done: boolean; skipped: boolean;
}
export interface Max { id: string; exerciseId: string; date: string; weightLb: number; tested: boolean; }
export interface Bodyweight { id: string; date: string; weightLb: number; }
export interface Habit { id: string; name: string; order: number; archived: boolean; }
export interface HabitLog { date: string; habitId: string; done: boolean; }
export interface CalendarEntry {
  id: string; type: 'phase' | 'test' | 'deload' | 'swap'; name: string; startDate: string; endDate?: string;
  routineId?: string; pct?: number; fewerSets?: number; everyWeeks?: number;
}
export interface Photo { id: string; date: string; pose: 'front' | 'side' | 'back'; image: Blob; thumb: Blob; }
export type TrophyTiers = Record<string, [number, number, number, number, number]>;
export interface Settings {
  autoIncreaseGlobal: boolean;
  rules: { stallWeeks: number; deloadPct: number; maxEffort: number };
  trophyTiers: TrophyTiers; platesOwned: number[]; lastExportAt?: number; unit: 'lb';
  /** Home plan extras (additive, optional): a missing switch counts as on. getSettings fills them in. */
  homeExtras?: Partial<HomeExtras>;
}
/** Settings switches for the three optional lines under each lift in Home's plan. */
export interface HomeExtras { change: boolean; lastResult: boolean; stall: boolean; }
export interface FinishInput { durationMin: number; calories?: number; effort?: number; painFlag?: boolean; note?: string; }
export type ImportMode = 'merge' | 'replace';
export interface ImportPreview { valid: boolean; errors: string[]; counts: Record<string, number>; }
export interface StorageStatus { persisted: boolean; usageBytes?: number; quotaBytes?: number; photoBytes?: number; }
/** Result of the stall rule for one exercise (additive). */
export interface StallStatus { exerciseId: string; stalled: boolean; weeks: number; lastWeightLb?: number; suggestedWeightLb?: number; }
/** A set as startSession would pre-fill it, before it has an id or a session. */
export type PlannedSet = Omit<LoggedSet, 'id' | 'sessionId' | 'order'>;
/** One routine item in a read-only plan preview (api.previewPlan). Nothing is written to build it. */
export interface PlanLine {
  exerciseId: string; item: RoutineItem; kind: ExerciseKind; sets: PlannedSet[];
  /** Done sets of this exercise in the latest finished session of the same routine. */
  last?: { sessionId: string; date: string; sets: LoggedSet[] };
  /** The stall rule within this routine; lifts only (barbell, dumbbell, bodyweight). */
  stall?: StallStatus;
}
export interface PlanPreview { date: string; routineId: string; lines: PlanLine[]; }
export interface RecapPr { exerciseId: string; kind: 'e1rm' | 'weight' | 'reps' | 'hold'; value: number; previous?: number; }
/** A finished session with its done sets (in order) and the PRs it set against every earlier session. */
export interface SessionRecap { session: Session; sets: LoggedSet[]; prs: RecapPr[]; }

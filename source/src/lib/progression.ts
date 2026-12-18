import type { Exercise, LiftKind, Workout, WorkoutExercise, WorkoutSet } from '../types';
import { KIND_DEFAULTS } from '../data/programs';
import { previousFor } from './stats';

export type ProgressionStatus = 'new' | 'increase' | 'hold' | 'hard' | 'reduce' | 'none';

export interface Recommendation {
  status: ProgressionStatus;
  kind: LiftKind;
  /** Suggested load for working sets (kg; added kg for bodyweight lifts). */
  weight: number | null;
  repMin: number;
  repMax: number;
  rirMin: number;
  rirMax: number;
  headline: string;
  detail: string;
}

const LOWER = ['Quads', 'Hamstrings', 'Glutes', 'Calves', 'Adductors'];

/** Smallest sensible jump for this exercise's equipment. */
export function loadIncrement(ex: Exercise | undefined): number {
  if (!ex) return 2.5;
  const lower = ex.primary.some((m) => LOWER.includes(m));
  switch (ex.equipment) {
    case 'Dumbbell': return 2;
    case 'Barbell': return lower ? 5 : 2.5;
    case 'Machine': return lower ? 5 : 2.5;
    default: return 2.5;
  }
}

/** Best guess for older routines that predate lift kinds. */
export function inferKind(ex: Exercise | undefined): LiftKind {
  if (!ex) return 'machine';
  if (ex.primary.length === 1 && ex.secondary.length === 0) return 'isolation';
  if (['Barbell', 'Dumbbell', 'Bodyweight', 'EZ Bar', 'Kettlebell'].includes(ex.equipment)) return 'heavy';
  return 'machine';
}

export function targetFor(we: Pick<WorkoutExercise, 'kind' | 'rirMin' | 'rirMax' | 'repMin' | 'repMax'>, ex: Exercise | undefined) {
  const kind = we.kind ?? inferKind(ex);
  const d = KIND_DEFAULTS[kind];
  return {
    kind,
    rirMin: we.rirMin ?? d.rirMin,
    rirMax: we.rirMax ?? d.rirMax,
    repMin: we.repMin ?? 8,
    repMax: we.repMax ?? 12,
  };
}

const fmt = (n: number) => String(Math.round(n * 100) / 100);
const working = (sets: WorkoutSet[]) => sets.filter((s) => s.type !== 'warmup' && s.done && s.reps != null);

/**
 * Double progression. Increase the load once every working set reached the top
 * of the rep range at (or above) the intended RIR. Isolation lifts may take the
 * final set to 0–1 RIR without blocking progression.
 */
export function recommend(we: WorkoutExercise, ex: Exercise | undefined, workouts: Workout[], opts: { before?: number; excludeId?: string } = {}): Recommendation {
  const t = targetFor(we, ex);
  const base = { weight: null, ...t };
  if (!ex || ex.tracking === 'duration') return { ...base, status: 'none', headline: '', detail: '' };

  const prev = previousFor(we.exerciseId, workouts, opts.before ?? Infinity, opts.excludeId);
  const sets = prev ? working(prev.ex.sets) : [];
  if (!prev || sets.length === 0) {
    return {
      ...base, status: 'new',
      headline: 'First session',
      detail: `Pick a load you can take to ${t.repMin}–${t.repMax} reps at RIR ${t.rirMin}–${t.rirMax}.`,
    };
  }

  const isBw = ex.tracking === 'bodyweight';
  const top = Math.max(...sets.map((s) => s.weight ?? 0));
  const atTop = sets.filter((s) => (s.weight ?? 0) === top);
  const repsLine = atTop.map((s) => s.reps).join(', ');
  const loadLabel = isBw ? (top ? `+${fmt(top)} kg` : 'bodyweight') : `${fmt(top)} kg`;
  const inc = loadIncrement(ex);

  const allTop = sets.every((s) => (s.reps ?? 0) >= t.repMax);
  const rirOk = sets.every((s, i) => {
    if (s.rir == null) return true;
    if (t.kind === 'isolation' && i === sets.length - 1) return true; // optional all-out last set
    return s.rir >= t.rirMin;
  });
  const below = atTop.filter((s) => (s.reps ?? 0) < t.repMin).length;

  if (allTop && rirOk) {
    const next = top + inc;
    return {
      ...base, status: 'increase', weight: next,
      headline: `Add load → ${isBw ? `+${fmt(next)} kg` : `${fmt(next)} kg`}`,
      detail: `Last time every set hit ${t.repMax}+ (${repsLine}) at ${loadLabel}. Aim for ${t.repMin}+ reps at the new load.`,
    };
  }
  if (allTop && !rirOk) {
    return {
      ...base, status: 'hard', weight: top,
      headline: `Repeat ${loadLabel}`,
      detail: `You hit ${t.repMax}+ but below RIR ${t.rirMin}. Hit the top of the range at RIR ${t.rirMin}–${t.rirMax} before adding load.`,
    };
  }

  if (below > 0) {
    // Two sessions in a row below the range at the same or higher load → back off ~5%.
    const older = previousFor(we.exerciseId, workouts, prev.workout.startedAt, opts.excludeId);
    const oSets = older ? working(older.ex.sets) : [];
    const oTop = oSets.length ? Math.max(...oSets.map((s) => s.weight ?? 0)) : null;
    const olderBelow = oTop != null && oTop >= top && oSets.some((s) => (s.weight ?? 0) === oTop && (s.reps ?? 0) < t.repMin);
    if (olderBelow && top > 0) {
      const down = Math.max(0, Math.round((top * 0.95) / inc) * inc);
      return {
        ...base, status: 'reduce', weight: down,
        headline: `Back off → ${isBw ? `+${fmt(down)} kg` : `${fmt(down)} kg`}`,
        detail: `Two sessions under ${t.repMin} reps at ${loadLabel}. Drop ~5% and build back up through the range.`,
      };
    }
    return {
      ...base, status: 'hold', weight: top,
      headline: `Hold ${loadLabel}`,
      detail: `Last time: ${repsLine}. Get every set to at least ${t.repMin} reps.`,
    };
  }

  return {
    ...base, status: 'hold', weight: top,
    headline: `Hold ${loadLabel}`,
    detail: `Last time: ${repsLine}. Add reps until every set reaches ${t.repMax}, then add load.`,
  };
}

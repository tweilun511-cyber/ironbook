// Core data model. Every record has a stable id + updatedAt so a future
// cloud sync layer can merge per-record (last-write-wins) without a migration.

export type Muscle =
  | 'Chest' | 'Upper Chest' | 'Back' | 'Lats' | 'Traps' | 'Front Delts' | 'Side Delts' | 'Rear Delts'
  | 'Biceps' | 'Triceps' | 'Forearms' | 'Quads' | 'Hamstrings' | 'Glutes' | 'Calves'
  | 'Abs' | 'Obliques' | 'Lower Back' | 'Adductors' | 'Full Body' | 'Cardio';

export const MUSCLES: Muscle[] = [
  'Chest', 'Upper Chest', 'Back', 'Lats', 'Traps', 'Front Delts', 'Side Delts', 'Rear Delts',
  'Biceps', 'Triceps', 'Forearms', 'Quads', 'Hamstrings', 'Glutes', 'Calves',
  'Abs', 'Obliques', 'Lower Back', 'Adductors', 'Full Body', 'Cardio',
];

export type Equipment =
  | 'Barbell' | 'Dumbbell' | 'Machine' | 'Smith Machine' | 'Cable' | 'Bodyweight'
  | 'Kettlebell' | 'Band' | 'EZ Bar' | 'Other';

export const EQUIPMENT: Equipment[] = [
  'Barbell', 'Dumbbell', 'Machine', 'Smith Machine', 'Cable', 'Bodyweight',
  'Kettlebell', 'Band', 'EZ Bar', 'Other',
];

/** weight = kg × reps; bodyweight = optional added kg × reps; duration = seconds */
export type TrackingType = 'weight' | 'bodyweight' | 'duration';

export interface Exercise {
  id: string;
  name: string;
  primary: Muscle[];
  secondary: Muscle[];
  equipment: Equipment;
  tracking: TrackingType;
  notes?: string;
  custom?: boolean;
  /** Where the equipment lives, when loads aren't comparable to other gyms (e.g. "1664 Gym"). */
  gym?: string;
  updatedAt: number;
}

/**
 * How a slot is loaded and progressed.
 * heavy = free-weight compound (2–3 RIR), machine = machine/cable compound (1–2 RIR),
 * isolation = 1–2 RIR with an optional all-out final set (0–1 RIR).
 */
export type LiftKind = 'heavy' | 'machine' | 'isolation';

export interface TemplateExercise {
  uid: string;
  exerciseId: string;
  sets: number;
  warmups: number;
  repMin: number;
  repMax: number;
  restSec?: number; // overrides default rest
  notes?: string;
  supersetId?: string;
  kind?: LiftKind;
  rirMin?: number;
  rirMax?: number;
  /** Exercise ids that can be swapped in for this slot (history stays per exercise). */
  alternatives?: string[];
}

export interface Template {
  id: string;
  name: string;
  day?: string; // e.g. "Monday" — label only
  programId?: string;
  exercises: TemplateExercise[];
  updatedAt: number;
  createdAt: number;
}

export type SetType = 'normal' | 'warmup';

export interface WorkoutSet {
  id: string;
  type: SetType;
  weight: number | null; // kg; for bodyweight = added kg
  reps: number | null; // for duration = seconds
  rir: number | null;
  done: boolean;
}

export interface WorkoutExercise {
  uid: string;
  exerciseId: string;
  sets: WorkoutSet[];
  notes?: string;
  supersetId?: string;
  restSec?: number;
  repMin?: number;
  repMax?: number;
  kind?: LiftKind;
  rirMin?: number;
  rirMax?: number;
  alternatives?: string[];
}

export interface Workout {
  id: string;
  name: string;
  templateId?: string;
  startedAt: number;
  endedAt?: number; // set when finished
  exercises: WorkoutExercise[];
  notes?: string;
  updatedAt: number;
}

export interface Settings {
  defaultRestSec: number;
  autoRest: boolean;
  sound: boolean;
  bodyweight: number | null; // used for bodyweight volume / e1RM
  theme: 'dark' | 'light';
  showRir: boolean;
}

export interface RestTimer {
  endsAt: number;
  total: number;
  label?: string;
}

export interface Program {
  id: string;
  name: string;
  goal?: string;
  notes?: string;
  /** Templates in rotation order (Day 1, Day 2…). */
  templateIds: string[];
  /** Weekly plan: index 0 = Monday … 6 = Sunday; null = rest / sport day. */
  schedule: (string | null)[];
  priorityMuscles?: Muscle[];
  event?: { name: string; date: string | null; note?: string };
  startedOn?: number;
  createdAt: number;
  updatedAt: number;
}

/** Weekly recovery / fatigue check-in, keyed by Monday of the week. */
export interface CheckIn {
  weekStart: number;
  sleep: number | null; // 1–5
  soreness: number | null; // 1–5 (5 = very sore)
  energy: number | null; // 1–5
  stress: number | null; // 1–5
  sportSessions: number | null;
  note: string;
  updatedAt: number;
}

export interface AppData {
  schemaVersion: number;
  exercises: Exercise[];
  templates: Template[];
  programs: Program[];
  activeProgramId: string | null;
  checkIns: CheckIn[];
  /** One-time seeds already applied, so deleting a seeded item doesn't bring it back. */
  seeds: string[];
  workouts: Workout[]; // finished workouts only
  active: Workout | null; // in-progress workout (persisted, survives reloads)
  settings: Settings;
  deleted: { id: string; at: number }[]; // tombstones for future sync
}

import type { LiftKind, Program, Template, TemplateExercise } from '../types';
import { uid } from '../lib/util';

/** Default RIR targets and rest by lift kind. */
export const KIND_DEFAULTS: Record<LiftKind, { rirMin: number; rirMax: number; restSec: number; label: string }> = {
  heavy: { rirMin: 2, rirMax: 3, restSec: 180, label: 'Heavy compound' },
  machine: { rirMin: 1, rirMax: 2, restSec: 150, label: 'Machine compound' },
  isolation: { rirMin: 1, rirMax: 2, restSec: 90, label: 'Isolation' },
};

type Slot = [exerciseId: string, sets: number, repMin: number, repMax: number, kind: LiftKind, opts?: { rest?: number; notes?: string; alt?: string[] }];

function slot([exerciseId, sets, repMin, repMax, kind, opts]: Slot): TemplateExercise {
  const d = KIND_DEFAULTS[kind];
  return {
    uid: uid(), exerciseId, sets, warmups: 0, repMin, repMax,
    kind, rirMin: d.rirMin, rirMax: d.rirMax,
    restSec: opts?.rest ?? d.restSec,
    notes: opts?.notes,
    alternatives: opts?.alt,
  };
}

export const WNBF_PROGRAM_ID = 'prog-wnbf2027';
export const ORIGINAL_PROGRAM_ID = 'prog-original';

function tpl(id: string, name: string, slots: Slot[]): Template {
  return { id, name, programId: WNBF_PROGRAM_ID, exercises: slots.map(slot), createdAt: Date.now(), updatedAt: Date.now() };
}

export function wnbfTemplates(): Template[] {
  return [
    tpl('wnbf-d1', 'Day 1 · Chest, Lateral Delts & Triceps', [
      ['incline-db-press', 3, 6, 10, 'heavy', { rest: 150 }],
      ['bench-press', 3, 5, 8, 'heavy'],
      ['cable-fly', 2, 10, 15, 'isolation'],
      ['cable-cuff-lateral-raise', 4, 12, 20, 'isolation', { rest: 75 }],
      ['tricep-pushdown', 2, 10, 15, 'isolation'],
      ['overhead-cable-tricep-rope', 2, 10, 15, 'isolation'],
    ]),
    tpl('wnbf-d2', 'Day 2 · Back, Rear Delts & Biceps', [
      ['pull-up', 3, 6, 10, 'heavy', { rest: 150 }],
      ['chest-supported-row', 3, 8, 12, 'heavy', { rest: 150 }],
      ['single-arm-lat-pulldown', 2, 10, 15, 'machine', { rest: 120, notes: 'Reps per arm' }],
      ['reverse-fly-machine', 3, 12, 20, 'isolation', { rest: 75 }],
      ['preacher-curl', 3, 8, 12, 'isolation'],
      ['hammer-curl', 2, 10, 15, 'isolation'],
    ]),
    tpl('wnbf-d3', 'Day 3 · Legs, Calves & Abs', [
      ['squat', 3, 6, 10, 'heavy', { alt: ['hack-squat'], notes: 'Barbell squat or hack squat' }],
      ['rdl', 3, 8, 12, 'heavy', { rest: 150 }],
      ['leg-extension', 3, 10, 15, 'isolation'],
      ['seated-leg-curl', 3, 10, 15, 'isolation'],
      ['standing-calf-raise', 4, 10, 15, 'isolation', { rest: 75 }],
      ['cable-crunch', 3, 12, 20, 'isolation', { rest: 60 }],
    ]),
    tpl('wnbf-d4', 'Day 4 · Shoulders & Arms', [
      ['db-shoulder-press', 3, 6, 10, 'heavy', { rest: 150, notes: 'Seated' }],
      ['machine-lateral-raise', 4, 12, 20, 'isolation', { rest: 75 }],
      ['cable-rear-delt-fly', 2, 12, 20, 'isolation', { rest: 75 }],
      ['shrug', 2, 10, 15, 'isolation'],
      ['incline-db-curl', 3, 8, 12, 'isolation'],
      ['tricep-pushdown', 3, 10, 15, 'isolation'],
    ]),
    tpl('wnbf-d5', 'Day 5 · 1664 Gym Upper Specialisation', [
      ['1664-converging-incline-press', 3, 8, 12, 'machine'],
      ['1664-chest-supported-row', 3, 8, 12, 'machine'],
      ['1664-lat-pulldown', 3, 8, 12, 'machine', { rest: 120 }],
      ['1664-chest-press', 2, 10, 15, 'machine', { rest: 120 }],
      ['1664-shoulder-press', 3, 8, 12, 'machine', { rest: 120 }],
      ['1664-lateral-raise', 3, 12, 20, 'isolation', { rest: 75 }],
      ['1664-reverse-pec-deck', 2, 12, 20, 'isolation', { rest: 75 }],
      ['1664-standing-calf-raise', 2, 8, 12, 'isolation', { rest: 75 }],
      ['1664-seated-calf-raise', 2, 12, 20, 'isolation', { rest: 60 }],
      ['1664-ab-crunch', 2, 12, 20, 'isolation', { rest: 60 }],
    ]),
  ];
}

export function wnbfProgram(): Program {
  return {
    id: WNBF_PROGRAM_ID,
    name: 'WNBF 2027 — Men’s Fit Model Prep',
    goal: 'Hypertrophy and physique first, progressive strength second. Priority: side delts, rear delts, lat width, upper chest, arms, calves.',
    notes: 'Keep Day 3 (legs) at least 48 h before basketball or pickleball. Move days on the schedule when a game lands on a lifting day.',
    templateIds: ['wnbf-d1', 'wnbf-d2', 'wnbf-d3', 'wnbf-d4', 'wnbf-d5'],
    // Mon D1, Tue D2, Wed D3, Thu rest/sport, Fri D4, Sat D5, Sun rest
    schedule: ['wnbf-d1', 'wnbf-d2', 'wnbf-d3', null, 'wnbf-d4', 'wnbf-d5', null],
    priorityMuscles: ['Side Delts', 'Rear Delts', 'Lats', 'Upper Chest', 'Biceps', 'Triceps', 'Calves'],
    event: { name: 'WNBF Malaysia · Men’s Fit Model', date: null, note: 'Provisionally August 2027 — set the date once confirmed' },
    startedOn: Date.now(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

const DAY_INDEX: Record<string, number> = { Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6 };

/** Wrap templates that predate programmes into one programme, keeping their weekday labels as its schedule. */
export function originalProgram(templates: Template[]): Program {
  const schedule: (string | null)[] = Array(7).fill(null);
  templates.forEach((t) => { if (t.day && DAY_INDEX[t.day] != null && !schedule[DAY_INDEX[t.day]]) schedule[DAY_INDEX[t.day]] = t.id; });
  const order = [...templates].sort((a, b) => (DAY_INDEX[a.day ?? ''] ?? 9) - (DAY_INDEX[b.day ?? ''] ?? 9));
  return {
    id: ORIGINAL_PROGRAM_ID,
    name: 'Original 5-Day Split',
    templateIds: order.map((t) => t.id),
    schedule,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

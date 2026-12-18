import type { Program, Template, Workout } from '../types';
import { DAY_MS, addDays, startOfDay, startOfWeek } from './util';

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** 0 = Monday … 6 = Sunday */
export const dayIndex = (ts: number) => (new Date(ts).getDay() + 6) % 7;

export function scheduledFor(p: Program, ts: number): string | null {
  return p.schedule[dayIndex(ts)] ?? null;
}

/** Next scheduled day after ts (within a week). */
export function nextScheduled(p: Program, ts: number): { templateId: string; ts: number } | null {
  for (let i = 1; i <= 7; i++) {
    const d = addDays(startOfDay(ts), i);
    const id = scheduledFor(p, d);
    if (id) return { templateId: id, ts: d };
  }
  return null;
}

/** The routine after the last one completed in this programme (for when the week gets shuffled). */
export function nextInRotation(p: Program, workouts: Workout[]): string | null {
  if (!p.templateIds.length) return null;
  let last: Workout | null = null;
  for (const w of workouts) if (w.templateId && p.templateIds.includes(w.templateId) && (!last || w.startedAt > last.startedAt)) last = w;
  if (!last) return p.templateIds[0];
  const i = p.templateIds.indexOf(last.templateId!);
  return p.templateIds[(i + 1) % p.templateIds.length];
}

export function programWorkouts(p: Program, workouts: Workout[]) {
  const ids = new Set(p.templateIds);
  return workouts.filter((w) => w.templateId && ids.has(w.templateId));
}

/**
 * Adherence for one week: programme sessions completed vs sessions planned.
 * Planned = the weekly schedule's training days (the whole week; for the current
 * week only days up to today count, so a Monday doesn't read as 1/5).
 */
export function weekAdherence(p: Program, workouts: Workout[], weekStart: number, now = Date.now()) {
  const end = addDays(weekStart, 7);
  const isCurrent = now >= weekStart && now < end;
  const daysElapsed = isCurrent ? dayIndex(now) + 1 : 7;
  const plannedTotal = p.schedule.filter(Boolean).length;
  const plannedSoFar = p.schedule.slice(0, daysElapsed).filter(Boolean).length;
  const done = programWorkouts(p, workouts).filter((w) => w.startedAt >= weekStart && w.startedAt < end).length;
  return { done, planned: plannedTotal, plannedSoFar };
}

export function programWeek(p: Program, now = Date.now()): number | null {
  if (!p.startedOn) return null;
  return Math.max(1, Math.floor((startOfWeek(now) - startOfWeek(p.startedOn)) / (7 * DAY_MS)) + 1);
}

/** Weeks out from the event, only if a date has been confirmed. */
export function weeksOut(p: Program, now = Date.now()): number | null {
  const d = p.event?.date;
  if (!d) return null;
  const t = new Date(`${d}T00:00:00`).getTime();
  if (Number.isNaN(t)) return null;
  return Math.ceil((t - startOfDay(now)) / (7 * DAY_MS));
}

export function programTemplates(p: Program, templates: Template[]): Template[] {
  const map = new Map(templates.map((t) => [t.id, t]));
  return p.templateIds.map((id) => map.get(id)).filter(Boolean) as Template[];
}

/** Main strength lifts for a programme: its heavy-compound slots, in programme order. */
export function keyLifts(p: Program | undefined | null, templates: Template[]): string[] {
  if (!p) return [];
  const out: string[] = [];
  for (const t of programTemplates(p, templates)) {
    for (const e of t.exercises) if (e.kind === 'heavy' && !out.includes(e.exerciseId)) out.push(e.exerciseId);
  }
  return out;
}

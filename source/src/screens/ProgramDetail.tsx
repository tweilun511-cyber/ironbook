import { useState } from 'react';
import { useExerciseMap, useStore } from '../store';
import { useNav } from '../nav';
import { Button, Confirm, Field, Page, cx, inputCls } from '../ui/kit';
import { IconChevron } from '../ui/icons';
import { ReorderOverlay, useLongPress } from '../ui/reorder';
import { WEEKDAYS, programTemplates, programWeek, weekAdherence, weeksOut } from '../lib/program';
import { fmtDate, startOfWeek, uid } from '../lib/util';
import { lastPerformed } from './Home';
import type { Program, Template } from '../types';

export function ProgramDetail({ id }: { id: string }) {
  const program = useStore((s) => s.data.programs.find((p) => p.id === id));
  const templates = useStore((s) => s.data.templates);
  const workouts = useStore((s) => s.data.workouts);
  const activeId = useStore((s) => s.data.activeProgramId);
  const upsertProgram = useStore((s) => s.upsertProgram);
  const upsertTemplate = useStore((s) => s.upsertTemplate);
  const setActive = useStore((s) => s.setActiveProgram);
  const deleteProgram = useStore((s) => s.deleteProgram);
  const start = useStore((s) => s.startWorkout);
  const { pop, push, showToast } = useNav();
  const exMap = useExerciseMap();
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [reorder, setReorder] = useState<{ index: number; y: number } | null>(null);
  const press = useLongPress((y, index) => setReorder({ index, y }));

  if (!program) return <Page title="Programme" onBack={pop}><div className="gutter py-10 text-mute">This programme was deleted.</div></Page>;
  const isActive = activeId === program.id;
  const tpls = programTemplates(program, templates);
  const others = templates.filter((t) => !program.templateIds.includes(t.id));
  const save = (p: Partial<Program>) => upsertProgram({ ...program, ...p });
  const now = Date.now();
  const adh = weekAdherence(program, workouts, startOfWeek(now), now);
  const wk = programWeek(program, now);
  const out = weeksOut(program, now);

  const addExisting = (t: Template) => {
    save({ templateIds: [...program.templateIds, t.id] });
    upsertTemplate({ ...t, programId: program.id });
  };
  const removeFromProgram = (t: Template) => {
    save({ templateIds: program.templateIds.filter((x) => x !== t.id), schedule: program.schedule.map((x) => (x === t.id ? null : x)) });
    upsertTemplate({ ...t, programId: undefined });
    showToast('Removed from programme. The routine is still under Workouts.');
  };
  const newRoutine = () => {
    const t: Template = { id: uid(), name: `Day ${tpls.length + 1}`, programId: program.id, exercises: [], createdAt: Date.now(), updatedAt: Date.now() };
    upsertTemplate(t);
    save({ templateIds: [...program.templateIds, t.id] });
    push({ kind: 'templateEdit', id: t.id });
  };

  return (
    <Page title={program.name} onBack={pop}
      right={<button className="px-2 text-[16px] font-semibold text-accent" onClick={() => setEditing((e) => !e)}>{editing ? 'Done' : 'Edit'}</button>}>
      <div className="gutter flex flex-col gap-6 py-4 pb-20">
        <section>
          <div className="flex flex-wrap items-center gap-2">
            {isActive
              ? <span className="rounded-full bg-done/15 px-2.5 py-1 text-[12px] font-bold uppercase tracking-wider text-done">Active</span>
              : <Button variant="soft" className="min-h-[36px] rounded-xl px-3 text-[14px]" onClick={() => { setActive(program.id); showToast('Active programme changed'); }}>Make active</Button>}
            {wk && <span className="tnum text-[14px] text-mute">Week {wk}</span>}
            <span className="tnum text-[14px] text-mute">· {adh.done}/{adh.planned} sessions this week</span>
          </div>
          {editing ? (
            <div className="mt-3 flex flex-col gap-3">
              <Field label="Name"><input id="prog-name" className={inputCls} value={program.name} onChange={(e) => save({ name: e.target.value })} /></Field>
              <Field label="Goal"><textarea id="prog-goal" className={cx(inputCls, 'min-h-[72px] py-2.5')} value={program.goal ?? ''} onChange={(e) => save({ goal: e.target.value })} /></Field>
              <Field label="Notes"><textarea id="prog-notes" className={cx(inputCls, 'min-h-[72px] py-2.5')} value={program.notes ?? ''} onChange={(e) => save({ notes: e.target.value })} /></Field>
            </div>
          ) : (
            <>
              {program.goal && <p className="mt-3 text-[15px] leading-relaxed">{program.goal}</p>}
              {program.notes && <p className="mt-2 text-[14px] leading-relaxed text-mute">{program.notes}</p>}
            </>
          )}
          {program.priorityMuscles?.length ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {program.priorityMuscles.map((m) => <span key={m} className="rounded-full bg-accent/15 px-2.5 py-1 text-[12px] font-semibold text-accent">{m}</span>)}
            </div>
          ) : null}
        </section>

        <section className="rounded-2xl bg-surface p-4">
          <div className="label">Target event</div>
          <input id="event-name" aria-label="Event name" className="mt-1 w-full bg-transparent text-[17px] font-semibold outline-none"
            value={program.event?.name ?? ''} placeholder="Competition or goal date"
            onChange={(e) => save({ event: { name: e.target.value, date: program.event?.date ?? null, note: program.event?.note } })} />
          <div className="mt-3 grid grid-cols-[1fr_auto] items-end gap-3">
            <Field label="Date">
              <input id="event-date" type="date" className={inputCls} value={program.event?.date ?? ''}
                onChange={(e) => save({ event: { name: program.event?.name ?? 'Event', date: e.target.value || null, note: program.event?.note } })} />
            </Field>
            <div className="tnum pb-3 text-right font-display text-[22px] font-bold">{out != null ? (out > 0 ? `${out} wk` : 'Now') : 'TBC'}</div>
          </div>
          <div className="mt-2 text-[13px] text-mute">{program.event?.date ? `Counting down to ${fmtDate(new Date(`${program.event.date}T00:00:00`).getTime())}.` : (program.event?.note ?? 'No date set. Add it once it’s confirmed.')}</div>
        </section>

        <section>
          <h2 className="font-display text-[22px] font-semibold tracking-wide">Weekly schedule</h2>
          <div className="mt-1 text-[13px] text-mute">Move sessions around games and rest days. Home follows this schedule.</div>
          <div className="mt-3 flex flex-col gap-1.5">
            {WEEKDAYS.map((d, i) => (
              <label key={d} className="grid grid-cols-[48px_1fr] items-center gap-3">
                <span className="text-[14px] font-semibold">{d.slice(0, 3)}</span>
                <select id={`sched-${i}`} aria-label={`${d} session`} className={cx(inputCls, 'min-h-[44px]', !program.schedule[i] && 'text-mute')}
                  value={program.schedule[i] ?? ''}
                  onChange={(e) => { const s = [...program.schedule]; s[i] = e.target.value || null; save({ schedule: s }); }}>
                  <option value="">Rest / sport</option>
                  {tpls.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-display text-[22px] font-semibold tracking-wide">Rotation</h2>
          <div className="mt-1 text-[13px] text-mute">Order for “next in rotation”. Hold a routine to drag it.</div>
          <div className="mt-3 flex flex-col gap-2">
            {tpls.map((t, i) => {
              const lp = lastPerformed(t.id, workouts);
              return (
                <div key={t.id} className="flex select-none items-center gap-2 rounded-2xl bg-surface p-3" data-index={i} {...press}>
                  <div className="tnum w-7 text-center font-display text-[20px] font-bold text-accent">{i + 1}</div>
                  <button className="min-w-0 flex-1 text-left" onClick={() => push({ kind: 'template', id: t.id })}>
                    <div className="truncate text-[16px] font-semibold">{t.name}</div>
                    <div className="truncate text-[13px] text-mute">{t.exercises.length} exercises · {lp ? `last ${fmtDate(lp, { day: 'numeric', month: 'short' })}` : 'not done yet'}</div>
                  </button>
                  {editing
                    ? <button className="h-9 rounded-lg bg-danger/15 px-3 text-[13px] font-semibold text-danger" onClick={() => removeFromProgram(t)}>Remove</button>
                    : <button className="h-9 rounded-lg bg-accent px-3 text-[13px] font-semibold text-white" onClick={() => { start(t.id); }}>Start</button>}
                  {!editing && <IconChevron size={16} className="text-mute" />}
                </div>
              );
            })}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="soft" onClick={newRoutine}>New routine</Button>
            <select id="add-existing" aria-label="Add an existing routine" className={cx(inputCls, 'font-semibold')} value=""
              onChange={(e) => { const t = others.find((x) => x.id === e.target.value); if (t) addExisting(t); }}>
              <option value="">Add existing…</option>
              {others.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
        </section>

        {editing && (
          <Button variant="danger" onClick={() => setConfirmDel(true)}>Delete programme</Button>
        )}
      </div>
      {reorder && (
        <ReorderOverlay initialIndex={reorder.index} initialY={reorder.y}
          items={tpls.map((t) => ({ key: t.id, title: t.name, subtitle: t.exercises.map((e) => exMap.get(e.exerciseId)?.name.replace(/ \(.*\)| · .*/g, '')).slice(0, 3).join(', ') }))}
          onMove={(from, to) => { const ids = tpls.map((t) => t.id); const [x] = ids.splice(from, 1); ids.splice(to, 0, x); save({ templateIds: ids }); }}
          onClose={() => setReorder(null)} />
      )}
      <Confirm open={confirmDel} onClose={() => setConfirmDel(false)} danger title="Delete programme?"
        body="Its routines and every logged workout stay. They just won’t be grouped under this programme."
        confirmLabel="Delete programme" onConfirm={() => { deleteProgram(program.id); showToast('Programme deleted'); pop(); }} />
    </Page>
  );
}

import { useMemo, useState } from 'react';
import { useExerciseMap, useStore } from '../store';
import { useNav } from '../nav';
import { Stepper, cx, inputCls } from '../ui/kit';
import { IconBack, IconChevron } from '../ui/icons';
import { directSetsByMuscle, exerciseSeries, prsForWorkout, sortedWorkouts, workoutDuration, workoutSetCount, workoutVolume } from '../lib/stats';
import { keyLifts, weekAdherence } from '../lib/program';
import { inferKind } from '../lib/progression';
import { addDays, fmtDate, fmtDuration, fmtKg, fmtNum, startOfWeek } from '../lib/util';
import type { CheckIn, Muscle } from '../types';

const FALLBACK_LIFTS = ['bench-press', 'squat', 'deadlift', 'shoulder-press'];

function pct(a: number, b: number) {
  if (!b) return null;
  return ((a - b) / b) * 100;
}

function DeltaPct({ cur, prev }: { cur: number; prev: number }) {
  const p = pct(cur, prev);
  if (p == null) return <span className="text-[12px] text-mute">no prior week</span>;
  return <span className={cx('tnum text-[12px] font-semibold', p > 0.5 ? 'text-done' : p < -0.5 ? 'text-danger' : 'text-mute')}>{p > 0 ? '▲' : p < 0 ? '▼' : '•'} {fmtNum(Math.abs(p), 0)}% vs last week</span>;
}

export function WeeklyReport() {
  const data = useStore((s) => s.data);
  const upsertCheckIn = useStore((s) => s.upsertCheckIn);
  const exMap = useExerciseMap();
  const push = useNav((s) => s.push);
  const [offset, setOffset] = useState(0);
  const bw = data.settings.bodyweight;
  const program = data.programs.find((p) => p.id === data.activeProgramId) ?? null;

  const now = Date.now();
  const ws = addDays(startOfWeek(now), -7 * offset);
  const we = addDays(ws, 7);
  const prevWs = addDays(ws, -7);
  const inWeek = useMemo(() => sortedWorkouts(data.workouts).filter((w) => w.startedAt >= ws && w.startedAt < we), [data.workouts, ws, we]);
  const inPrev = useMemo(() => data.workouts.filter((w) => w.startedAt >= prevWs && w.startedAt < ws), [data.workouts, prevWs, ws]);

  const sets = inWeek.reduce((n, w) => n + workoutSetCount(w), 0);
  const prevSets = inPrev.reduce((n, w) => n + workoutSetCount(w), 0);
  const vol = inWeek.reduce((n, w) => n + workoutVolume(w, exMap, bw), 0);
  const prevVol = inPrev.reduce((n, w) => n + workoutVolume(w, exMap, bw), 0);
  const time = inWeek.reduce((n, w) => n + workoutDuration(w), 0);
  const adh = program ? weekAdherence(program, data.workouts, ws, now) : null;

  const adhHistory = useMemo(() => {
    if (!program) return [];
    return Array.from({ length: 8 }, (_, i) => {
      const s = addDays(startOfWeek(now), -7 * (7 - i));
      return { start: s, ...weekAdherence(program, data.workouts, s, now) };
    });
  }, [program, data.workouts, now]);

  const direct = useMemo(() => directSetsByMuscle(data.workouts, ws, we, exMap), [data.workouts, ws, we, exMap]);
  const priority = program?.priorityMuscles ?? [];
  const muscles = ([...new Set([...priority, ...direct.keys()])] as Muscle[])
    .sort((a, b) => (direct.get(b)?.sets ?? 0) - (direct.get(a)?.sets ?? 0));
  const maxSets = Math.max(20, ...muscles.map((m) => direct.get(m)?.sets ?? 0));

  // Strength: best e1RM per key lift this week vs its best before this week.
  const lifts = (program ? keyLifts(program, data.templates) : []).concat(program ? [] : FALLBACK_LIFTS).filter((id) => exMap.has(id));
  const strength = useMemo(() => lifts.map((id) => {
    const pts = exerciseSeries(id, data.workouts, exMap, bw);
    const thisWk = Math.max(0, ...pts.filter((p) => p.ts >= ws && p.ts < we).map((p) => p.e1rm ?? 0));
    const before = pts.filter((p) => p.ts < ws && p.e1rm);
    const last = before.length ? before[before.length - 1].e1rm! : 0;
    return { id, thisWk, last };
  }), [lifts.join(','), data.workouts, exMap, bw, ws, we]); // eslint-disable-line react-hooks/exhaustive-deps

  const prCount = useMemo(() => inWeek.reduce((n, w) => n + prsForWorkout(w, data.workouts, exMap, bw).length, 0), [inWeek, data.workouts, exMap, bw]);

  // Fatigue signals from the logs themselves.
  const failureCompound = inWeek.reduce((n, w) => n + w.exercises.reduce((m, e) => {
    const kind = e.kind ?? inferKind(exMap.get(e.exerciseId));
    if (kind === 'isolation') return m;
    return m + e.sets.filter((s) => s.done && s.type !== 'warmup' && s.rir != null && s.rir <= 0).length;
  }, 0), 0);
  const dips = strength.filter((s) => s.thisWk && s.last && s.thisWk < s.last * 0.95);

  const ci: CheckIn = data.checkIns.find((c) => c.weekStart === ws) ?? { weekStart: ws, sleep: null, soreness: null, energy: null, stress: null, sportSessions: null, note: '', updatedAt: 0 };
  const setCi = (p: Partial<CheckIn>) => upsertCheckIn({ ...ci, ...p });

  const flags: { tone: 'warn' | 'ok'; text: string }[] = [];
  if (dips.length >= 2) flags.push({ tone: 'warn', text: `Estimated 1RM down 5%+ on ${dips.length} key lifts (${dips.map((d) => exMap.get(d.id)?.name.replace(/ \(.*\)/, '')).join(', ')}). If it repeats next week, consider a lighter week.` });
  else if (dips.length === 1) flags.push({ tone: 'warn', text: `${exMap.get(dips[0].id)?.name.replace(/ \(.*\)/, '')} e1RM dipped 5%+ vs last session. One bad day is normal; watch for a trend.` });
  if (failureCompound >= 3) flags.push({ tone: 'warn', text: `${failureCompound} compound sets logged at RIR 0. Compounds are planned at 1–3 RIR to keep fatigue manageable.` });
  if ((ci.sleep ?? 5) <= 2) flags.push({ tone: 'warn', text: 'Poor sleep this week. Expect lower performance and prioritise recovery.' });
  if ((ci.soreness ?? 0) >= 4) flags.push({ tone: 'warn', text: 'High soreness reported. Keep RIR at the top of each target range this week.' });
  if ((ci.sportSessions ?? 0) >= 3) flags.push({ tone: 'warn', text: `${ci.sportSessions} sport sessions this week on top of lifting. Keep legs day away from game days.` });
  if (adh && offset > 0 && adh.done < adh.planned) flags.push({ tone: 'warn', text: `${adh.planned - adh.done} planned session${adh.planned - adh.done > 1 ? 's' : ''} missed this week.` });
  if (!flags.length && inWeek.length) flags.push({ tone: 'ok', text: 'No fatigue warning signs in the logs this week.' });

  return (
    <section className="mt-5" data-testid="weekly-report">
      <div className="flex items-center justify-between">
        <button aria-label="Previous week" onClick={() => setOffset((o) => o + 1)} className="grid h-10 w-10 place-items-center rounded-lg bg-raised"><IconBack size={18} /></button>
        <div className="text-center">
          <div className="font-display text-[20px] font-semibold tracking-wide">{offset === 0 ? 'This week' : offset === 1 ? 'Last week' : `Week of ${fmtDate(ws, { day: 'numeric', month: 'short' })}`}</div>
          <div className="text-[12px] text-mute">{fmtDate(ws, { day: 'numeric', month: 'short' })} – {fmtDate(addDays(ws, 6), { day: 'numeric', month: 'short' })}{program ? ` · ${program.name.split('—')[0].trim()}` : ''}</div>
        </div>
        <button aria-label="Next week" disabled={offset === 0} onClick={() => setOffset((o) => Math.max(0, o - 1))} className="grid h-10 w-10 place-items-center rounded-lg bg-raised disabled:opacity-30"><IconChevron size={18} /></button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-surface p-4">
          <div className="label">Adherence</div>
          <div className="tnum mt-1 font-display text-[28px] font-bold leading-none">{adh ? `${adh.done}/${adh.planned}` : inWeek.length}</div>
          <div className="mt-1 text-[12px] text-mute">{adh ? `sessions · ${adh.plannedSoFar} due so far` : 'sessions'}</div>
          {adhHistory.length > 0 && (
            <div className="mt-2 flex h-6 items-end gap-1" aria-label="Adherence, last 8 weeks">
              {adhHistory.map((h) => (
                <div key={h.start} className="flex-1 rounded-sm bg-raised" style={{ height: '100%' }} title={`${fmtDate(h.start, { day: 'numeric', month: 'short' })}: ${h.done}/${h.planned}`}>
                  <div className={cx('w-full rounded-sm', h.start === ws ? 'bg-accent' : 'bg-accent/50')} style={{ height: `${Math.min(1, h.planned ? h.done / h.planned : 0) * 100}%`, marginTop: `${(1 - Math.min(1, h.planned ? h.done / h.planned : 0)) * 100}%` }} />
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-2xl bg-surface p-4">
          <div className="label">Working sets</div>
          <div className="tnum mt-1 font-display text-[28px] font-bold leading-none">{sets}</div>
          <div className="mt-1"><DeltaPct cur={sets} prev={prevSets} /></div>
        </div>
        <div className="rounded-2xl bg-surface p-4">
          <div className="label">Volume</div>
          <div className="tnum mt-1 font-display text-[28px] font-bold leading-none">{fmtKg(vol)}</div>
          <div className="mt-1"><DeltaPct cur={vol} prev={prevVol} /></div>
        </div>
        <div className="rounded-2xl bg-surface p-4">
          <div className="label">Time training</div>
          <div className="tnum mt-1 font-display text-[28px] font-bold leading-none">{inWeek.length ? fmtDuration(time) : '–'}</div>
          <div className="mt-1 text-[12px] text-mute">{inWeek.length ? `avg ${fmtDuration(time / inWeek.length)} · ${prCount} PR${prCount === 1 ? '' : 's'}` : 'no sessions'}</div>
        </div>
      </div>

      {inWeek.length > 0 && (
        <div className="mt-3 flex flex-col gap-1.5">
          {inWeek.map((w) => (
            <button key={w.id} onClick={() => push({ kind: 'workout', id: w.id })} className="tnum flex items-center gap-3 rounded-xl bg-surface px-3 py-2.5 text-left text-[14px] active:bg-raised">
              <span className="w-9 text-mute">{fmtDate(w.startedAt, { weekday: 'short' })}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{w.name}</span>
              <span className="text-mute">{fmtDuration(workoutDuration(w))} · {workoutSetCount(w)} sets</span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 rounded-2xl bg-surface p-4">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-[19px] font-semibold tracking-wide">Direct sets per muscle</h3>
          <span className="text-[12px] text-mute">sets · days hit</span>
        </div>
        <div className="mt-3 flex flex-col gap-2.5">
          {muscles.map((m) => {
            const v = direct.get(m) ?? { sets: 0, days: 0 };
            const isP = priority.includes(m);
            return (
              <div key={m} className="grid grid-cols-[96px_1fr_30px_28px] items-center gap-2" data-testid={`muscle-${m}`}>
                <div className={cx('truncate text-[13px] font-semibold', isP && 'text-accent')}>{isP ? '★ ' : ''}{m}</div>
                <div className="relative h-5 rounded-md bg-raised">
                  <div className="absolute inset-y-0 rounded-md bg-accent/12" style={{ left: `${(10 / maxSets) * 100}%`, width: `${(10 / maxSets) * 100}%`, background: 'rgb(var(--accent) / 0.12)' }} />
                  <div className={cx('absolute inset-y-0 left-0 rounded-md', isP ? 'bg-accent' : 'bg-accent/60')} style={{ width: `${(v.sets / maxSets) * 100}%` }} />
                </div>
                <div className="tnum text-right text-[14px] font-semibold">{v.sets}</div>
                <div className={cx('tnum text-right text-[12px] font-semibold', v.days >= 2 ? 'text-done' : 'text-mute')}>{v.days}×</div>
              </div>
            );
          })}
          {muscles.length === 0 && <div className="py-3 text-center text-[14px] text-mute">No sets logged this week.</div>}
        </div>
        <div className="mt-3 text-[12px] leading-relaxed text-mute">Completed working sets, warm-ups excluded, counted for each exercise’s primary muscles. Shaded band = 10–20 sets. ★ = programme priority. Days hit = how many separate days trained it (2× is the usual hypertrophy target).</div>
      </div>

      {strength.length > 0 && (
        <div className="mt-3 rounded-2xl bg-surface p-4">
          <h3 className="font-display text-[19px] font-semibold tracking-wide">Strength · est. 1RM</h3>
          <div className="mt-2 flex flex-col">
            {strength.map((s) => {
              const d = s.thisWk && s.last ? pct(s.thisWk, s.last) : null;
              return (
                <button key={s.id} onClick={() => push({ kind: 'exercise', id: s.id })} className="tnum flex min-h-[44px] items-center gap-2 border-b border-line/50 text-left text-[14px] last:border-0">
                  <span className="min-w-0 flex-1 truncate">{exMap.get(s.id)?.name}</span>
                  <span className="font-semibold">{s.thisWk ? `${fmtNum(s.thisWk)} kg` : '–'}</span>
                  <span className={cx('w-14 text-right text-[12px] font-semibold', d == null ? 'text-mute' : d > 0.5 ? 'text-done' : d < -0.5 ? 'text-danger' : 'text-mute')}>
                    {d == null ? (s.thisWk ? 'new' : '') : `${d > 0 ? '+' : ''}${fmtNum(d, 1)}%`}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-2 text-[12px] text-mute">Best estimate this week vs the previous session (Epley). Pull-ups and dips need your bodyweight in Settings.</div>
        </div>
      )}

      <div className="mt-3 rounded-2xl bg-surface p-4" data-testid="recovery">
        <h3 className="font-display text-[19px] font-semibold tracking-wide">Recovery & fatigue</h3>
        <div className="mt-2 flex flex-col gap-2">
          {flags.map((f, i) => (
            <div key={i} className={cx('rounded-xl px-3 py-2 text-[13.5px] leading-snug', f.tone === 'warn' ? 'bg-warm/12 text-fg' : 'bg-done/12 text-fg')} style={{ background: f.tone === 'warn' ? 'rgb(var(--warm) / 0.12)' : 'rgb(var(--done) / 0.12)' }}>
              {f.text}
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-col gap-3">
          {([['sleep', 'Sleep', 'poor', 'great'], ['energy', 'Energy', 'flat', 'high'], ['soreness', 'Soreness', 'none', 'very'], ['stress', 'Stress', 'low', 'high']] as const).map(([k, label, lo, hi]) => (
            <div key={k} className="grid grid-cols-[72px_1fr] items-center gap-2">
              <span className="text-[14px] font-semibold">{label}</span>
              <div className="flex items-center gap-1">
                <span className="w-9 text-[11px] text-mute">{lo}</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} aria-label={`${label} ${n}`} aria-pressed={ci[k] === n} onClick={() => setCi({ [k]: ci[k] === n ? null : n })}
                    className={cx('tnum h-9 flex-1 rounded-lg text-[14px] font-semibold', ci[k] === n ? 'bg-accent text-white' : 'bg-raised text-mute')}>{n}</button>
                ))}
                <span className="w-9 text-right text-[11px] text-mute">{hi}</span>
              </div>
            </div>
          ))}
          <div className="grid grid-cols-[1fr_150px] items-center gap-2">
            <span className="text-[14px] font-semibold">Sport sessions<br /><span className="text-[12px] font-normal text-mute">basketball, pickleball…</span></span>
            <Stepper value={ci.sportSessions ?? 0} min={0} max={14} onChange={(v) => setCi({ sportSessions: v })} />
          </div>
          <textarea id={`ci-note-${ws}`} className={cx(inputCls, 'min-h-[72px] py-2.5 text-[15px]')} placeholder="Notes: joints, niggles, diet, how sessions felt…"
            value={ci.note} onChange={(e) => setCi({ note: e.target.value })} />
        </div>
      </div>
    </section>
  );
}

import { exercises as baseExercises, Exercise } from '../catalog/exercises';
import { muscleById, MuscleGroup, muscleGroups } from '../catalog/muscles';
import { splitByDays, templates } from '../catalog/templates';
import { AppState, uid } from '../data/store';
import type { LoggedSession, PlannedSession, PrescribedExercise, PrescribedSet, Program } from '../data/types';

export function allExercises(s: AppState): Exercise[] {
  return [...baseExercises, ...s.customExercises];
}

export function findExercise(s: AppState, id: string): Exercise | undefined {
  return baseExercises.find((e) => e.id === id) ?? s.customExercises.find((e) => e.id === id);
}

// Factor efectivo de cada músculo: principal 100 %, secundario = personal si existe, si no el sugerido.
export function factorsFor(s: AppState, ex: Exercise): Record<string, number> {
  const personal = s.personalFactors[ex.id] ?? {};
  const out: Record<string, number> = {};
  for (const m of ex.muscles) out[m.muscle] = m.role === 'principal' ? 100 : (personal[m.muscle] ?? m.factor);
  return out;
}

// ——— Prescripción por defecto (punto de partida que el usuario edita) ———
export function defaultSets(ex: Exercise): PrescribedSet[] {
  const compound = ex.kind === 'compuesto';
  const work: PrescribedSet = {
    type: 'efectiva',
    repsMin: compound ? 6 : 10,
    repsMax: compound ? 10 : 15,
    kg: null,
    rir: 2,
    restSec: compound ? 150 : 90,
  };
  return [work, { ...work }, { ...work }];
}

export function prescribe(ex: Exercise): PrescribedExercise {
  return { id: uid('pe'), exerciseId: ex.id, sets: defaultSets(ex) };
}

export function sessionFromTemplate(s: AppState, templateId: string, name?: string): PlannedSession {
  const t = templates.find((x) => x.id === templateId)!;
  return {
    id: uid('ps'),
    name: name ?? t.name,
    day: null,
    exercises: t.exerciseIds.map((id) => findExercise(s, id)).filter(Boolean).map((e) => prescribe(e!)),
  };
}

export function createProgram(s: AppState, days: number): Program {
  const split = splitByDays[Math.min(6, Math.max(2, days))];
  const sessions = split.templateIds.map((tid, i) => {
    const base = sessionFromTemplate(s, tid);
    const repeated = split.templateIds.indexOf(tid) !== i;
    return repeated ? { ...base, name: `${base.name} 2` } : base;
  });
  return {
    id: uid('prog'),
    name: split.label,
    goal: s.profile?.goal ?? 'Hipertrofia',
    startDate: Date.now(),
    priorityGroups: [],
    blocks: [{ id: uid('blk'), type: 'acumulación', weeks: [{ id: uid('wk'), number: 1, deload: false, sessions }] }],
  };
}

export function weekSessions(p: Program | null): PlannedSession[] {
  return p?.blocks[0]?.weeks[0]?.sessions ?? [];
}

// La sesión que toca hoy: la siguiente en la rotación después de la última registrada.
export function nextPlannedSession(s: AppState): PlannedSession | null {
  const list = weekSessions(s.program);
  if (!list.length) return null;
  const last = [...s.sessions].filter((x) => x.finishedAt && x.plannedSessionId).sort((a, b) => b.startedAt - a.startedAt)[0];
  const i = last ? list.findIndex((x) => x.id === last.plannedSessionId) : -1;
  return list[(i + 1) % list.length];
}

// ——— Cálculos que nunca se guardan: salen de las series ———
export const e1rm = (kg: number, reps: number) => (reps > 0 && reps <= 10 ? kg * (1 + reps / 30) : 0);

export function tonnageKg(ex: Exercise | undefined, kg: number, reps: number, bodyWeight: number | null) {
  if (!ex) return kg * reps;
  let load = kg;
  if (ex.loadType === 'peso corporal') load = bodyWeight ?? 0;
  if (ex.loadType === 'peso corporal + lastre') load = (bodyWeight ?? 0) + kg;
  if (ex.loadType === 'asistida') load = Math.max(0, (bodyWeight ?? 0) - kg);
  if (ex.bilateralDumbbells) load *= 2;
  return load * reps;
}

export function latestBodyWeight(s: AppState): number | null {
  const m = [...s.measurements].sort((a, b) => b.date - a.date)[0];
  return m?.weightKg ?? null;
}

export function bestE1rm(s: AppState, exerciseId: string, excludeSessionId?: string) {
  let best = 0;
  for (const ses of s.sessions) {
    if (ses.id === excludeSessionId) continue;
    for (const e of ses.exercises)
      if (e.exerciseId === exerciseId)
        for (const x of e.sets) if (x.doneAt && x.type === 'efectiva') best = Math.max(best, e1rm(x.kg, x.reps));
  }
  return best;
}

export function lastSetsFor(s: AppState, exerciseId: string, excludeSessionId?: string) {
  const sorted = [...s.sessions].filter((x) => x.id !== excludeSessionId).sort((a, b) => b.startedAt - a.startedAt);
  for (const ses of sorted) {
    const e = ses.exercises.find((x) => x.exerciseId === exerciseId);
    const done = e?.sets.filter((x) => x.doneAt) ?? [];
    if (done.length) return { sets: done, date: ses.startedAt };
  }
  return null;
}

export function trainedDays(s: AppState) {
  return new Set(s.sessions.filter((x) => x.finishedAt).map((x) => new Date(x.startedAt).toDateString())).size;
}

// ——— Volumen semanal por grupo muscular ———
export type Band = { label: string; message: string; tone: 'low' | 'ok' | 'high' | 'danger' };

export function bandFor(total: number): Band {
  if (total < 4) return { label: 'Bajo el mínimo', message: 'Recomienda llegar al menos a 4', tone: 'low' };
  if (total < 8) return { label: 'Mínimo', message: 'Suficiente para mantener', tone: 'ok' };
  if (total < 16) return { label: 'Adecuado', message: 'Rango promedio recomendado', tone: 'ok' };
  if (total < 25) return { label: 'Alto', message: 'Volumen alto, vigilar recuperación', tone: 'high' };
  if (total <= 30) return { label: 'Muy alto', message: 'Se acerca al límite', tone: 'high' };
  return { label: 'No recomendado', message: 'Supera lo recomendado', tone: 'danger' };
}

export type GroupVolume = { group: MuscleGroup; direct: number; indirect: number; total: number; band: Band; lowDirect: boolean };

type SetSource = { exerciseId: string; effectiveSets: number; factors?: Record<string, number> };

function volumeFrom(s: AppState, sources: SetSource[]): GroupVolume[] {
  const acc = Object.fromEntries(muscleGroups.map((g) => [g, { direct: 0, indirect: 0 }])) as Record<MuscleGroup, { direct: number; indirect: number }>;
  for (const src of sources) {
    const ex = findExercise(s, src.exerciseId);
    if (!ex || !src.effectiveSets) continue;
    const f = src.factors ?? factorsFor(s, ex);
    // El grupo toma el mayor factor entre sus músculos en ese ejercicio.
    const byGroup: Partial<Record<MuscleGroup, number>> = {};
    for (const [mid, factor] of Object.entries(f)) {
      const g = muscleById[mid]?.group;
      if (g) byGroup[g] = Math.max(byGroup[g] ?? 0, factor);
    }
    for (const [g, factor] of Object.entries(byGroup) as [MuscleGroup, number][]) {
      if (factor >= 100) acc[g].direct += src.effectiveSets;
      else acc[g].indirect += (src.effectiveSets * factor) / 100;
    }
  }
  return muscleGroups.map((g) => {
    const { direct, indirect } = acc[g];
    const total = direct + indirect;
    return { group: g, direct, indirect, total, band: bandFor(total), lowDirect: direct < 4 };
  });
}

export function plannedWeekVolume(s: AppState): GroupVolume[] {
  return volumeFrom(
    s,
    weekSessions(s.program).flatMap((ps) =>
      ps.exercises.map((pe) => ({ exerciseId: pe.exerciseId, effectiveSets: pe.sets.filter((x) => x.type === 'efectiva').length })),
    ),
  );
}

export function loggedVolumeSince(s: AppState, since: number): GroupVolume[] {
  return volumeFrom(
    s,
    s.sessions
      .filter((x) => x.startedAt >= since)
      .flatMap((ses) =>
        ses.exercises.map((e) => ({
          exerciseId: e.exerciseId,
          effectiveSets: e.sets.filter((x) => x.doneAt && x.type === 'efectiva').length,
          factors: Object.keys(e.factors).length ? e.factors : undefined,
        })),
      ),
  );
}

export function startOfWeek(t = Date.now()) {
  const d = new Date(t);
  const day = (d.getDay() + 6) % 7; // lunes = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d.getTime();
}

export function newLoggedSession(s: AppState, planned: PlannedSession | null): LoggedSession {
  const id = uid('ls');
  return {
    id,
    plannedSessionId: planned?.id ?? null,
    name: planned?.name ?? 'Sesión libre',
    startedAt: Date.now(),
    finishedAt: null,
    rating: null,
    note: '',
    exercises: (planned?.exercises ?? []).map((pe) => {
      const ex = findExercise(s, pe.exerciseId);
      const last = lastSetsFor(s, pe.exerciseId);
      const lastWork = last?.sets.filter((x) => x.type === 'efectiva') ?? [];
      let wi = 0;
      return {
        exerciseId: pe.exerciseId,
        prescribedId: pe.id,
        factors: ex ? factorsFor(s, ex) : {},
        sets: pe.sets.map((ps) => {
          const prev = ps.type === 'efectiva' ? lastWork[Math.min(wi++, Math.max(0, lastWork.length - 1))] : undefined;
          return {
            type: ps.type,
            kg: prev?.kg ?? ps.kg ?? 0,
            reps: prev?.reps ?? ps.repsMax,
            rir: prev?.rir ?? ps.rir,
            doneAt: null,
          };
        }),
      };
    }),
  };
}

export function sessionVolume(s: AppState, ses: LoggedSession): GroupVolume[] {
  return volumeFrom(
    s,
    ses.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      effectiveSets: e.sets.filter((x) => x.doneAt && x.type === 'efectiva').length,
      factors: Object.keys(e.factors).length ? e.factors : undefined,
    })),
  );
}

export function sessionStats(s: AppState, ses: LoggedSession) {
  const bw = latestBodyWeight(s);
  let sets = 0;
  let tonnage = 0;
  const records: { exerciseId: string; kg: number; reps: number; e1rm: number }[] = [];
  for (const e of ses.exercises) {
    const ex = findExercise(s, e.exerciseId);
    const prevBest = bestE1rm({ ...s, sessions: s.sessions.filter((x) => x.startedAt < ses.startedAt) }, e.exerciseId, ses.id);
    let top: (typeof records)[number] | null = null;
    for (const x of e.sets) {
      if (!x.doneAt || x.type !== 'efectiva') continue;
      sets++;
      tonnage += tonnageKg(ex, x.kg, x.reps, bw);
      const v = e1rm(x.kg, x.reps);
      if (prevBest > 0 && v > prevBest + 0.05 && (!top || v > top.e1rm)) top = { exerciseId: e.exerciseId, kg: x.kg, reps: x.reps, e1rm: v };
    }
    if (top) records.push(top);
  }
  const minutes = Math.round(((ses.finishedAt ?? Date.now()) - ses.startedAt) / 60000);
  return { sets, tonnage, records, minutes };
}

export function plannedSessionVolume(s: AppState, ps: PlannedSession): GroupVolume[] {
  return volumeFrom(s, ps.exercises.map((pe) => ({ exerciseId: pe.exerciseId, effectiveSets: pe.sets.filter((x) => x.type === 'efectiva').length })));
}

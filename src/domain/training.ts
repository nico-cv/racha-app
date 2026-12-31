import { exercises as baseExercises, Exercise } from '../catalog/exercises';
import { muscleById, MuscleGroup, muscleGroups } from '../catalog/muscles';
import { quickTemplateIds, splitByDays, templates } from '../catalog/templates';
import { AppState, getState, setState, uid } from '../data/store';
import type { BlockType, CardioType, Goal, LoggedSession, PlannedCardio, PlannedSession, PrescribedExercise, PrescribedSet, Program } from '../data/types';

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
  const split = splitByDays[Math.min(7, Math.max(1, days))];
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
  // Si una sesión tiene asignado el día de hoy (o se movió a hoy) y no se ha hecho ni saltado hoy, va primero.
  const today = (new Date().getDay() + 6) % 7;
  const doneToday = new Set(s.sessions.filter((x) => x.finishedAt && new Date(x.startedAt).toDateString() === new Date().toDateString()).map((x) => x.plannedSessionId));
  const fixed = list.find((x) => effectiveDay(s, x) === today && !doneToday.has(x.id));
  if (fixed) return fixed;
  const upcoming = list
    .filter((x) => effectiveDay(s, x) !== null && !doneThisWeek(s, x.id))
    .sort((a, b) => ((effectiveDay(s, a)! - today + 7) % 7) - ((effectiveDay(s, b)! - today + 7) % 7))[0];
  if (upcoming) return upcoming;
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
  return new Set(s.sessions.filter((x) => x.finishedAt && !x.skipped).map((x) => new Date(x.startedAt).toDateString())).size;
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
    name: planned?.name ?? 'Entrenamiento',
    startedAt: Date.now(),
    finishedAt: null,
    rating: null,
    note: '',
    exercises: (planned?.exercises ?? []).map((pe) => {
      const ex = findExercise(s, pe.exerciseId);
      const last = lastSetsFor(s, pe.exerciseId);
      const lastWork = last?.sets.filter((x) => x.type === 'efectiva') ?? [];
      let wi = 0;
      // Una carga fijada después de la última vez manda; si no, se parte de lo que hizo la última vez.
      const fixed = !!pe.loadSetAt && (!last || pe.loadSetAt > last.date);
      return {
        exerciseId: pe.exerciseId,
        prescribedId: pe.id,
        factors: ex ? factorsFor(s, ex) : {},
        sets: pe.sets.map((ps) => {
          if (fixed && ps.kg !== null) return { type: ps.type, kg: ps.kg, reps: ps.repsMin, rir: ps.rir, doneAt: null };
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

// ——— Programa: microciclo y mesociclo ———
export function mainGroupOf(ex: Exercise): MuscleGroup | undefined {
  const m = ex.muscles.find((x) => x.role === 'principal');
  return m ? muscleById[m.muscle]?.group : undefined;
}

const lowerGroups: MuscleGroup[] = ['Glúteo', 'Cuádriceps', 'Isquios', 'Aductores', 'Pantorrilla', 'Tibial', 'Lumbar'];

export type CalendarSlot = { day: number; block?: number; order?: number; templateId: string };

export type ProgramPlan = {
  slots: CalendarSlot[];
  cardio: PlannedCardio[];
  priorityGroups: MuscleGroup[];
  microGoal: Goal;
  microcycles: number;
  mesoGoal: BlockType;
};

export const cardioTypes: CardioType[] = ['Caminata', 'Trote', 'Bicicleta', 'Elíptica', 'Remo', 'Natación', 'HIIT', 'Fútbol', 'Tenis', 'Básquetbol', 'Pádel'];

// Reparte el split sugerido en la semana dejando descansos entre medio.
export function suggestSlots(days: number): CalendarSlot[] {
  const n = Math.min(7, Math.max(1, days));
  const layout: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
  return splitByDays[n].templateIds.map((templateId, i) => ({ day: layout[n][i], block: 1, templateId }));
}

// Suma ejercicios a los músculos prioritarios hasta ~10 series directas por microciclo.
export function addPriorityVolume(s: AppState, sessions: PlannedSession[], priority: MuscleGroup[]): PlannedSession[] {
  const directFor = (g: MuscleGroup) =>
    sessions.reduce(
      (n, ps) => n + ps.exercises.filter((pe) => { const ex = findExercise(s, pe.exerciseId); return ex && mainGroupOf(ex) === g; }).reduce((k, pe) => k + pe.sets.filter((x) => x.type === 'efectiva').length, 0),
      0,
    );
  for (const g of priority) {
    const candidates = allExercises(s)
      .filter((e) => mainGroupOf(e) === g)
      .sort((a, b) => Number(a.kind === 'compuesto') - Number(b.kind === 'compuesto'));
    let guard = 0;
    while (sessions.length && directFor(g) < 10 && guard++ < 4 && candidates.length) {
      const used = new Set(sessions.flatMap((ps) => ps.exercises.map((pe) => pe.exerciseId)));
      const ex = candidates.find((c) => !used.has(c.id)) ?? candidates[guard % candidates.length];
      // Preferir sesiones que ya trabajan la misma zona (tren superior o inferior).
      const lower = (gr?: MuscleGroup) => !!gr && lowerGroups.includes(gr);
      const sameZone = (ps: PlannedSession) => ps.exercises.some((pe) => { const e = findExercise(s, pe.exerciseId); return e && lower(mainGroupOf(e)) === lower(g); });
      const free = [...sessions].filter((ps) => !ps.exercises.some((pe) => pe.exerciseId === ex.id));
      const pool = free.some(sameZone) ? free.filter(sameZone) : free;
      const target = pool.sort((a, b) => a.exercises.length - b.exercises.length)[0];
      if (!target) break;
      sessions = sessions.map((ps) => (ps.id === target.id ? { ...ps, exercises: [...ps.exercises, prescribe(ex)] } : ps));
    }
  }
  return sessions;
}

export function sessionsFromSlots(s: AppState, slots: CalendarSlot[]): PlannedSession[] {
  const sorted = [...slots].sort((a, b) => a.day - b.day || (a.block ?? 1) - (b.block ?? 1));
  const count: Record<string, number> = {};
  return sorted.map((slot) => {
    const base = sessionForOption(s, slot.templateId);
    count[slot.templateId] = (count[slot.templateId] ?? 0) + 1;
    return { ...base, day: slot.day, block: slot.block, order: slot.order, name: count[slot.templateId] > 1 ? `${base.name} ${count[slot.templateId]}` : base.name };
  });
}

export function createProgramFromPlan(s: AppState, plan: ProgramPlan): Program {
  const sessions = addPriorityVolume(s, sessionsFromSlots(s, plan.slots), plan.priorityGroups);
  const n = sessions.length;
  return {
    id: uid('prog'),
    name: `${plan.microGoal} · ${n} ${n === 1 ? 'día' : 'días'}`,
    goal: plan.microGoal,
    startDate: Date.now(),
    microGoal: plan.microGoal,
    microcycles: plan.microcycles,
    mesoGoal: plan.mesoGoal,
    priorityGroups: plan.priorityGroups,
    cardio: plan.cardio,
    blocks: [{ id: uid('blk'), type: plan.mesoGoal, weeks: [{ id: uid('wk'), number: 1, deload: false, sessions }] }],
  };
}

// En qué microciclo vas: sesiones de la rutina terminadas desde que empezó, divididas por sesiones del microciclo.
export function programPosition(s: AppState) {
  const list = weekSessions(s.program);
  if (!s.program || !list.length) return null;
  const ids = new Set(list.map((x) => x.id));
  const done = s.sessions.filter((x) => x.finishedAt && x.plannedSessionId && ids.has(x.plannedSessionId) && x.startedAt >= s.program!.startDate).length;
  const total = s.program.microcycles ?? 4;
  const micro = Math.floor(done / list.length) + 1;
  return { micro: Math.min(micro, total), total, inMicro: done % list.length, perMicro: list.length, finished: micro > total };
}

// Convierte una sesión anotada en una sesión de la rutina (para "Registrar rutina").
export function plannedFromLogged(ses: LoggedSession, name: string, day: number | null): PlannedSession {
  return {
    id: uid('ps'),
    name,
    day,
    exercises: ses.exercises
      .filter((e) => e.sets.some((x) => x.doneAt))
      .map((e) => ({
        id: uid('pe'),
        exerciseId: e.exerciseId,
        sets: e.sets
          .filter((x) => x.doneAt)
          .map((x) => ({ type: x.type, repsMin: Math.max(1, x.reps - 2), repsMax: x.reps, kg: x.kg || null, rir: x.rir, restSec: 120 })),
      })),
  };
}

// Día que toca esta semana: el del calendario, salvo que se haya movido solo por esta semana.
export function effectiveDay(s: AppState, ps: PlannedSession): number | null {
  const r = s.reschedules.find((x) => x.plannedId === ps.id && x.weekStart === startOfWeek());
  return r ? r.day : ps.day;
}

export function doneThisWeek(s: AppState, plannedId: string) {
  const from = startOfWeek();
  return s.sessions.some((x) => x.finishedAt && x.plannedSessionId === plannedId && x.startedAt >= from);
}

// Marca de la última vez y diferencia con la anterior, para abrir el día sabiendo qué superar.
export function lastMarks(s: AppState, exerciseId: string) {
  const hist = s.sessions
    .filter((x) => x.finishedAt && !x.skipped)
    .sort((a, b) => b.startedAt - a.startedAt)
    .map((x) => x.exercises.find((e) => e.exerciseId === exerciseId)?.sets.filter((y) => y.doneAt && y.type === 'efectiva') ?? [])
    .filter((sets) => sets.length);
  const top = (sets: { kg: number; reps: number }[]) => sets.reduce((a, b) => (b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a));
  if (!hist.length) return null;
  const last = top(hist[0]);
  const prev = hist[1] ? top(hist[1]) : null;
  return { kg: last.kg, reps: last.reps, dKg: prev ? last.kg - prev.kg : null, dReps: prev ? last.reps - prev.reps : null };
}

// Crea una sesión desde una opción de la paleta: plantilla ("t:id" o id), sesión propia ("u:id") o "blank".
export function sessionForOption(s: AppState, key: string): PlannedSession {
  if (key === 'blank') return { id: uid('ps'), name: 'Personalizado', day: null, exercises: [] };
  if (key.startsWith('u:')) {
    const own = weekSessions(s.program).find((x) => x.id === key.slice(2));
    if (own) return { ...own, id: uid('ps'), exercises: own.exercises.map((pe) => ({ ...pe, id: uid('pe'), sets: pe.sets.map((x) => ({ ...x })) })) };
  }
  return sessionFromTemplate(s, key.startsWith('t:') ? key.slice(2) : key);
}

export function sessionPalette(s: AppState): { key: string; label: string; kind: 'session' | 'cardio' }[] {
  const own = weekSessions(s.program);
  const ownNames = new Set(own.map((x) => x.name));
  return [
    ...own.map((x) => ({ key: `u:${x.id}`, label: x.name, kind: 'session' as const })),
    ...quickTemplateIds.map((id) => templates.find((tp) => tp.id === id)!).filter((tp) => !ownNames.has(tp.name)).map((tp) => ({ key: `t:${tp.id}`, label: tp.name, kind: 'session' as const })),
    { key: 'blank', label: 'Personalizado', kind: 'session' as const },
    ...cardioTypes.map((c) => ({ key: `c:${c}`, label: c, kind: 'cardio' as const })),
  ];
}

// Tonelaje por grupo muscular según la distribución del estímulo: cada serie efectiva reparte
// su tonelaje al grupo según el mayor factor de sus músculos (principal = 100 %).
export function sessionMuscleTonnage(s: AppState, ses: LoggedSession): { group: MuscleGroup; kg: number }[] {
  const bw = latestBodyWeight(s);
  const acc: Partial<Record<MuscleGroup, number>> = {};
  for (const e of ses.exercises) {
    const ex = findExercise(s, e.exerciseId);
    if (!ex) continue;
    const f = Object.keys(e.factors).length ? e.factors : factorsFor(s, ex);
    const byGroup: Partial<Record<MuscleGroup, number>> = {};
    for (const [mid, factor] of Object.entries(f)) {
      const g = muscleById[mid]?.group;
      if (g) byGroup[g] = Math.max(byGroup[g] ?? 0, factor);
    }
    const ton = e.sets.filter((x) => x.doneAt && x.type === 'efectiva').reduce((n, x) => n + tonnageKg(ex, x.kg, x.reps, bw), 0);
    for (const [g, factor] of Object.entries(byGroup) as [MuscleGroup, number][]) acc[g] = (acc[g] ?? 0) + (ton * factor) / 100;
  }
  return (Object.entries(acc) as [MuscleGroup, number][]).filter(([, kg]) => kg > 0).map(([group, kg]) => ({ group, kg })).sort((a, b) => b.kg - a.kg);
}

// Cardio: qué datos tiene sentido pedir según el tipo.
export const distanceCardio: CardioType[] = ['Caminata', 'Trote', 'Bicicleta', 'Elíptica', 'Remo', 'Natación'];
export const sportCardio: CardioType[] = ['Fútbol', 'Tenis', 'Básquetbol', 'Pádel'];

export function cardioPace(minutes: number, seconds: number | null | undefined, km: number | null | undefined) {
  const sec = seconds && seconds > 0 ? seconds : minutes * 60;
  if (!km || km <= 0 || !sec) return null;
  const kmh = km / (sec / 3600);
  const paceSec = sec / km;
  return { kmh, pace: `${Math.floor(paceSec / 60)}:${String(Math.round(paceSec % 60)).padStart(2, '0')}` };
}

// Nombre para una copia: «Press banca» → «Press banca (2)»; si ya existe, (3), (4)…
export function copyName(name: string, taken: string[]): string {
  const base = name.replace(/\s\(\d+\)$/, '');
  let n = 2;
  while (taken.includes(`${base} (${n})`)) n++;
  return `${base} (${n})`;
}

// Copia un ejercicio (del catálogo o propio) como ejercicio propio en la biblioteca, con sus ajustes de músculos.
export function copyExerciseToLibrary(ex: Exercise): Exercise {
  const s = getState();
  const copy: Exercise = { ...ex, id: uid('ej'), name: copyName(ex.name, allExercises(s).map((e) => e.name)), custom: true, muscles: ex.muscles.map((m) => ({ ...m })) };
  const personal = s.personalFactors[ex.id];
  setState((st) => ({
    customExercises: [...st.customExercises, copy],
    personalFactors: personal ? { ...st.personalFactors, [copy.id]: { ...personal } } : st.personalFactors,
  }));
  return copy;
}

export function renameExercise(id: string, name: string) {
  const clean = name.trim();
  if (!clean) return;
  setState((s) => ({ customExercises: s.customExercises.map((e) => (e.id === id ? { ...e, name: clean } : e)) }));
}

// Tonelaje por grupo muscular, semana a semana (lunes a domingo), de las últimas `weeks` semanas.
// Cuenta solo sesiones terminadas; la más antigua va primero.
export function weeklyGroupTonnage(s: AppState, weeks: number): { start: number; total: number; byGroup: Partial<Record<MuscleGroup, number>> }[] {
  const out = [];
  const thisWeek = startOfWeek();
  for (let w = weeks - 1; w >= 0; w--) {
    const start = startOfWeek(thisWeek - w * 7 * 86400000 + 3 * 3600000); // +3 h evita saltos por cambio de horario
    const end = startOfWeek(start + 8 * 86400000);
    const byGroup: Partial<Record<MuscleGroup, number>> = {};
    const bw = latestBodyWeight(s);
    let total = 0;
    for (const ses of s.sessions) {
      if (!ses.finishedAt || ses.skipped || ses.startedAt < start || ses.startedAt >= end) continue;
      for (const m of sessionMuscleTonnage(s, ses)) byGroup[m.group] = (byGroup[m.group] ?? 0) + m.kg;
      for (const e of ses.exercises) {
        const ex = findExercise(s, e.exerciseId);
        for (const x of e.sets) if (x.doneAt && x.type === 'efectiva') total += tonnageKg(ex, x.kg, x.reps, bw);
      }
    }
    out.push({ start, total, byGroup });
  }
  return out;
}

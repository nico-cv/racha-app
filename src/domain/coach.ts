import type { Exercise } from '../catalog/exercises';
import { getAthlete, getCoach, SELF, uid, type AppState } from '../data/store';
import type { LoggedSession, LoggedSet, PlannedSession, PrescribedExercise, Program } from '../data/types';
import { e1rm, findExercise, startOfWeek, tonnageKg, latestBodyWeight, weekSessions } from './training';

// Cálculos de la vista de coach. Todo sale de los datos del alumno; nada de esto se guarda.

const WEEK = 7 * 86_400_000;
export const weekShift = (weekStart: number, n: number) => startOfWeek(weekStart + n * WEEK + 12 * 3_600_000); // mediodía: evita saltos por cambio de horario

const isDone = (l: LoggedSession) => !!l.finishedAt && !l.skipped;
const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
const workSets = (sets: LoggedSet[]) => sets.filter((x) => x.doneAt && x.type === 'efectiva');

export const athleteIds = () => [SELF, ...getCoach().students.map((x) => x.id)];
export const athleteName = (id: string) => getAthlete(id).profile?.name || (id === SELF ? 'Tú' : 'Alumno');
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((x) => x[0]?.toUpperCase() ?? '').join('') || '?';

// ——— Adherencia ———
export type WeekAdherence = { expected: number; done: number; missed: number };

// Sesiones que ya debían estar hechas en esa semana. Lo adelantado cuenta; lo de hoy, solo si ya se hizo.
export function weekAdherence(s: AppState, weekStart: number): WeekAdherence {
  const end = weekShift(weekStart, 1);
  const from = s.program ? midnight(s.program.startDate) : 0;
  const today = midnight(Date.now());
  const doneIds = new Set(s.sessions.filter((l) => isDone(l) && l.startedAt >= weekStart && l.startedAt < end).map((l) => l.plannedSessionId));
  let expected = 0;
  let done = 0;
  for (const ps of weekSessions(s.program)) {
    const day = s.reschedules.find((r) => r.plannedId === ps.id && r.weekStart === weekStart)?.day ?? ps.day;
    const hit = doneIds.has(ps.id);
    if (hit) done++;
    if (hit) expected++;
    else if (day !== null) {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + day);
      if (d.getTime() >= from && d.getTime() < today) expected++;
    }
  }
  return { expected, done, missed: expected - done };
}

export function adherence(s: AppState, weeks = 4): WeekAdherence & { pct: number | null } {
  const sum = { expected: 0, done: 0, missed: 0 };
  for (let i = 0; i < weeks; i++) {
    const w = weekAdherence(s, weekShift(startOfWeek(), -i));
    sum.expected += w.expected;
    sum.done += w.done;
    sum.missed += w.missed;
  }
  return { ...sum, pct: sum.expected ? Math.round((sum.done / sum.expected) * 100) : null };
}

export function weekTonnage(s: AppState, weekStart: number) {
  const end = weekShift(weekStart, 1);
  const bw = latestBodyWeight(s);
  let kg = 0;
  for (const l of s.sessions)
    if (isDone(l) && l.startedAt >= weekStart && l.startedAt < end)
      for (const e of l.exercises) for (const x of workSets(e.sets)) kg += tonnageKg(findExercise(s, e.exerciseId), x.kg, x.reps, bw);
  return kg;
}

// ——— 1RM estimado por sesión, de la más antigua a la más nueva ———
export type Trend = { exerciseId: string; name: string; points: number[]; last: number; falling: boolean };

export function e1rmTrends(s: AppState, since = Date.now() - 8 * WEEK): Trend[] {
  const by = new Map<string, number[]>();
  for (const l of [...s.sessions].filter((x) => isDone(x) && x.startedAt >= since).sort((a, b) => a.startedAt - b.startedAt))
    for (const e of l.exercises) {
      const best = Math.max(0, ...workSets(e.sets).map((x) => e1rm(x.kg, x.reps)));
      if (best > 0) by.set(e.exerciseId, [...(by.get(e.exerciseId) ?? []), best]);
    }
  return [...by].map(([exerciseId, points]) => {
    const [a, b, c] = points.slice(-3);
    // A la baja: dos sesiones seguidas peores que la anterior y al menos 2,5 % en total.
    const falling = points.length >= 3 && b < a && c < b && c < a * 0.975;
    return { exerciseId, name: findExercise(s, exerciseId)?.name ?? exerciseId, points, last: points[points.length - 1], falling };
  }).sort((x, y) => y.points.length - x.points.length || y.last - x.last);
}

// ——— Alertas ———
export function alertsFor(s: AppState): string[] {
  const out: string[] = [];
  const thisWeek = startOfWeek();
  if (!weekSessions(s.program).length) out.push('Sin rutina');
  const missed = weekAdherence(s, thisWeek).missed;
  if (missed) out.push(missed === 1 ? '1 sesión sin hacer esta semana' : `${missed} sesiones sin hacer esta semana`);
  const recent = s.sessions.filter((l) => isDone(l) && l.startedAt >= weekShift(thisWeek, -1)).sort((a, b) => b.startedAt - a.startedAt);
  const rough = recent.find((l) => l.rating !== null && l.rating <= 2);
  if (rough) out.push(`${rough.name}: se sintió ${rough.rating} de 5`);
  for (const tr of e1rmTrends(s).filter((x) => x.falling).slice(0, 2)) out.push(`${tr.name} a la baja`);
  if (s.evaluationRequest) out.push('Pidió una evaluación');
  return out;
}

export const reviewedThisWeek = (s: AppState) => s.reviews.some((r) => r.weekStart === startOfWeek());

export const lastReviewNote = (s: AppState) =>
  [...s.reviews].filter((r) => r.note && r.at > Date.now() - 8 * 86_400_000).sort((a, b) => b.at - a.at)[0] ?? null;

// ——— Plan contra lo que hizo ———
export type Compliance = 'cumplido' | 'sobre' | 'bajo' | 'sin hacer';
export type ExerciseReview = { status: Compliance; sets: LoggedSet[]; suggestKg: number | null };

// Progresión doble: si llegó al tope de repeticiones en todas las series con el RIR pedido, sube la carga un paso.
// Si dos o más series quedaron bajo el mínimo, la baja un paso.
export function reviewExercise(ex: Exercise | undefined, pe: PrescribedExercise, log: LoggedSession | null): ExerciseReview {
  const plan = pe.sets.filter((x) => x.type === 'efectiva');
  const e = log?.exercises.find((x) => x.prescribedId === pe.id) ?? log?.exercises.find((x) => x.exerciseId === pe.exerciseId);
  // Si ese día se cambió por otro ejercicio, sus cargas no sirven para este.
  const sets = e && e.exerciseId === pe.exerciseId ? workSets(e.sets) : [];
  if (!sets.length || !plan.length) return { status: 'sin hacer', sets, suggestKg: null };
  const { repsMin, repsMax, rir } = plan[0];
  const short = sets.filter((x) => x.reps < repsMin).length;
  const full = sets.length >= plan.length;
  const status: Compliance = !full || short ? 'bajo' : sets.every((x) => x.reps >= repsMax && x.rir >= rir) ? 'sobre' : 'cumplido';

  const top = Math.max(...sets.map((x) => x.kg));
  const step = ex?.stepKg ?? 0;
  // En las asistidas, más kilos es más ayuda: el ajuste va al revés.
  const dir = (status === 'sobre' ? 1 : short >= 2 ? -1 : 0) * (ex?.loadType === 'asistida' ? -1 : 1);
  const next = top + dir * step;
  const loadable = !!ex && ex.loadType !== 'peso corporal' && step > 0 && top > 0;
  return { status, sets, suggestKg: loadable && dir && next > 0 ? next : null };
}

export function logFor(s: AppState, ps: PlannedSession, weekStart: number): LoggedSession | null {
  const end = weekShift(weekStart, 1);
  return s.sessions.filter((l) => isDone(l) && l.plannedSessionId === ps.id && l.startedAt >= weekStart && l.startedAt < end).sort((a, b) => b.startedAt - a.startedAt)[0] ?? null;
}

// Fija la carga de las series efectivas (y la proporción en las de aproximación).
export function withLoad(pe: PrescribedExercise, kg: number | null): PrescribedExercise {
  return {
    ...pe,
    loadSetAt: Date.now(),
    sets: pe.sets.map((x) => ({ ...x, kg: kg === null ? null : x.type === 'aprox' ? Math.round(kg * 0.6) : kg })),
  };
}

// Copia una rutina para otra persona: identificadores nuevos y sin cargas, porque son de cada uno.
export function copyProgram(p: Program): Program {
  return {
    ...p,
    id: uid('prog'),
    startDate: Date.now(),
    cardio: p.cardio?.map((c) => ({ ...c, id: uid('cd') })),
    blocks: p.blocks.map((b) => ({
      ...b,
      id: uid('blk'),
      weeks: b.weeks.map((w) => ({
        ...w,
        id: uid('wk'),
        sessions: w.sessions.map((ps) => ({
          ...ps,
          id: uid('ps'),
          exercises: ps.exercises.map((pe) => ({ ...pe, id: uid('pe'), loadSetAt: undefined, sets: pe.sets.map((x) => ({ ...x, kg: null })) })),
        })),
      })),
    })),
  };
}

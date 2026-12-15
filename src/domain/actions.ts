import { router } from 'expo-router';
import { getState, setState, uid } from '../data/store';
import type { PlannedSession } from '../data/types';
import { newLoggedSession, weekSessions } from './training';

const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

// Fecha de un día anterior con la hora actual (para que quede en el bloque del día que corresponde).
function onDay(day: number) {
  const d = new Date(day);
  const now = new Date();
  d.setHours(now.getHours(), now.getMinutes(), 0, 0);
  return d.getTime();
}

// Empieza una sesión hoy, o la registra para un día anterior si se da ese día.
export function startSession(plannedId: string | null, day?: number) {
  const s = getState();
  const planned = weekSessions(s.program).find((x) => x.id === plannedId) ?? null;
  const ls = newLoggedSession(s, planned);
  const past = day !== undefined && !sameDay(day, Date.now());
  const session = past ? { ...ls, startedAt: onDay(day), backdated: true } : ls;
  setState((st) => ({ sessions: [...st.sessions, session] }));
  router.push(`/sesion/${session.id}`);
}

export function skipSession(ps: PlannedSession, day?: number) {
  const at = day !== undefined && !sameDay(day, Date.now()) ? onDay(day) : Date.now();
  setState((st) => ({
    sessions: [...st.sessions, { id: uid('ls'), plannedSessionId: ps.id, name: ps.name, startedAt: at, finishedAt: at, skipped: true, rating: null, note: '', exercises: [] }],
  }));
}

export function undoSkip(logId: string) {
  setState((st) => ({ sessions: st.sessions.filter((x) => x.id !== logId) }));
}

export const cardioDateFor = (day: number) => (sameDay(day, Date.now()) ? undefined : String(onDay(day)));

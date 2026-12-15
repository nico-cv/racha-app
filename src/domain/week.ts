import type { AppState } from '../data/store';
import type { LoggedCardio, LoggedSession, PlannedCardio, PlannedSession } from '../data/types';
import { effectiveDay, weekSessions } from './training';

// Resumen de la semana para la franja de Hoy y la tarjeta de cada día.
export type SessionStatus = 'done' | 'today' | 'planned' | 'missed' | 'skipped';
export type CardioStatus = 'done' | 'planned' | 'missed';

export type DayInfo = {
  idx: number;
  date: number; // mediodía de ese día
  planned: { ps: PlannedSession; status: SessionStatus; log?: LoggedSession; skipLog?: LoggedSession }[];
  extra: LoggedSession[]; // hechos ese día que no son lo planificado para ese día
  cardio: { plan?: PlannedCardio; log?: LoggedCardio; status: CardioStatus }[];
};

const DAY = 86_400_000;

export function weekView(s: AppState, weekStart: number, todayIdx: number) {
  const plan = weekSessions(s.program).filter((ps) => effectiveDay(s, ps) !== null);
  const logs = s.sessions.filter((l) => l.finishedAt && l.startedAt >= weekStart && l.startedAt < weekStart + 7 * DAY);
  const cardioLogs = s.cardioLog.filter((l) => l.date >= weekStart && l.date < weekStart + 7 * DAY);
  const dayOf = (ts: number) => Math.floor((ts - weekStart) / DAY);
  const planIdOf = (l: LoggedCardio) => l.plannedId ?? (l.id.includes('@') ? l.id.split('@')[0] : null);

  const days: DayInfo[] = Array.from({ length: 7 }, (_, i) => {
    const used = new Set<string>();
    const planned = plan
      .filter((ps) => effectiveDay(s, ps) === i)
      .map((ps) => {
        const log = logs.find((l) => !l.skipped && l.plannedSessionId === ps.id && dayOf(l.startedAt) === i);
        const skipLog = logs.find((l) => l.skipped && l.plannedSessionId === ps.id);
        if (log) used.add(log.id);
        const status: SessionStatus = log ? 'done' : skipLog ? 'skipped' : i < todayIdx ? 'missed' : i === todayIdx ? 'today' : 'planned';
        return { ps, status, log, skipLog };
      });
    const extra = logs.filter((l) => !l.skipped && !used.has(l.id) && dayOf(l.startedAt) === i);
    const usedCardio = new Set<string>();
    const cardio: DayInfo['cardio'] = (s.program?.cardio ?? [])
      .filter((c) => c.day === i)
      .map((c) => {
        const log = cardioLogs.find((l) => planIdOf(l) === c.id && dayOf(l.date) === i);
        if (log) usedCardio.add(log.id);
        return { plan: c, log, status: log ? 'done' : i < todayIdx ? 'missed' : 'planned' };
      });
    for (const l of cardioLogs) if (!usedCardio.has(l.id) && dayOf(l.date) === i) cardio.push({ log: l, status: 'done' });
    return { idx: i, date: weekStart + i * DAY + DAY / 2, planned, extra, cardio };
  });

  // Total: lo planificado con día más lo hecho fuera del plan. Hecho: lo planificado que se hizo (cualquier día) más lo extra.
  const planIds = new Set(plan.map((p) => p.id));
  const done = logs.filter((l) => !l.skipped);
  const covered = new Set(done.filter((l) => l.plannedSessionId && planIds.has(l.plannedSessionId)).map((l) => l.plannedSessionId));
  const outside = done.filter((l) => !l.plannedSessionId || !planIds.has(l.plannedSessionId)).length;
  return { days, total: plan.length + outside, done: covered.size + outside };
}

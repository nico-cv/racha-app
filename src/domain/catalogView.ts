import { exercises, Exercise } from '../catalog/exercises';
import type { LoggedSession } from '../data/types';
import { e1rm } from './training';

// Ayudas que reciben solo las partes del estado que necesitan, para usarlas con useStore sin recalcular de más.
export const getAll = (custom: Exercise[]) => [...exercises, ...custom];

export function bestE1rm(sessions: LoggedSession[], exerciseId: string) {
  let best = 0;
  for (const ses of sessions)
    for (const e of ses.exercises)
      if (e.exerciseId === exerciseId)
        for (const x of e.sets) if (x.doneAt && x.type === 'efectiva') best = Math.max(best, e1rm(x.kg, x.reps));
  return best;
}

export function historyFor(sessions: LoggedSession[], exerciseId: string) {
  return sessions
    .filter((s) => s.finishedAt && !s.skipped)
    .map((s) => {
      const e = s.exercises.find((x) => x.exerciseId === exerciseId);
      const sets = e?.sets.filter((x) => x.doneAt && x.type === 'efectiva') ?? [];
      if (!sets.length) return null;
      const top = sets.reduce((a, b) => (e1rm(b.kg, b.reps) > e1rm(a.kg, a.reps) || (b.kg > a.kg && e1rm(a.kg, a.reps) === 0) ? b : a));
      return { sessionId: s.id, date: s.startedAt, sets, top, e1rm: Math.max(...sets.map((x) => e1rm(x.kg, x.reps))) };
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => b.date - a.date);
}

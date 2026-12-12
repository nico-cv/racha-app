import Storage from 'expo-sqlite/kv-store';

// Todo se guarda en el teléfono: funciona sin señal en el gimnasio.
// Cuando conectemos Supabase, estas mismas fichas se sincronizarán con la nube.

export type LoggedSet = {
  kg: number;
  reps: number;
  rir: number;
  doneAt: number | null; // hora en que se marcó "serie hecha"
};

export type LoggedExercise = { exerciseId: string; sets: LoggedSet[] };

export type LoggedSession = {
  id: string;
  plannedSessionId: string;
  startedAt: number;
  finishedAt: number | null;
  exercises: LoggedExercise[];
};

const SESSIONS_KEY = 'sessions';

export function loadSessions(): LoggedSession[] {
  const raw = Storage.getItemSync(SESSIONS_KEY);
  return raw ? (JSON.parse(raw) as LoggedSession[]) : [];
}

export function saveSession(session: LoggedSession) {
  const all = loadSessions().filter((s) => s.id !== session.id);
  all.push(session);
  Storage.setItemSync(SESSIONS_KEY, JSON.stringify(all));
}

// Últimas series hechas de un ejercicio, para precargar la sesión de hoy.
export function lastSetsFor(exerciseId: string, excludeSessionId?: string): { sets: LoggedSet[]; date: number } | null {
  const sessions = loadSessions()
    .filter((s) => s.id !== excludeSessionId)
    .sort((a, b) => b.startedAt - a.startedAt);
  for (const s of sessions) {
    const ex = s.exercises.find((e) => e.exerciseId === exerciseId);
    const done = ex?.sets.filter((x) => x.doneAt) ?? [];
    if (done.length) return { sets: done, date: s.startedAt };
  }
  return null;
}

// 1RM estimado (Epley) con series de 10 reps o menos.
export function e1rm(kg: number, reps: number): number {
  if (reps <= 0 || reps > 10) return 0;
  return kg * (1 + reps / 30);
}

export function bestE1rmFor(exerciseId: string, excludeSessionId?: string): number {
  let best = 0;
  for (const s of loadSessions()) {
    if (s.id === excludeSessionId) continue;
    for (const e of s.exercises) {
      if (e.exerciseId !== exerciseId) continue;
      for (const x of e.sets) if (x.doneAt) best = Math.max(best, e1rm(x.kg, x.reps));
    }
  }
  return best;
}

// Días entrenados (sesiones terminadas en días distintos): la "racha".
export function trainedDays(): number {
  const days = new Set(
    loadSessions()
      .filter((s) => s.finishedAt)
      .map((s) => new Date(s.startedAt).toDateString()),
  );
  return days.size;
}

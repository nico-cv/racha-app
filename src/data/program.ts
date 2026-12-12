import { setState } from './store';
import type { PlannedSession, Program } from './types';

// Cambia las sesiones de la semana base del programa (por ahora un bloque, una semana que se repite).
export function updateWeekSessions(fn: (list: PlannedSession[]) => PlannedSession[]) {
  setState((s) => {
    const p = s.program;
    if (!p) return {};
    const [block, ...restBlocks] = p.blocks;
    const [week, ...restWeeks] = block.weeks;
    const program: Program = { ...p, blocks: [{ ...block, weeks: [{ ...week, sessions: fn(week.sessions) }, ...restWeeks] }, ...restBlocks] };
    return { program };
  });
}

export function updatePlannedSession(id: string, fn: (s: PlannedSession) => PlannedSession) {
  updateWeekSessions((l) => l.map((x) => (x.id === id ? fn(x) : x)));
}

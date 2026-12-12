// Plan de ejemplo para la primera versión. Más adelante vendrá del editor de rutinas
// y de Supabase (programa → bloque → semana → sesión → ejercicio → serie).

export type PlannedExercise = {
  id: string;
  name: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  rir: number;
  restSec: number;
  startKg: number;
  stepKg: number; // incremento mínimo de carga
};

export type PlannedSession = {
  id: string;
  name: string;
  exercises: PlannedExercise[];
};

export const todaySession: PlannedSession = {
  id: 'torso-a',
  name: 'Torso A',
  exercises: [
    { id: 'press-banca', name: 'Press banca', sets: 3, repsMin: 6, repsMax: 8, rir: 2, restSec: 150, startKg: 60, stepKg: 2.5 },
    { id: 'remo-barra', name: 'Remo con barra', sets: 3, repsMin: 8, repsMax: 10, rir: 2, restSec: 120, startKg: 50, stepKg: 2.5 },
    { id: 'press-inclinado-mancuernas', name: 'Press inclinado con mancuernas', sets: 3, repsMin: 8, repsMax: 12, rir: 2, restSec: 120, startKg: 20, stepKg: 2 },
    { id: 'jalon-pecho', name: 'Jalón al pecho', sets: 3, repsMin: 10, repsMax: 12, rir: 2, restSec: 90, startKg: 45, stepKg: 5 },
    { id: 'elevaciones-laterales', name: 'Elevaciones laterales', sets: 3, repsMin: 12, repsMax: 15, rir: 1, restSec: 60, startKg: 8, stepKg: 1 },
  ],
};

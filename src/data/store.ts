import { useSyncExternalStore } from 'react';
import { kv } from './kv';
import type { Exercise } from '../catalog/exercises';
import type { CoachReview, Evaluation, EvaluationRequest, Food, FoodEntry, LoggedCardio, LoggedSession, Measurement, NutritionOverride, Profile, Program, Reschedule, RoutineTemplate } from './types';

// Estado de la app guardado en el teléfono (expo-sqlite). Funciona sin señal.

export type AppState = {
  profile: Profile | null;
  measurements: Measurement[];
  customExercises: Exercise[];
  personalFactors: Record<string, Record<string, number>>; // ejercicio → músculo → factor
  program: Program | null;
  sessions: LoggedSession[];
  cardioLog: LoggedCardio[];
  reschedules: Reschedule[];
  evaluations: Evaluation[];
  evaluationRequest: EvaluationRequest | null;
  reviews: CoachReview[];
  foodLog: FoodEntry[];
  customFoods: Food[];
  favoriteFoods: string[];
  nutritionOverride: NutritionOverride;
};

const KEY = 'racha-state-v1';

// Cada persona tiene su propio estado. SELF es quien usa el teléfono; el resto son alumnos del coach.
export const SELF = 'yo';
const keyOf = (id: string) => (id === SELF ? KEY : `racha-alumno-${id}`);

const empty: AppState = {
  profile: null,
  measurements: [],
  customExercises: [],
  personalFactors: {},
  program: null,
  sessions: [],
  cardioLog: [],
  reschedules: [],
  evaluations: [],
  evaluationRequest: null,
  reviews: [],
  foodLog: [],
  customFoods: [],
  favoriteFoods: [],
  nutritionOverride: null,
};

const cache: Record<string, AppState> = {};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

function load(id: string): AppState {
  let s = empty;
  try {
    const raw = kv.get(keyOf(id));
    if (raw) s = { ...empty, ...(JSON.parse(raw) as Partial<AppState>) };
  } catch {
    // datos ilegibles: parte de cero
  }
  if (id === SELF) {
    // Los perfiles creados antes de que existiera el tipo de cuenta pasan a coach.
    if (s.profile && !s.profile.role) s = { ...s, profile: { ...s.profile, role: 'coach' } };
    return s;
  }
  // La biblioteca de ejercicios propios es una sola: la del dueño del teléfono.
  return { ...s, customExercises: getAthlete(SELF).customExercises };
}

export function getAthlete(id: string): AppState {
  return (cache[id] ??= load(id));
}

export function setAthlete(id: string, update: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  const prev = getAthlete(id);
  const next = { ...prev, ...(typeof update === 'function' ? update(prev) : update) };
  cache[id] = next;
  if (next.customExercises !== prev.customExercises) {
    const { customExercises } = next;
    getAthlete(SELF);
    for (const other of Object.keys(cache)) cache[other] = { ...cache[other], customExercises };
    if (id !== SELF) kv.set(keyOf(SELF), JSON.stringify(cache[SELF]));
  }
  kv.set(keyOf(id), JSON.stringify(id === SELF ? next : { ...next, customExercises: [] }));
  emit();
}

// ——— Persona activa ———
// Las pantallas de rutina, sesión, progreso, etc. trabajan sobre la persona activa. Al abrir la ficha
// de un alumno pasa a ser él; al volver a las pestañas, otra vez uno mismo. No se guarda: la app siempre abre en SELF.
let activeId = SELF;

export const getActiveId = () => activeId;

export function setActiveAthlete(id: string) {
  if (id === activeId) return;
  activeId = id;
  emit();
}

export const useActiveId = () => useSyncExternalStore(subscribe, getActiveId);

export const getState = () => getAthlete(activeId);

export function setState(update: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  setAthlete(activeId, update);
}

export function useStore<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => select(getAthlete(activeId)));
}

export function useAthlete<T>(id: string, select: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => select(getAthlete(id)));
}

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

// ——— Datos del coach: su lista de alumnos, plantillas y notas privadas ———
export type CoachState = {
  students: { id: string; createdAt: number }[];
  templates: RoutineTemplate[];
  privateNotes: Record<string, string>; // solo las ve el coach
};

const COACH_KEY = 'racha-coach-v1';
const emptyCoach: CoachState = { students: [], templates: [], privateNotes: {} };

function loadCoach(): CoachState {
  try {
    const raw = kv.get(COACH_KEY);
    return raw ? { ...emptyCoach, ...(JSON.parse(raw) as Partial<CoachState>) } : emptyCoach;
  } catch {
    return emptyCoach;
  }
}

let coach: CoachState = loadCoach();

export const getCoach = () => coach;

export function setCoach(update: (c: CoachState) => Partial<CoachState>) {
  coach = { ...coach, ...update(coach) };
  kv.set(COACH_KEY, JSON.stringify(coach));
  emit();
}

export const useCoach = () => useSyncExternalStore(subscribe, getCoach);

export function addStudent(initial: Partial<AppState>): string {
  const id = uid('al');
  setAthlete(id, initial);
  setCoach((c) => ({ students: [...c.students, { id, createdAt: Date.now() }] }));
  return id;
}

export function removeStudent(id: string) {
  if (id === SELF) return;
  if (activeId === id) activeId = SELF;
  delete cache[id];
  kv.remove(keyOf(id));
  setCoach((c) => {
    const privateNotes = { ...c.privateNotes };
    delete privateNotes[id];
    return { students: c.students.filter((x) => x.id !== id), privateNotes };
  });
}

// Borra todo lo del teléfono: lo propio, los alumnos y las plantillas.
export function resetState() {
  for (const { id } of coach.students) removeStudent(id);
  setCoach(() => emptyCoach);
  activeId = SELF;
  setAthlete(SELF, empty);
}

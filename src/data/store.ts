import { useSyncExternalStore } from 'react';
import { kv } from './kv';
import type { Exercise } from '../catalog/exercises';
import type { Evaluation, EvaluationRequest, Food, FoodEntry, LoggedCardio, LoggedSession, Measurement, NutritionOverride, Profile, Program, Reschedule } from './types';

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
  foodLog: FoodEntry[];
  customFoods: Food[];
  favoriteFoods: string[];
  nutritionOverride: NutritionOverride;
};

const KEY = 'racha-state-v1';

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
  foodLog: [],
  customFoods: [],
  favoriteFoods: [],
  nutritionOverride: null,
};

function load(): AppState {
  try {
    const raw = kv.get(KEY);
    return raw ? { ...empty, ...(JSON.parse(raw) as Partial<AppState>) } : empty;
  } catch {
    return empty;
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();

export function getState() {
  return state;
}

export function setState(update: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  const patch = typeof update === 'function' ? update(state) : update;
  state = { ...state, ...patch };
  kv.set(KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

export function useStore<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => select(state),
  );
}

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export function resetState() {
  setState(empty);
}

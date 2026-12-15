import { foods } from '../catalog/foods';
import type { AppState } from '../data/store';
import type { Food, FoodEntry, Goal, Macros, Meal } from '../data/types';
import { effectiveDay, latestBodyWeight, weekSessions } from './training';

export const meals: { key: Meal; label: string }[] = [
  { key: 'desayuno', label: 'Desayuno' },
  { key: 'almuerzo', label: 'Almuerzo' },
  { key: 'once', label: 'Once' },
  { key: 'cena', label: 'Cena' },
  { key: 'colación', label: 'Colaciones' },
];

const DAY = 86400000;

export function startOfDay(t = Date.now()) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function allFoods(s: AppState): Food[] {
  return [...s.customFoods, ...foods];
}

export function findFood(s: AppState, id: string): Food | undefined {
  return allFoods(s).find((f) => f.id === id);
}

export const zero: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

export function entryMacros(e: FoodEntry): Macros {
  return { kcal: e.kcal * e.servings, protein: e.protein * e.servings, carbs: e.carbs * e.servings, fat: e.fat * e.servings };
}

export function sumMacros(list: FoodEntry[]): Macros {
  return list.reduce((acc, e) => {
    const m = entryMacros(e);
    return { kcal: acc.kcal + m.kcal, protein: acc.protein + m.protein, carbs: acc.carbs + m.carbs, fat: acc.fat + m.fat };
  }, zero);
}

export function entriesOn(s: AppState, dayStart: number) {
  return s.foodLog.filter((e) => e.date >= dayStart && e.date < dayStart + DAY);
}

// Día de entrenamiento: hay una sesión o cardio en el calendario, o ya se entrenó ese día.
export function isTrainingDay(s: AppState, dayStart: number) {
  const dayIdx = (new Date(dayStart).getDay() + 6) % 7;
  const done = s.sessions.some((x) => x.finishedAt && !x.skipped && x.startedAt >= dayStart && x.startedAt < dayStart + DAY);
  const cardioDone = s.cardioLog.some((c) => c.date >= dayStart && c.date < dayStart + DAY);
  if (done || cardioDone) return true;
  if (dayStart < startOfDay()) return false; // en días pasados solo cuenta lo que se hizo
  const planned = weekSessions(s.program).some((ps) => effectiveDay(s, ps) === dayIdx);
  const cardio = (s.program?.cardio ?? []).some((c) => c.day === dayIdx);
  return planned || cardio;
}

// Ajuste de calorías según objetivo, sobre el gasto del día.
const goalAdjust: Record<Goal, number> = {
  'Hipertrofia': 0.1,
  'Fuerza': 0.05,
  'Recomposición / pérdida de grasa': -0.2,
  'Resistencia muscular': 0,
  'Potencia / atlético': 0.05,
  'Salud general': 0,
};

// Proteína en g por kg de peso corporal.
const goalProtein: Record<Goal, number> = {
  'Hipertrofia': 2,
  'Fuerza': 2,
  'Recomposición / pérdida de grasa': 2.2,
  'Resistencia muscular': 1.8,
  'Potencia / atlético': 1.8,
  'Salud general': 1.6,
};

export type Target = Macros & { auto: boolean; training: boolean; missing: string[] };

function ageFrom(birthDate: string | null) {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  if (Number.isNaN(b.getTime())) return null;
  return Math.floor((Date.now() - b.getTime()) / (365.25 * DAY));
}

// Meta del día. Gasto basal con Mifflin-St Jeor, multiplicado por actividad: 1,4 en descanso y 1,65 si se entrena.
// Proteína y grasa por kilo; los carbohidratos completan el resto, así que suben los días de entrenamiento.
export function dailyTarget(s: AppState, dayStart: number): Target {
  const p = s.profile;
  const training = isTrainingDay(s, dayStart);
  const weight = latestBodyWeight(s);
  const missing: string[] = [];
  if (!weight) missing.push('peso');
  if (!p?.heightCm) missing.push('estatura');
  const kg = weight ?? 75;
  const cm = p?.heightCm ?? 172;
  const age = ageFrom(p?.birthDate ?? null) ?? 30;
  const sexAdj = p?.sex === 'hombre' ? 5 : p?.sex === 'mujer' ? -161 : -78;
  const bmr = 10 * kg + 6.25 * cm - 5 * age + sexAdj;
  const goal = p?.goal ?? 'Salud general';
  const tdee = bmr * (training ? 1.65 : 1.4);
  let kcal = Math.round((tdee * (1 + goalAdjust[goal])) / 10) * 10;
  let protein = Math.round(kg * goalProtein[goal]);

  const o = s.nutritionOverride;
  if (o) {
    // La meta manual vale para los días de entrenamiento; en descanso baja lo mismo que bajaría la automática.
    kcal = training ? o.kcal : Math.round((o.kcal * 1.4) / 1.65 / 10) * 10;
    protein = o.protein;
  }
  const fat = Math.round(Math.max(kg * 0.8, (kcal * 0.22) / 9));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat, auto: !o, training, missing: o ? [] : missing };
}

// Alimentos usados hace poco, del más reciente al más antiguo.
export function recentFoodIds(s: AppState, limit = 12) {
  const ids: string[] = [];
  for (const e of [...s.foodLog].sort((a, b) => b.date - a.date)) {
    if (!ids.includes(e.foodId)) ids.push(e.foodId);
    if (ids.length >= limit) break;
  }
  return ids;
}

const norm = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function searchFoods(s: AppState, q: string): Food[] {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return allFoods(s);
  return allFoods(s).filter((f) => words.every((w) => norm(f.name).includes(w)));
}

// Hora con que se guarda lo anotado: ahora si es hoy; si es otro día, su mediodía.
export function stampFor(dayStart: number) {
  return dayStart === startOfDay() ? Date.now() : dayStart + 12 * 3600000;
}

export function newEntry(food: Food, meal: Meal, dayStart: number, servings = 1, id: string): FoodEntry {
  const date = stampFor(dayStart);
  return { id, date, meal, foodId: food.id, name: food.name, portion: food.portion, servings, kcal: food.kcal, protein: food.protein, carbs: food.carbs, fat: food.fat };
}

// Promedio de los días de la semana que tienen algo anotado.
export function weekNutrition(s: AppState, weekStart: number) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = weekStart + i * DAY;
    const m = sumMacros(entriesOn(s, d));
    return { dayStart: d, ...m, target: dailyTarget(s, d).kcal };
  });
  const logged = days.filter((d) => d.kcal > 0);
  const avg = (k: 'kcal' | 'protein') => (logged.length ? Math.round(logged.reduce((a, d) => a + d[k], 0) / logged.length) : 0);
  return { days, loggedDays: logged.length, avgKcal: avg('kcal'), avgProtein: avg('protein') };
}

export const fmtG = (n: number) => String(Math.round(n));
export const fmtServ = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');

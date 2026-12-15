import { foods } from '../catalog/foods';
import type { AppState } from '../data/store';
import type { Activity, Food, FoodEntry, Goal, MacroSplit, Macros, Meal, Micros, Profile } from '../data/types';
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

// Ajuste de calorías según objetivo, sobre la mantención.
export const goalAdjust: Record<Goal, number> = {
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

// Factor de actividad que ya considera entrenar 3 a 5 veces por semana.
export const activities: { key: Activity; label: string; hint: string; factor: number }[] = [
  { key: 'sedentaria', label: 'Sedentaria', hint: 'Trabajo o estudio sentado, poco caminar', factor: 1.4 },
  { key: 'ligera', label: 'Ligera', hint: 'Caminas o estás de pie parte del día', factor: 1.5 },
  { key: 'moderada', label: 'Moderada', hint: 'De pie y en movimiento casi todo el día', factor: 1.65 },
  { key: 'alta', label: 'Alta', hint: 'Trabajo físico pesado', factor: 1.8 },
];

// Los días de entrenamiento comen un poco más y los de descanso un poco menos que la mantención.
const TRAIN = 1.08;
const REST = 0.92;

export type Target = Macros & { auto: boolean; training: boolean; missing: string[]; maintenance: number };

export function ageFrom(birthDate: string | null) {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  if (Number.isNaN(b.getTime())) return null;
  return Math.floor((Date.now() - b.getTime()) / (365.25 * DAY));
}

// Calorías de mantención: gasto basal (Mifflin-St Jeor) por actividad.
export function maintenanceKcal(p: { weightKg: number; heightCm: number; age: number; sex: Profile['sex']; activity?: Activity }) {
  const sexAdj = p.sex === 'hombre' ? 5 : p.sex === 'mujer' ? -161 : -78;
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + sexAdj;
  const factor = activities.find((a) => a.key === (p.activity ?? 'ligera'))!.factor;
  return Math.round((bmr * factor) / 10) * 10;
}

// Meta de partida según objetivo, sin distinguir días.
export function goalKcal(maintenance: number, goal: Goal) {
  return Math.round((maintenance * (1 + goalAdjust[goal])) / 10) * 10;
}

// Meta del día. Proteína y grasa por kilo; los carbohidratos completan el resto, así que suben los días de entrenamiento.
export function dailyTarget(s: AppState, dayStart: number): Target {
  const p = s.profile;
  const training = isTrainingDay(s, dayStart);
  const weight = latestBodyWeight(s);
  const missing: string[] = [];
  if (!weight) missing.push('peso');
  if (!p?.heightCm) missing.push('estatura');
  if (!p?.birthDate) missing.push('fecha de nacimiento');
  const kg = weight ?? 75;
  const maintenance = maintenanceKcal({ weightKg: kg, heightCm: p?.heightCm ?? 172, age: ageFrom(p?.birthDate ?? null) ?? 30, sex: p?.sex ?? null, activity: p?.activity });
  const goal = p?.goal ?? 'Salud general';
  let kcal = Math.round((goalKcal(maintenance, goal) * (training ? TRAIN : REST)) / 10) * 10;
  let protein = Math.round(kg * goalProtein[goal]);

  const o = s.nutritionOverride;
  if (o) {
    // La meta manual vale para los días de entrenamiento; en descanso baja lo mismo que bajaría la automática, salvo que se pida igual todos los días.
    kcal = training || o.sameEveryDay ? o.kcal : Math.round((o.kcal * REST) / TRAIN / 10) * 10;
    protein = o.protein;
    if (o.split) {
      // Reparto fijado a mano: los gramos salen de los porcentajes.
      return {
        kcal,
        protein: Math.round((kcal * o.split.protein) / 100 / 4),
        carbs: Math.round((kcal * o.split.carbs) / 100 / 4),
        fat: Math.round((kcal * o.split.fat) / 100 / 9),
        auto: false, training, missing: [], maintenance,
      };
    }
  }
  const fat = Math.round(Math.max(kg * 0.8, (kcal * 0.25) / 9));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat, auto: !o, training, missing: o ? [] : missing, maintenance };
}

// Meta automática de un día de entrenamiento (punto de partida para ajustarla a mano).
export function trainingDayAuto(s: AppState) {
  const t = dailyTarget({ ...s, nutritionOverride: null }, startOfDay());
  const kcal = t.training ? t.kcal : Math.round((t.kcal * TRAIN) / REST / 10) * 10;
  return { kcal, protein: t.protein, split: splitOf(t) };
}

// Porcentaje de calorías de cada macro, redondeado a 5 y sumando 100.
export function splitOf(m: Macros): MacroSplit {
  const total = Math.max(1, m.protein * 4 + m.carbs * 4 + m.fat * 9);
  const protein = Math.round(((m.protein * 4) / total) * 20) * 5;
  const fat = Math.round(((m.fat * 9) / total) * 20) * 5;
  return { protein, fat, carbs: Math.max(0, 100 - protein - fat) };
}

// Cambia un macro y compensa con otro para que el total siga en 100 %.
export function rebalance(split: MacroSplit, key: keyof MacroSplit, value: number): MacroSplit {
  const v = Math.max(5, Math.min(80, Math.round(value)));
  const other: keyof MacroSplit = key === 'carbs' ? 'fat' : 'carbs';
  const rest = 100 - v - split[(['protein', 'carbs', 'fat'] as const).find((k) => k !== key && k !== other)!];
  if (rest < 5) return split;
  return { ...split, [key]: v, [other]: rest };
}

export const splitPresets: { label: string; split: MacroSplit }[] = [
  { label: 'Equilibrado', split: { protein: 30, carbs: 40, fat: 30 } },
  { label: 'Alto en proteína', split: { protein: 35, carbs: 40, fat: 25 } },
  { label: 'Rendimiento', split: { protein: 25, carbs: 55, fat: 20 } },
  { label: 'Bajo en carbohidratos', split: { protein: 35, carbs: 25, fat: 40 } },
];

// Micronutrientes: metas diarias de referencia (adultos) y límites máximos.
export type MicroKey = keyof Micros;
export type MicroGoal = { key: MicroKey; label: string; unit: 'g' | 'mg'; amount: number; limit: boolean };

export function microGoals(s: AppState, kcal: number): MicroGoal[] {
  const woman = s.profile?.sex === 'mujer';
  return [
    { key: 'fiber', label: 'Fibra', unit: 'g', amount: Math.round((kcal / 1000) * 14), limit: false },
    { key: 'potassium', label: 'Potasio', unit: 'mg', amount: woman ? 2600 : 3400, limit: false },
    { key: 'calcium', label: 'Calcio', unit: 'mg', amount: 1000, limit: false },
    { key: 'iron', label: 'Hierro', unit: 'mg', amount: woman ? 18 : 8, limit: false },
    { key: 'vitC', label: 'Vitamina C', unit: 'mg', amount: woman ? 75 : 90, limit: false },
    { key: 'sugar', label: 'Azúcares', unit: 'g', amount: Math.round((kcal * 0.1) / 4), limit: true },
    { key: 'satFat', label: 'Grasa saturada', unit: 'g', amount: Math.round((kcal * 0.1) / 9), limit: true },
    { key: 'sodium', label: 'Sodio', unit: 'mg', amount: 2000, limit: true },
  ];
}

const microKeys: MicroKey[] = ['fiber', 'sugar', 'satFat', 'sodium', 'potassium', 'calcium', 'iron', 'vitC'];

export function sumMicros(list: FoodEntry[]): Micros {
  const out = Object.fromEntries(microKeys.map((k) => [k, 0])) as Micros;
  for (const e of list) for (const k of microKeys) out[k] += (e.micros?.[k] ?? 0) * e.servings;
  return out;
}

// Cuántas entradas no traen micronutrientes (alimentos propios sin esos datos).
export function entriesWithoutMicros(list: FoodEntry[]) {
  return list.filter((e) => !e.micros || !Object.keys(e.micros).length).length;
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
  return { id, date, meal, foodId: food.id, name: food.name, portion: food.portion, grams: food.grams, micros: food.micros, servings, kcal: food.kcal, protein: food.protein, carbs: food.carbs, fat: food.fat };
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

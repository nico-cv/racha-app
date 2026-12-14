import { useStore } from '../data/store';

// Todo se guarda en kilos. Si el perfil usa libras, solo se convierte al mostrar y al escribir.
export type WeightUnit = 'kg' | 'lb';
export const LB_PER_KG = 2.20462;

export const toUnit = (kg: number, u: WeightUnit) => (u === 'lb' ? kg * LB_PER_KG : kg);
export const fromUnit = (v: number, u: WeightUnit) => (u === 'lb' ? v / LB_PER_KG : v);
export const round1 = (v: number) => Math.round(v * 10) / 10;

export function fmtNum(v: number) {
  const r = round1(v);
  return Number.isInteger(r) ? String(r) : r.toFixed(1).replace('.', ',');
}

export const fmtWeight = (kg: number, u: WeightUnit) => fmtNum(toUnit(kg, u));

// Paso de los botones: el del ejercicio en kilos, o 5 lb.
export const stepFor = (stepKg: number, u: WeightUnit) => (u === 'lb' ? 5 : stepKg);

export function useUnit(): WeightUnit {
  return useStore((s) => s.profile?.weightUnit ?? 'kg');
}

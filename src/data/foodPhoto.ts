import type { Meal } from './types';

// Análisis de una foto de comida con IA. Se activa cuando la app tenga nube (Supabase):
// la foto se envía a una función del servidor, que guarda la clave de la IA y devuelve alimentos y gramos
// para que la persona los revise antes de anotarlos. Mientras tanto no hay servidor y el botón queda deshabilitado.

export type PhotoGuess = {
  name: string; // "Arroz cocido"
  grams: number;
  foodId: string | null; // alimento de la lista si se reconoce, o null para crear uno con los macros estimados
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: number; // 0 a 1
};

export type PhotoRequest = { imageBase64: string; meal: Meal; note?: string };

export const foodPhotoAvailable = false;

export async function analyzeFoodPhoto(req: PhotoRequest): Promise<PhotoGuess[]> {
  void req;
  throw new Error('El análisis de fotos llega cuando la app tenga nube.');
}

// Lista cerrada de músculos: 37 IDs en 20 grupos (modelo de datos v0).
// Los IDs no cambian nunca: el mapa 2D y el futuro mapa 3D usan los mismos.

export type View = 'frontal' | 'posterior' | 'ambas';

export const muscleGroups = [
  'Pecho', 'Hombro anterior', 'Hombro lateral', 'Hombro posterior', 'Trapecio', 'Espalda alta', 'Dorsal',
  'Lumbar', 'Bíceps', 'Tríceps', 'Antebrazo', 'Abdomen', 'Serrato', 'Cuello', 'Glúteo', 'Cuádriceps',
  'Isquios', 'Aductores', 'Pantorrilla', 'Tibial',
] as const;
export type MuscleGroup = (typeof muscleGroups)[number];

export type Muscle = { id: string; name: string; group: MuscleGroup; view: View };

export const muscles: Muscle[] = [
  { id: 'pecClav', name: 'Pectoral mayor clavicular', group: 'Pecho', view: 'frontal' },
  { id: 'pecEst', name: 'Pectoral mayor esternal', group: 'Pecho', view: 'frontal' },
  { id: 'deltAnt', name: 'Deltoides anterior', group: 'Hombro anterior', view: 'frontal' },
  { id: 'deltLat', name: 'Deltoides lateral', group: 'Hombro lateral', view: 'ambas' },
  { id: 'deltPost', name: 'Deltoides posterior', group: 'Hombro posterior', view: 'posterior' },
  { id: 'trapSup', name: 'Trapecio superior', group: 'Trapecio', view: 'ambas' },
  { id: 'trapMed', name: 'Trapecio medio', group: 'Espalda alta', view: 'posterior' },
  { id: 'trapInf', name: 'Trapecio inferior', group: 'Espalda alta', view: 'posterior' },
  { id: 'romboides', name: 'Romboides', group: 'Espalda alta', view: 'posterior' },
  { id: 'infraesp', name: 'Infraespinoso y redondo menor', group: 'Espalda alta', view: 'posterior' },
  { id: 'redondoMay', name: 'Redondo mayor', group: 'Espalda alta', view: 'posterior' },
  { id: 'dorsal', name: 'Dorsal ancho', group: 'Dorsal', view: 'posterior' },
  { id: 'erectores', name: 'Erectores', group: 'Lumbar', view: 'posterior' },
  { id: 'biceps', name: 'Bíceps braquial', group: 'Bíceps', view: 'frontal' },
  { id: 'braquial', name: 'Braquial', group: 'Bíceps', view: 'frontal' },
  { id: 'tricepsLat', name: 'Tríceps cabeza lateral', group: 'Tríceps', view: 'posterior' },
  { id: 'tricepsLargo', name: 'Tríceps cabeza larga', group: 'Tríceps', view: 'posterior' },
  { id: 'braquiorrad', name: 'Braquiorradial', group: 'Antebrazo', view: 'ambas' },
  { id: 'flexAnte', name: 'Flexores del antebrazo', group: 'Antebrazo', view: 'ambas' },
  { id: 'extAnte', name: 'Extensores del antebrazo', group: 'Antebrazo', view: 'ambas' },
  { id: 'rectoAbd', name: 'Recto abdominal', group: 'Abdomen', view: 'frontal' },
  { id: 'oblicuo', name: 'Oblicuo externo', group: 'Abdomen', view: 'frontal' },
  { id: 'serrato', name: 'Serrato anterior', group: 'Serrato', view: 'frontal' },
  { id: 'ecm', name: 'Esternocleidomastoideo', group: 'Cuello', view: 'frontal' },
  { id: 'glutMay', name: 'Glúteo mayor', group: 'Glúteo', view: 'ambas' },
  { id: 'glutMed', name: 'Glúteo medio', group: 'Glúteo', view: 'ambas' },
  { id: 'glutMen', name: 'Glúteo menor', group: 'Glúteo', view: 'ambas' },
  { id: 'abductores', name: 'Tensor de la fascia lata y abductores', group: 'Glúteo', view: 'ambas' },
  { id: 'vastoLat', name: 'Vasto lateral', group: 'Cuádriceps', view: 'frontal' },
  { id: 'rectoFem', name: 'Recto femoral', group: 'Cuádriceps', view: 'frontal' },
  { id: 'vastoMed', name: 'Vasto medial', group: 'Cuádriceps', view: 'frontal' },
  { id: 'bicepsFem', name: 'Bíceps femoral', group: 'Isquios', view: 'posterior' },
  { id: 'semis', name: 'Semitendinoso y semimembranoso', group: 'Isquios', view: 'posterior' },
  { id: 'aductores', name: 'Aductores', group: 'Aductores', view: 'frontal' },
  { id: 'gastro', name: 'Gemelos', group: 'Pantorrilla', view: 'ambas' },
  { id: 'soleo', name: 'Sóleo', group: 'Pantorrilla', view: 'ambas' },
  { id: 'tibial', name: 'Tibial anterior', group: 'Tibial', view: 'frontal' },
];

export const muscleById = Object.fromEntries(muscles.map((m) => [m.id, m])) as Record<string, Muscle>;

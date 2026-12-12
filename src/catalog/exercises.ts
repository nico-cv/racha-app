// Catálogo inicial de ejercicios. Cada ejercicio une sus músculos con un factor sugerido (0–100 %).
// El músculo principal cuenta siempre 100 %; los secundarios usan el factor personal si existe.

export type Equipment = 'barra' | 'mancuernas' | 'máquina' | 'polea' | 'peso corporal' | 'kettlebell';
export type LoadType = 'externa' | 'peso corporal' | 'peso corporal + lastre' | 'asistida';
export type Pattern =
  | 'empuje horizontal' | 'empuje vertical' | 'tirón horizontal' | 'tirón vertical' | 'sentadilla'
  | 'bisagra de cadera' | 'zancada' | 'aislamiento' | 'core';

export type ExerciseMuscle = { muscle: string; role: 'principal' | 'secundario'; factor: number };

export type Exercise = {
  id: string;
  name: string;
  pattern: Pattern;
  equipment: Equipment;
  kind: 'compuesto' | 'aislamiento';
  loadType: LoadType;
  stepKg: number;
  bilateralDumbbells?: boolean; // se anota el peso de una mancuerna; el tonelaje lo multiplica por 2
  contraindications?: string[]; // zonas: hombro, rodilla, zona lumbar, codo, muñeca
  muscles: ExerciseMuscle[];
  substitutes?: string[];
  custom?: boolean;
};

const p = (muscle: string): ExerciseMuscle => ({ muscle, role: 'principal', factor: 100 });
const s = (muscle: string, factor: number): ExerciseMuscle => ({ muscle, role: 'secundario', factor });

export const exercises: Exercise[] = [
  // Pecho y empuje
  { id: 'press-banca', name: 'Press banca', pattern: 'empuje horizontal', equipment: 'barra', kind: 'compuesto', loadType: 'externa', stepKg: 2.5, contraindications: ['hombro'], muscles: [p('pecEst'), s('pecClav', 60), s('tricepsLat', 50), s('tricepsLargo', 30), s('deltAnt', 30)], substitutes: ['press-banca-mancuernas', 'press-maquina-pecho', 'fondos'] },
  { id: 'press-banca-mancuernas', name: 'Press banca con mancuernas', pattern: 'empuje horizontal', equipment: 'mancuernas', kind: 'compuesto', loadType: 'externa', stepKg: 2, bilateralDumbbells: true, muscles: [p('pecEst'), s('pecClav', 60), s('tricepsLat', 40), s('deltAnt', 30)], substitutes: ['press-banca', 'press-maquina-pecho'] },
  { id: 'press-inclinado', name: 'Press inclinado con barra', pattern: 'empuje horizontal', equipment: 'barra', kind: 'compuesto', loadType: 'externa', stepKg: 2.5, contraindications: ['hombro'], muscles: [p('pecClav'), s('pecEst', 50), s('deltAnt', 50), s('tricepsLat', 40)], substitutes: ['press-inclinado-mancuernas'] },
  { id: 'press-inclinado-mancuernas', name: 'Press inclinado con mancuernas', pattern: 'empuje horizontal', equipment: 'mancuernas', kind: 'compuesto', loadType: 'externa', stepKg: 2, bilateralDumbbells: true, muscles: [p('pecClav'), s('pecEst', 50), s('deltAnt', 50), s('tricepsLat', 30)], substitutes: ['press-inclinado'] },
  { id: 'press-maquina-pecho', name: 'Press de pecho en máquina', pattern: 'empuje horizontal', equipment: 'máquina', kind: 'compuesto', loadType: 'externa', stepKg: 5, muscles: [p('pecEst'), s('pecClav', 50), s('tricepsLat', 40), s('deltAnt', 30)], substitutes: ['press-banca'] },
  { id: 'aperturas-polea', name: 'Aperturas en polea', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('pecEst'), s('pecClav', 60), s('deltAnt', 20)], substitutes: ['aperturas-maquina'] },
  { id: 'aperturas-maquina', name: 'Aperturas en máquina (peck deck)', pattern: 'aislamiento', equipment: 'máquina', kind: 'aislamiento', loadType: 'externa', stepKg: 5, muscles: [p('pecEst'), s('pecClav', 60), s('deltAnt', 20)], substitutes: ['aperturas-polea'] },
  { id: 'fondos', name: 'Fondos en paralelas', pattern: 'empuje vertical', equipment: 'peso corporal', kind: 'compuesto', loadType: 'peso corporal + lastre', stepKg: 2.5, contraindications: ['hombro'], muscles: [p('pecEst'), s('tricepsLat', 70), s('tricepsLargo', 50), s('deltAnt', 40)], substitutes: ['press-banca'] },
  { id: 'flexiones', name: 'Flexiones', pattern: 'empuje horizontal', equipment: 'peso corporal', kind: 'compuesto', loadType: 'peso corporal', stepKg: 0, muscles: [p('pecEst'), s('pecClav', 50), s('tricepsLat', 50), s('deltAnt', 30), s('serrato', 30)] },
  // Hombros
  { id: 'press-militar', name: 'Press militar con barra', pattern: 'empuje vertical', equipment: 'barra', kind: 'compuesto', loadType: 'externa', stepKg: 2.5, contraindications: ['hombro', 'zona lumbar'], muscles: [p('deltAnt'), s('deltLat', 50), s('tricepsLat', 50), s('pecClav', 30), s('trapSup', 20)], substitutes: ['press-hombro-mancuernas'] },
  { id: 'press-hombro-mancuernas', name: 'Press de hombro con mancuernas', pattern: 'empuje vertical', equipment: 'mancuernas', kind: 'compuesto', loadType: 'externa', stepKg: 2, bilateralDumbbells: true, muscles: [p('deltAnt'), s('deltLat', 50), s('tricepsLat', 40)], substitutes: ['press-militar'] },
  { id: 'elevaciones-laterales', name: 'Elevaciones laterales', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 1, bilateralDumbbells: true, muscles: [p('deltLat'), s('trapSup', 20)], substitutes: ['elevaciones-laterales-polea'] },
  { id: 'elevaciones-laterales-polea', name: 'Elevación lateral en polea', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 1.25, muscles: [p('deltLat')], substitutes: ['elevaciones-laterales'] },
  { id: 'pajaros', name: 'Pájaros (vuelo posterior)', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 1, bilateralDumbbells: true, muscles: [p('deltPost'), s('trapMed', 40), s('romboides', 30), s('infraesp', 30)], substitutes: ['face-pull'] },
  { id: 'face-pull', name: 'Face pull', pattern: 'tirón horizontal', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('deltPost'), s('infraesp', 50), s('trapMed', 40), s('romboides', 30)], substitutes: ['pajaros'] },
  { id: 'encogimientos', name: 'Encogimientos', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 2, bilateralDumbbells: true, muscles: [p('trapSup'), s('flexAnte', 30)] },
  // Espalda
  { id: 'dominadas', name: 'Dominadas', pattern: 'tirón vertical', equipment: 'peso corporal', kind: 'compuesto', loadType: 'peso corporal + lastre', stepKg: 2.5, muscles: [p('dorsal'), s('redondoMay', 60), s('biceps', 50), s('braquial', 40), s('trapInf', 30), s('romboides', 30)], substitutes: ['jalon-pecho', 'dominadas-asistidas'] },
  { id: 'dominadas-asistidas', name: 'Dominadas asistidas en máquina', pattern: 'tirón vertical', equipment: 'máquina', kind: 'compuesto', loadType: 'asistida', stepKg: 5, muscles: [p('dorsal'), s('redondoMay', 60), s('biceps', 50), s('braquial', 40)], substitutes: ['dominadas', 'jalon-pecho'] },
  { id: 'jalon-pecho', name: 'Jalón al pecho', pattern: 'tirón vertical', equipment: 'polea', kind: 'compuesto', loadType: 'externa', stepKg: 5, muscles: [p('dorsal'), s('redondoMay', 60), s('biceps', 40), s('braquial', 30), s('trapInf', 30)], substitutes: ['dominadas'] },
  { id: 'remo-barra', name: 'Remo con barra', pattern: 'tirón horizontal', equipment: 'barra', kind: 'compuesto', loadType: 'externa', stepKg: 2.5, contraindications: ['zona lumbar'], muscles: [p('dorsal'), s('trapMed', 60), s('romboides', 60), s('deltPost', 40), s('biceps', 40), s('erectores', 30)], substitutes: ['remo-polea', 'remo-mancuerna'] },
  { id: 'remo-mancuerna', name: 'Remo con mancuerna a una mano', pattern: 'tirón horizontal', equipment: 'mancuernas', kind: 'compuesto', loadType: 'externa', stepKg: 2, muscles: [p('dorsal'), s('trapMed', 50), s('romboides', 50), s('biceps', 40), s('deltPost', 30)], substitutes: ['remo-barra', 'remo-polea'] },
  { id: 'remo-polea', name: 'Remo en polea baja', pattern: 'tirón horizontal', equipment: 'polea', kind: 'compuesto', loadType: 'externa', stepKg: 5, muscles: [p('dorsal'), s('trapMed', 60), s('romboides', 60), s('biceps', 40), s('deltPost', 30)], substitutes: ['remo-barra'] },
  { id: 'pullover-polea', name: 'Pullover en polea', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('dorsal'), s('redondoMay', 60), s('tricepsLargo', 20)] },
  // Brazos
  { id: 'curl-barra', name: 'Curl con barra', pattern: 'aislamiento', equipment: 'barra', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('biceps'), s('braquial', 60), s('braquiorrad', 40), s('flexAnte', 20)], substitutes: ['curl-mancuernas'] },
  { id: 'curl-mancuernas', name: 'Curl con mancuernas', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 1, bilateralDumbbells: true, muscles: [p('biceps'), s('braquial', 60), s('braquiorrad', 40)], substitutes: ['curl-barra'] },
  { id: 'curl-martillo', name: 'Curl martillo', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 1, bilateralDumbbells: true, muscles: [p('braquial'), s('braquiorrad', 70), s('biceps', 50)] },
  { id: 'press-frances', name: 'Press francés', pattern: 'aislamiento', equipment: 'barra', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, contraindications: ['codo'], muscles: [p('tricepsLargo'), s('tricepsLat', 70)], substitutes: ['extension-triceps-polea'] },
  { id: 'extension-triceps-polea', name: 'Extensión de tríceps en polea', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('tricepsLat'), s('tricepsLargo', 60)], substitutes: ['press-frances'] },
  { id: 'extension-triceps-sobre-cabeza', name: 'Extensión de tríceps sobre la cabeza', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('tricepsLargo'), s('tricepsLat', 50)] },
  // Piernas
  { id: 'sentadilla', name: 'Sentadilla con barra', pattern: 'sentadilla', equipment: 'barra', kind: 'compuesto', loadType: 'externa', stepKg: 2.5, contraindications: ['rodilla', 'zona lumbar'], muscles: [p('vastoLat'), s('vastoMed', 100), s('rectoFem', 60), s('glutMay', 70), s('aductores', 50), s('erectores', 30)], substitutes: ['prensa', 'sentadilla-hack'] },
  { id: 'sentadilla-hack', name: 'Sentadilla hack', pattern: 'sentadilla', equipment: 'máquina', kind: 'compuesto', loadType: 'externa', stepKg: 5, contraindications: ['rodilla'], muscles: [p('vastoLat'), s('vastoMed', 100), s('rectoFem', 60), s('glutMay', 50)], substitutes: ['sentadilla', 'prensa'] },
  { id: 'prensa', name: 'Prensa de piernas', pattern: 'sentadilla', equipment: 'máquina', kind: 'compuesto', loadType: 'externa', stepKg: 10, contraindications: ['rodilla'], muscles: [p('vastoLat'), s('vastoMed', 100), s('rectoFem', 50), s('glutMay', 50), s('aductores', 40)], substitutes: ['sentadilla'] },
  { id: 'zancadas', name: 'Zancadas con mancuernas', pattern: 'zancada', equipment: 'mancuernas', kind: 'compuesto', loadType: 'externa', stepKg: 2, bilateralDumbbells: true, contraindications: ['rodilla'], muscles: [p('glutMay'), s('vastoLat', 70), s('vastoMed', 70), s('aductores', 40), s('glutMed', 40)], substitutes: ['sentadilla-bulgara'] },
  { id: 'sentadilla-bulgara', name: 'Sentadilla búlgara', pattern: 'zancada', equipment: 'mancuernas', kind: 'compuesto', loadType: 'externa', stepKg: 2, bilateralDumbbells: true, muscles: [p('vastoLat'), s('vastoMed', 90), s('glutMay', 70), s('aductores', 40), s('glutMed', 30)], substitutes: ['zancadas'] },
  { id: 'extension-cuadriceps', name: 'Extensión de cuádriceps', pattern: 'aislamiento', equipment: 'máquina', kind: 'aislamiento', loadType: 'externa', stepKg: 5, muscles: [p('rectoFem'), s('vastoLat', 100), s('vastoMed', 100)] },
  { id: 'peso-muerto', name: 'Peso muerto', pattern: 'bisagra de cadera', equipment: 'barra', kind: 'compuesto', loadType: 'externa', stepKg: 2.5, contraindications: ['zona lumbar'], muscles: [p('glutMay'), s('bicepsFem', 70), s('semis', 70), s('erectores', 70), s('trapSup', 30), s('vastoLat', 30), s('flexAnte', 30)], substitutes: ['peso-muerto-rumano', 'hip-thrust'] },
  { id: 'peso-muerto-rumano', name: 'Peso muerto rumano', pattern: 'bisagra de cadera', equipment: 'barra', kind: 'compuesto', loadType: 'externa', stepKg: 2.5, contraindications: ['zona lumbar'], muscles: [p('semis'), s('bicepsFem', 100), s('glutMay', 70), s('erectores', 50)], substitutes: ['curl-femoral'] },
  { id: 'hip-thrust', name: 'Hip thrust', pattern: 'bisagra de cadera', equipment: 'barra', kind: 'compuesto', loadType: 'externa', stepKg: 5, muscles: [p('glutMay'), s('glutMed', 40), s('bicepsFem', 30), s('semis', 30)], substitutes: ['puente-gluteo'] },
  { id: 'puente-gluteo', name: 'Puente de glúteo', pattern: 'bisagra de cadera', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal + lastre', stepKg: 2.5, muscles: [p('glutMay'), s('glutMed', 30), s('semis', 20)], substitutes: ['hip-thrust'] },
  { id: 'curl-femoral', name: 'Curl femoral', pattern: 'aislamiento', equipment: 'máquina', kind: 'aislamiento', loadType: 'externa', stepKg: 5, muscles: [p('bicepsFem'), s('semis', 100), s('gastro', 20)], substitutes: ['peso-muerto-rumano'] },
  { id: 'abductores-maquina', name: 'Abducción de cadera en máquina', pattern: 'aislamiento', equipment: 'máquina', kind: 'aislamiento', loadType: 'externa', stepKg: 5, muscles: [p('glutMed'), s('glutMen', 80), s('abductores', 80)] },
  { id: 'aductores-maquina', name: 'Aducción de cadera en máquina', pattern: 'aislamiento', equipment: 'máquina', kind: 'aislamiento', loadType: 'externa', stepKg: 5, muscles: [p('aductores')] },
  { id: 'pantorrilla-de-pie', name: 'Elevación de talones de pie', pattern: 'aislamiento', equipment: 'máquina', kind: 'aislamiento', loadType: 'externa', stepKg: 5, muscles: [p('gastro'), s('soleo', 60)], substitutes: ['pantorrilla-sentado'] },
  { id: 'pantorrilla-sentado', name: 'Elevación de talones sentado', pattern: 'aislamiento', equipment: 'máquina', kind: 'aislamiento', loadType: 'externa', stepKg: 5, muscles: [p('soleo'), s('gastro', 40)], substitutes: ['pantorrilla-de-pie'] },
  // Core
  { id: 'crunch-polea', name: 'Crunch en polea', pattern: 'core', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('rectoAbd'), s('oblicuo', 40)] },
  { id: 'elevacion-piernas', name: 'Elevación de piernas colgado', pattern: 'core', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal', stepKg: 0, muscles: [p('rectoAbd'), s('oblicuo', 40), s('flexAnte', 20)] },
  { id: 'pallof', name: 'Press Pallof', pattern: 'core', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('oblicuo'), s('rectoAbd', 40)] },
];

export const exerciseById = Object.fromEntries(exercises.map((e) => [e.id, e])) as Record<string, Exercise>;

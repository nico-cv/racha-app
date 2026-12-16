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
  // Abdomen y core (ampliado)
  { id: 'crunch', name: 'Crunch abdominal', pattern: 'core', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal + lastre', stepKg: 2.5, muscles: [p('rectoAbd'), s('oblicuo', 30)], substitutes: ['crunch-polea', 'crunch-maquina'] },
  { id: 'crunch-maquina', name: 'Crunch en máquina', pattern: 'core', equipment: 'máquina', kind: 'aislamiento', loadType: 'externa', stepKg: 5, muscles: [p('rectoAbd'), s('oblicuo', 30)], substitutes: ['crunch-polea'] },
  { id: 'crunch-inverso', name: 'Crunch inverso', pattern: 'core', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal', stepKg: 0, muscles: [p('rectoAbd'), s('oblicuo', 30)], substitutes: ['elevacion-piernas'] },
  { id: 'elevacion-rodillas', name: 'Elevación de rodillas en paralelas', pattern: 'core', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal', stepKg: 0, muscles: [p('rectoAbd'), s('oblicuo', 40)], substitutes: ['elevacion-piernas'] },
  { id: 'rueda-abdominal', name: 'Rueda abdominal', pattern: 'core', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal', stepKg: 0, contraindications: ['zona lumbar'], muscles: [p('rectoAbd'), s('oblicuo', 40), s('dorsal', 20), s('serrato', 30)] },
  { id: 'plancha', name: 'Plancha (anota segundos como reps)', pattern: 'core', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal + lastre', stepKg: 5, muscles: [p('rectoAbd'), s('oblicuo', 50), s('serrato', 20)], substitutes: ['plancha-lateral'] },
  { id: 'plancha-lateral', name: 'Plancha lateral (anota segundos como reps)', pattern: 'core', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal', stepKg: 0, muscles: [p('oblicuo'), s('rectoAbd', 30), s('glutMed', 30)], substitutes: ['plancha'] },
  { id: 'russian-twist', name: 'Giros rusos', pattern: 'core', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal + lastre', stepKg: 2, muscles: [p('oblicuo'), s('rectoAbd', 40)] },
  { id: 'lenador-polea', name: 'Leñador en polea', pattern: 'core', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('oblicuo'), s('rectoAbd', 30), s('serrato', 20)], substitutes: ['pallof'] },
  { id: 'flexion-lateral', name: 'Flexión lateral con mancuerna', pattern: 'core', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 2, muscles: [p('oblicuo'), s('erectores', 20)] },
  { id: 'dead-bug', name: 'Dead bug', pattern: 'core', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal', stepKg: 0, muscles: [p('rectoAbd'), s('oblicuo', 40)] },
  // Antebrazo y agarre
  { id: 'curl-muneca', name: 'Curl de muñeca', pattern: 'aislamiento', equipment: 'barra', kind: 'aislamiento', loadType: 'externa', stepKg: 1, contraindications: ['muñeca'], muscles: [p('flexAnte')], substitutes: ['curl-muneca-mancuerna'] },
  { id: 'curl-muneca-mancuerna', name: 'Curl de muñeca con mancuerna', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 1, contraindications: ['muñeca'], muscles: [p('flexAnte')], substitutes: ['curl-muneca'] },
  { id: 'curl-muneca-inverso', name: 'Curl de muñeca inverso', pattern: 'aislamiento', equipment: 'barra', kind: 'aislamiento', loadType: 'externa', stepKg: 1, contraindications: ['muñeca'], muscles: [p('extAnte'), s('braquiorrad', 30)] },
  { id: 'curl-inverso', name: 'Curl inverso (agarre prono)', pattern: 'aislamiento', equipment: 'barra', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('braquiorrad'), s('braquial', 60), s('extAnte', 50), s('biceps', 30)], substitutes: ['curl-martillo'] },
  { id: 'curl-martillo-polea', name: 'Curl martillo en polea con cuerda', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('braquiorrad'), s('braquial', 70), s('biceps', 40)], substitutes: ['curl-martillo'] },
  { id: 'paseo-granjero', name: 'Paseo del granjero', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'compuesto', loadType: 'externa', stepKg: 2, bilateralDumbbells: true, muscles: [p('flexAnte'), s('trapSup', 60), s('oblicuo', 30), s('extAnte', 30)] },
  { id: 'colgado-barra', name: 'Colgarse de la barra (anota segundos como reps)', pattern: 'aislamiento', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal + lastre', stepKg: 2.5, muscles: [p('flexAnte'), s('dorsal', 20)] },
  { id: 'rodillo-muneca', name: 'Rodillo de muñeca', pattern: 'aislamiento', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'externa', stepKg: 1, muscles: [p('extAnte'), s('flexAnte', 70)] },
  // Brazos (más opciones)
  { id: 'curl-predicador', name: 'Curl predicador (banco Scott)', pattern: 'aislamiento', equipment: 'barra', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('biceps'), s('braquial', 60)], substitutes: ['curl-barra'] },
  { id: 'curl-inclinado', name: 'Curl inclinado con mancuernas', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 1, bilateralDumbbells: true, muscles: [p('biceps'), s('braquial', 40)], substitutes: ['curl-mancuernas'] },
  { id: 'curl-polea', name: 'Curl en polea', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('biceps'), s('braquial', 50), s('braquiorrad', 30)], substitutes: ['curl-barra'] },
  { id: 'fondos-banco', name: 'Fondos en banco', pattern: 'empuje vertical', equipment: 'peso corporal', kind: 'compuesto', loadType: 'peso corporal + lastre', stepKg: 2.5, contraindications: ['hombro'], muscles: [p('tricepsLat'), s('tricepsLargo', 60), s('deltAnt', 30), s('pecEst', 30)] },
  { id: 'press-cerrado', name: 'Press banca agarre cerrado', pattern: 'empuje horizontal', equipment: 'barra', kind: 'compuesto', loadType: 'externa', stepKg: 2.5, muscles: [p('tricepsLat'), s('tricepsLargo', 60), s('pecEst', 50), s('deltAnt', 30)], substitutes: ['fondos'] },
  { id: 'patada-triceps', name: 'Patada de tríceps', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 1, muscles: [p('tricepsLat'), s('tricepsLargo', 60)], substitutes: ['extension-triceps-polea'] },
  // Hombros y espalda alta (más opciones)
  { id: 'press-arnold', name: 'Press Arnold', pattern: 'empuje vertical', equipment: 'mancuernas', kind: 'compuesto', loadType: 'externa', stepKg: 2, bilateralDumbbells: true, muscles: [p('deltAnt'), s('deltLat', 60), s('tricepsLat', 40)], substitutes: ['press-hombro-mancuernas'] },
  { id: 'press-hombro-maquina', name: 'Press de hombro en máquina', pattern: 'empuje vertical', equipment: 'máquina', kind: 'compuesto', loadType: 'externa', stepKg: 5, muscles: [p('deltAnt'), s('deltLat', 50), s('tricepsLat', 40)], substitutes: ['press-hombro-mancuernas'] },
  { id: 'elevacion-frontal', name: 'Elevación frontal', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 1, bilateralDumbbells: true, muscles: [p('deltAnt'), s('pecClav', 30)] },
  { id: 'remo-al-menton', name: 'Remo al mentón', pattern: 'tirón vertical', equipment: 'barra', kind: 'compuesto', loadType: 'externa', stepKg: 2.5, contraindications: ['hombro'], muscles: [p('deltLat'), s('trapSup', 70), s('biceps', 20)] },
  { id: 'deltoide-posterior-maquina', name: 'Deltoides posterior en máquina', pattern: 'aislamiento', equipment: 'máquina', kind: 'aislamiento', loadType: 'externa', stepKg: 5, muscles: [p('deltPost'), s('trapMed', 40), s('romboides', 30)], substitutes: ['pajaros', 'face-pull'] },
  { id: 'rotacion-externa', name: 'Rotación externa en polea', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 1.25, muscles: [p('infraesp'), s('deltPost', 30)] },
  { id: 'y-raise', name: 'Elevaciones en Y', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 1, bilateralDumbbells: true, muscles: [p('trapInf'), s('deltPost', 40), s('trapMed', 40)] },
  { id: 'encogimientos-barra', name: 'Encogimientos con barra', pattern: 'aislamiento', equipment: 'barra', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('trapSup'), s('flexAnte', 30)], substitutes: ['encogimientos'] },
  { id: 'remo-pecho-apoyado', name: 'Remo con pecho apoyado', pattern: 'tirón horizontal', equipment: 'máquina', kind: 'compuesto', loadType: 'externa', stepKg: 5, muscles: [p('trapMed'), s('romboides', 80), s('dorsal', 60), s('deltPost', 50), s('biceps', 30)], substitutes: ['remo-polea'] },
  { id: 'jalon-agarre-cerrado', name: 'Jalón agarre cerrado', pattern: 'tirón vertical', equipment: 'polea', kind: 'compuesto', loadType: 'externa', stepKg: 5, muscles: [p('dorsal'), s('redondoMay', 60), s('biceps', 50), s('braquial', 40)], substitutes: ['jalon-pecho'] },
  { id: 'serrato-polea', name: 'Protracción de escápula en polea', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('serrato'), s('pecEst', 20)] },
  // Zona lumbar
  { id: 'hiperextensiones', name: 'Hiperextensiones', pattern: 'bisagra de cadera', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal + lastre', stepKg: 2.5, muscles: [p('erectores'), s('glutMay', 50), s('semis', 40), s('bicepsFem', 40)], substitutes: ['buenos-dias'] },
  { id: 'buenos-dias', name: 'Buenos días con barra', pattern: 'bisagra de cadera', equipment: 'barra', kind: 'compuesto', loadType: 'externa', stepKg: 2.5, contraindications: ['zona lumbar'], muscles: [p('erectores'), s('semis', 70), s('bicepsFem', 70), s('glutMay', 50)], substitutes: ['hiperextensiones'] },
  { id: 'kettlebell-swing', name: 'Swing con kettlebell', pattern: 'bisagra de cadera', equipment: 'kettlebell', kind: 'compuesto', loadType: 'externa', stepKg: 4, muscles: [p('glutMay'), s('semis', 50), s('bicepsFem', 50), s('erectores', 40)] },
  // Piernas (más opciones)
  { id: 'sentadilla-goblet', name: 'Sentadilla goblet', pattern: 'sentadilla', equipment: 'mancuernas', kind: 'compuesto', loadType: 'externa', stepKg: 2, muscles: [p('vastoLat'), s('vastoMed', 100), s('rectoFem', 50), s('glutMay', 50), s('aductores', 40)], substitutes: ['sentadilla'] },
  { id: 'step-up', name: 'Subida al cajón', pattern: 'zancada', equipment: 'mancuernas', kind: 'compuesto', loadType: 'externa', stepKg: 2, bilateralDumbbells: true, muscles: [p('glutMay'), s('vastoLat', 70), s('vastoMed', 70), s('glutMed', 40)], substitutes: ['zancadas'] },
  { id: 'curl-femoral-sentado', name: 'Curl femoral sentado', pattern: 'aislamiento', equipment: 'máquina', kind: 'aislamiento', loadType: 'externa', stepKg: 5, muscles: [p('semis'), s('bicepsFem', 100)], substitutes: ['curl-femoral'] },
  { id: 'nordico', name: 'Curl nórdico', pattern: 'aislamiento', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'asistida', stepKg: 0, contraindications: ['rodilla'], muscles: [p('bicepsFem'), s('semis', 100), s('gastro', 20)], substitutes: ['curl-femoral'] },
  { id: 'abduccion-polea', name: 'Abducción de cadera en polea', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 1.25, muscles: [p('glutMed'), s('glutMen', 80), s('abductores', 60)], substitutes: ['abductores-maquina'] },
  { id: 'patada-gluteo-polea', name: 'Patada de glúteo en polea', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('glutMay'), s('semis', 30), s('glutMed', 30)], substitutes: ['hip-thrust'] },
  { id: 'aductor-copenhague', name: 'Plancha Copenhague (anota segundos como reps)', pattern: 'core', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal', stepKg: 0, muscles: [p('aductores'), s('oblicuo', 50)], substitutes: ['aductores-maquina'] },
  { id: 'pantorrilla-prensa', name: 'Pantorrilla en prensa', pattern: 'aislamiento', equipment: 'máquina', kind: 'aislamiento', loadType: 'externa', stepKg: 10, muscles: [p('gastro'), s('soleo', 60)], substitutes: ['pantorrilla-de-pie'] },
  { id: 'elevacion-tibial', name: 'Elevación de puntas (tibial)', pattern: 'aislamiento', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal + lastre', stepKg: 1, muscles: [p('tibial')] },
  // Pecho (más opciones)
  { id: 'aperturas-mancuernas', name: 'Aperturas con mancuernas', pattern: 'aislamiento', equipment: 'mancuernas', kind: 'aislamiento', loadType: 'externa', stepKg: 1, bilateralDumbbells: true, contraindications: ['hombro'], muscles: [p('pecEst'), s('pecClav', 50), s('deltAnt', 20)], substitutes: ['aperturas-polea'] },
  { id: 'cruce-polea-baja', name: 'Cruce de poleas desde abajo', pattern: 'aislamiento', equipment: 'polea', kind: 'aislamiento', loadType: 'externa', stepKg: 2.5, muscles: [p('pecClav'), s('pecEst', 50), s('deltAnt', 30)], substitutes: ['press-inclinado-mancuernas'] },
  // Cuello
  { id: 'flexion-cuello', name: 'Flexión de cuello con disco', pattern: 'aislamiento', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal + lastre', stepKg: 1.25, muscles: [p('ecm')] },
  { id: 'extension-cuello', name: 'Extensión de cuello con disco', pattern: 'aislamiento', equipment: 'peso corporal', kind: 'aislamiento', loadType: 'peso corporal + lastre', stepKg: 1.25, muscles: [p('trapSup'), s('ecm', 20)] },
];

export const exerciseById = Object.fromEntries(exercises.map((e) => [e.id, e])) as Record<string, Exercise>;

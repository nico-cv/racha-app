import type { MuscleGroup } from '../catalog/muscles';

// Fichas del modelo de datos v0, en su versión local (sin nube todavía).

export type Level = 'principiante' | 'intermedio' | 'avanzado';
export type Goal =
  | 'Hipertrofia' | 'Fuerza' | 'Recomposición / pérdida de grasa' | 'Resistencia muscular'
  | 'Potencia / atlético' | 'Salud general';

export type Role = 'alumno' | 'coach';

export type Profile = {
  role?: Role; // coach = además de entrenar, gestiona alumnos (él mismo es el primero)
  name: string;
  birthDate: string | null; // AAAA-MM-DD
  sex: 'hombre' | 'mujer' | 'otro' | null;
  heightCm: number | null;
  level: Level;
  goal: Goal;
  secondaryGoal: Goal | null;
  daysPerWeek: number;
  minutesPerSession: number;
  equipment: 'gimnasio completo' | 'gimnasio básico' | 'casa';
  injuries: string[]; // zonas: hombro, rodilla, zona lumbar, codo, muñeca
  effortScale: 'RIR' | 'RPE';
  weightUnit?: 'kg' | 'lb';
  unit: 'kg' | 'lb';
  targetWeightKg: number | null;
  activity?: Activity; // actividad diaria fuera del gimnasio, para las calorías de mantención
};

export type Activity = 'sedentaria' | 'ligera' | 'moderada' | 'alta';

export type Measurement = {
  id: string;
  date: number;
  weightKg: number;
  bodyFatPct: number | null;
  method: 'manual' | 'foto con IA' | 'pliegues' | 'bioimpedancia' | 'otro';
};

export type SetType = 'aprox' | 'efectiva';

export type PrescribedSet = {
  type: SetType;
  repsMin: number;
  repsMax: number;
  amrap?: boolean;
  kg: number | null;
  rir: number;
  restSec: number;
};

export type PrescribedExercise = {
  id: string;
  exerciseId: string;
  superset?: string; // A1, A2…
  tempo?: string;
  technique?: string;
  notes?: string;
  loadSetAt?: number; // cuándo se fijó a mano la carga: manda sobre las marcas anteriores a esa fecha
  sets: PrescribedSet[];
};

export type PlannedSession = {
  id: string;
  name: string;
  day: number | null; // 0 = lunes … 6 = domingo
  block?: number; // 0 = mañana, 1 = tarde, 2 = noche
  order?: number; // orden dentro del bloque
  exercises: PrescribedExercise[];
};

export type CardioType =
  | 'Caminata' | 'Trote' | 'Bicicleta' | 'Elíptica' | 'Remo' | 'Natación' | 'HIIT'
  | 'Fútbol' | 'Tenis' | 'Básquetbol' | 'Pádel';

// El cardio no cuenta como día de rutina. Puede ir el mismo día de una sesión o en un día de descanso.
export type PlannedCardio = { id: string; day: number; block?: number; order?: number; type: CardioType; minutes: number };
// Bitácora de cardio. Todo lo que no sea tipo, fecha y minutos es opcional.
export type LoggedCardio = {
  id: string;
  date: number;
  type: CardioType;
  minutes: number;
  plannedId?: string | null;
  seconds?: number | null; // duración exacta si se midió con el cronómetro
  km?: number | null;
  kcal?: number | null;
  avgHr?: number | null;
  result?: string; // deportes: resultado del partido
  calBlock?: number;
  calOrder?: number;
  note?: string;
};

// Cambio de día solo para una semana (la de weekStart).
export type Reschedule = { plannedId: string; weekStart: number; day: number };

export type Week = { id: string; number: number; deload: boolean; sessions: PlannedSession[] };
export type BlockType = 'acumulación' | 'intensificación' | 'realización' | 'descarga';
export type Block = { id: string; type: BlockType; weeks: Week[] };

export type Program = {
  id: string;
  name: string;
  goal: Goal;
  startDate: number;
  priorityGroups: MuscleGroup[];
  blocks: Block[];
  // Microciclo = una vuelta por todas las sesiones (no tiene que ser una semana corrida).
  microGoal?: Goal;
  // Mesociclo = varios microciclos seguidos con un objetivo de fase.
  microcycles?: number;
  mesoGoal?: BlockType;
  cardio?: PlannedCardio[];
};

export type LoggedSet = {
  type: SetType;
  kg: number;
  reps: number;
  rir: number;
  doneAt: number | null;
  restSec?: number | null; // descanso tomado después de esta serie
  comment?: string;
};

export type LoggedExercise = {
  exerciseId: string;
  prescribedId: string | null;
  factors: Record<string, number>; // copia de los factores usados ese día
  sets: LoggedSet[];
};

export type LoggedSession = {
  id: string;
  plannedSessionId: string | null;
  name: string;
  startedAt: number;
  finishedAt: number | null;
  calBlock?: number; // bloque y orden en el calendario, si el usuario lo movió dentro del día
  calOrder?: number;
  skipped?: boolean; // marcada como no realizada
  backdated?: boolean; // registrada después, para un día anterior
  rating: number | null;
  note: string;
  coachComment?: string; // comentario del coach sobre esta sesión
  exercises: LoggedExercise[];
};

// Evaluación física hecha por el coach (presencial en Maipú u online).
export type EvaluationMode = 'presencial' | 'online';

export type Evaluation = {
  id: string;
  date: number;
  mode: EvaluationMode;
  coach: string;
  method?: Measurement['method']; // cómo se midió la grasa
  weightKg: number;
  bodyFatPct: number | null;
  muscleMassKg: number | null;
  visceralFat: number | null;
  waistCm: number | null;
  hipCm: number | null;
  armCm: number | null;
  thighCm: number | null;
  restingHr: number | null;
  notes: string;
};

// Revisión semanal del coach. La nota le aparece al alumno en Hoy.
export type CoachReview = { id: string; at: number; weekStart: number; note: string };

// Plantilla del coach: una semana completa que se copia a cada alumno y luego se adapta.
export type RoutineTemplate = { id: string; name: string; createdAt: number; program: Program };

export type EvaluationRequest = {
  id: string;
  createdAt: number;
  mode: EvaluationMode;
  when: string; // preferencia de horario: "mañana", "tarde" o "noche"
};

// Comida. Cada alimento trae sus macros por porción; el registro guarda una copia para que editar el alimento no cambie días pasados.
export type Meal = 'desayuno' | 'almuerzo' | 'once' | 'cena' | 'colación';

export type Macros = { kcal: number; protein: number; carbs: number; fat: number };

// Micronutrientes por porción. Gramos salvo sodio, potasio, calcio, hierro y vitamina C, que van en mg.
export type Micros = { fiber: number; sugar: number; satFat: number; sodium: number; potassium: number; calcium: number; iron: number; vitC: number };

export type Food = Macros & {
  id: string;
  name: string;
  portion: string; // "1 marraqueta (100 g)"
  grams?: number; // gramos (o ml) de una porción, para anotar por cantidad
  micros?: Partial<Micros>;
  custom?: boolean;
};

export type FoodEntry = Macros & {
  id: string;
  date: number; // momento en que se anotó; el día sale de aquí
  meal: Meal;
  foodId: string;
  name: string;
  portion: string;
  grams?: number; // gramos de una porción
  micros?: Partial<Micros>;
  servings: number; // macros y micros de arriba son por 1 porción
};

// Meta fijada a mano. Si es null, la app calcula la meta según perfil, objetivo y día de entrenamiento.
export type NutritionOverride = { kcal: number; protein: number } | null;

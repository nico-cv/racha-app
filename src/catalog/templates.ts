// Plantillas prefabricadas por tipo de sesión. Se copian (no se enlazan) al crear una sesión.

export type Template = { id: string; name: string; exerciseIds: string[] };

export const templates: Template[] = [
  { id: 'fullbody', name: 'Fullbody', exerciseIds: ['sentadilla', 'press-banca', 'remo-barra', 'press-militar', 'peso-muerto-rumano', 'curl-mancuernas'] },
  { id: 'torso', name: 'Torso', exerciseIds: ['press-banca', 'remo-barra', 'press-inclinado-mancuernas', 'jalon-pecho', 'elevaciones-laterales', 'curl-mancuernas', 'extension-triceps-polea'] },
  { id: 'empuje', name: 'Empuje', exerciseIds: ['press-banca', 'press-inclinado-mancuernas', 'press-hombro-mancuernas', 'elevaciones-laterales', 'extension-triceps-polea'] },
  { id: 'tiron', name: 'Tirón', exerciseIds: ['dominadas', 'remo-barra', 'remo-polea', 'face-pull', 'curl-barra'] },
  { id: 'piernas', name: 'Piernas', exerciseIds: ['sentadilla', 'peso-muerto-rumano', 'prensa', 'curl-femoral', 'pantorrilla-de-pie'] },
  { id: 'torso-a', name: 'Torso A', exerciseIds: ['press-banca', 'remo-barra', 'press-inclinado-mancuernas', 'jalon-pecho', 'elevaciones-laterales'] },
  { id: 'torso-b', name: 'Torso B', exerciseIds: ['press-militar', 'dominadas', 'press-banca-mancuernas', 'remo-mancuerna', 'curl-mancuernas', 'extension-triceps-polea'] },
  { id: 'pierna-a', name: 'Pierna A', exerciseIds: ['sentadilla', 'peso-muerto-rumano', 'extension-cuadriceps', 'curl-femoral', 'pantorrilla-de-pie'] },
  { id: 'pierna-b', name: 'Pierna B', exerciseIds: ['peso-muerto', 'prensa', 'sentadilla-bulgara', 'hip-thrust', 'pantorrilla-sentado'] },
  { id: 'full-a', name: 'Cuerpo completo A', exerciseIds: ['sentadilla', 'press-banca', 'remo-barra', 'elevaciones-laterales', 'curl-mancuernas'] },
  { id: 'full-b', name: 'Cuerpo completo B', exerciseIds: ['peso-muerto-rumano', 'press-militar', 'jalon-pecho', 'zancadas', 'extension-triceps-polea'] },
  { id: 'full-c', name: 'Cuerpo completo C', exerciseIds: ['prensa', 'press-inclinado-mancuernas', 'remo-polea', 'hip-thrust', 'face-pull'] },
  { id: 'brazos', name: 'Brazos', exerciseIds: ['curl-barra', 'press-frances', 'curl-martillo', 'extension-triceps-sobre-cabeza', 'curl-mancuernas'] },
  { id: 'hombros', name: 'Hombros', exerciseIds: ['press-militar', 'elevaciones-laterales', 'elevaciones-laterales-polea', 'pajaros', 'encogimientos'] },
];

// Split sugerido según días por semana (documento de parámetros).
export const splitByDays: Record<number, { label: string; templateIds: string[] }> = {
  1: { label: 'Cuerpo completo', templateIds: ['full-a'] },
  2: { label: 'Cuerpo completo A/B', templateIds: ['full-a', 'full-b'] },
  3: { label: 'Cuerpo completo A/B/C', templateIds: ['full-a', 'full-b', 'full-c'] },
  4: { label: 'Torso / Pierna ×2', templateIds: ['torso-a', 'pierna-a', 'torso-b', 'pierna-b'] },
  5: { label: 'Torso / Pierna + Empuje / Tirón / Pierna', templateIds: ['torso-a', 'pierna-a', 'empuje', 'tiron', 'pierna-b'] },
  6: { label: 'Empuje / Tirón / Pierna ×2', templateIds: ['empuje', 'tiron', 'piernas', 'empuje', 'tiron', 'pierna-b'] },
  7: { label: 'Empuje / Tirón / Pierna + Torso / Pierna + Hombros y brazos', templateIds: ['empuje', 'tiron', 'piernas', 'torso-b', 'pierna-a', 'hombros', 'brazos'] },
};

// Opciones que se ofrecen para arrastrar al calendario. "Personalizado" crea una sesión en blanco.
export const quickTemplateIds = ['fullbody', 'torso', 'piernas', 'empuje', 'tiron'];

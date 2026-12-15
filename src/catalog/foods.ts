import type { Food } from '../data/types';

// Alimentos comunes en Chile, con macros aproximados por porción (tablas de composición generales).
// kcal, proteína, carbohidratos y grasas en gramos. Sirven para anotar rápido; no reemplazan la etiqueta.
type Row = [id: string, name: string, portion: string, kcal: number, protein: number, carbs: number, fat: number];

const rows: Row[] = [
  // Panes y cereales
  ['marraqueta', 'Marraqueta', '1 unidad (100 g)', 270, 8.5, 56, 1.2],
  ['hallulla', 'Hallulla', '1 unidad (90 g)', 280, 7.5, 50, 5.5],
  ['pan-molde-integral', 'Pan de molde integral', '2 rebanadas (60 g)', 150, 7, 25, 2.5],
  ['pan-pita', 'Pan pita', '1 unidad (60 g)', 165, 5.5, 33, 0.7],
  ['tortilla-trigo', 'Tortilla de trigo', '1 unidad (40 g)', 120, 3.3, 20, 3],
  ['avena', 'Avena', '1/2 taza (40 g)', 150, 5.3, 27, 2.7],
  ['granola', 'Granola', '1/2 taza (50 g)', 225, 5, 32, 8.5],
  ['arroz', 'Arroz cocido', '1 taza (160 g)', 205, 4.3, 45, 0.4],
  ['arroz-integral', 'Arroz integral cocido', '1 taza (160 g)', 180, 4, 37, 1.4],
  ['fideos', 'Fideos cocidos', '1 taza (140 g)', 220, 8, 43, 1.3],
  ['quinoa', 'Quínoa cocida', '1 taza (185 g)', 220, 8, 39, 3.5],
  ['papa', 'Papa cocida', '1 mediana (150 g)', 130, 3, 30, 0.2],
  ['pure', 'Puré de papas', '1 taza (210 g)', 215, 4, 35, 7],
  ['papas-fritas', 'Papas fritas', 'porción mediana (120 g)', 375, 4.5, 48, 18],
  ['camote', 'Camote cocido', '1 mediano (150 g)', 135, 2.4, 31, 0.2],
  ['choclo', 'Choclo', '1 taza (150 g)', 145, 5, 31, 2],
  // Legumbres
  ['porotos', 'Porotos cocidos', '1 taza (180 g)', 230, 15, 41, 1],
  ['lentejas', 'Lentejas cocidas', '1 taza (200 g)', 230, 18, 40, 0.8],
  ['garbanzos', 'Garbanzos cocidos', '1 taza (165 g)', 270, 14.5, 45, 4.2],
  // Carnes, pescados y huevos
  ['pechuga-pollo', 'Pechuga de pollo a la plancha', '1 filete (150 g)', 250, 46, 0, 5.5],
  ['trutro-pollo', 'Trutro de pollo asado', '1 unidad (130 g)', 280, 32, 0, 16.5],
  ['carne-magra', 'Carne de vacuno magra (posta, lomo liso)', '1 bistec (150 g)', 265, 40, 0, 11.5],
  ['carne-molida', 'Carne molida 10% grasa', '150 g cocida', 320, 38, 0, 18],
  ['cerdo-lomo', 'Lomo de cerdo', '1 chuleta (150 g)', 290, 40, 0, 14],
  ['pavo', 'Pechuga de pavo', '150 g', 210, 45, 0, 2.5],
  ['jamon-pavo', 'Jamón de pavo', '2 láminas (40 g)', 45, 7, 1, 1.4],
  ['salmon', 'Salmón', '1 filete (150 g)', 310, 33, 0, 19.5],
  ['merluza', 'Merluza', '1 filete (150 g)', 135, 28, 0, 2],
  ['atun-agua', 'Atún en agua', '1 lata escurrida (120 g)', 140, 31, 0, 1.2],
  ['huevo', 'Huevo', '1 unidad (55 g)', 78, 6.5, 0.5, 5.3],
  ['clara', 'Clara de huevo', '1 clara (33 g)', 17, 3.6, 0.2, 0],
  ['vienesa', 'Vienesa', '1 unidad (45 g)', 135, 5.5, 1.5, 12],
  ['longaniza', 'Longaniza', '1 trozo (80 g)', 270, 12, 1, 24],
  // Lácteos
  ['leche-descremada', 'Leche descremada', '1 vaso (200 ml)', 70, 6.6, 9.6, 0.2],
  ['leche-entera', 'Leche entera', '1 vaso (200 ml)', 120, 6.4, 9.4, 6.4],
  ['yogur-natural', 'Yogur natural', '1 pote (125 g)', 75, 4.5, 6, 3.8],
  ['yogur-proteina', 'Yogur alto en proteína', '1 pote (155 g)', 105, 15, 9, 0.5],
  ['quesillo', 'Quesillo', '1 lámina gruesa (50 g)', 85, 7, 1.5, 5.5],
  ['queso-gauda', 'Queso gauda', '2 láminas (30 g)', 110, 7.5, 0.5, 8.5],
  ['queso-cottage', 'Queso cottage', '1/2 taza (110 g)', 110, 12.5, 4, 4.5],
  // Proteína en polvo
  ['whey', 'Proteína whey', '1 medida (30 g)', 120, 24, 3, 1.5],
  // Frutas
  ['platano', 'Plátano', '1 mediano (120 g)', 105, 1.3, 27, 0.4],
  ['manzana', 'Manzana', '1 mediana (180 g)', 95, 0.5, 25, 0.3],
  ['naranja', 'Naranja', '1 mediana (150 g)', 70, 1.4, 18, 0.2],
  ['mandarina', 'Mandarina', '1 unidad (90 g)', 47, 0.7, 12, 0.3],
  ['frutillas', 'Frutillas', '1 taza (150 g)', 50, 1, 12, 0.5],
  ['arandanos', 'Arándanos', '1/2 taza (75 g)', 43, 0.5, 11, 0.2],
  ['kiwi', 'Kiwi', '1 unidad (75 g)', 45, 0.8, 11, 0.4],
  ['uva', 'Uvas', '1 taza (150 g)', 105, 1, 27, 0.2],
  ['palta', 'Palta', '1/2 unidad (70 g)', 115, 1.4, 6, 10.5],
  // Verduras
  ['ensalada-verde', 'Ensalada verde (lechuga, tomate, pepino)', '1 plato (150 g)', 30, 1.5, 6, 0.3],
  ['tomate', 'Tomate', '1 mediano (120 g)', 22, 1, 4.7, 0.2],
  ['brocoli', 'Brócoli cocido', '1 taza (150 g)', 50, 3.5, 10, 0.5],
  ['zanahoria', 'Zanahoria', '1 mediana (80 g)', 33, 0.7, 7.7, 0.2],
  ['zapallo-italiano', 'Zapallo italiano', '1 taza (180 g)', 30, 2.2, 5.5, 0.6],
  // Grasas, frutos secos y otros
  ['aceite-oliva', 'Aceite de oliva', '1 cucharada (13 ml)', 117, 0, 0, 13],
  ['mantequilla', 'Mantequilla', '1 cucharadita (5 g)', 36, 0, 0, 4],
  ['mantequilla-mani', 'Mantequilla de maní', '1 cucharada (16 g)', 95, 3.5, 3.5, 8],
  ['almendras', 'Almendras', '1 puñado (30 g)', 175, 6.3, 6.5, 15],
  ['nueces', 'Nueces', '1 puñado (30 g)', 195, 4.5, 4, 19.5],
  ['mani', 'Maní tostado', '1 puñado (30 g)', 175, 7.5, 5, 15],
  ['mermelada', 'Mermelada', '1 cucharada (20 g)', 50, 0, 13, 0],
  ['manjar', 'Manjar', '1 cucharada (20 g)', 65, 1.4, 11, 1.6],
  ['azucar', 'Azúcar', '1 cucharadita (5 g)', 20, 0, 5, 0],
  ['chocolate', 'Chocolate de leche', '1/4 barra (25 g)', 135, 2, 15, 7.5],
  // Platos típicos
  ['empanada-pino', 'Empanada de pino al horno', '1 unidad (250 g)', 600, 22, 60, 30],
  ['completo', 'Completo italiano', '1 unidad', 550, 15, 45, 34],
  ['cazuela-vacuno', 'Cazuela de vacuno', '1 plato (450 g)', 400, 30, 35, 15],
  ['pastel-choclo', 'Pastel de choclo', '1 porción (350 g)', 560, 28, 55, 25],
  ['charquican', 'Charquicán', '1 plato (350 g)', 380, 22, 40, 14],
  ['porotos-granados', 'Porotos granados', '1 plato (350 g)', 360, 16, 58, 7],
  ['sopaipilla', 'Sopaipilla', '1 unidad (50 g)', 175, 2.8, 20, 9.5],
  ['pizza', 'Pizza', '1 trozo (110 g)', 290, 12, 33, 12],
  ['sushi', 'Sushi (roll)', '10 piezas', 450, 15, 70, 12],
  // Bebidas
  ['bebida', 'Bebida azucarada', '1 lata (350 ml)', 145, 0, 37, 0],
  ['bebida-zero', 'Bebida zero', '1 lata (350 ml)', 1, 0, 0, 0],
  ['jugo-naranja', 'Jugo de naranja', '1 vaso (200 ml)', 90, 1.4, 21, 0.4],
  ['cerveza', 'Cerveza', '1 lata (350 ml)', 150, 1.6, 13, 0],
  ['vino', 'Vino tinto', '1 copa (150 ml)', 125, 0.1, 4, 0],
  ['cafe-leche', 'Café con leche', '1 taza (250 ml)', 80, 5, 8, 3],
];

export const foods: Food[] = rows.map(([id, name, portion, kcal, protein, carbs, fat]) => ({ id, name, portion, kcal, protein, carbs, fat }));

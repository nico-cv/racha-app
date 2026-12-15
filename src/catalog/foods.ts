import type { Food } from '../data/types';

// Alimentos comunes en Chile, con valores aproximados por porción (tablas de composición generales).
// Sirven para anotar rápido; no reemplazan la etiqueta.
// Orden: id, nombre, porción, gramos de la porción, kcal, proteína g, carbohidratos g, grasas g,
// fibra g, azúcares g, grasa saturada g, sodio mg, potasio mg, calcio mg, hierro mg, vitamina C mg.
type Row = [string, string, string, number, number, number, number, number, number, number, number, number, number, number, number, number];

const rows: Row[] = [
  // Panes y cereales
  ['marraqueta', 'Marraqueta', '1 unidad (100 g)', 100, 270, 8.5, 56, 1.2, 2.5, 2, 0.3, 560, 110, 20, 2.5, 0],
  ['hallulla', 'Hallulla', '1 unidad (90 g)', 90, 280, 7.5, 50, 5.5, 2, 2, 2, 470, 100, 18, 2.2, 0],
  ['pan-molde-integral', 'Pan de molde integral', '2 rebanadas (60 g)', 60, 150, 7, 25, 2.5, 4, 3, 0.5, 270, 150, 60, 1.5, 0],
  ['pan-pita', 'Pan pita', '1 unidad (60 g)', 60, 165, 5.5, 33, 0.7, 1.3, 0.8, 0.1, 320, 70, 50, 1.5, 0],
  ['tortilla-trigo', 'Tortilla de trigo', '1 unidad (40 g)', 40, 120, 3.3, 20, 3, 1.2, 1, 1.2, 300, 60, 60, 1.3, 0],
  ['avena', 'Avena', '1/2 taza (40 g)', 40, 150, 5.3, 27, 2.7, 4, 0.4, 0.5, 2, 140, 20, 1.7, 0],
  ['granola', 'Granola', '1/2 taza (50 g)', 50, 225, 5, 32, 8.5, 3.5, 12, 1.5, 60, 200, 30, 1.5, 0],
  ['arroz', 'Arroz cocido', '1 taza (160 g)', 160, 205, 4.3, 45, 0.4, 0.6, 0.1, 0.1, 2, 55, 16, 0.3, 0],
  ['arroz-integral', 'Arroz integral cocido', '1 taza (160 g)', 160, 180, 4, 37, 1.4, 2.9, 0.6, 0.3, 8, 70, 15, 0.7, 0],
  ['fideos', 'Fideos cocidos', '1 taza (140 g)', 140, 220, 8, 43, 1.3, 2.5, 0.8, 0.3, 1, 60, 10, 1.8, 0],
  ['quinoa', 'Quínoa cocida', '1 taza (185 g)', 185, 220, 8, 39, 3.5, 5, 1.6, 0.4, 13, 320, 30, 2.8, 0],
  ['papa', 'Papa cocida', '1 mediana (150 g)', 150, 130, 3, 30, 0.2, 2.7, 1.3, 0, 8, 570, 12, 0.5, 11],
  ['pure', 'Puré de papas', '1 taza (210 g)', 210, 215, 4, 35, 7, 3, 3, 4, 630, 620, 50, 0.5, 13],
  ['papas-fritas', 'Papas fritas', 'porción mediana (120 g)', 120, 375, 4.5, 48, 18, 4.5, 0.3, 3, 250, 700, 20, 1, 6],
  ['camote', 'Camote cocido', '1 mediano (150 g)', 150, 135, 2.4, 31, 0.2, 5, 9.7, 0.1, 55, 710, 45, 1, 29],
  ['choclo', 'Choclo', '1 taza (150 g)', 150, 145, 5, 31, 2, 3.6, 7, 0.3, 2, 330, 5, 0.7, 8],
  // Legumbres
  ['porotos', 'Porotos cocidos', '1 taza (180 g)', 180, 230, 15, 41, 1, 13, 0.6, 0.2, 4, 650, 90, 3.6, 0],
  ['lentejas', 'Lentejas cocidas', '1 taza (200 g)', 200, 230, 18, 40, 0.8, 15.6, 3.6, 0.1, 4, 730, 38, 6.6, 3],
  ['garbanzos', 'Garbanzos cocidos', '1 taza (165 g)', 165, 270, 14.5, 45, 4.2, 12.5, 8, 0.4, 11, 480, 80, 4.7, 2],
  // Carnes, pescados y huevos
  ['pechuga-pollo', 'Pechuga de pollo a la plancha', '1 filete (150 g)', 150, 250, 46, 0, 5.5, 0, 0, 1.5, 110, 390, 15, 1.5, 0],
  ['trutro-pollo', 'Trutro de pollo asado', '1 unidad (130 g)', 130, 280, 32, 0, 16.5, 0, 0, 4.6, 120, 300, 15, 1.5, 0],
  ['carne-magra', 'Carne de vacuno magra (posta, lomo liso)', '1 bistec (150 g)', 150, 265, 40, 0, 11.5, 0, 0, 4.5, 90, 520, 20, 3.8, 0],
  ['carne-molida', 'Carne molida 10% grasa', '150 g cocida', 150, 320, 38, 0, 18, 0, 0, 7, 110, 480, 20, 3.9, 0],
  ['cerdo-lomo', 'Lomo de cerdo', '1 chuleta (150 g)', 150, 290, 40, 0, 14, 0, 0, 5, 85, 600, 20, 1.3, 1],
  ['pavo', 'Pechuga de pavo', '150 g', 150, 210, 45, 0, 2.5, 0, 0, 0.7, 150, 450, 15, 1.2, 0],
  ['jamon-pavo', 'Jamón de pavo', '2 láminas (40 g)', 40, 45, 7, 1, 1.4, 0, 0.5, 0.4, 420, 120, 5, 0.4, 0],
  ['salmon', 'Salmón', '1 filete (150 g)', 150, 310, 33, 0, 19.5, 0, 0, 4, 90, 550, 20, 0.5, 0],
  ['merluza', 'Merluza', '1 filete (150 g)', 150, 135, 28, 0, 2, 0, 0, 0.4, 150, 500, 40, 0.6, 0],
  ['atun-agua', 'Atún en agua', '1 lata escurrida (120 g)', 120, 140, 31, 0, 1.2, 0, 0, 0.3, 400, 280, 15, 1.6, 0],
  ['huevo', 'Huevo', '1 unidad (55 g)', 55, 78, 6.5, 0.5, 5.3, 0, 0.2, 1.6, 70, 70, 28, 0.9, 0],
  ['clara', 'Clara de huevo', '1 clara (33 g)', 33, 17, 3.6, 0.2, 0, 0, 0.2, 0, 55, 55, 2, 0, 0],
  ['vienesa', 'Vienesa', '1 unidad (45 g)', 45, 135, 5.5, 1.5, 12, 0, 0.5, 4.5, 450, 70, 5, 0.5, 0],
  ['longaniza', 'Longaniza', '1 trozo (80 g)', 80, 270, 12, 1, 24, 0, 0.5, 9, 800, 200, 10, 1, 0],
  // Lácteos
  ['leche-descremada', 'Leche descremada', '1 vaso (200 ml)', 200, 70, 6.6, 9.6, 0.2, 0, 9.6, 0.1, 85, 310, 240, 0, 0],
  ['leche-entera', 'Leche entera', '1 vaso (200 ml)', 200, 120, 6.4, 9.4, 6.4, 0, 9.4, 3.7, 85, 300, 230, 0, 0],
  ['yogur-natural', 'Yogur natural', '1 pote (125 g)', 125, 75, 4.5, 6, 3.8, 0, 6, 2.4, 60, 190, 150, 0.1, 1],
  ['yogur-proteina', 'Yogur alto en proteína', '1 pote (155 g)', 155, 105, 15, 9, 0.5, 0, 7, 0.3, 70, 220, 170, 0.1, 0],
  ['quesillo', 'Quesillo', '1 lámina gruesa (50 g)', 50, 85, 7, 1.5, 5.5, 0, 1.5, 3.5, 150, 60, 200, 0.1, 0],
  ['queso-gauda', 'Queso gauda', '2 láminas (30 g)', 30, 110, 7.5, 0.5, 8.5, 0, 0.5, 5.3, 250, 35, 210, 0.1, 0],
  ['queso-cottage', 'Queso cottage', '1/2 taza (110 g)', 110, 110, 12.5, 4, 4.5, 0, 3, 1.8, 400, 115, 90, 0.1, 0],
  // Proteína en polvo
  ['whey', 'Proteína whey', '1 medida (30 g)', 30, 120, 24, 3, 1.5, 0, 2, 0.8, 60, 160, 130, 0.5, 0],
  // Frutas
  ['platano', 'Plátano', '1 mediano (120 g)', 120, 105, 1.3, 27, 0.4, 3.1, 14, 0.1, 1, 420, 6, 0.3, 10],
  ['manzana', 'Manzana', '1 mediana (180 g)', 180, 95, 0.5, 25, 0.3, 4.4, 19, 0.1, 2, 195, 11, 0.2, 8],
  ['naranja', 'Naranja', '1 mediana (150 g)', 150, 70, 1.4, 18, 0.2, 3.6, 14, 0, 0, 270, 60, 0.2, 80],
  ['mandarina', 'Mandarina', '1 unidad (90 g)', 90, 47, 0.7, 12, 0.3, 1.6, 9.5, 0, 2, 150, 33, 0.1, 24],
  ['frutillas', 'Frutillas', '1 taza (150 g)', 150, 50, 1, 12, 0.5, 3, 7, 0, 2, 230, 24, 0.6, 88],
  ['arandanos', 'Arándanos', '1/2 taza (75 g)', 75, 43, 0.5, 11, 0.2, 1.8, 7.5, 0, 1, 60, 5, 0.2, 7],
  ['kiwi', 'Kiwi', '1 unidad (75 g)', 75, 45, 0.8, 11, 0.4, 2.3, 6.7, 0, 2, 230, 26, 0.2, 70],
  ['uva', 'Uvas', '1 taza (150 g)', 150, 105, 1, 27, 0.2, 1.4, 23, 0.1, 3, 290, 15, 0.5, 5],
  ['palta', 'Palta', '1/2 unidad (70 g)', 70, 115, 1.4, 6, 10.5, 4.7, 0.5, 1.5, 5, 340, 9, 0.4, 6],
  // Verduras
  ['ensalada-verde', 'Ensalada verde (lechuga, tomate, pepino)', '1 plato (150 g)', 150, 30, 1.5, 6, 0.3, 2, 3, 0, 15, 330, 30, 0.6, 15],
  ['tomate', 'Tomate', '1 mediano (120 g)', 120, 22, 1, 4.7, 0.2, 1.5, 3.2, 0, 6, 290, 12, 0.3, 17],
  ['brocoli', 'Brócoli cocido', '1 taza (150 g)', 150, 50, 3.5, 10, 0.5, 5, 2, 0.1, 60, 440, 60, 1, 100],
  ['zanahoria', 'Zanahoria', '1 mediana (80 g)', 80, 33, 0.7, 7.7, 0.2, 2.2, 3.8, 0, 55, 255, 26, 0.2, 5],
  ['zapallo-italiano', 'Zapallo italiano', '1 taza (180 g)', 180, 30, 2.2, 5.5, 0.6, 1.8, 3, 0.1, 15, 470, 30, 0.6, 30],
  // Grasas, frutos secos y otros
  ['aceite-oliva', 'Aceite de oliva', '1 cucharada (13 ml)', 13, 117, 0, 0, 13, 0, 0, 1.8, 0, 0, 0, 0.1, 0],
  ['mantequilla', 'Mantequilla', '1 cucharadita (5 g)', 5, 36, 0, 0, 4, 0, 0, 2.5, 30, 1, 1, 0, 0],
  ['mantequilla-mani', 'Mantequilla de maní', '1 cucharada (16 g)', 16, 95, 3.5, 3.5, 8, 1, 1.5, 1.6, 70, 100, 7, 0.3, 0],
  ['almendras', 'Almendras', '1 puñado (30 g)', 30, 175, 6.3, 6.5, 15, 3.6, 1.3, 1.1, 0, 210, 80, 1.1, 0],
  ['nueces', 'Nueces', '1 puñado (30 g)', 30, 195, 4.5, 4, 19.5, 2, 0.8, 1.8, 1, 130, 30, 0.9, 0],
  ['mani', 'Maní tostado', '1 puñado (30 g)', 30, 175, 7.5, 5, 15, 2.4, 1.3, 2, 120, 200, 15, 0.7, 0],
  ['mermelada', 'Mermelada', '1 cucharada (20 g)', 20, 50, 0, 13, 0, 0.2, 10, 0, 6, 15, 4, 0.1, 2],
  ['manjar', 'Manjar', '1 cucharada (20 g)', 20, 65, 1.4, 11, 1.6, 0, 10, 1, 25, 70, 50, 0, 0],
  ['azucar', 'Azúcar', '1 cucharadita (5 g)', 5, 20, 0, 5, 0, 0, 5, 0, 0, 0, 0, 0, 0],
  ['chocolate', 'Chocolate de leche', '1/4 barra (25 g)', 25, 135, 2, 15, 7.5, 0.8, 13, 4.6, 20, 95, 50, 0.6, 0],
  // Platos típicos
  ['empanada-pino', 'Empanada de pino al horno', '1 unidad (250 g)', 250, 600, 22, 60, 30, 3, 4, 12, 900, 450, 50, 4, 2],
  ['completo', 'Completo italiano', '1 unidad (250 g)', 250, 550, 15, 45, 34, 5, 5, 8, 1200, 600, 60, 3, 10],
  ['cazuela-vacuno', 'Cazuela de vacuno', '1 plato (450 g)', 450, 400, 30, 35, 15, 5, 5, 5, 900, 1100, 60, 4, 20],
  ['pastel-choclo', 'Pastel de choclo', '1 porción (350 g)', 350, 560, 28, 55, 25, 5, 12, 9, 800, 700, 80, 3.5, 8],
  ['charquican', 'Charquicán', '1 plato (350 g)', 350, 380, 22, 40, 14, 6, 6, 5, 700, 1100, 60, 3.5, 25],
  ['porotos-granados', 'Porotos granados', '1 plato (350 g)', 350, 360, 16, 58, 7, 12, 6, 1.5, 600, 1000, 90, 4, 15],
  ['sopaipilla', 'Sopaipilla', '1 unidad (50 g)', 50, 175, 2.8, 20, 9.5, 1, 1, 2, 200, 90, 10, 0.8, 2],
  ['pizza', 'Pizza', '1 trozo (110 g)', 110, 290, 12, 33, 12, 2, 3.6, 5, 640, 190, 190, 2.5, 1],
  ['sushi', 'Sushi (roll)', '10 piezas (250 g)', 250, 450, 15, 70, 12, 3, 10, 3, 1100, 300, 40, 1.5, 3],
  // Bebidas
  ['bebida', 'Bebida azucarada', '1 lata (350 ml)', 350, 145, 0, 37, 0, 0, 37, 0, 30, 5, 5, 0, 0],
  ['bebida-zero', 'Bebida zero', '1 lata (350 ml)', 350, 1, 0, 0, 0, 0, 0, 0, 40, 10, 5, 0, 0],
  ['jugo-naranja', 'Jugo de naranja', '1 vaso (200 ml)', 200, 90, 1.4, 21, 0.4, 0.4, 17, 0, 2, 400, 22, 0.4, 100],
  ['cerveza', 'Cerveza', '1 lata (350 ml)', 350, 150, 1.6, 13, 0, 0, 0, 0, 14, 95, 14, 0.1, 0],
  ['vino', 'Vino tinto', '1 copa (150 ml)', 150, 125, 0.1, 4, 0, 0, 0.9, 0, 6, 190, 12, 0.7, 0],
  ['cafe-leche', 'Café con leche', '1 taza (250 ml)', 250, 80, 5, 8, 3, 0, 8, 1.9, 60, 350, 150, 0.1, 0],
];

export const foods: Food[] = rows.map(([id, name, portion, grams, kcal, protein, carbs, fat, fiber, sugar, satFat, sodium, potassium, calcium, iron, vitC]) => ({
  id, name, portion, grams, kcal, protein, carbs, fat,
  micros: { fiber, sugar, satFat, sodium, potassium, calcium, iron, vitC },
}));

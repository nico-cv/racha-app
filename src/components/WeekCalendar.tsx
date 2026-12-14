import { ComponentRef, useEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { brand, fonts, useTheme } from '../theme';

// Calendario de la semana (lunes a domingo). Las opciones de la paleta y lo ya puesto se arrastran a un día.
// También funciona sin arrastrar: toca una opción y luego el "+" del día.

export const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const short = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

// status: hecho u omitido esta semana. readonly: no se arrastra ni se quita. locked: ya hecho, solo se mueve dentro del mismo día.
export type CalItem = { id: string; day: number | null; block?: number; label: string; kind: 'session' | 'cardio'; sub?: string; minutes?: number; order?: number; status?: 'done' | 'skipped'; readonly?: boolean; locked?: boolean };
export type PaletteOption = { key: string; label: string; kind: 'session' | 'cardio' };
type Rect = { x: number; y: number; w: number; h: number };
type Cell = { day: number; block: number };
type Drag = { label: string; kind: 'session' | 'cardio'; x: number; y: number; over: Cell | null };

export const MAX_SESSIONS_PER_DAY = 2;
// Cada día se divide en tres bloques de unas 4 a 6 horas.
export const blockNames = ['Mañana', 'Tarde', 'Noche'];
const blockIcons = ['sunrise', 'sun', 'moon'] as const;
const blockHours = ['6–12 h', '12–18 h', '18–23 h'];

// Altura proporcional a la duración: 60 minutos = alto de un entrenamiento.
const SESSION_H = 44;
const cardioHeight = (min = 30, compact = true) => Math.max(compact ? 16 : 22, Math.round((min / 60) * (compact ? SESSION_H : 40)));

// Bloque donde se dibuja cada cosa. Lo antiguo sin bloque: entrenamiento a la tarde
// (o mañana y noche si hay dos ese día) y cardio a la mañana.
export function withBlocks(items: CalItem[]): (CalItem & { block: number })[] {
  const used = new Map<string, boolean>();
  const out = items.map((i) => (i.block !== undefined ? { ...i, block: i.block } : null));
  items.forEach((i) => {
    if (i.block !== undefined && i.kind === 'session' && i.day !== null) used.set(`${i.day}-${i.block}`, true);
  });
  items.forEach((i, k) => {
    if (out[k]) return;
    if (i.kind === 'cardio' || i.day === null) return void (out[k] = { ...i, block: 0 });
    const many = items.filter((x) => x.kind === 'session' && x.day === i.day).length > 1;
    const order = many ? [0, 2, 1] : [1, 2, 0];
    const b = order.find((x) => !used.get(`${i.day}-${x}`)) ?? 1;
    used.set(`${i.day}-${b}`, true);
    out[k] = { ...i, block: b };
  });
  return out as (CalItem & { block: number })[];
}

export function WeekCalendar({
  items: rawItems,
  palette,
  onDropOption,
  onMoveItem,
  onReorder,
  onPressItem,
  onRemoveItem,
  onDragging,
  today,
  layout = 'columns',
  paletteBelow,
  weekStart,
}: {
  items: CalItem[];
  palette?: PaletteOption[];
  onDropOption?: (day: number, option: PaletteOption, block: number) => void;
  onMoveItem?: (item: CalItem, day: number, block: number) => void;
  onReorder?: (ids: string[]) => void; // orden de arriba a abajo dentro de un bloque
  onPressItem?: (item: CalItem) => void;
  onRemoveItem?: (item: CalItem) => void;
  onDragging?: (on: boolean) => void;
  today?: number;
  layout?: 'columns' | 'rows';
  paletteBelow?: boolean;
  weekStart?: number; // con fecha: muestra el día del mes de la semana actual
}) {
  const t = useTheme();
  const items = withBlocks(rawItems);
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const cellRefs = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const rects = useRef<(Rect | null)[]>([]);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const [picked, setPicked] = useState<PaletteOption | null>(null);
  const [note, setNote] = useState<{ text: string; warn: boolean } | null>(null);

  const sessionsOn = (d: number, except?: string) => items.filter((i) => i.day === d && i.kind === 'session' && !i.readonly && !i.locked && i.id !== except);

  const cellItems = (d: number, b: number) =>
    items
      .filter((i) => i.day === d && i.block === b)
      .map((i, k) => ({ i, k }))
      .sort((x, y) => (x.i.order ?? (x.i.kind === 'cardio' ? 100 : 0) + x.k) - (y.i.order ?? (y.i.kind === 'cardio' ? 100 : 0) + y.k))
      .map((x) => x.i);
  const itemH = (i: CalItem) => (i.kind === 'cardio' ? cardioHeight(i.minutes, true) : SESSION_H);
  // Posición donde cae lo arrastrado dentro del bloque, según la altura de lo que ya hay.
  const indexAt = (c: Cell, py: number, except?: string) => {
    const r = rects.current[c.day * 3 + c.block];
    const list = cellItems(c.day, c.block).filter((i) => i.id !== except);
    if (!r) return list.length;
    let acc = r.y + 3;
    for (let k = 0; k < list.length; k++) {
      const h = itemH(list[k]);
      if (py < acc + h / 2) return k;
      acc += h + 3;
    }
    return list.length;
  };

  const problem = (c: Cell, kind: 'session' | 'cardio', except?: string): string | null => {
    if (kind === 'cardio') return null;
    const same = sessionsOn(c.day, except);
    if (same.some((i) => i.block === c.block)) return `Ya hay un entrenamiento el ${dayNames[c.day].toLowerCase()} en la ${blockNames[c.block].toLowerCase()}. Elige otro bloque.`;
    if (same.length >= MAX_SESSIONS_PER_DAY) return `El ${dayNames[c.day].toLowerCase()} ya tiene ${MAX_SESSIONS_PER_DAY} entrenamientos. El cardio sí se puede sumar.`;
    return null;
  };

  const measure = () => {
    rootRef.current?.measureInWindow((x, y) => setOrigin({ x, y }));
    cellRefs.current.forEach((r, i) => r?.measureInWindow((x, y, w, h) => (rects.current[i] = { x, y, w, h })));
  };

  const cellAt = (px: number, py: number): Cell | null => {
    const i = rects.current.findIndex((r) => r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
    return i >= 0 && i < 21 ? { day: Math.floor(i / 3), block: i % 3 } : null;
  };

  const place = (c: Cell, what: { option?: PaletteOption; item?: CalItem }, at?: number) => {
    const kind = what.option?.kind ?? what.item!.kind;
    if (what.item?.locked && what.item.day !== c.day) return setNote({ text: 'Lo que ya hiciste no se cambia de día. Puedes moverlo dentro del mismo día o borrarlo.', warn: true });
    const err = what.item?.locked ? null : problem(c, kind, what.item?.id);
    if (err) return setNote({ text: err, warn: true });
    const other = kind === 'session' ? sessionsOn(c.day, what.item?.id)[0] : undefined;
    setNote(other && Math.abs(other.block - c.block) === 1 ? { text: 'Consejo: en doble sesión conviene mañana y noche, así recuperas entre ambas.', warn: false } : null);
    if (what.option) onDropOption?.(c.day, what.option, c.block);
    else if (what.item) {
      const moved = what.item;
      if (moved.day !== c.day || moved.block !== c.block) onMoveItem?.(moved, c.day, c.block);
      if (onReorder && at !== undefined && layout === 'columns') {
        const ids = cellItems(c.day, c.block).filter((i) => i.id !== moved.id).map((i) => i.id);
        ids.splice(at, 0, moved.id);
        onReorder(ids);
      }
    }
  };

  const dragHandlers = {
    start: (label: string, kind: 'session' | 'cardio', px: number, py: number) => {
      measure();
      onDragging?.(true);
      setDrag({ label, kind, x: px, y: py, over: null });
    },
    move: (px: number, py: number) => setDrag((d) => (d ? { ...d, x: px, y: py, over: cellAt(px, py) } : d)),
    end: (px: number, py: number, what: { option?: PaletteOption; item?: CalItem }) => {
      onDragging?.(false);
      setDrag(null);
      const c = cellAt(px, py);
      if (c) place(c, what, what.item ? indexAt(c, py, what.item.id) : undefined);
    },
    cancel: () => {
      onDragging?.(false);
      setDrag(null);
    },
  };

  const paletteBlock = palette?.length ? (
        <View style={{ gap: 8 }}>
          {(['session', 'cardio'] as const).map((kind) => (
            <View key={kind} style={{ gap: 6 }}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>
                {kind === 'session' ? 'Entrenamientos · uno por bloque, máx. 2 por día' : 'Cardio y deportes · no cuentan como día de rutina'}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {palette.filter((o) => o.kind === kind).map((o) => (
                  <Draggable
                    key={o.key}
                    label={o.label}
                    kind={o.kind}
                    selected={picked?.key === o.key}
                    handlers={dragHandlers}
                    payload={{ option: o }}
                    onTap={() => setPicked(picked?.key === o.key ? null : o)}
                  />
                ))}
              </View>
            </View>
          ))}
          {picked ? (
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.text }}>Ahora toca el + del día y bloque donde va {picked.label}.</Text>
          ) : null}
        </View>
      ) : null;

  const cellBg = (c: Cell) => {
    const over = drag?.over?.day === c.day && drag.over.block === c.block;
    if (over) return problem(c, drag!.kind) ? 'rgba(255,74,28,0.18)' : t.current;
    return today === c.day ? t.surface : 'transparent';
  };

  const plus = (c: Cell, round?: boolean) =>
    picked && !problem(c, picked.kind) ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Poner ${picked.label} el ${dayNames[c.day]} en la ${blockNames[c.block].toLowerCase()}`}
        onPress={() => {
          place(c, { option: picked });
          setPicked(null);
        }}
        style={round
          ? { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: t.currentBorder, alignItems: 'center', justifyContent: 'center' }
          : { height: 24, borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: t.currentBorder, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: t.text }}>+</Text>
      </Pressable>
    ) : null;

  const placed = (i: CalItem & { block: number }, compact: boolean) => (
    <Placed key={i.id} item={i} compact={compact} handlers={onMoveItem && !i.readonly ? dragHandlers : undefined} onPress={onPressItem ? () => onPressItem(i) : undefined} onRemove={onRemoveItem && !i.readonly ? () => onRemoveItem(i) : undefined} />
  );
  const setRef = (c: Cell) => (r: ComponentRef<typeof View> | null) => {
    cellRefs.current[c.day * 3 + c.block] = r;
  };
  const unplaced = items.filter((i) => i.day === null);
  const dateOf = (d: number) => (weekStart !== undefined ? new Date(weekStart + d * 86_400_000 + 3_600_000 * 12).getDate() : null);
  const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const weekTitle = (() => {
    if (weekStart === undefined) return null;
    const a = new Date(weekStart + 3_600_000 * 12);
    const b = new Date(weekStart + 6 * 86_400_000 + 3_600_000 * 12);
    return a.getMonth() === b.getMonth()
      ? `Semana del ${a.getDate()} al ${b.getDate()} de ${months[b.getMonth()]}`
      : `Semana del ${a.getDate()} de ${months[a.getMonth()]} al ${b.getDate()} de ${months[b.getMonth()]}`;
  })();

  return (
    <View ref={rootRef} style={{ gap: 10 }}>
      {!paletteBelow ? paletteBlock : null}
      {weekTitle ? <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>{weekTitle}</Text> : null}
      {layout === 'columns' ? (
        <View style={{ borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', height: weekStart !== undefined ? 42 : 30, borderBottomWidth: 1, borderBottomColor: t.line }}>
            <View style={{ width: 20 }} />
            {short.map((name, d) => (
              <View key={d} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1, borderLeftColor: t.line, backgroundColor: today === d ? t.surface : 'transparent' }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 11, letterSpacing: 0.5, color: today === d ? brand.orange : t.muted }}>{name}</Text>
                {dateOf(d) !== null ? <Text style={{ fontFamily: fonts.displayBold, fontSize: 13, color: today === d ? brand.orange : t.text }}>{dateOf(d)}</Text> : null}
              </View>
            ))}
          </View>
          {blockNames.map((bn, b) => (
            <View key={bn} style={{ flexDirection: 'row', borderTopWidth: b ? 1 : 0, borderTopColor: t.line, borderStyle: 'dashed' }}>
              <View accessibilityLabel={`${bn}, ${blockHours[b]}`} style={{ width: 20, alignItems: 'center', paddingTop: 8 }}>
                <Feather name={blockIcons[b]} size={11} color={t.pending} />
              </View>
              {short.map((_, d) => {
                const c = { day: d, block: b };
                return (
                  <View key={d} ref={setRef(c)} style={{ flex: 1, minHeight: 76, padding: 3, gap: 3, borderLeftWidth: 1, borderLeftColor: t.line, backgroundColor: cellBg(c) }}>
                    {cellItems(d, b).map((i) => placed(i, true))}
                    {plus(c)}
                  </View>
                );
              })}
            </View>
          ))}
          {unplaced.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', padding: 8, gap: 6, flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: t.line }}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>Sin día</Text>
              {unplaced.map((i) => placed(i, false))}
            </View>
          ) : null}
        </View>
      ) : (
        <View style={{ borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', height: 28, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: t.line }}>
            <View style={{ width: 44 }} />
            {blockNames.map((bn, b) => (
              <View key={bn} style={{ flex: 1, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center' }}>
                <Feather name={blockIcons[b]} size={11} color={t.muted} />
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: t.muted }}>{bn}</Text>
              </View>
            ))}
          </View>
          {short.map((name, d) => (
            <View key={d} style={{ flexDirection: 'row', minHeight: 58, borderTopWidth: d ? 1 : 0, borderTopColor: t.line, backgroundColor: today === d ? t.surface : 'transparent' }}>
              <View style={{ width: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 11, letterSpacing: 0.5, color: today === d ? brand.orange : t.muted }}>{name}</Text>
                {dateOf(d) !== null ? <Text style={{ fontFamily: fonts.displayBold, fontSize: 13, color: today === d ? brand.orange : t.text }}>{dateOf(d)}</Text> : null}
              </View>
              {blockNames.map((bn, b) => {
                const c = { day: d, block: b };
                return (
                  <View key={bn} ref={setRef(c)} style={{ flex: 1, padding: 4, gap: 4, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', borderLeftWidth: 1, borderLeftColor: t.line, backgroundColor: cellBg(c) }}>
                    {cellItems(d, b).map((i) => placed(i, false))}
                    {plus(c, true)}
                  </View>
                );
              })}
            </View>
          ))}
          {unplaced.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', padding: 8, gap: 6, flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: t.line }}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>Sin día</Text>
              {unplaced.map((i) => placed(i, false))}
            </View>
          ) : null}
        </View>
      )}
      {layout === 'columns' ? (
        <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>
          Cada día tiene mañana, tarde y noche. El alto del cardio va según sus minutos. En doble sesión se recomienda mañana y noche.
        </Text>
      ) : null}
      {paletteBelow ? paletteBlock : null}
      {note ? <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: note.warn ? brand.orange : t.text }}>{note.text}</Text> : null}

      {drag ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: drag.x - origin.x - 50, top: drag.y - origin.y - 22, zIndex: 10, elevation: 10 }}
        >
          <Tag label={drag.label} kind={drag.kind} lifted />
        </View>
      ) : null}
    </View>
  );
}

type Handlers = {
  start: (label: string, kind: 'session' | 'cardio', px: number, py: number) => void;
  move: (px: number, py: number) => void;
  end: (px: number, py: number, what: { option?: PaletteOption; item?: CalItem }) => void;
  cancel: () => void;
};

// Responde a arrastre (mueve más de 6 px) o a toque.
function useDrag(label: string, kind: 'session' | 'cardio', payload: { option?: PaletteOption; item?: CalItem }, handlers: Handlers | undefined, onTap?: () => void) {
  const latest = useRef({ label, kind, payload, handlers, onTap });
  useEffect(() => {
    latest.current = { label, kind, payload, handlers, onTap };
  });
  const dragging = useRef(false);
  // Los manejadores del gesto leen refs solo cuando ocurre el gesto, no al dibujar.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Si el toque empezó en algo arrastrable, la pantalla no se lo quita para hacer scroll.
      onStartShouldSetPanResponderCapture: () => !!latest.current.handlers,
      onPanResponderTerminationRequest: () => !latest.current.handlers,
      onPanResponderGrant: () => {
        dragging.current = false;
      },
      onPanResponderMove: (_, g) => {
        const l = latest.current;
        if (!l.handlers) return;
        if (!dragging.current && Math.abs(g.dx) + Math.abs(g.dy) > 6) {
          dragging.current = true;
          l.handlers.start(l.label, l.kind, g.moveX, g.moveY);
        }
        if (dragging.current) l.handlers.move(g.moveX, g.moveY);
      },
      onPanResponderRelease: (_, g) => {
        const l = latest.current;
        if (dragging.current) l.handlers?.end(g.moveX, g.moveY, l.payload);
        else l.onTap?.();
        dragging.current = false;
      },
      onPanResponderTerminate: () => {
        if (dragging.current) latest.current.handlers?.cancel();
        dragging.current = false;
      },
    }),
  );
  return responder.panHandlers;
}

function Draggable({ label, kind, selected, handlers, payload, onTap }: { label: string; kind: 'session' | 'cardio'; selected?: boolean; handlers: Handlers; payload: { option?: PaletteOption }; onTap: () => void }) {
  const pan = useDrag(label, kind, payload, handlers, onTap);
  return (
    <View {...pan} accessibilityRole="button" accessibilityLabel={`${label}: arrastra a un día o toca para elegir`} style={{ cursor: 'grab', touchAction: 'none' } as object}>
      <Tag label={label} kind={kind} selected={selected} />
    </View>
  );
}

function Placed({ item, handlers, onPress, onRemove, compact }: { item: CalItem; handlers?: Handlers; onPress?: () => void; onRemove?: () => void; compact?: boolean }) {
  const t = useTheme();
  const pan = useDrag(item.label, item.kind, { item }, handlers, onPress);
  if (compact) {
    return (
      <View>
        <View {...pan} accessibilityRole="button" accessibilityLabel={onPress ? `Abrir ${item.label}` : item.label} style={handlers ? ({ touchAction: 'none', cursor: 'grab' } as object) : undefined}>
          <Tag label={item.label} sub={item.sub} kind={item.kind} minutes={item.minutes} status={item.status} compact />
        </View>
        {onRemove ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Quitar ${item.label}`} onPress={onRemove} hitSlop={8} style={{ position: 'absolute', top: -5, right: -4, width: 18, height: 18, borderRadius: 9, backgroundColor: t.line, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: t.text }}>×</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View {...pan} accessibilityRole="button" accessibilityLabel={onPress ? `Abrir ${item.label}` : item.label} style={handlers ? ({ touchAction: 'none', cursor: 'grab' } as object) : undefined}>
        <Tag label={item.label} sub={item.sub} kind={item.kind} minutes={item.minutes} status={item.status} />
      </View>
      {onRemove ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Quitar ${item.label}`} onPress={onRemove} hitSlop={8} style={{ marginLeft: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: t.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: t.text }}>×</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Tag({ label, sub, kind, selected, lifted, compact, minutes, status }: { label: string; sub?: string; kind: 'session' | 'cardio'; selected?: boolean; lifted?: boolean; compact?: boolean; minutes?: number; order?: number; status?: 'done' | 'skipped' }) {
  const t = useTheme();
  const session = kind === 'session';
  // El cardio ya puesto en el calendario mide según sus minutos.
  const h = !session && minutes ? cardioHeight(minutes, !!compact) : undefined;
  const tiny = h !== undefined && h < 30;
  return (
    <View
      style={{
        paddingHorizontal: compact ? 2 : 12,
        paddingVertical: h !== undefined ? 0 : compact ? 6 : 0,
        minHeight: h !== undefined ? undefined : compact ? SESSION_H : 38,
        height: h,
        overflow: 'hidden',
        justifyContent: 'center',
        borderRadius: 12,
        backgroundColor: session ? brand.aqua : 'transparent',
        borderWidth: session ? 0 : 1.5,
        borderColor: brand.orange,
        borderStyle: session ? 'solid' : 'dashed',
        opacity: selected || status === 'skipped' ? 0.45 : 1,
        transform: lifted ? [{ scale: 1.06 }] : undefined,
        shadowColor: '#000',
        shadowOpacity: lifted ? 0.35 : 0,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 6 },
      }}
    >
      {status === 'done' ? (
        <View accessibilityLabel="Hecho" style={{ position: 'absolute', bottom: 2, right: 2, width: 13, height: 13, borderRadius: 7, backgroundColor: session ? brand.ink : brand.orange, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 8, fontFamily: fonts.bodyBold, color: session ? brand.aqua : brand.ink }}>✓</Text>
        </View>
      ) : null}
      <Text numberOfLines={compact && !tiny ? 2 : 1} style={{ textDecorationLine: status === 'skipped' ? 'line-through' : 'none', fontFamily: fonts.bodyBold, fontSize: compact ? (tiny && label.length > 6 ? 7 : label.length > 6 || tiny ? 8 : 10) : tiny ? 11 : 13, textAlign: compact ? 'center' : 'left', color: session ? brand.ink : t.text }}>{label}</Text>
      {sub && !tiny && !(compact && kind === 'session') ? <Text numberOfLines={1} style={{ fontFamily: fonts.body, fontSize: compact ? 8.5 : 11, textAlign: compact ? 'center' : 'left', color: session ? brand.ink : t.muted }}>{sub}</Text> : null}
    </View>
  );
}

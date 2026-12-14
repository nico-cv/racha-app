import { ComponentRef, useEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { brand, fonts, useTheme } from '../theme';

// Calendario de la semana (lunes a domingo). Las opciones de la paleta y lo ya puesto se arrastran a un día.
// También funciona sin arrastrar: toca una opción y luego el "+" del día.

export const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const short = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];

export type CalItem = { id: string; day: number | null; label: string; kind: 'session' | 'cardio'; sub?: string };
export type PaletteOption = { key: string; label: string; kind: 'session' | 'cardio' };
type Rect = { x: number; y: number; w: number; h: number };
type Drag = { label: string; kind: 'session' | 'cardio'; x: number; y: number; over: number | null };

export const MAX_SESSIONS_PER_DAY = 2;

export function WeekCalendar({
  items,
  palette,
  onDropOption,
  onMoveItem,
  onPressItem,
  onRemoveItem,
  onDragging,
  today,
  layout = 'columns',
  paletteBelow,
}: {
  items: CalItem[];
  palette?: PaletteOption[];
  onDropOption?: (day: number, option: PaletteOption) => void;
  onMoveItem?: (item: CalItem, day: number) => void;
  onPressItem?: (item: CalItem) => void;
  onRemoveItem?: (item: CalItem) => void;
  onDragging?: (on: boolean) => void;
  today?: number;
  layout?: 'columns' | 'rows';
  paletteBelow?: boolean;
}) {
  const t = useTheme();
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const rowRefs = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const rects = useRef<(Rect | null)[]>([]);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState<Drag | null>(null);
  const [picked, setPicked] = useState<PaletteOption | null>(null);
  const [note, setNote] = useState('');

  const sessionsOn = (d: number, except?: string) => items.filter((i) => i.day === d && i.kind === 'session' && i.id !== except).length;

  const canPlace = (d: number, kind: 'session' | 'cardio', except?: string) => kind === 'cardio' || sessionsOn(d, except) < MAX_SESSIONS_PER_DAY;

  const measure = () => {
    rootRef.current?.measureInWindow((x, y) => setOrigin({ x, y }));
    rowRefs.current.forEach((r, i) => r?.measureInWindow((x, y, w, h) => (rects.current[i] = { x, y, w, h })));
  };

  const dayAt = (px: number, py: number) => {
    const i = rects.current.findIndex((r) => r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
    return i >= 0 && i < 7 ? i : null;
  };

  const place = (d: number, what: { option?: PaletteOption; item?: CalItem }) => {
    const kind = what.option?.kind ?? what.item!.kind;
    if (!canPlace(d, kind, what.item?.id)) {
      setNote(`El ${dayNames[d].toLowerCase()} ya tiene ${MAX_SESSIONS_PER_DAY} sesiones. El cardio sí se puede sumar.`);
      return;
    }
    setNote('');
    if (what.option) onDropOption?.(d, what.option);
    else if (what.item) onMoveItem?.(what.item, d);
  };

  const dragHandlers = {
    start: (label: string, kind: 'session' | 'cardio', px: number, py: number) => {
      measure();
      onDragging?.(true);
      setDrag({ label, kind, x: px, y: py, over: null });
    },
    move: (px: number, py: number) => setDrag((d) => (d ? { ...d, x: px, y: py, over: dayAt(px, py) } : d)),
    end: (px: number, py: number, what: { option?: PaletteOption; item?: CalItem }) => {
      onDragging?.(false);
      setDrag(null);
      const d = dayAt(px, py);
      if (d !== null) place(d, what);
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
                {kind === 'session' ? 'Entrenamientos · arrastra a un día (máx. 2 por día)' : 'Cardio y deportes · no cuentan como día de rutina'}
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
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.text }}>Ahora toca el + del día donde va {picked.label}.</Text>
          ) : null}
        </View>
      ) : null;

  return (
    <View ref={rootRef} style={{ gap: 10 }}>
      {!paletteBelow ? paletteBlock : null}
      {layout === 'columns' ? (
        <View style={{ borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row' }}>
            {short.map((name, d) => {
              const here = items.filter((i) => i.day === d);
              const over = drag?.over === d;
              const blocked = over && !canPlace(d, drag!.kind);
              const rest = !here.some((i) => i.kind === 'session');
              return (
                <View
                  key={d}
                  ref={(r) => {
                    rowRefs.current[d] = r;
                  }}
                  style={{
                    flex: 1,
                    minHeight: 150,
                    borderLeftWidth: d ? 1 : 0,
                    borderLeftColor: t.line,
                    backgroundColor: over ? (blocked ? 'rgba(255,74,28,0.18)' : t.current) : today === d ? t.surface : 'transparent',
                    paddingBottom: 6,
                  }}
                >
                  <View style={{ height: 30, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: t.line }}>
                    <Text style={{ fontFamily: fonts.display, fontSize: 11, letterSpacing: 0.5, color: today === d ? brand.orange : t.muted }}>{name}</Text>
                  </View>
                  <View style={{ padding: 3, gap: 4 }}>
                    {here.map((i) => (
                      <Placed key={i.id} item={i} compact handlers={onMoveItem ? dragHandlers : undefined} onPress={onPressItem ? () => onPressItem(i) : undefined} onRemove={onRemoveItem ? () => onRemoveItem(i) : undefined} />
                    ))}
                    {rest ? (
                      <View accessibilityLabel="Descanso" style={{ alignItems: 'center', marginTop: 6 }}>
                        <Feather name="moon" size={13} color={t.pending} />
                      </View>
                    ) : null}
                    {picked ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Poner ${picked.label} el ${dayNames[d]}`}
                        onPress={() => {
                          place(d, { option: picked });
                          setPicked(null);
                        }}
                        style={{ height: 32, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: t.currentBorder, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: t.text }}>+</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
          {items.some((i) => i.day === null) ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', padding: 8, gap: 6, flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: t.line }}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>Sin día</Text>
              {items.filter((i) => i.day === null).map((i) => (
                <Placed key={i.id} item={i} handlers={onMoveItem ? dragHandlers : undefined} onPress={onPressItem ? () => onPressItem(i) : undefined} onRemove={onRemoveItem ? () => onRemoveItem(i) : undefined} />
              ))}
            </View>
          ) : null}
        </View>
      ) : (
      <View style={{ borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
        {short.map((name, d) => {
          const here = items.filter((i) => i.day === d);
          const over = drag?.over === d;
          const blocked = over && !canPlace(d, drag!.kind);
          const rest = !here.some((i) => i.kind === 'session');
          return (
            <View
              key={d}
              ref={(r) => {
                rowRefs.current[d] = r;
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 56,
                paddingVertical: 6,
                paddingRight: 8,
                borderTopWidth: d ? 1 : 0,
                borderTopColor: t.line,
                backgroundColor: over ? (blocked ? 'rgba(255,74,28,0.18)' : t.current) : today === d ? t.surface : 'transparent',
              }}
            >
              <View style={{ width: 52, alignItems: 'center' }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 12, letterSpacing: 1, color: today === d ? brand.orange : t.muted }}>{name}</Text>
              </View>
              <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                {here.map((i) => (
                  <Placed key={i.id} item={i} handlers={onMoveItem ? dragHandlers : undefined} onPress={onPressItem ? () => onPressItem(i) : undefined} onRemove={onRemoveItem ? () => onRemoveItem(i) : undefined} />
                ))}
                {rest ? <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.pending }}>Descanso</Text> : null}
              </View>
              {picked ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Poner ${picked.label} el ${dayNames[d]}`}
                  onPress={() => {
                    place(d, { option: picked });
                    setPicked(null);
                  }}
                  style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: t.currentBorder, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: 18, color: t.text }}>+</Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
        {items.some((i) => i.day === null) ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 8, gap: 6, flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: t.line }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted, width: 44 }}>Sin día</Text>
            {items.filter((i) => i.day === null).map((i) => (
              <Placed key={i.id} item={i} handlers={onMoveItem ? dragHandlers : undefined} onPress={onPressItem ? () => onPressItem(i) : undefined} onRemove={onRemoveItem ? () => onRemoveItem(i) : undefined} />
            ))}
          </View>
        ) : null}
      </View>
      )}
      {paletteBelow ? paletteBlock : null}
      {note ? <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: brand.orange }}>{note}</Text> : null}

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
      onPanResponderTerminationRequest: () => !dragging.current,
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
    <View {...pan} accessibilityRole="button" accessibilityLabel={`${label}: arrastra a un día o toca para elegir`} style={{ cursor: 'grab' } as object}>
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
        <View {...pan} accessibilityRole="button" accessibilityLabel={onPress ? `Abrir ${item.label}` : item.label}>
          <Tag label={item.label} sub={item.sub} kind={item.kind} compact />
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
      <View {...pan} accessibilityRole="button" accessibilityLabel={onPress ? `Abrir ${item.label}` : item.label}>
        <Tag label={item.label} sub={item.sub} kind={item.kind} />
      </View>
      {onRemove ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Quitar ${item.label}`} onPress={onRemove} hitSlop={8} style={{ marginLeft: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: t.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: t.text }}>×</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Tag({ label, sub, kind, selected, lifted, compact }: { label: string; sub?: string; kind: 'session' | 'cardio'; selected?: boolean; lifted?: boolean; compact?: boolean }) {
  const t = useTheme();
  const session = kind === 'session';
  return (
    <View
      style={{
        paddingHorizontal: compact ? 2 : 12,
        paddingVertical: compact ? 6 : 0,
        minHeight: compact ? 44 : 38,
        justifyContent: 'center',
        borderRadius: 12,
        backgroundColor: session ? brand.aqua : 'transparent',
        borderWidth: session ? 0 : 1.5,
        borderColor: brand.orange,
        borderStyle: session ? 'solid' : 'dashed',
        opacity: selected ? 0.6 : 1,
        transform: lifted ? [{ scale: 1.06 }] : undefined,
        shadowColor: '#000',
        shadowOpacity: lifted ? 0.35 : 0,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 6 },
      }}
    >
      <Text numberOfLines={compact ? 2 : 1} style={{ fontFamily: fonts.bodyBold, fontSize: compact ? (label.length > 6 ? 8.5 : 10) : 13, textAlign: compact ? 'center' : 'left', color: session ? brand.ink : t.text }}>{label}</Text>
      {sub && !(compact && kind === 'session') ? <Text numberOfLines={1} style={{ fontFamily: fonts.body, fontSize: compact ? 8.5 : 11, textAlign: compact ? 'center' : 'left', color: session ? brand.ink : t.muted }}>{sub}</Text> : null}
    </View>
  );
}

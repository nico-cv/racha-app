import { ReactNode, useEffect, useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';

export type DragHandleProps = ReturnType<typeof PanResponder.create>['panHandlers'] & { style: object };

// Lista con filas de alto fijo que se reordenan arrastrando su asa (handle).
// Mientras se arrastra, las demás filas se corren para mostrar dónde quedará.
export function SortableList<T>({ items, keyOf, rowHeight, gap = 8, renderRow, onMove, onDragChange }: {
  items: T[];
  keyOf: (item: T, i: number) => string;
  rowHeight: number;
  gap?: number;
  renderRow: (item: T, i: number, handle: DragHandleProps, dragging: boolean) => ReactNode;
  onMove: (from: number, to: number) => void;
  onDragChange?: (dragging: boolean) => void;
}) {
  const [drag, setDrag] = useState<{ from: number; dy: number } | null>(null);
  const step = rowHeight + gap;
  const to = drag ? Math.max(0, Math.min(items.length - 1, drag.from + Math.round(drag.dy / step))) : -1;

  return (
    <View style={{ gap }}>
      {items.map((item, i) => {
        let shift = 0;
        if (drag && i !== drag.from) {
          if (drag.from < i && i <= to) shift = -step;
          else if (to <= i && i < drag.from) shift = step;
        }
        const dragging = drag?.from === i;
        return (
          <SortRow
            key={keyOf(item, i)}
            index={i}
            height={rowHeight}
            offset={dragging ? drag.dy : shift}
            lifted={dragging}
            onStart={() => {
              setDrag({ from: i, dy: 0 });
              onDragChange?.(true);
            }}
            onDrag={(dy) => setDrag((d) => (d ? { ...d, dy } : d))}
            onEnd={(dy) => {
              const target = Math.max(0, Math.min(items.length - 1, i + Math.round(dy / step)));
              setDrag(null);
              onDragChange?.(false);
              if (target !== i) onMove(i, target);
            }}
            render={(handle) => renderRow(item, i, handle, dragging)}
          />
        );
      })}
    </View>
  );
}

function SortRow({ index, height, offset, lifted, onStart, onDrag, onEnd, render }: {
  index: number;
  height: number;
  offset: number;
  lifted: boolean;
  onStart: () => void;
  onDrag: (dy: number) => void;
  onEnd: (dy: number) => void;
  render: (handle: DragHandleProps) => ReactNode;
}) {
  const latest = useRef({ onStart, onDrag, onEnd });
  useEffect(() => {
    latest.current = { onStart, onDrag, onEnd };
  });
  // Los manejadores del gesto leen refs solo cuando ocurre el gesto, no al dibujar.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      // El scroll de la pantalla no le quita el gesto al asa.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => latest.current.onStart(),
      onPanResponderMove: (_, g) => latest.current.onDrag(g.dy),
      onPanResponderRelease: (_, g) => latest.current.onEnd(g.dy),
      onPanResponderTerminate: (_, g) => latest.current.onEnd(g.dy),
    }),
  );
  const handle: DragHandleProps = { ...responder.panHandlers, style: { touchAction: 'none', cursor: 'grab' } };
  return (
    <View
      accessibilityLabel={`Posición ${index + 1}`}
      style={{ height, transform: [{ translateY: offset }], zIndex: lifted ? 10 : 0, elevation: lifted ? 8 : 0, opacity: lifted ? 0.95 : 1 }}
    >
      {render(handle)}
    </View>
  );
}

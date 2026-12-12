import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Polygon, Rect } from 'react-native-svg';
import type { MuscleGroup } from '../catalog/muscles';
import type { GroupVolume } from '../domain/training';
import { brand, fonts, useTheme } from '../theme';
import { fmtKg } from './ui';

// Mapa corporal 2D (frente y espalda) pintado según las series semanales de cada grupo.
type Shape =
  | { k: 'r'; x: number; y: number; w: number; h: number; rx?: number }
  | { k: 'e'; cx: number; cy: number; rx: number; ry: number }
  | { k: 'p'; points: string };

const r = (x: number, y: number, w: number, h: number, rx = 4): Shape => ({ k: 'r', x, y, w, h, rx });
const e = (cx: number, cy: number, rx: number, ry: number): Shape => ({ k: 'e', cx, cy, rx, ry });
const mirror = (s: Shape): Shape =>
  s.k === 'r' ? { ...s, x: 100 - s.x - s.w } : s.k === 'e' ? { ...s, cx: 100 - s.cx } : s;
const both = (s: Shape) => [s, mirror(s)];

const front: [MuscleGroup, Shape[]][] = [
  ['Cuello', [r(45, 24, 10, 7, 3)]],
  ['Trapecio', [r(37, 29, 26, 4, 2)]],
  ['Hombro lateral', both(e(24.5, 41, 3.5, 7))],
  ['Hombro anterior', both(e(31, 39, 5.5, 7))],
  ['Pecho', both(r(36.5, 35, 13, 15, 5))],
  ['Serrato', both(r(33, 52, 4.5, 12, 2))],
  ['Abdomen', [r(40, 52, 20, 32, 6)]],
  ['Bíceps', both(r(20, 49, 8, 20, 4))],
  ['Antebrazo', both(r(17.5, 72, 8, 24, 4))],
  ['Cuádriceps', both(r(35, 98, 10.5, 42, 5))],
  ['Aductores', both(r(45.5, 98, 4, 28, 2))],
  ['Tibial', both(r(37, 148, 5, 30, 2.5))],
  ['Pantorrilla', both(r(42.5, 150, 4.5, 24, 2.2))],
];

const back: [MuscleGroup, Shape[]][] = [
  ['Espalda alta', both(r(37.5, 38, 11, 16, 4))],
  ['Trapecio', [{ k: 'p', points: '50,24 65,33 50,56 35,33' }]],
  ['Hombro lateral', both(e(24.5, 41, 3.5, 7))],
  ['Hombro posterior', both(e(31, 39, 5.5, 7))],
  ['Dorsal', both(r(34, 55, 12, 22, 5))],
  ['Lumbar', [r(44, 70, 12, 16, 4)]],
  ['Tríceps', both(r(20, 49, 8, 20, 4))],
  ['Antebrazo', both(r(17.5, 72, 8, 24, 4))],
  ['Glúteo', both(r(37, 88, 12.5, 17, 7))],
  ['Isquios', both(r(36, 107, 12, 34, 6))],
  ['Pantorrilla', both(r(37, 148, 10, 27, 5))],
];

export function BodyMap({ volume }: { volume: GroupVolume[] }) {
  const t = useTheme();
  const [sel, setSel] = useState<MuscleGroup | null>(null);
  const byGroup = Object.fromEntries(volume.map((g) => [g.group, g])) as Record<MuscleGroup, GroupVolume>;

  const fill = (g: MuscleGroup) => {
    const v = byGroup[g];
    if (!v || v.total === 0) return { color: t.line, opacity: 1 };
    if (v.band.tone === 'danger') return { color: brand.orange, opacity: 1 };
    if (v.total < 4) return { color: brand.aqua, opacity: 0.35 };
    if (v.total < 8) return { color: brand.aqua, opacity: 0.6 };
    if (v.total < 16) return { color: brand.aqua, opacity: 1 };
    return { color: brand.aquaStrong, opacity: 1 };
  };

  const draw = (list: [MuscleGroup, Shape[]][]) => (
    <Svg width="100%" height="100%" viewBox="0 0 100 190">
      {/* silueta neutra */}
      <G fill={t.surface} stroke={t.line} strokeWidth={0.6}>
        <Circle cx={50} cy={13} r={10} />
        <Rect x={34} y={30} width={32} height={58} rx={10} />
        <Rect x={35} y={86} width={30} height={14} rx={6} />
        {both(r(17, 34, 12, 64, 6)).map((s, i) => s.k === 'r' && <Rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} />)}
        {both(r(35, 98, 14, 82, 6)).map((s, i) => s.k === 'r' && <Rect key={`l${i}`} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} />)}
      </G>
      {list.map(([g, shapes]) => {
        const f = fill(g);
        const stroke = sel === g ? t.text : 'none';
        return (
          <G key={g} fill={f.color} fillOpacity={f.opacity} stroke={stroke} strokeWidth={1} onPress={() => setSel(g)}>
            {shapes.map((s, i) =>
              s.k === 'r' ? (
                <Rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} />
              ) : s.k === 'e' ? (
                <Ellipse key={i} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} />
              ) : (
                <Polygon key={i} points={s.points} />
              ),
            )}
          </G>
        );
      })}
    </Svg>
  );

  const info = sel ? byGroup[sel] : null;
  const summary = volume.filter((g) => g.total > 0).map((g) => `${g.group} ${fmtKg(g.total)}`).join(', ');

  return (
    <View style={{ gap: 8 }} accessible accessibilityLabel={`Mapa corporal. ${summary || 'Sin series esta semana'}`}>
      <View style={{ flexDirection: 'row', gap: 12, height: 260 }}>
        {[
          { label: 'Frente', list: front },
          { label: 'Espalda', list: back },
        ].map((v) => (
          <View key={v.label} style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ flex: 1, width: '100%' }}>{draw(v.list)}</View>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>{v.label}</Text>
          </View>
        ))}
      </View>
      <Pressable onPress={() => setSel(null)} style={{ minHeight: 20 }}>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: t.text, textAlign: 'center' }}>
          {info ? `${info.group}: ${fmtKg(info.total)} series · ${info.band.label}` : 'Toca un músculo para ver sus series.'}
        </Text>
      </Pressable>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
        {[
          { c: t.line, o: 1, l: '0' },
          { c: brand.aqua, o: 0.35, l: '<4' },
          { c: brand.aqua, o: 0.6, l: '4–7' },
          { c: brand.aqua, o: 1, l: '8–15' },
          { c: brand.aquaStrong, o: 1, l: '16–30' },
          { c: brand.orange, o: 1, l: '>30' },
        ].map((x) => (
          <View key={x.l} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: x.c, opacity: x.o }} />
            <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>{x.l}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

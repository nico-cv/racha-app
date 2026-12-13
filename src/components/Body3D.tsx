import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, G, RadialGradient, Stop } from 'react-native-svg';
import type { MuscleGroup } from '../catalog/muscles';
import type { GroupVolume } from '../domain/training';
import { brand, fonts, useTheme } from '../theme';
import { fmtKg } from './ui';

// Cuerpo en 3D hecho con elipsoides: se gira arrastrando de lado a lado.
// Cada grupo muscular se pinta según sus series del microciclo.

type E = [number, number, number, number, number, number]; // cx, cy, cz, rx, ry, rz
const sym = (e: E): E[] => [e, [-e[0], e[1], e[2], e[3], e[4], e[5]]];

const body: E[] = [
  [0, 165, 0, 10, 12, 11],
  [0, 150, 0, 5, 6, 5],
  [0, 125, 0, 19, 18, 11],
  [0, 101, 0, 15, 15, 9.5],
  [0, 84, 0, 16, 9, 10],
  [0, 112, 0, 17, 10, 10],
  [0, 140, 0, 15, 6, 8],
  ...sym([20, 135, 0, 6.5, 6.5, 6.5]),
  ...sym([27, 110, 0.5, 4.6, 4.6, 4.6]),
  ...sym([9, 79, 0, 8.6, 8, 8.6]),
  ...sym([8.5, 43, 0, 5.8, 5.5, 5.8]),
  ...sym([25, 124, 0, 5.2, 14, 5.2]),
  ...sym([28, 96, 1, 4.3, 13, 4.3]),
  ...sym([29, 78, 2, 3.4, 5, 2.4]),
  ...sym([8.5, 62, 0, 7.8, 20, 8]),
  ...sym([8.5, 25, -1, 5, 18, 5.4]),
  ...sym([8.5, 3, 4, 4, 3, 8]),
];

const muscles: [MuscleGroup, E[]][] = [
  ['Pecho', sym([8, 130, 9.6, 8.2, 6.8, 3])],
  ['Hombro anterior', sym([21, 135, 4.2, 4.6, 5.2, 3.4])],
  ['Hombro lateral', sym([24.8, 134, 0, 3.4, 6.2, 4.6])],
  ['Hombro posterior', sym([21, 135, -4.2, 4.6, 5.2, 3.4])],
  ['Trapecio', sym([7, 144, -2.5, 7, 4.6, 4.2])],
  ['Espalda alta', sym([7.5, 128, -9.6, 7, 7.5, 3])],
  ['Dorsal', sym([12, 114, -7.6, 6, 11.5, 3.6])],
  ['Lumbar', sym([4, 100, -8.6, 3.8, 8, 2.6])],
  ['Bíceps', sym([25, 126, 3.8, 3.6, 9, 2.6])],
  ['Tríceps', sym([25, 126, -3.8, 3.9, 10, 2.7])],
  ['Antebrazo', sym([28, 98, 1.6, 3.7, 10, 3.4])],
  ['Abdomen', [[0, 104, 8.6, 7, 13, 2.6]]],
  ['Serrato', sym([15, 117, 6.4, 3, 6, 2.4])],
  ['Cuello', [[0, 151, 3.2, 3.6, 4, 2.4]]],
  ['Glúteo', sym([7, 84, -8.2, 7.6, 8, 3.6])],
  ['Cuádriceps', sym([9, 62, 6.2, 6.6, 16, 3.6])],
  ['Isquios', sym([9, 62, -6.2, 6.2, 16, 3.6])],
  ['Aductores', sym([3.8, 68, 2, 3, 11, 3])],
  ['Pantorrilla', sym([8.5, 30, -4.2, 4.3, 10, 3.3])],
  ['Tibial', sym([9.6, 26, 4.2, 2.4, 10, 2])],
];

type Tone = 'none' | 'low' | 'min' | 'ok' | 'high' | 'danger';
const toneOf = (v?: GroupVolume): Tone =>
  !v || v.total === 0 ? 'none' : v.band.tone === 'danger' ? 'danger' : v.total < 4 ? 'low' : v.total < 8 ? 'min' : v.total < 16 ? 'ok' : 'high';

export function Body3D({ volume, height = 360 }: { volume: GroupVolume[]; height?: number }) {
  const t = useTheme();
  const [angle, setAngle] = useState(0.35);
  const [sel, setSel] = useState<MuscleGroup | null>(null);
  const start = useRef(0);
  const angleRef = useRef(angle);
  useEffect(() => {
    angleRef.current = angle;
  }, [angle]);
  const byGroup = useMemo(() => Object.fromEntries(volume.map((g) => [g.group, g])) as Record<MuscleGroup, GroupVolume>, [volume]);

  // Los manejadores del gesto leen refs solo cuando ocurre el gesto, no al dibujar.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        start.current = angleRef.current;
      },
      onPanResponderMove: (_, g) => setAngle(start.current + g.dx / 70),
    }),
  );
  const pan = responder.panHandlers;

  const colors: Record<Tone, [string, string, number]> = {
    none: [t.mode === 'dark' ? '#6a6a70' : '#e9e9e4', t.mode === 'dark' ? '#38383c' : '#b4b4ad', 1],
    low: ['#c9eef0', brand.aqua, 0.55],
    min: ['#b5e6e8', brand.aqua, 0.8],
    ok: ['#d6f3f4', brand.aqua, 1],
    high: ['#9ad7da', brand.aquaStrong, 1],
    danger: ['#ffb39f', brand.orange, 1],
  };

  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const shapes = useMemo(() => {
    const out: { key: string; x: number; y: number; rx: number; ry: number; z: number; fill: string; op: number; group?: MuscleGroup }[] = [];
    const add = (e: E, key: string, fill: string, op: number, group?: MuscleGroup, bias = 0) => {
      const [x, y, z, rx, ry, rz] = e;
      const px = x * c + z * s;
      const pz = -x * s + z * c;
      out.push({ key, x: px, y: 182 - y, rx: Math.sqrt((rx * c) ** 2 + (rz * s) ** 2), ry, z: pz + bias, fill, op, group });
    };
    body.forEach((e, i) => add(e, `b${i}`, 'url(#g-skin)', 1));
    muscles.forEach(([g, list]) => {
      const tone = toneOf(byGroup[g]);
      list.forEach((e, i) => add(e, `${g}${i}`, `url(#g-${tone})`, colors[tone][2], g, 0.5));
    });
    return out.sort((a, b) => a.z - b.z);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c, s, byGroup, t.mode]);

  const info = sel ? byGroup[sel] : null;
  const deg = ((((angle * 180) / Math.PI) % 360) + 360) % 360;
  const view = deg < 45 || deg > 315 ? 'Frente' : deg < 135 ? 'Lado' : deg < 225 ? 'Espalda' : 'Lado';

  return (
    <View style={{ gap: 8 }}>
      <View {...pan} style={{ height, alignItems: 'center' }} accessible accessibilityLabel={`Cuerpo en 3D, vista ${view}. Arrastra de lado a lado para girarlo.`}>
        <Svg width="100%" height="100%" viewBox="-48 -4 96 190">
          <Defs>
            <RadialGradient id="g-skin" cx="38%" cy="32%" r="75%">
              <Stop offset="0" stopColor={t.mode === 'dark' ? '#5c5c62' : '#ffffff'} />
              <Stop offset="1" stopColor={t.mode === 'dark' ? '#2a2a2e' : '#cfcfc8'} />
            </RadialGradient>
            {(Object.keys(colors) as Tone[]).map((k) => (
              <RadialGradient key={k} id={`g-${k}`} cx="38%" cy="30%" r="80%">
                <Stop offset="0" stopColor={colors[k][0]} />
                <Stop offset="1" stopColor={colors[k][1]} />
              </RadialGradient>
            ))}
          </Defs>
          <Ellipse cx={0} cy={183} rx={22} ry={3} fill={t.mode === 'dark' ? '#000' : '#bdbdb6'} opacity={0.5} />
          <G>
            {shapes.map((p) => (
              <Ellipse
                key={p.key}
                cx={p.x}
                cy={p.y}
                rx={p.rx}
                ry={p.ry}
                fill={p.fill}
                fillOpacity={p.op}
                stroke={p.group && sel === p.group ? t.text : 'none'}
                strokeWidth={0.8}
                onPress={p.group ? () => setSel(p.group!) : undefined}
              />
            ))}
          </G>
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
        {[
          { l: 'Frente', a: 0.35 },
          { l: 'Lado', a: Math.PI / 2 },
          { l: 'Espalda', a: Math.PI - 0.35 },
        ].map((b) => (
          <Pressable key={b.l} accessibilityRole="button" onPress={() => setAngle(b.a)} style={{ paddingHorizontal: 14, height: 36, borderRadius: 18, borderWidth: 1, borderColor: view === b.l ? t.currentBorder : t.line, justifyContent: 'center' }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>{b.l}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: t.text, textAlign: 'center' }}>
        {info ? `${info.group}: ${fmtKg(info.total)} series · ${info.band.label}` : 'Arrastra para girar. Toca un músculo para ver sus series.'}
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
        {([
          ['none', '0'],
          ['low', '<4'],
          ['min', '4–7'],
          ['ok', '8–15'],
          ['high', '16–30'],
          ['danger', '>30'],
        ] as [Tone, string][]).map(([k, l]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors[k][1], opacity: colors[k][2] }} />
            <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>{l}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

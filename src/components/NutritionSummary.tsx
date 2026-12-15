import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { Macros } from '../data/types';
import type { Target } from '../domain/nutrition';
import { brand, fonts, useTheme } from '../theme';

// Anillo de calorías: aqua mientras vas bajo la meta, naranja si te pasas.
export function KcalRing({ eaten, target, size = 120 }: { eaten: number; target: number; size?: number }) {
  const t = useTheme();
  const stroke = size * 0.1;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? eaten / target : 0;
  const over = pct > 1.05;
  const left = Math.round(target - eaten);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={t.line} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={over ? brand.orange : brand.aqua}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * Math.min(1, pct)} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={{ fontFamily: fonts.display, fontSize: size * 0.2, color: t.text }}>{Math.abs(left)}</Text>
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: Math.max(10, size * 0.09), color: over ? brand.orange : t.muted }}>
        {left >= 0 ? 'kcal quedan' : 'kcal de más'}
      </Text>
    </View>
  );
}

export function MacroBar({ label, value, target, color }: { label: string; value: number; target: number; color: string }) {
  const t = useTheme();
  const pct = target > 0 ? Math.min(1, value / target) : 0;
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>{label}</Text>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>
          <Text style={{ fontFamily: fonts.displayBold, color: t.text }}>{Math.round(value)}</Text> / {target} g
        </Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: t.line, overflow: 'hidden' }}>
        <View style={{ width: `${pct * 100}%`, height: '100%', borderRadius: 4, backgroundColor: color }} />
      </View>
    </View>
  );
}

export function MacroBars({ eaten, target }: { eaten: Macros; target: Target }) {
  const t = useTheme();
  return (
    <View style={{ gap: 10, flex: 1 }}>
      <MacroBar label="Proteína" value={eaten.protein} target={target.protein} color={brand.orange} />
      <MacroBar label="Carbohidratos" value={eaten.carbs} target={target.carbs} color={brand.aqua} />
      <MacroBar label="Grasas" value={eaten.fat} target={target.fat} color={t.mode === 'dark' ? '#F5F5F2' : '#5E5E5A'} />
    </View>
  );
}

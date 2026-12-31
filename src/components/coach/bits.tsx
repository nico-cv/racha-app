import { Pressable, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { brand, fonts, useTheme } from '../../theme';

export function Avatar({ label, me }: { label: string; me?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: me ? brand.aqua : t.line }}>
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: me ? brand.ink : t.text }}>{label}</Text>
    </View>
  );
}

export function TextLink({ label, onPress, muted }: { label: string; onPress: () => void; muted?: boolean }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={{ paddingVertical: 6 }}>
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: muted ? t.muted : t.text, textDecorationLine: 'underline' }}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { key: T; label: string }[]; value: T; onChange: (k: T) => void }) {
  const t = useTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', padding: 3, borderRadius: 14, backgroundColor: t.line }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable key={o.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.key)} style={{ flex: 1, minHeight: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.surface : 'transparent' }}>
            <Text style={{ fontFamily: on ? fonts.bodyBold : fonts.bodyMedium, fontSize: 13, color: on ? t.text : t.muted }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Sparkline({ points, falling }: { points: number[]; falling?: boolean }) {
  const p = points.slice(-10);
  const min = Math.min(...p);
  const span = Math.max(...p) - min;
  const xy = p.map((v, i) => `${p.length > 1 ? 2 + (i / (p.length - 1)) * 66 : 35},${span ? 20 - ((v - min) / span) * 16 : 12}`);
  return (
    <Svg width={70} height={24}>
      <Polyline points={(xy.length > 1 ? xy : ['2,12', '68,12']).join(' ')} fill="none" stroke={falling ? brand.orange : brand.aquaStrong} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

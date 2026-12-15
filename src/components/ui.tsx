import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleProp, Text, TextInput, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand, fonts, Theme, useTheme } from '../theme';

export function Screen({ children, scroll = true, padTop = true, scrollEnabled = true }: { children: ReactNode; scroll?: boolean; padTop?: boolean; scrollEnabled?: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const style = { paddingTop: padTop ? insets.top + 12 : 12, paddingHorizontal: 20, paddingBottom: 32 + insets.bottom, gap: 16 };
  return scroll ? (
    <ScrollView scrollEnabled={scrollEnabled} style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={style} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, backgroundColor: t.bg }, style]}>{children}</View>
  );
}

export function H1({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text style={[{ fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: t.text }, style]}>{children}</Text>;
}

export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text style={[{ fontFamily: fonts.display, fontSize: 20, lineHeight: 24, color: t.text }, style]}>{children}</Text>;
}

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return (
    <Text style={[{ fontFamily: fonts.bodySemi, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: t.muted }, style]}>
      {children}
    </Text>
  );
}

export function Body({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text style={[{ fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: muted ? t.muted : t.text }, style]}>{children}</Text>;
}

export function Card({ children, style, onPress, accessibilityLabel }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  const t = useTheme();
  const base: ViewStyle = { backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 18, padding: 16, gap: 8 };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [base, style, pressed && { opacity: 0.8 }]}>
      {children}
    </Pressable>
  );
}

export function Button({ title, onPress, kind = 'primary', disabled, style }: { title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'danger'; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const bg = kind === 'primary' ? brand.aqua : 'transparent';
  const border = kind === 'secondary' ? brand.aqua : kind === 'danger' ? brand.orange : 'transparent';
  const color = kind === 'primary' ? brand.ink : t.text;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { minHeight: kind === 'ghost' ? 44 : 56, borderRadius: 18, backgroundColor: bg, borderWidth: kind === 'ghost' ? 0 : 2, borderColor: border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.85 },
        style,
      ]}
    >
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color, textDecorationLine: kind === 'ghost' ? 'underline' : 'none' }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: 'center', backgroundColor: selected ? brand.aqua : t.surface, borderWidth: 1, borderColor: selected ? brand.aqua : t.line }}
    >
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: selected ? brand.ink : t.text }}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, style]}>{children}</View>;
}

// Número con botones − / + y, si se pasa onSet, editable con el teclado numérico (acepta coma).
export function Stepper({ label, value, onDown, onUp, onSet, min, max, decimals = true }: { label: string; value: string; onDown: () => void; onUp: () => void; onSet?: (n: number | null) => void; min?: number; max?: number; decimals?: boolean }) {
  const t = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null || !onSet) return;
    const raw = draft.trim().replace(',', '.');
    setDraft(null);
    if (!raw) return onSet(null);
    let n = Number(raw);
    if (!Number.isFinite(n)) return;
    if (!decimals) n = Math.round(n);
    if (min !== undefined) n = Math.max(min, n);
    if (max !== undefined) n = Math.min(max, n);
    onSet(n);
  };
  const numStyle = { flex: 1, textAlign: 'center' as const, fontFamily: fonts.displayBold, fontSize: 19, color: t.text };
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted, marginBottom: 4 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.surface, borderWidth: 1, borderColor: draft !== null ? brand.aqua : t.line, borderRadius: 14, overflow: 'hidden' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Menos ${label}`} onPress={onDown} style={{ width: 46, height: 52, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 22, color: t.text }}>−</Text>
        </Pressable>
        {onSet ? (
          <TextInput
            accessibilityLabel={label}
            value={draft ?? (value === '—' ? '' : value)}
            placeholder="—"
            placeholderTextColor={t.muted}
            onFocus={() => setDraft(value === '—' ? '' : value)}
            onChangeText={(x) => setDraft(x.replace(/[^0-9.,]/g, ''))}
            onBlur={commit}
            onSubmitEditing={commit}
            keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
            returnKeyType="done"
            selectTextOnFocus
            style={[numStyle, { height: 52, paddingHorizontal: 0, minWidth: 0 }]}
          />
        ) : (
          <Text style={numStyle}>{value}</Text>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel={`Más ${label}`} onPress={onUp} style={{ width: 46, height: 52, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 22, color: t.text }}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function Pill({ label, tone = 'aqua' }: { label: string; tone?: 'aqua' | 'orange' | 'muted' }) {
  const t = useTheme();
  const bg = tone === 'orange' ? brand.orange : tone === 'aqua' ? brand.aqua : t.line;
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: bg }}>
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: tone === 'muted' ? t.text : brand.ink }}>{label}</Text>
    </View>
  );
}

export const fmtKg = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
export const fmtClock = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.max(0, secs) % 60).padStart(2, '0')}`;
export const fmtDay = (t: number) => new Date(t).toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' });
export type { Theme };

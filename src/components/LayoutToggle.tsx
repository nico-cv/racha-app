import { Pressable, Text, View } from 'react-native';
import { fonts, useTheme } from '../theme';

// Cambia el calendario entre columnas (lunes a domingo de izquierda a derecha) y lista.
export function LayoutToggle({ value, onChange }: { value: 'columns' | 'rows'; onChange: (v: 'columns' | 'rows') => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignSelf: 'flex-start', borderRadius: 18, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
      {(
        [
          ['columns', 'Columnas'],
          ['rows', 'Lista'],
        ] as const
      ).map(([k, l]) => (
        <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: value === k }} onPress={() => onChange(k)} style={{ paddingHorizontal: 14, height: 34, justifyContent: 'center', backgroundColor: value === k ? t.current : 'transparent' }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

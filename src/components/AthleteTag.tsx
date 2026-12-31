import { Text, View } from 'react-native';
import { SELF, useActiveId, useStore } from '../data/store';
import { brand, fonts, useTheme } from '../theme';

// Recuerda de quién son los datos cuando se trabaja sobre un alumno. En lo propio no aparece.
export function AthleteTag() {
  const t = useTheme();
  const id = useActiveId();
  const name = useStore((s) => s.profile?.name);
  if (id === SELF) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: t.current, borderWidth: 1, borderColor: t.currentBorder }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: brand.orange }} />
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>Alumno: {name || 'sin nombre'}</Text>
    </View>
  );
}

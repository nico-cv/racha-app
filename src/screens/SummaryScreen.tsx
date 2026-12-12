import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RachaMark } from '../components/RachaMark';
import { PlannedSession } from '../data/plan';
import { LoggedSession, trainedDays } from '../data/storage';
import { brand, fonts, useTheme } from '../theme';

export function SummaryScreen({ plan, session, onNew }: { plan: PlannedSession; session: LoggedSession; onNew: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const done = session.exercises.flatMap((e) => e.sets.filter((x) => x.doneAt));
  const tonnage = done.reduce((sum, x) => sum + x.kg * x.reps, 0);
  const minutes = Math.round(((session.finishedAt ?? Date.now()) - session.startedAt) / 60000);
  const days = trainedDays();

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 40, paddingHorizontal: 24, gap: 24 }}>
      <RachaMark size={72} />
      <Text style={{ fontFamily: fonts.display, fontSize: 34, color: t.text }}>Día {days}. Sigue sumando.</Text>
      <Text style={{ fontFamily: fonts.body, fontSize: 16, color: t.muted }}>{plan.name} terminada y guardada en tu teléfono.</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {[
          ['Series', String(done.length)],
          ['Tonelaje', `${Math.round(tonnage).toLocaleString('es-CL')} kg`],
          ['Minutos', String(minutes)],
        ].map(([k, v]) => (
          <View key={k} style={[styles.card, { backgroundColor: t.surface, borderColor: t.line }]}>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{k}</Text>
            <Text style={{ fontFamily: fonts.display, fontSize: 22, color: t.text }}>{v}</Text>
          </View>
        ))}
      </View>
      <View style={{ flex: 1 }} />
      <Pressable accessibilityRole="button" onPress={onNew} style={[styles.btn, { marginBottom: insets.bottom + 20 }]}>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 17, color: brand.ink }}>Nueva sesión</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 },
  btn: { height: 60, borderRadius: 18, backgroundColor: brand.aqua, alignItems: 'center', justifyContent: 'center' },
});

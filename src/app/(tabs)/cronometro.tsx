import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TimerPanel } from '../../components/CardioTimers';
import { Button, fmtClock } from '../../components/ui';
import { fonts, useTheme } from '../../theme';

// Acceso rápido a cronómetro, temporizador e intervalos. Sigue corriendo si cambias de pestaña.
export default function Cronometro() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [elapsed, setElapsed] = useState(0);
  const onElapsed = useCallback((s: number) => setElapsed(s), []);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top + 12 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 18 }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 30, color: t.text }}>Cronómetro</Text>
        <TimerPanel onElapsed={onElapsed} />
        {elapsed >= 60 ? (
          <Button
            title={`Anotar como cardio · ${fmtClock(elapsed)}`}
            kind="secondary"
            onPress={() => router.push({ pathname: '/cardio/registro', params: { seconds: String(elapsed) } })}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CardioTimers, TimerMode } from '../../components/CardioTimers';
import { Button, fmtClock } from '../../components/ui';
import { brand, fonts, useTheme } from '../../theme';

const modes: { key: TimerMode; label: string }[] = [
  { key: 'cronometro', label: 'Cronómetro' },
  { key: 'temporizador', label: 'Temporizador' },
  { key: 'intervalos', label: 'Intervalos' },
];

// Pantalla para hacer el cardio: la pantalla no se apaga mientras está abierta.
export default function HacerCardio() {
  useEffect(() => {
    // Se apaga solo si alcanzó a activarse (en el navegador puede no activarse).
    const on = activateKeepAwakeAsync('cardio').then(() => true, () => false);
    return () => {
      on.then((ok) => (ok ? deactivateKeepAwake('cardio') : undefined)).catch(() => {});
    };
  }, []);
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { type = 'Trote', plannedId, minutes } = useLocalSearchParams<{ type?: string; plannedId?: string; minutes?: string }>();
  const [mode, setMode] = useState<TimerMode>('cronometro');
  const [elapsed, setElapsed] = useState(0);
  const onElapsed = useCallback((s: number) => setElapsed(s), []);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
        <View>
          <Text style={{ fontFamily: fonts.display, fontSize: 30, color: t.text }}>{type}</Text>
          {minutes ? <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }}>Plan: {minutes} min</Text> : null}
        </View>
        <View style={{ flexDirection: 'row', borderRadius: 14, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
          {modes.map((m) => (
            <Pressable
              key={m.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === m.key }}
              onPress={() => setMode(m.key)}
              style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: mode === m.key ? t.current : 'transparent' }}
            >
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: mode === m.key ? t.text : t.muted }}>{m.label}</Text>
            </Pressable>
          ))}
        </View>
        <CardioTimers key={mode} mode={mode} onElapsed={onElapsed} />
      </ScrollView>
      <View style={{ padding: 20, paddingBottom: 16 + insets.bottom, borderTopWidth: 1, borderTopColor: t.line, gap: 6 }}>
        <Button
          title={elapsed > 0 ? `Terminar y anotar · ${fmtClock(elapsed)}` : 'Terminar y anotar'}
          onPress={() => router.replace({ pathname: '/cardio/registro', params: { type, plannedId: plannedId ?? '', minutes: minutes ?? '', seconds: String(elapsed) } })}
        />
        <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted, textAlign: 'center' }}>
          Cambiar de herramienta reinicia el reloj. <Text style={{ color: brand.orange }}>●</Text> trabajo · <Text style={{ color: brand.aqua }}>●</Text> descanso
        </Text>
      </View>
    </View>
  );
}

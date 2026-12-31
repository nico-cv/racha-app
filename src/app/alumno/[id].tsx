import { useCallback, useState } from 'react';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { AthleteHistory } from '../../components/coach/AthleteHistory';
import { AthleteSettings } from '../../components/coach/AthleteSettings';
import { AthleteSummary } from '../../components/coach/AthleteSummary';
import { AthleteWeek } from '../../components/coach/AthleteWeek';
import { Segmented } from '../../components/coach/bits';
import { Body, Button, H1, Pill, Row, Screen } from '../../components/ui';
import { SELF, setActiveAthlete, useActiveId, useAthlete } from '../../data/store';

type Tab = 'resumen' | 'semana' | 'historial' | 'ajustes';
const tabs: { key: Tab; label: string }[] = [
  { key: 'resumen', label: 'Resumen' },
  { key: 'semana', label: 'Semana' },
  { key: 'historial', label: 'Historial' },
  { key: 'ajustes', label: 'Ajustes' },
];

export default function FichaAlumno() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useAthlete(id, (s) => s.profile);
  const active = useActiveId();
  const [tab, setTab] = useState<Tab>('resumen');
  // Mientras la ficha está abierta, rutina, sesión, progreso y evaluación trabajan sobre este alumno.
  useFocusEffect(useCallback(() => setActiveAthlete(id), [id]));

  if (!profile) {
    return (
      <Screen padTop={false}>
        <Body>Este alumno ya no existe.</Body>
        <Button title="Volver" onPress={() => router.back()} />
      </Screen>
    );
  }
  // Hasta que el alumno quede activo no se muestra nada: así nunca se edita a otra persona.
  if (active !== id) return <Screen padTop={false}>{null}</Screen>;

  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: 'Ficha' }} />
      <View style={{ gap: 4 }}>
        <Row>
          <H1>{profile.name || 'Sin nombre'}</H1>
          {id === SELF ? <Pill label="Tú" /> : null}
        </Row>
        <Body muted style={{ fontSize: 13 }}>{profile.goal} · {profile.level}</Body>
      </View>
      <Segmented options={tabs} value={tab} onChange={setTab} />
      {tab === 'resumen' ? <AthleteSummary onWeek={() => setTab('semana')} /> : null}
      {tab === 'semana' ? <AthleteWeek self={id === SELF} /> : null}
      {tab === 'historial' ? <AthleteHistory /> : null}
      {tab === 'ajustes' ? <AthleteSettings id={id} /> : null}
    </Screen>
  );
}

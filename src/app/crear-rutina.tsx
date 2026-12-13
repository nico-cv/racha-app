import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Body, Button, Chip, H1, Label, Row, Screen } from '../components/ui';
import { muscleGroups, MuscleGroup } from '../catalog/muscles';
import { splitByDays } from '../catalog/templates';
import { getState, setState, useStore } from '../data/store';
import type { BlockType, Goal } from '../data/types';
import { createProgramFromPlan } from '../domain/training';
import { brand, fonts, useTheme } from '../theme';
import { goals } from '../catalog/goals';
import { confirmAction } from '../components/confirm';

const phases: { id: BlockType; hint: string }[] = [
  { id: 'acumulación', hint: 'Más volumen, cargas moderadas. Construir base.' },
  { id: 'intensificación', hint: 'Menos series, más carga. Acercarse al máximo.' },
  { id: 'realización', hint: 'Demostrar fuerza o pico de forma.' },
  { id: 'descarga', hint: 'Bajar el volumen para recuperar.' },
];

export default function CrearRutina() {
  const t = useTheme();
  const profileGoal = useStore((s) => s.profile?.goal ?? 'Hipertrofia');
  const hasProgram = useStore((s) => !!s.program);
  const [step, setStep] = useState(0);
  const [days, setDays] = useState(4);
  const [priority, setPriority] = useState<MuscleGroup[]>([]);
  const [microGoal, setMicroGoal] = useState<Goal>(profileGoal);
  const [microcycles, setMicrocycles] = useState(4);
  const [mesoGoal, setMesoGoal] = useState<BlockType>('acumulación');

  const togglePriority = (g: MuscleGroup) =>
    setPriority((p) => (p.includes(g) ? p.filter((x) => x !== g) : p.length >= 3 ? p : [...p, g]));

  const create = () => {
    const go = () => {
      setState({ program: createProgramFromPlan(getState(), { days, priorityGroups: priority, microGoal, microcycles, mesoGoal }) });
      router.replace('/rutina');
    };
    if (!hasProgram) return go();
    confirmAction('¿Reemplazar tu rutina?', 'La rutina actual se cambia por esta. Tu historial no se toca.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Reemplazar', style: 'destructive', onPress: go },
    ]);
  };

  return (
    <Screen padTop={false}>
      <Row style={{ gap: 6 }}>
        {[0, 1].map((i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= step ? brand.aqua : t.line }} />)}
      </Row>

      {step === 0 ? (
        <>
          <H1>Microciclo</H1>
          <Body muted>Una vuelta completa por tus sesiones. No tiene que calzar con la semana: si entrenas 5 días, el microciclo son 5 sesiones, las hagas en 6 u 8 días.</Body>

          <Label>¿Cuántos días de entrenamiento?</Label>
          <Row style={{ flexWrap: 'wrap' }}>
            {[1, 2, 3, 4, 5, 6, 7].map((d) => <Chip key={d} label={String(d)} selected={days === d} onPress={() => setDays(d)} />)}
          </Row>
          <Body muted style={{ fontSize: 13 }}>Se arma como: {splitByDays[days].label}</Body>

          <Label>Músculos prioritarios (hasta 3)</Label>
          <Row style={{ flexWrap: 'wrap' }}>
            {muscleGroups.map((g) => <Chip key={g} label={g} selected={priority.includes(g)} onPress={() => togglePriority(g)} />)}
          </Row>
          <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }}>
            {priority.length ? `Elegidos: ${priority.join(', ')}. Les sumamos ejercicios hasta unas 10 series directas por microciclo.` : 'Opcional.'}
          </Text>

          <Label>Objetivo del microciclo</Label>
          <Row style={{ flexWrap: 'wrap' }}>
            {goals.map((g) => <Chip key={g} label={g} selected={microGoal === g} onPress={() => setMicroGoal(g)} />)}
          </Row>

          <Button title="Siguiente" onPress={() => setStep(1)} style={{ marginTop: 8 }} />
        </>
      ) : (
        <>
          <H1>Mesociclo</H1>
          <Body muted>Un bloque de varios microciclos seguidos con un mismo objetivo. Al terminarlo, creas el siguiente.</Body>

          <Label>¿Cuántos microciclos?</Label>
          <Row style={{ flexWrap: 'wrap' }}>
            {[2, 3, 4, 5, 6, 8].map((n) => <Chip key={n} label={String(n)} selected={microcycles === n} onPress={() => setMicrocycles(n)} />)}
          </Row>
          <Body muted style={{ fontSize: 13 }}>
            {microcycles} × {days} = {microcycles * days} sesiones en total.
          </Body>

          <Label>Objetivo del mesociclo</Label>
          <View style={{ gap: 8 }}>
            {phases.map((p) => (
              <Text
                key={p.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: mesoGoal === p.id }}
                onPress={() => setMesoGoal(p.id)}
                style={{ padding: 14, borderRadius: 14, borderWidth: mesoGoal === p.id ? 2 : 1, borderColor: mesoGoal === p.id ? t.currentBorder : t.line, backgroundColor: mesoGoal === p.id ? t.current : t.surface, fontFamily: fonts.bodySemi, fontSize: 16, color: t.text }}
              >
                {p.id[0].toUpperCase() + p.id.slice(1)}
                {'\n'}
                <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }}>{p.hint}</Text>
              </Text>
            ))}
          </View>

          <View style={{ gap: 6, marginTop: 8 }}>
            <Button title="Crear rutina" onPress={create} />
            <Button title="Atrás" kind="ghost" onPress={() => setStep(0)} />
          </View>
          <Body muted style={{ fontSize: 12, textAlign: 'center' }}>Después puedes cambiar ejercicios, series y días en cada sesión.</Body>
        </>
      )}
    </Screen>
  );
}

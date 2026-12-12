import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { RachaMark } from '../components/RachaMark';
import { Body, Button, Chip, H1, Label, Row, Screen, Stepper, fmtKg } from '../components/ui';
import { splitByDays } from '../catalog/templates';
import { getState, setState, uid } from '../data/store';
import type { Goal, Level } from '../data/types';
import { createProgram } from '../domain/training';
import { fonts, useTheme } from '../theme';

const goals: Goal[] = ['Hipertrofia', 'Fuerza', 'Recomposición / pérdida de grasa', 'Resistencia muscular', 'Potencia / atlético', 'Salud general'];
const levels: Level[] = ['principiante', 'intermedio', 'avanzado'];

export default function Bienvenida() {
  const t = useTheme();
  const [name, setName] = useState('');
  const [goal, setGoal] = useState<Goal>('Hipertrofia');
  const [level, setLevel] = useState<Level>('intermedio');
  const [days, setDays] = useState(4);
  const [weight, setWeight] = useState(75);
  const [target, setTarget] = useState(75);

  const start = () => {
    setState({
      profile: {
        name: name.trim() || 'Atleta',
        birthDate: null,
        sex: null,
        heightCm: null,
        level,
        goal,
        secondaryGoal: null,
        daysPerWeek: days,
        minutesPerSession: 60,
        equipment: 'gimnasio completo',
        injuries: [],
        effortScale: 'RIR',
        unit: 'kg',
        targetWeightKg: target,
      },
      measurements: [{ id: uid('med'), date: Date.now(), weightKg: weight, bodyFatPct: null, method: 'manual' }],
    });
    setState({ program: createProgram(getState(), days) });
    router.replace('/');
  };

  const input = { fontFamily: fonts.bodyMedium, fontSize: 17, color: t.text, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, height: 52 };

  return (
    <Screen>
      <RachaMark size={56} />
      <H1>Empieza tu racha.</H1>
      <Body muted>Unos datos para armar tu primera rutina. Todo se puede cambiar después.</Body>

      <Label>Tu nombre</Label>
      <TextInput value={name} onChangeText={setName} placeholder="Nombre" placeholderTextColor={t.pending} style={input} accessibilityLabel="Tu nombre" />

      <Label>Objetivo principal</Label>
      <Row style={{ flexWrap: 'wrap' }}>
        {goals.map((g) => <Chip key={g} label={g} selected={goal === g} onPress={() => setGoal(g)} />)}
      </Row>
      <Body muted style={{ fontSize: 13 }}>Queda como información: la app no cambia tus series ni reps según el objetivo.</Body>

      <Label>Experiencia</Label>
      <Row style={{ flexWrap: 'wrap' }}>
        {levels.map((l) => <Chip key={l} label={l[0].toUpperCase() + l.slice(1)} selected={level === l} onPress={() => setLevel(l)} />)}
      </Row>

      <Label>Días por semana</Label>
      <Row style={{ flexWrap: 'wrap' }}>
        {[2, 3, 4, 5, 6].map((d) => <Chip key={d} label={String(d)} selected={days === d} onPress={() => setDays(d)} />)}
      </Row>
      <Body muted style={{ fontSize: 13 }}>Split sugerido: {splitByDays[days].label}</Body>

      <Label>Medición inicial</Label>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Stepper label="Peso actual (kg)" value={fmtKg(weight)} onDown={() => setWeight((w) => Math.max(30, w - 0.5))} onUp={() => setWeight((w) => w + 0.5)} />
        <Stepper label="Peso objetivo (kg)" value={fmtKg(target)} onDown={() => setTarget((w) => Math.max(30, w - 0.5))} onUp={() => setTarget((w) => w + 0.5)} />
      </View>

      <Button title="Crear mi rutina" onPress={start} style={{ marginTop: 8 }} />
      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted, textAlign: 'center' }}>Tus datos quedan solo en este teléfono.</Text>
    </Screen>
  );
}

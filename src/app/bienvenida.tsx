import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { RachaMark } from '../components/RachaMark';
import { Body, Button, Chip, H1, Label, Row, Screen, Stepper, fmtKg } from '../components/ui';
import { goals } from '../catalog/goals';
import { setState, uid } from '../data/store';
import type { Goal, Level } from '../data/types';
import { brand, fonts, useTheme } from '../theme';

const levels: { id: Level; hint: string }[] = [
  { id: 'principiante', hint: 'Menos de 1 año entrenando' },
  { id: 'intermedio', hint: 'Entre 1 y 3 años' },
  { id: 'avanzado', hint: 'Más de 3 años' },
];

// Formulario inicial en 3 pasos. Solo datos personales: la rutina se arma después.
export default function Bienvenida() {
  const t = useTheme();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [level, setLevel] = useState<Level | null>(null);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [weight, setWeight] = useState(75);
  const [target, setTarget] = useState(75);

  const finish = () => {
    setState({
      profile: {
        name: name.trim(),
        birthDate: null,
        sex: null,
        heightCm: null,
        level: level ?? 'intermedio',
        goal: goal ?? 'Hipertrofia',
        secondaryGoal: null,
        daysPerWeek: 3,
        minutesPerSession: 60,
        equipment: 'gimnasio completo',
        injuries: [],
        effortScale: 'RIR',
        unit: 'kg',
        targetWeightKg: target,
      },
      measurements: [{ id: uid('med'), date: Date.now(), weightKg: weight, bodyFatPct: null, method: 'manual' }],
    });
    router.replace('/');
  };

  const canNext = step === 0 ? !!name.trim() && !!level : step === 1 ? !!goal : true;
  const input = { fontFamily: fonts.bodyMedium, fontSize: 17, color: t.text, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, height: 52 };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <RachaMark size={44} />
        <Row style={{ gap: 6 }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ width: 26, height: 6, borderRadius: 3, backgroundColor: i <= step ? brand.aqua : t.line }} />
          ))}
        </Row>
      </Row>

      {step === 0 ? (
        <>
          <H1>Empieza tu racha.</H1>
          <Body muted>Unos pocos datos tuyos. Todo se puede cambiar después en Perfil.</Body>
          <Label>Tu nombre</Label>
          <TextInput value={name} onChangeText={setName} placeholder="Nombre" placeholderTextColor={t.pending} style={input} accessibilityLabel="Tu nombre" autoFocus />
          <Label>Experiencia</Label>
          <View style={{ gap: 8 }}>
            {levels.map((l) => (
              <Option key={l.id} title={l.id[0].toUpperCase() + l.id.slice(1)} hint={l.hint} selected={level === l.id} onPress={() => setLevel(l.id)} />
            ))}
          </View>
        </>
      ) : step === 1 ? (
        <>
          <H1>¿Qué buscas?</H1>
          <Label>Objetivo</Label>
          <Row style={{ flexWrap: 'wrap' }}>
            {goals.map((g) => <Chip key={g} label={g} selected={goal === g} onPress={() => setGoal(g)} />)}
          </Row>
        </>
      ) : (
        <>
          <H1>Tu punto de partida.</H1>
          <Body muted>Con esto medimos tu avance. Puedes anotar nuevas mediciones cuando quieras.</Body>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Stepper label="Peso actual (kg)" value={fmtKg(weight)} onDown={() => setWeight((w) => Math.max(30, w - 0.5))} onUp={() => setWeight((w) => w + 0.5)} />
            <Stepper label="Peso objetivo (kg)" value={fmtKg(target)} onDown={() => setTarget((w) => Math.max(30, w - 0.5))} onUp={() => setTarget((w) => w + 0.5)} />
          </View>
        </>
      )}

      <View style={{ gap: 6, marginTop: 8 }}>
        <Button title={step < 2 ? 'Siguiente' : 'Listo'} disabled={!canNext} onPress={() => (step < 2 ? setStep(step + 1) : finish())} />
        {step > 0 ? <Button title="Atrás" kind="ghost" onPress={() => setStep(step - 1)} /> : null}
      </View>
      {step === 2 ? <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted, textAlign: 'center' }}>Tus datos quedan solo en este teléfono.</Text> : null}
    </Screen>
  );
}

function Option({ title, hint, selected, onPress }: { title: string; hint: string; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <View>
      <Text
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        onPress={onPress}
        style={{ padding: 14, borderRadius: 14, borderWidth: selected ? 2 : 1, borderColor: selected ? t.currentBorder : t.line, backgroundColor: selected ? t.current : t.surface, fontFamily: fonts.bodySemi, fontSize: 16, color: t.text }}
      >
        {title}
        <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }}>{`  ·  ${hint}`}</Text>
      </Text>
    </View>
  );
}

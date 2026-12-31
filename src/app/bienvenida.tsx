import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { RachaMark } from '../components/RachaMark';
import { Body, Button, Chip, H1, Label, Row, Screen, Stepper, fmtKg } from '../components/ui';
import { goals } from '../catalog/goals';
import { setState, uid } from '../data/store';
import type { Activity, Goal, Level, Profile, Role } from '../data/types';
import { activities, goalKcal, maintenanceKcal } from '../domain/nutrition';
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
  const [role, setRole] = useState<Role>('alumno');
  const [level, setLevel] = useState<Level | null>(null);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [weight, setWeight] = useState(75);
  const [target, setTarget] = useState(75);
  const [sex, setSex] = useState<Profile['sex']>(null);
  const [age, setAge] = useState(30);
  const [height, setHeight] = useState(172);
  const [activity, setActivity] = useState<Activity>('ligera');
  const maintenance = maintenanceKcal({ weightKg: weight, heightCm: height, age, sex, activity });

  const finish = () => {
    setState({
      profile: {
        role,
        name: name.trim(),
        // Solo se pide la edad: se guarda una fecha aproximada que se puede corregir en Perfil.
        birthDate: `${new Date().getFullYear() - age}-07-01`,
        sex,
        heightCm: height,
        activity,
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

  const last = 3;
  const canNext = step === 0 ? !!name.trim() && !!level : step === 1 ? !!goal : true;
  const input = { fontFamily: fonts.bodyMedium, fontSize: 17, color: t.text, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, height: 52 };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <RachaMark size={44} />
        <Row style={{ gap: 6 }}>
          {[0, 1, 2, 3].map((i) => (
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
          <Label>¿Cómo vas a usar Racha?</Label>
          <View style={{ gap: 8 }}>
            <Option title="Para entrenar" hint="Solo mi entrenamiento" selected={role === 'alumno'} onPress={() => setRole('alumno')} />
            <Option title="Soy coach" hint="El mío y el de mis alumnos" selected={role === 'coach'} onPress={() => setRole('coach')} />
          </View>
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
      ) : step === 2 ? (
        <>
          <H1>Tu punto de partida.</H1>
          <Body muted>Con esto medimos tu avance y calculamos tus calorías. Puedes anotar nuevas mediciones cuando quieras.</Body>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Stepper label="Peso actual (kg)" value={fmtKg(weight)} onDown={() => setWeight((w) => Math.max(30, w - 0.5))} onUp={() => setWeight((w) => w + 0.5)} onSet={(n) => n !== null && setWeight(n)} min={30} max={300} />
            <Stepper label="Peso objetivo (kg)" value={fmtKg(target)} onDown={() => setTarget((w) => Math.max(30, w - 0.5))} onUp={() => setTarget((w) => w + 0.5)} onSet={(n) => n !== null && setTarget(n)} min={30} max={300} />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Stepper label="Estatura (cm)" value={String(height)} onDown={() => setHeight((h) => Math.max(120, h - 1))} onUp={() => setHeight((h) => Math.min(230, h + 1))} onSet={(n) => n !== null && setHeight(n)} min={120} max={230} decimals={false} />
            <Stepper label="Edad" value={String(age)} onDown={() => setAge((a) => Math.max(14, a - 1))} onUp={() => setAge((a) => Math.min(90, a + 1))} onSet={(n) => n !== null && setAge(n)} min={14} max={90} decimals={false} />
          </View>
          <Label>Sexo</Label>
          <Row style={{ flexWrap: 'wrap' }}>
            {(['hombre', 'mujer', 'otro'] as const).map((x) => <Chip key={x} label={x} selected={sex === x} onPress={() => setSex(sex === x ? null : x)} />)}
          </Row>
        </>
      ) : (
        <>
          <H1>Tus calorías.</H1>
          <Body muted>Tu actividad diaria fuera del gimnasio. Ya consideramos que entrenas.</Body>
          <View style={{ gap: 8 }}>
            {activities.map((a) => (
              <Option key={a.key} title={a.label} hint={a.hint} selected={activity === a.key} onPress={() => setActivity(a.key)} />
            ))}
          </View>
          <View style={{ borderRadius: 18, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, padding: 16, gap: 10 }}>
            <Row style={{ gap: 24 }}>
              <View>
                <Text style={{ fontFamily: fonts.display, fontSize: 30, color: t.text }}>{maintenance}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>kcal de mantención</Text>
              </View>
              <View>
                <Text style={{ fontFamily: fonts.display, fontSize: 30, color: brand.aquaStrong }}>{goalKcal(maintenance, goal ?? 'Hipertrofia')}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>kcal para empezar</Text>
              </View>
            </Row>
            <Body muted style={{ fontSize: 13 }}>
              Es una referencia para comenzar la dieta según tu objetivo ({(goal ?? 'Hipertrofia').toLowerCase()}). Los días que entrenes la meta sube un poco y los de descanso baja. Revisa tu peso por 2 o 3 semanas y ajusta en Comida.
            </Body>
          </View>
        </>
      )}

      <View style={{ gap: 6, marginTop: 8 }}>
        <Button title={step < last ? 'Siguiente' : 'Listo'} disabled={!canNext} onPress={() => (step < last ? setStep(step + 1) : finish())} />
        {step > 0 ? <Button title="Atrás" kind="ghost" onPress={() => setStep(step - 1)} /> : null}
      </View>
      {step === last ? <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted, textAlign: 'center' }}>Tus datos quedan solo en este teléfono.</Text> : null}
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

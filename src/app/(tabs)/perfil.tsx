import Constants from 'expo-constants';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Body, Button, Card, Chip, H1, Label, Pill, Row, Screen, Stepper, fmtDay, fmtKg } from '../../components/ui';
import { resetState, setState, uid, useStore } from '../../data/store';
import { router } from 'expo-router';
import type { Evaluation, EvaluationMode, Goal, Level, Profile } from '../../data/types';
import { brand, fonts, useTheme } from '../../theme';
import { confirmAction } from '../../components/confirm';
import Feather from '@expo/vector-icons/Feather';
import { activities, ageFrom, goalKcal, maintenanceKcal } from '../../domain/nutrition';

const goals: Goal[] = ['Hipertrofia', 'Fuerza', 'Recomposición / pérdida de grasa', 'Resistencia muscular', 'Potencia / atlético', 'Salud general'];
const levels: Level[] = ['principiante', 'intermedio', 'avanzado'];
const zones = ['hombro', 'rodilla', 'zona lumbar', 'codo', 'muñeca'];
const equipments: Profile['equipment'][] = ['gimnasio completo', 'gimnasio básico', 'casa'];
const slots = ['mañana', 'tarde', 'noche'];
const dayMs = 86_400_000;

// Solo para mostrar cómo se verá una evaluación hecha por el coach.
const sample: Evaluation[] = [
  { id: 'ej-2', date: Date.now() - 3 * dayMs, mode: 'presencial', coach: 'Coach Racha', weightKg: 78.4, bodyFatPct: 17.2, muscleMassKg: 36.1, visceralFat: 7, waistCm: 84, hipCm: 98, armCm: 36.5, thighCm: 58, restingHr: 62, notes: 'Buen avance en masa muscular. Mantener volumen de piernas y sumar 1 sesión de cardio suave.' },
  { id: 'ej-1', date: Date.now() - 45 * dayMs, mode: 'presencial', coach: 'Coach Racha', weightKg: 79.6, bodyFatPct: 19, muscleMassKg: 35.2, visceralFat: 8, waistCm: 87, hipCm: 99, armCm: 35.5, thighCm: 57, restingHr: 66, notes: '' },
];

const metrics: { key: keyof Evaluation; label: string; unit: string; better: 'up' | 'down' }[] = [
  { key: 'weightKg', label: 'Peso', unit: 'kg', better: 'down' },
  { key: 'bodyFatPct', label: 'Grasa', unit: '%', better: 'down' },
  { key: 'muscleMassKg', label: 'Masa muscular', unit: 'kg', better: 'up' },
  { key: 'visceralFat', label: 'Grasa visceral', unit: '', better: 'down' },
  { key: 'waistCm', label: 'Cintura', unit: 'cm', better: 'down' },
  { key: 'hipCm', label: 'Cadera', unit: 'cm', better: 'down' },
  { key: 'armCm', label: 'Brazo', unit: 'cm', better: 'up' },
  { key: 'thighCm', label: 'Muslo', unit: 'cm', better: 'up' },
  { key: 'restingHr', label: 'Pulso en reposo', unit: 'lpm', better: 'down' },
];

function EvaluationView({ list, example }: { list: Evaluation[]; example?: boolean }) {
  const t = useTheme();
  const [ev, prev] = [...list].sort((a, b) => b.date - a.date);
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>Evaluación del {fmtDay(ev.date)}</Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{ev.mode === 'presencial' ? 'Presencial · Maipú' : 'Online'} · {ev.coach}</Text>
        </View>
        {example ? <Pill label="Ejemplo" tone="muted" /> : null}
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {metrics.map((m) => {
          const v = ev[m.key] as number | null;
          if (v === null || v === undefined) return null;
          const p = prev ? (prev[m.key] as number | null) : null;
          const d = p === null || p === undefined ? null : Math.round((v - p) * 10) / 10;
          const good = d !== null && d !== 0 && (d > 0) === (m.better === 'up');
          return (
            <View key={m.key} style={{ width: '31%', flexGrow: 1, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: t.line, gap: 2 }}>
              <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>{m.label}</Text>
              <Text style={{ fontFamily: fonts.displayBold, fontSize: 18, color: t.text }}>
                {fmtKg(v)}
                <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>{m.unit ? ` ${m.unit}` : ''}</Text>
              </Text>
              {d !== null ? (
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: d === 0 ? t.muted : good ? brand.aquaStrong : brand.orange }}>
                  {d === 0 ? '=' : `${d > 0 ? '+' : '−'}${fmtKg(Math.abs(d))}`}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      {prev ? <Body muted style={{ fontSize: 11 }}>Diferencia contra la evaluación del {fmtDay(prev.date)}.</Body> : null}
      {ev.notes ? (
        <View style={{ padding: 10, borderRadius: 12, backgroundColor: t.bg }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>Nota del coach</Text>
          <Body style={{ fontSize: 13 }}>{ev.notes}</Body>
        </View>
      ) : null}
    </View>
  );
}

export default function Perfil() {
  const t = useTheme();
  const profile = useStore((s) => s.profile);
  const measurements = useStore((s) => s.measurements);
  const sessionsDone = useStore((s) => s.sessions.filter((x) => x.finishedAt && !x.skipped).length);
  const evaluations = useStore((s) => s.evaluations);
  const request = useStore((s) => s.evaluationRequest);
  const last = [...measurements].sort((a, b) => b.date - a.date)[0];
  const [mode, setMode] = useState<EvaluationMode>('presencial');
  const [when, setWhen] = useState('tarde');
  const [showSample, setShowSample] = useState(false);

  if (!profile) return null;

  const set = (p: Partial<Profile>) => setState((s) => (s.profile ? { profile: { ...s.profile, ...p } } : {}));
  const toggleZone = (z: string) => set({ injuries: profile.injuries.includes(z) ? profile.injuries.filter((x) => x !== z) : [...profile.injuries, z] });

  const weight = last?.weightKg ?? 75;
  const fat = last?.bodyFatPct ?? null;
  // Los datos manuales se guardan como la medición de hoy (una por día).
  const setManual = (p: { weightKg?: number; bodyFatPct?: number | null }) =>
    setState((s) => {
      const today = new Date().toDateString();
      const sorted = [...s.measurements].sort((a, b) => b.date - a.date);
      const base = sorted[0];
      const same = sorted.find((m) => m.method === 'manual' && new Date(m.date).toDateString() === today);
      const next = { id: same?.id ?? uid('med'), date: Date.now(), method: 'manual' as const, weightKg: base?.weightKg ?? 75, bodyFatPct: base?.bodyFatPct ?? null, ...p };
      return { measurements: same ? s.measurements.map((m) => (m.id === same.id ? next : m)) : [...s.measurements, next] };
    });

  const askEvaluation = () => setState({ evaluationRequest: { id: uid('sol'), createdAt: Date.now(), mode, when } });
  const cancelRequest = () =>
    confirmAction('¿Cancelar la solicitud?', 'Puedes volver a pedir una evaluación cuando quieras.', [
      { text: 'No', style: 'cancel' },
      { text: 'Cancelar solicitud', style: 'destructive', onPress: () => setState({ evaluationRequest: null }) },
    ]);

  const input = { fontFamily: fonts.bodyMedium, fontSize: 16, color: t.text, backgroundColor: t.bg, borderColor: t.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 48 };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <H1>Perfil</H1>
        <Pressable
          accessibilityRole="button"
          hitSlop={10}
          onPress={() =>
            confirmAction('¿Empezar de cero?', 'Se borran perfil, rutina, historial y mediciones de este teléfono y vuelves al inicio. No se puede deshacer.', [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Borrar todo', style: 'destructive', onPress: () => { resetState(); router.replace('/bienvenida'); } },
            ])
          }
          style={{ paddingHorizontal: 12, height: 36, borderRadius: 18, borderWidth: 1, borderColor: t.line, justifyContent: 'center' }}
        >
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>Empezar de cero</Text>
        </Pressable>
      </Row>

      <Card onPress={() => router.push('/progreso')} accessibilityLabel="Ver progreso">
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Progreso</Label>
          <Feather name="chevron-right" size={18} color={t.muted} />
        </Row>
        <Row style={{ gap: 22 }}>
          <View>
            <Text style={{ fontFamily: fonts.display, fontSize: 24, color: t.text }}>{fmtKg(weight)} kg</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>peso actual</Text>
          </View>
          <View>
            <Text style={{ fontFamily: fonts.display, fontSize: 24, color: t.text }}>{sessionsDone}</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>entrenamientos</Text>
          </View>
        </Row>
        <Body muted style={{ fontSize: 13 }}>Volumen por músculo, mejores marcas, peso, comida de la semana e historial.</Body>
      </Card>

      <Card>
        <Label>Datos personales</Label>
        <TextInput value={profile.name} onChangeText={(name) => set({ name })} placeholder="Nombre" placeholderTextColor={t.pending} style={input} accessibilityLabel="Nombre" />
        <TextInput
          value={profile.birthDate ?? ''}
          onChangeText={(v) => set({ birthDate: v || null })}
          placeholder="Fecha de nacimiento (AAAA-MM-DD)"
          placeholderTextColor={t.pending}
          style={input}
          accessibilityLabel="Fecha de nacimiento"
        />
        <Row style={{ flexWrap: 'wrap' }}>
          {(['hombre', 'mujer', 'otro'] as const).map((x) => <Chip key={x} label={x} selected={profile.sex === x} onPress={() => set({ sex: profile.sex === x ? null : x })} />)}
        </Row>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Stepper label="Estatura (cm)" value={profile.heightCm ? String(profile.heightCm) : '—'} onDown={() => set({ heightCm: Math.max(120, (profile.heightCm ?? 171) - 1) })} onUp={() => set({ heightCm: Math.min(230, (profile.heightCm ?? 169) + 1) })} onSet={(n) => set({ heightCm: n })} min={120} max={230} decimals={false} />
          <Stepper label="Peso actual (kg)" value={fmtKg(weight)} onDown={() => setManual({ weightKg: Math.max(30, Math.round((weight - 0.1) * 10) / 10) })} onUp={() => setManual({ weightKg: Math.round((weight + 0.1) * 10) / 10 })} onSet={(n) => n !== null && setManual({ weightKg: n })} min={30} max={300} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Stepper label="% grasa" value={fat === null ? '—' : fmtKg(fat)} onDown={() => setManual({ bodyFatPct: fat === null || fat <= 3 ? null : fat - 0.5 })} onUp={() => setManual({ bodyFatPct: fat === null ? 18 : fat + 0.5 })} onSet={(n) => setManual({ bodyFatPct: n })} min={3} max={60} />
          <Stepper
            label="Peso objetivo (kg)"
            value={profile.targetWeightKg ? fmtKg(profile.targetWeightKg) : '—'}
            onDown={() => set({ targetWeightKg: Math.max(30, (profile.targetWeightKg ?? weight) - 0.5) })}
            onUp={() => set({ targetWeightKg: (profile.targetWeightKg ?? weight) + 0.5 })}
            onSet={(n) => set({ targetWeightKg: n })}
            min={30}
            max={300}
          />
        </View>
        <Body muted style={{ fontSize: 11 }}>Ingresados por ti{last ? ` · actualizado el ${fmtDay(last.date)}` : ''}.</Body>
      </Card>

      <Card>
        <Label>Calorías de mantención</Label>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>Actividad diaria fuera del gimnasio</Text>
        <Row style={{ flexWrap: 'wrap' }}>
          {activities.map((a) => <Chip key={a.key} label={a.label} selected={(profile.activity ?? 'ligera') === a.key} onPress={() => set({ activity: a.key })} />)}
        </Row>
        <Body muted style={{ fontSize: 12 }}>{activities.find((a) => a.key === (profile.activity ?? 'ligera'))?.hint}</Body>
        {(() => {
          const m = maintenanceKcal({ weightKg: weight, heightCm: profile.heightCm ?? 172, age: ageFrom(profile.birthDate) ?? 30, sex: profile.sex, activity: profile.activity });
          return (
            <Row style={{ gap: 22 }}>
              <View>
                <Text style={{ fontFamily: fonts.display, fontSize: 24, color: t.text }}>{m}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>kcal para mantener tu peso</Text>
              </View>
              <View>
                <Text style={{ fontFamily: fonts.display, fontSize: 24, color: brand.aquaStrong }}>{goalKcal(m, profile.goal)}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>kcal para tu objetivo</Text>
              </View>
            </Row>
          );
        })()}
        <Body muted style={{ fontSize: 11 }}>Se calcula con peso, estatura, edad, sexo y actividad. En Comida la meta sube los días que entrenas y baja los de descanso.</Body>
      </Card>

      <Card>
        <Label>Evaluación con coach</Label>
        {evaluations.length ? (
          <EvaluationView list={evaluations} />
        ) : request ? (
          <View style={{ gap: 8 }}>
            <Row style={{ gap: 8 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: brand.orange }} />
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>Solicitud enviada</Text>
            </Row>
            <Body muted style={{ fontSize: 13 }}>
              {request.mode === 'presencial' ? 'Presencial en Maipú' : 'Online'} · prefieres la {request.when} · pedida el {fmtDay(request.createdAt)}. Tu coach te confirmará día y hora.
            </Body>
            <Pressable accessibilityRole="button" onPress={cancelRequest} hitSlop={8}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted, textDecorationLine: 'underline' }}>Cancelar solicitud</Text>
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <Body muted style={{ fontSize: 13 }}>Agenda una evaluación con tu coach para medir composición corporal, perímetros y más. Los resultados aparecen aquí con su fecha.</Body>
            <Row style={{ flexWrap: 'wrap' }}>
              <Chip label="Presencial · Maipú" selected={mode === 'presencial'} onPress={() => setMode('presencial')} />
              <Chip label="Online" selected={mode === 'online'} onPress={() => setMode('online')} />
            </Row>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>Horario que prefieres</Text>
            <Row style={{ flexWrap: 'wrap' }}>{slots.map((x) => <Chip key={x} label={x} selected={when === x} onPress={() => setWhen(x)} />)}</Row>
            <Button title="Solicitar evaluación" onPress={askEvaluation} />
          </View>
        )}
        {!evaluations.length ? (
          <>
            <Pressable accessibilityRole="button" onPress={() => setShowSample((v) => !v)} hitSlop={8}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted, textDecorationLine: 'underline' }}>{showSample ? 'Ocultar ejemplo' : 'Ver cómo se ve una evaluación'}</Text>
            </Pressable>
            {showSample ? <EvaluationView list={sample} example /> : null}
          </>
        ) : null}
      </Card>

      <Card>
        <Label>Entrenamiento</Label>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>Objetivo principal</Text>
        <Row style={{ flexWrap: 'wrap' }}>{goals.map((g) => <Chip key={g} label={g} selected={profile.goal === g} onPress={() => set({ goal: g })} />)}</Row>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>Objetivo secundario</Text>
        <Row style={{ flexWrap: 'wrap' }}>
          {goals.filter((g) => g !== profile.goal).map((g) => <Chip key={g} label={g} selected={profile.secondaryGoal === g} onPress={() => set({ secondaryGoal: profile.secondaryGoal === g ? null : g })} />)}
        </Row>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>Experiencia</Text>
        <Row style={{ flexWrap: 'wrap' }}>{levels.map((l) => <Chip key={l} label={l} selected={profile.level === l} onPress={() => set({ level: l })} />)}</Row>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>Unidad de peso en el entrenamiento</Text>
        <Row style={{ flexWrap: 'wrap' }}>
          <Chip label="Kilos (kg)" selected={(profile.weightUnit ?? 'kg') === 'kg'} onPress={() => set({ weightUnit: 'kg' })} />
          <Chip label="Libras (lb)" selected={profile.weightUnit === 'lb'} onPress={() => set({ weightUnit: 'lb' })} />
        </Row>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>Equipo disponible</Text>
        <Row style={{ flexWrap: 'wrap' }}>{equipments.map((x) => <Chip key={x} label={x} selected={profile.equipment === x} onPress={() => set({ equipment: x })} />)}</Row>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Stepper label="Minutos por sesión" value={String(profile.minutesPerSession)} onDown={() => set({ minutesPerSession: Math.max(20, profile.minutesPerSession - 5) })} onUp={() => set({ minutesPerSession: profile.minutesPerSession + 5 })} onSet={(n) => n !== null && set({ minutesPerSession: n })} min={20} max={240} decimals={false} />
        </View>
      </Card>

      <Card>
        <Label>Molestias o lesiones</Label>
        <Body muted style={{ fontSize: 13 }}>Te avisamos cuando un ejercicio cargue estas zonas.</Body>
        <Row style={{ flexWrap: 'wrap' }}>{zones.map((z) => <Chip key={z} label={z} selected={profile.injuries.includes(z)} onPress={() => toggleZone(z)} />)}</Row>
      </Card>

      <Body muted style={{ fontSize: 12, textAlign: 'center' }}>Tus datos se guardan solo en este teléfono. Racha {Constants.expoConfig?.version ?? ''} · EST. 2026</Body>
    </Screen>
  );
}

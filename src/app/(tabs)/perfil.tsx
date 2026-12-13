import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Body, Button, Card, Chip, H1, Label, Row, Screen, Stepper, fmtDay, fmtKg } from '../../components/ui';
import { resetState, setState, uid, useStore } from '../../data/store';
import { router } from 'expo-router';
import type { Goal, Level, Measurement, Profile } from '../../data/types';
import { fonts, useTheme } from '../../theme';
import { confirmAction } from '../../components/confirm';

const goals: Goal[] = ['Hipertrofia', 'Fuerza', 'Recomposición / pérdida de grasa', 'Resistencia muscular', 'Potencia / atlético', 'Salud general'];
const levels: Level[] = ['principiante', 'intermedio', 'avanzado'];
const zones = ['hombro', 'rodilla', 'zona lumbar', 'codo', 'muñeca'];
const equipments: Profile['equipment'][] = ['gimnasio completo', 'gimnasio básico', 'casa'];
const methods: Measurement['method'][] = ['manual', 'bioimpedancia', 'pliegues', 'otro'];

export default function Perfil() {
  const t = useTheme();
  const profile = useStore((s) => s.profile);
  const measurements = useStore((s) => s.measurements);
  const last = [...measurements].sort((a, b) => b.date - a.date)[0];
  const [w, setW] = useState(last?.weightKg ?? 75);
  const [fat, setFat] = useState<number | null>(last?.bodyFatPct ?? null);
  const [method, setMethod] = useState<Measurement['method']>('manual');
  const [adding, setAdding] = useState(false);

  if (!profile) return null;

  const set = (p: Partial<Profile>) => setState((s) => (s.profile ? { profile: { ...s.profile, ...p } } : {}));
  const toggleZone = (z: string) => set({ injuries: profile.injuries.includes(z) ? profile.injuries.filter((x) => x !== z) : [...profile.injuries, z] });

  const saveMeasurement = () => {
    setState((s) => ({ measurements: [...s.measurements, { id: uid('med'), date: Date.now(), weightKg: w, bodyFatPct: fat, method }] }));
    setAdding(false);
  };

  const removeMeasurement = (m: Measurement) =>
    confirmAction('¿Borrar esta medición?', `${fmtKg(m.weightKg)} kg del ${fmtDay(m.date)}`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: () => setState((s) => ({ measurements: s.measurements.filter((x) => x.id !== m.id) })) },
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

      <Card>
        <Label>Mediciones</Label>
        {adding ? (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Stepper label="Peso (kg)" value={fmtKg(w)} onDown={() => setW((x) => Math.max(30, x - 0.1))} onUp={() => setW((x) => x + 0.1)} />
              <Stepper label="% grasa (opcional)" value={fat === null ? '—' : fmtKg(fat)} onDown={() => setFat((x) => (x === null || x <= 3 ? null : x - 0.5))} onUp={() => setFat((x) => (x === null ? 18 : x + 0.5))} />
            </View>
            <Row style={{ flexWrap: 'wrap' }}>{methods.map((m) => <Chip key={m} label={m} selected={method === m} onPress={() => setMethod(m)} />)}</Row>
            <Button title="Guardar medición" onPress={saveMeasurement} />
            <Button title="Cancelar" kind="ghost" onPress={() => setAdding(false)} />
          </View>
        ) : (
          <Button title="+ Nueva medición" kind="secondary" onPress={() => setAdding(true)} />
        )}
        {[...measurements].sort((a, b) => b.date - a.date).slice(0, 10).map((m) => (
          <Pressable key={m.id} onLongPress={() => removeMeasurement(m)} accessibilityHint="Mantén presionado para borrar">
            <Row style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
              <Body muted style={{ fontSize: 13 }}>{fmtDay(m.date)}</Body>
              <Body>
                {fmtKg(m.weightKg)} kg{m.bodyFatPct !== null ? ` · ${fmtKg(m.bodyFatPct)} %` : ''}
              </Body>
            </Row>
          </Pressable>
        ))}
        <Stepper
          label="Peso objetivo (kg)"
          value={profile.targetWeightKg ? fmtKg(profile.targetWeightKg) : '—'}
          onDown={() => set({ targetWeightKg: Math.max(30, (profile.targetWeightKg ?? w) - 0.5) })}
          onUp={() => set({ targetWeightKg: (profile.targetWeightKg ?? w) + 0.5 })}
        />
      </Card>

      <Card>
        <Label>Datos</Label>
        <TextInput value={profile.name} onChangeText={(name) => set({ name })} placeholder="Nombre" placeholderTextColor={t.pending} style={input} accessibilityLabel="Nombre" />
        <TextInput
          value={profile.heightCm ? String(profile.heightCm) : ''}
          onChangeText={(v) => set({ heightCm: Number(v.replace(/\D/g, '')) || null })}
          placeholder="Estatura (cm)"
          keyboardType="number-pad"
          placeholderTextColor={t.pending}
          style={input}
          accessibilityLabel="Estatura en centímetros"
        />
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
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>Equipo disponible</Text>
        <Row style={{ flexWrap: 'wrap' }}>{equipments.map((x) => <Chip key={x} label={x} selected={profile.equipment === x} onPress={() => set({ equipment: x })} />)}</Row>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Stepper label="Minutos por sesión" value={String(profile.minutesPerSession)} onDown={() => set({ minutesPerSession: Math.max(20, profile.minutesPerSession - 5) })} onUp={() => set({ minutesPerSession: profile.minutesPerSession + 5 })} />
        </View>
      </Card>

      <Card>
        <Label>Molestias o lesiones</Label>
        <Body muted style={{ fontSize: 13 }}>Te avisamos cuando un ejercicio cargue estas zonas.</Body>
        <Row style={{ flexWrap: 'wrap' }}>{zones.map((z) => <Chip key={z} label={z} selected={profile.injuries.includes(z)} onPress={() => toggleZone(z)} />)}</Row>
      </Card>

      <Body muted style={{ fontSize: 12, textAlign: 'center' }}>Tus datos se guardan solo en este teléfono. Racha · EST. 2026</Body>
    </Screen>
  );
}

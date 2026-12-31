import { Text, TextInput, View } from 'react-native';
import { goals } from '../../catalog/goals';
import type { Level, Profile } from '../../data/types';
import { ageFrom } from '../../domain/nutrition';
import { fonts, useTheme } from '../../theme';
import { Chip, Label, Row, Stepper, fmtKg } from '../ui';

const levels: Level[] = ['principiante', 'intermedio', 'avanzado'];
const zones = ['hombro', 'rodilla', 'zona lumbar', 'codo', 'muñeca'];

export const birthFromAge = (age: number) => `${new Date().getFullYear() - age}-07-01`;

// Datos de un alumno. Se usa al crearlo y en los ajustes de su ficha.
export function AthleteForm({ profile, onChange, weight }: { profile: Profile; onChange: (p: Partial<Profile>) => void; weight: number }) {
  const t = useTheme();
  const age = ageFrom(profile.birthDate) ?? 30;
  const height = profile.heightCm ?? 170;
  const target = profile.targetWeightKg ?? weight;
  const setAge = (n: number) => onChange({ birthDate: birthFromAge(Math.min(90, Math.max(14, n))) });
  const setHeight = (n: number) => onChange({ heightCm: Math.min(230, Math.max(120, n)) });
  const sub = { fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted };
  return (
    <View style={{ gap: 10 }}>
      <Label>Nombre</Label>
      <TextInput
        value={profile.name}
        onChangeText={(name) => onChange({ name })}
        placeholder="Nombre"
        placeholderTextColor={t.pending}
        accessibilityLabel="Nombre"
        style={{ fontFamily: fonts.bodyMedium, fontSize: 16, color: t.text, backgroundColor: t.bg, borderColor: t.line, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 48 }}
      />
      <Text style={sub}>Objetivo</Text>
      <Row style={{ flexWrap: 'wrap' }}>{goals.map((g) => <Chip key={g} label={g} selected={profile.goal === g} onPress={() => onChange({ goal: g })} />)}</Row>
      <Text style={sub}>Experiencia</Text>
      <Row style={{ flexWrap: 'wrap' }}>{levels.map((l) => <Chip key={l} label={l} selected={profile.level === l} onPress={() => onChange({ level: l })} />)}</Row>
      <Text style={sub}>Sexo</Text>
      <Row style={{ flexWrap: 'wrap' }}>
        {(['hombre', 'mujer', 'otro'] as const).map((x) => <Chip key={x} label={x} selected={profile.sex === x} onPress={() => onChange({ sex: profile.sex === x ? null : x })} />)}
      </Row>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stepper label="Edad" value={String(age)} onDown={() => setAge(age - 1)} onUp={() => setAge(age + 1)} onSet={(n) => n !== null && setAge(n)} min={14} max={90} decimals={false} />
        <Stepper label="Estatura (cm)" value={String(height)} onDown={() => setHeight(height - 1)} onUp={() => setHeight(height + 1)} onSet={(n) => n !== null && setHeight(n)} min={120} max={230} decimals={false} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stepper label="Peso objetivo (kg)" value={fmtKg(target)} onDown={() => onChange({ targetWeightKg: Math.max(30, target - 0.5) })} onUp={() => onChange({ targetWeightKg: target + 0.5 })} onSet={(n) => n !== null && onChange({ targetWeightKg: n })} min={30} max={300} />
      </View>
      <Text style={sub}>Molestias o lesiones</Text>
      <Row style={{ flexWrap: 'wrap' }}>
        {zones.map((z) => <Chip key={z} label={z} selected={profile.injuries.includes(z)} onPress={() => onChange({ injuries: profile.injuries.includes(z) ? profile.injuries.filter((x) => x !== z) : [...profile.injuries, z] })} />)}
      </Row>
    </View>
  );
}

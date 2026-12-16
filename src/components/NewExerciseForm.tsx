import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Body, Button, Chip, Label, Row, Screen } from './ui';
import type { Equipment, Exercise, LoadType } from '../catalog/exercises';
import { muscleGroups, muscles } from '../catalog/muscles';
import { setState, uid } from '../data/store';
import { fonts, useTheme } from '../theme';

const equipments: Equipment[] = ['barra', 'mancuernas', 'máquina', 'polea', 'peso corporal', 'kettlebell'];
const loadTypes: LoadType[] = ['externa', 'peso corporal', 'peso corporal + lastre', 'asistida'];

// Formulario para crear un ejercicio propio. Se usa en Ejercicios y al buscar uno que no existe.
export function NewExerciseForm({ initialName = '', onSaved }: { initialName?: string; onSaved: (ex: Exercise) => void }) {
  const t = useTheme();
  const [name, setName] = useState(initialName);
  const [equipment, setEquipment] = useState<Equipment>('máquina');
  const [kind, setKind] = useState<Exercise['kind']>('aislamiento');
  const [loadType, setLoadType] = useState<LoadType>('externa');
  const [principal, setPrincipal] = useState<string | null>(null);
  const [secondary, setSecondary] = useState<string[]>([]);

  const save = () => {
    if (!name.trim() || !principal) return;
    const ex: Exercise = {
      id: uid('ej'),
      name: name.trim(),
      pattern: kind === 'aislamiento' ? 'aislamiento' : 'empuje horizontal',
      equipment,
      kind,
      loadType,
      stepKg: equipment === 'mancuernas' ? 2 : equipment === 'máquina' ? 5 : 2.5,
      bilateralDumbbells: equipment === 'mancuernas' || undefined,
      muscles: [
        { muscle: principal, role: 'principal', factor: 100 },
        ...secondary.filter((m) => m !== principal).map((m) => ({ muscle: m, role: 'secundario' as const, factor: 50 })),
      ],
      custom: true,
    };
    setState((s) => ({ customExercises: [...s.customExercises, ex] }));
    onSaved(ex);
  };

  return (
    <Screen padTop={false}>
      <Label>Nombre</Label>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Ej: Remo en máquina Hammer"
        placeholderTextColor={t.pending}
        accessibilityLabel="Nombre del ejercicio"
        style={{ fontFamily: fonts.bodyMedium, fontSize: 17, color: t.text, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, height: 52 }}
      />
      <Label>Equipo</Label>
      <Row style={{ flexWrap: 'wrap' }}>{equipments.map((e) => <Chip key={e} label={e} selected={equipment === e} onPress={() => setEquipment(e)} />)}</Row>
      <Label>Tipo</Label>
      <Row>
        <Chip label="Compuesto" selected={kind === 'compuesto'} onPress={() => setKind('compuesto')} />
        <Chip label="Aislamiento" selected={kind === 'aislamiento'} onPress={() => setKind('aislamiento')} />
      </Row>
      <Label>Carga</Label>
      <Row style={{ flexWrap: 'wrap' }}>{loadTypes.map((l) => <Chip key={l} label={l} selected={loadType === l} onPress={() => setLoadType(l)} />)}</Row>

      <Label>Músculo principal</Label>
      <MuscleChips selected={principal ? [principal] : []} onToggle={(m) => setPrincipal(m)} />

      <Label>Músculos secundarios (cuentan 50 %, lo ajustas después)</Label>
      <MuscleChips selected={secondary} disabled={principal} onToggle={(m) => setSecondary((s) => (s.includes(m) ? s.filter((x) => x !== m) : [...s, m]))} />

      <Button title="Guardar ejercicio" disabled={!name.trim() || !principal} onPress={save} />
      {!principal ? <Body muted style={{ fontSize: 13, textAlign: 'center' }}>Elige nombre y músculo principal para guardar.</Body> : null}
    </Screen>
  );
}

function MuscleChips({ selected, onToggle, disabled }: { selected: string[]; onToggle: (id: string) => void; disabled?: string | null }) {
  const t = useTheme();
  return (
    <View style={{ gap: 10 }}>
      {muscleGroups.map((g) => (
        <View key={g} style={{ gap: 6 }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>{g}</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            {muscles.filter((m) => m.group === g && m.id !== disabled).map((m) => (
              <Chip key={m.id} label={m.name} selected={selected.includes(m.id)} onPress={() => onToggle(m.id)} />
            ))}
          </Row>
        </View>
      ))}
    </View>
  );
}

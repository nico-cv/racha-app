import { useState } from 'react';
import { router } from 'expo-router';
import { Text, TextInput, View } from 'react-native';
import { AthleteTag } from '../../components/AthleteTag';
import { Body, Button, Card, Chip, Label, Row, Screen, Stepper, fmtDay, fmtKg } from '../../components/ui';
import { SELF, getAthlete, getState, setState, uid } from '../../data/store';
import type { Evaluation, EvaluationMode, Measurement } from '../../data/types';
import { latestBodyWeight } from '../../domain/training';
import { fonts, useTheme } from '../../theme';

type NumKey = 'bodyFatPct' | 'muscleMassKg' | 'visceralFat' | 'waistCm' | 'hipCm' | 'armCm' | 'thighCm' | 'restingHr';

// start = desde dónde parte el botón + si no hay una evaluación anterior.
const fields: { key: NumKey; label: string; start: number; step: number; min: number; max: number }[] = [
  { key: 'bodyFatPct', label: 'Grasa (%)', start: 20, step: 0.5, min: 3, max: 60 },
  { key: 'muscleMassKg', label: 'Masa muscular (kg)', start: 30, step: 0.5, min: 10, max: 80 },
  { key: 'visceralFat', label: 'Grasa visceral', start: 7, step: 1, min: 1, max: 40 },
  { key: 'restingHr', label: 'Pulso en reposo', start: 65, step: 1, min: 30, max: 140 },
  { key: 'waistCm', label: 'Cintura (cm)', start: 80, step: 0.5, min: 40, max: 200 },
  { key: 'hipCm', label: 'Cadera (cm)', start: 95, step: 0.5, min: 40, max: 200 },
  { key: 'armCm', label: 'Brazo (cm)', start: 32, step: 0.5, min: 15, max: 70 },
  { key: 'thighCm', label: 'Muslo (cm)', start: 55, step: 0.5, min: 25, max: 110 },
];
const methods: Measurement['method'][] = ['pliegues', 'bioimpedancia', 'otro'];

export default function NuevaEvaluacion() {
  const t = useTheme();
  const [prev] = useState(() => [...getState().evaluations].sort((a, b) => b.date - a.date)[0] ?? null);
  const [mode, setMode] = useState<EvaluationMode>(() => getState().evaluationRequest?.mode ?? 'presencial');
  const [method, setMethod] = useState<Measurement['method']>(prev?.method ?? 'pliegues');
  const [weight, setWeight] = useState(() => latestBodyWeight(getState()) ?? 70);
  const [v, setV] = useState<Partial<Record<NumKey, number | null>>>({});
  const [notes, setNotes] = useState('');

  const save = () => {
    const num = (k: NumKey) => v[k] ?? null;
    const date = Date.now();
    const ev: Evaluation = {
      id: uid('ev'), date, mode, method: num('bodyFatPct') === null ? undefined : method,
      coach: getAthlete(SELF).profile?.name || 'Coach', weightKg: weight,
      bodyFatPct: num('bodyFatPct'), muscleMassKg: num('muscleMassKg'), visceralFat: num('visceralFat'), waistCm: num('waistCm'),
      hipCm: num('hipCm'), armCm: num('armCm'), thighCm: num('thighCm'), restingHr: num('restingHr'), notes: notes.trim(),
    };
    setState((s) => ({
      evaluations: [...s.evaluations, ev],
      evaluationRequest: null,
      // El peso y la grasa también pasan a su curva de mediciones.
      measurements: [...s.measurements, { id: uid('med'), date, weightKg: weight, bodyFatPct: ev.bodyFatPct, method: ev.method ?? 'otro' }],
    }));
    router.back();
  };

  return (
    <Screen padTop={false}>
      <AthleteTag />
      <Row>
        <Chip label="Presencial" selected={mode === 'presencial'} onPress={() => setMode('presencial')} />
        <Chip label="Online" selected={mode === 'online'} onPress={() => setMode('online')} />
      </Row>
      <Card>
        <Label>Mediciones</Label>
        <Body muted style={{ fontSize: 13 }}>Solo el peso es obligatorio. Deja en — lo que no midas.{prev ? ` El valor anterior es del ${fmtDay(prev.date)}.` : ''}</Body>
        <Stepper label="Peso (kg)" value={fmtKg(weight)} onDown={() => setWeight((w) => Math.max(30, w - 0.1))} onUp={() => setWeight((w) => w + 0.1)} onSet={(n) => n !== null && setWeight(n)} min={30} max={300} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {fields.map((f) => {
            const cur = v[f.key] ?? null;
            const before = prev?.[f.key] ?? null;
            const set = (n: number | null) => setV((x) => ({ ...x, [f.key]: n === null ? null : Math.min(f.max, Math.max(f.min, n)) }));
            const base = before ?? f.start;
            return (
              <View key={f.key} style={{ width: '48%', flexGrow: 1 }}>
                <Stepper label={before !== null ? `${f.label} · antes ${fmtKg(before)}` : f.label} value={cur === null ? '—' : fmtKg(cur)} onDown={() => set(cur === null ? base : cur - f.step)} onUp={() => set(cur === null ? base : cur + f.step)} onSet={set} min={f.min} max={f.max} />
              </View>
            );
          })}
        </View>
        {v.bodyFatPct ? (
          <>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>¿Cómo mediste la grasa?</Text>
            <Row style={{ flexWrap: 'wrap' }}>{methods.map((m) => <Chip key={m} label={m} selected={method === m} onPress={() => setMethod(m)} />)}</Row>
          </>
        ) : null}
      </Card>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        placeholder="Nota (opcional): conclusiones y qué viene ahora"
        placeholderTextColor={t.pending}
        multiline
        accessibilityLabel="Nota de la evaluación"
        style={{ fontFamily: fonts.body, fontSize: 15, color: t.text, backgroundColor: t.surface, minHeight: 80, textAlignVertical: 'top', borderWidth: 1, borderColor: t.line, borderRadius: 14, padding: 12 }}
      />
      <Button title="Guardar evaluación" onPress={save} />
    </Screen>
  );
}

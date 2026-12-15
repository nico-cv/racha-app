import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Body, Button, Card, Chip, Label, Row, Screen, fmtDay, fmtKg } from '../../components/ui';
import { confirmAction } from '../../components/confirm';
import { getState, setState, uid } from '../../data/store';
import type { CardioType, LoggedCardio } from '../../data/types';
import { cardioPace, cardioTypes, distanceCardio, sportCardio } from '../../domain/training';
import { fonts, useTheme } from '../../theme';

const num = (v: string) => {
  const n = Number(v.replace(',', '.'));
  return v.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null;
};
const stamp = () => Date.now();
const str = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n).replace('.', ','));

// Anotar un cardio o deporte en la bitácora. Solo tipo y minutos son necesarios.
export default function RegistroCardio() {
  const t = useTheme();
  const p = useLocalSearchParams<{ id?: string; type?: string; plannedId?: string; minutes?: string; seconds?: string; date?: string }>();
  const [existing] = useState<LoggedCardio | undefined>(() => getState().cardioLog.find((l) => l.id === p.id));
  const measured = Number(p.seconds) || 0;
  const [type, setType] = useState<CardioType>(existing?.type ?? ((p.type as CardioType) || 'Trote'));
  const [minutes, setMinutes] = useState(existing ? String(existing.minutes) : measured ? String(Math.max(1, Math.round(measured / 60))) : p.minutes || '30');
  const [km, setKm] = useState(str(existing?.km));
  const [kcal, setKcal] = useState(str(existing?.kcal));
  const [hr, setHr] = useState(str(existing?.avgHr));
  const [result, setResult] = useState(existing?.result ?? '');
  const [note, setNote] = useState(existing?.note ?? '');

  const seconds = existing?.seconds ?? (measured || null);
  const mins = num(minutes) ?? 0;
  const pace = cardioPace(mins, seconds && Math.round(seconds / 60) === Math.round(mins) ? seconds : null, num(km));
  const input = { fontFamily: fonts.bodyMedium, fontSize: 16, color: t.text, borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 12, height: 48 };

  const save = () => {
    const entry: LoggedCardio = {
      id: existing?.id ?? (p.plannedId ? `${p.plannedId}@${uid('cl')}` : uid('cl')),
      date: existing?.date ?? (Number(p.date) || stamp()),
      type,
      minutes: Math.max(1, Math.round(mins)),
      plannedId: existing?.plannedId ?? (p.plannedId || null),
      seconds: seconds && Math.round(seconds / 60) === Math.round(mins) ? seconds : null,
      km: num(km),
      kcal: num(kcal),
      avgHr: num(hr),
      result: result.trim(),
      note: note.trim(),
    };
    setState((s) => ({ cardioLog: existing ? s.cardioLog.map((l) => (l.id === entry.id ? entry : l)) : [...s.cardioLog, entry] }));
    router.back();
  };

  const remove = () =>
    confirmAction('¿Borrar este registro?', 'Se quita de la bitácora.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          setState((s) => ({ cardioLog: s.cardioLog.filter((l) => l.id !== existing?.id) }));
          router.back();
        },
      },
    ]);

  const field = (label: string, value: string, set: (v: string) => void, hint?: string) => (
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{label}</Text>
      <TextInput value={value} onChangeText={set} keyboardType="decimal-pad" inputMode="decimal" placeholder={hint ?? 'opcional'} placeholderTextColor={t.pending} accessibilityLabel={label} style={input} />
    </View>
  );

  return (
    <Screen>
      <Text style={{ fontFamily: fonts.display, fontSize: 28, color: t.text }}>{existing ? 'Editar registro' : `Anotar ${type.toLowerCase()}`}</Text>
      {!existing && Number(p.date) ? <Body muted style={{ fontSize: 13 }}>Para el {fmtDay(Number(p.date))}</Body> : null}
      {measured ? <Body muted style={{ fontSize: 13 }}>Medido con el reloj: {Math.floor(measured / 60)} min {measured % 60} s.</Body> : null}

      <Card>
        <Label>Tipo</Label>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>
          {cardioTypes.map((c) => <Chip key={c} label={c} selected={type === c} onPress={() => setType(c)} />)}
        </Row>
      </Card>

      <Card>
        <Label>Datos (todo opcional salvo los minutos)</Label>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {field('Minutos', minutes, setMinutes, '30')}
          {field('Calorías (kcal)', kcal, setKcal)}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {distanceCardio.includes(type) ? field('Distancia (km)', km, setKm) : null}
          {field('Pulso promedio (lpm)', hr, setHr)}
        </View>
        {pace ? (
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text }}>
            Velocidad promedio {fmtKg(pace.kmh)} km/h · ritmo {pace.pace} min/km
          </Text>
        ) : null}
        {sportCardio.includes(type) ? (
          <View style={{ gap: 4 }}>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>Resultado</Text>
            <TextInput value={result} onChangeText={setResult} placeholder="Ej: ganamos 6-4 6-3, empate 2-2" placeholderTextColor={t.pending} accessibilityLabel="Resultado" style={input} />
          </View>
        ) : null}
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>Comentario</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            multiline
            placeholder="Cómo te sentiste, ruta, clima, molestias…"
            placeholderTextColor={t.pending}
            accessibilityLabel="Comentario"
            style={[input, { height: 90, paddingTop: 10, textAlignVertical: 'top' }]}
          />
        </View>
      </Card>

      <Button title="Guardar en la bitácora" onPress={save} />
      {existing ? <Button title="Borrar registro" kind="ghost" onPress={remove} /> : null}
    </Screen>
  );
}

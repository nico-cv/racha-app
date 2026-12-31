import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useStore } from '../../data/store';
import { adherence, alertsFor, e1rmTrends, weekShift, weekTonnage } from '../../domain/coach';
import { loggedVolumeSince, startOfWeek } from '../../domain/training';
import { fmtNum, fmtWeight, toUnit, useUnit } from '../../domain/units';
import { brand, fonts, useTheme } from '../../theme';
import { BodyMap } from '../BodyMap';
import { Body, Button, Card, Label, Row, fmtDay, fmtKg } from '../ui';
import { Sparkline, TextLink } from './bits';

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  const t = useTheme();
  return (
    <Card style={{ width: '48%', flexGrow: 1, gap: 2, padding: 14 }}>
      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{label}</Text>
      <Text style={{ fontFamily: fonts.display, fontSize: 22, color: t.text }}>{value}</Text>
      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{hint}</Text>
    </Card>
  );
}

const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmtKg(Math.abs(n))}`;

export function AthleteSummary({ onWeek }: { onWeek: () => void }) {
  const t = useTheme();
  const s = useStore((x) => x);
  const unit = useUnit();
  const week = startOfWeek();
  const alerts = alertsFor(s);
  const adh = adherence(s);
  const med = [...s.measurements].sort((a, b) => b.date - a.date);
  const old = med.find((m) => m.date < weekShift(week, -3)) ?? med[med.length - 1];
  const fat = med.find((m) => m.bodyFatPct !== null);
  const ton = weekTonnage(s, week);
  const tonPrev = weekTonnage(s, weekShift(week, -1));
  const trends = e1rmTrends(s).slice(0, 5);
  const target = s.profile?.targetWeightKg;
  const volume = loggedVolumeSince(s, week);
  const priority = s.program?.priorityGroups ?? [];

  return (
    <>
      {alerts.length ? (
        <Card style={{ borderColor: brand.orange, borderWidth: 1.5, gap: 6 }}>
          <Label>{alerts.length === 1 ? '1 alerta' : `${alerts.length} alertas`}</Label>
          {alerts.map((a) => <Body key={a} style={{ fontSize: 14 }}>• {a}</Body>)}
        </Card>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat label="Adherencia · 4 semanas" value={adh.pct === null ? '—' : `${adh.pct} %`} hint={adh.expected ? `${adh.done} de ${adh.expected} sesiones` : 'Sin sesiones aún'} />
        <Stat label={target ? `Peso · objetivo ${fmtKg(target)} kg` : 'Peso'} value={med[0] ? `${fmtKg(med[0].weightKg)} kg` : '—'} hint={med.length > 1 ? `${signed(med[0].weightKg - old.weightKg)} kg desde ${fmtDay(old.date)}` : 'Una sola medición'} />
        <Stat label={fat ? `Grasa · ${fat.method}` : 'Grasa'} value={fat ? `${fmtKg(fat.bodyFatPct!)} %` : '—'} hint={fat ? fmtDay(fat.date) : 'Sin medir'} />
        <Stat label="Tonelaje de la semana" value={`${fmtNum(Math.round(toUnit(ton, unit)))} ${unit}`} hint={tonPrev ? `Semana pasada: ${fmtNum(Math.round(toUnit(tonPrev, unit)))} ${unit}` : 'Sin semana anterior'} />
      </View>

      <Row style={{ gap: 10 }}>
        <Button title="+ Evaluación" kind="secondary" style={{ flex: 1 }} onPress={() => router.push('/alumno/evaluacion')} />
        <Button title="Ajustar semana" style={{ flex: 1.2 }} onPress={onWeek} />
      </Row>

      <Card>
        <Label>1RM estimado · 8 semanas</Label>
        {trends.map((x) => (
          <Row key={x.exerciseId} style={{ justifyContent: 'space-between' }}>
            <Body style={{ flex: 1, fontSize: 14 }}>{x.name}</Body>
            <Sparkline points={x.points} falling={x.falling} />
            <Text style={{ fontFamily: fonts.displayBold, fontSize: 15, color: t.text, minWidth: 66, textAlign: 'right' }}>{fmtWeight(x.last, unit)} {unit}</Text>
          </Row>
        ))}
        {!trends.length ? <Body muted style={{ fontSize: 13 }}>Aparece con las primeras sesiones registradas.</Body> : null}
      </Card>

      <Card>
        <Label>Volumen hecho esta semana</Label>
        <BodyMap volume={volume} />
        {priority.map((g) => {
          const v = volume.find((x) => x.group === g);
          return <Body key={g} style={{ fontSize: 13 }}>{g} (prioridad): {fmtKg(v?.total ?? 0)} series, {fmtKg(v?.direct ?? 0)} directas</Body>;
        })}
        <TextLink label="Ver progreso completo" onPress={() => router.push('/progreso')} />
      </Card>

      {s.profile?.injuries.length ? (
        <Card>
          <Label>Molestias</Label>
          <Body>{s.profile.injuries.join(', ')}</Body>
        </Card>
      ) : null}
    </>
  );
}

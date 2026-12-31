import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AthleteTag } from '../components/AthleteTag';
import { BodyMap } from '../components/BodyMap';
import { CardioLogList } from '../components/CardioLogList';
import { GroupTonnageChart } from '../components/GroupTonnageChart';
import { Body, Card, Chip, Label, Pill, Row, Screen, fmtDay, fmtKg } from '../components/ui';
import { VolumeList } from '../components/VolumeList';
import { WeekFood } from '../components/WeekFood';
import { getState, useStore } from '../data/store';
import { bestE1rm, findExercise, loggedVolumeSince, plannedWeekVolume, sessionStats, startOfWeek } from '../domain/training';
import { brand, fonts, useTheme } from '../theme';

export default function Progreso() {
  const t = useTheme();
  const sessions = useStore((s) => s.sessions);
  const program = useStore((s) => s.program);
  const measurements = useStore((s) => s.measurements);
  const target = useStore((s) => s.profile?.targetWeightKg ?? null);
  const [weekOffset, setWeekOffset] = useState(0);
  const [mode, setMode] = useState<'hecho' | 'plan'>('hecho');
  const s = getState();

  const from = startOfWeek() - weekOffset * 7 * 86400000;
  const to = from + 7 * 86400000;
  const logged = loggedVolumeSince({ ...s, sessions: sessions.filter((x) => x.startedAt < to) }, from);
  const planned = plannedWeekVolume(s);
  const volume = mode === 'hecho' ? logged : planned;

  const finished = [...sessions].filter((x) => x.finishedAt && !x.skipped).sort((a, b) => b.startedAt - a.startedAt);

  // Mejores 1RM estimados por ejercicio
  const ids = [...new Set(finished.flatMap((x) => x.exercises.map((e) => e.exerciseId)))];
  const tops = ids
    .map((id) => ({ id, best: bestE1rm(s, id) }))
    .filter((x) => x.best > 0)
    .sort((a, b) => b.best - a.best)
    .slice(0, 6);

  const weights = [...measurements].sort((a, b) => a.date - b.date);
  const wMin = Math.min(...weights.map((m) => m.weightKg), target ?? Infinity);
  const wMax = Math.max(...weights.map((m) => m.weightKg), target ?? -Infinity);

  return (
    <Screen padTop={false}>
      <AthleteTag />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Volumen semanal</Label>
          <Row>
            <Chip label="Hecho" selected={mode === 'hecho'} onPress={() => setMode('hecho')} />
            <Chip label="Plan" selected={mode === 'plan'} onPress={() => setMode('plan')} />
          </Row>
        </Row>
        {mode === 'hecho' ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <Pressable accessibilityRole="button" onPress={() => setWeekOffset((w) => w + 1)} hitSlop={10}>
              <Text style={{ fontFamily: fonts.bodySemi, color: t.text, fontSize: 14 }}>‹ Anterior</Text>
            </Pressable>
            <Text style={{ fontFamily: fonts.bodySemi, color: t.muted, fontSize: 13 }}>
              {weekOffset === 0 ? 'Esta semana' : `Semana del ${fmtDay(from)}`}
            </Text>
            <Pressable accessibilityRole="button" disabled={weekOffset === 0} onPress={() => setWeekOffset((w) => Math.max(0, w - 1))} hitSlop={10}>
              <Text style={{ fontFamily: fonts.bodySemi, color: t.text, fontSize: 14, opacity: weekOffset === 0 ? 0.3 : 1 }}>Siguiente ›</Text>
            </Pressable>
          </Row>
        ) : null}
        <BodyMap volume={volume} />
        <VolumeList data={volume} priority={program?.priorityGroups} />
      </Card>

      <GroupTonnageChart />

      {tops.length ? (
        <Card>
          <Label>Mejores 1RM estimados</Label>
          {tops.map((x) => (
            <Pressable key={x.id} accessibilityRole="link" onPress={() => router.push(`/ejercicio/${x.id}`)}>
              <Row style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
                <Body style={{ flex: 1 }}>{findExercise(s, x.id)?.name}</Body>
                <Text style={{ fontFamily: fonts.displayBold, fontSize: 16, color: t.text }}>{fmtKg(x.best)} kg</Text>
              </Row>
            </Pressable>
          ))}
        </Card>
      ) : null}

      <WeekFood />

      {weights.length ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>Peso corporal</Label>
            {target ? <Pill label={`Meta ${fmtKg(target)} kg`} tone="orange" /> : null}
          </Row>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 30, color: t.text }}>{fmtKg(weights[weights.length - 1].weightKg)} kg</Text>
            {weights.length > 1 ? (
              <Body muted style={{ fontSize: 13 }}>
                {weights[weights.length - 1].weightKg - weights[0].weightKg >= 0 ? '+' : ''}
                {fmtKg(weights[weights.length - 1].weightKg - weights[0].weightKg)} kg desde {fmtDay(weights[0].date)}
              </Body>
            ) : null}
          </Row>
          {weights.length > 1 ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 70, gap: 4 }}>
              {weights.slice(-16).map((m) => (
                <View key={m.id} style={{ flex: 1, borderRadius: 3, backgroundColor: brand.aqua, height: `${20 + ((m.weightKg - wMin) / Math.max(0.1, wMax - wMin)) * 80}%` }} />
              ))}
            </View>
          ) : null}
          <Pressable accessibilityRole="link" onPress={() => router.back()}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted, textDecorationLine: 'underline' }}>Anotar nueva medición en Perfil</Text>
          </Pressable>
        </Card>
      ) : null}

      <Label>Historial</Label>
      {finished.length ? (
        finished.slice(0, 30).map((x) => {
          const st = sessionStats(s, x);
          return (
            <Card key={x.id} onPress={() => router.push(`/resumen/${x.id}`)} accessibilityLabel={`Ver ${x.name}`}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: t.text }}>{x.name}</Text>
                <Body muted style={{ fontSize: 13 }}>{fmtDay(x.startedAt)}</Body>
              </Row>
              <Body muted style={{ fontSize: 13 }}>
                {st.sets} series · {st.minutes} min{x.rating ? ` · ${x.rating}/5` : ''}
              </Body>
            </Card>
          );
        })
      ) : (
        <Body muted>Cuando termines tu primera sesión, aparece aquí.</Body>
      )}

      <Label>Bitácora de cardio</Label>
      <CardioLogList />
    </Screen>
  );
}

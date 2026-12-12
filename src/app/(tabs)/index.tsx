import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { RachaMark } from '../../components/RachaMark';
import { Body, Button, Card, H1, H2, Label, Pill, Row, Screen, fmtDay } from '../../components/ui';
import { getState, setState, useStore } from '../../data/store';
import { findExercise, newLoggedSession, nextPlannedSession, startOfWeek, trainedDays, weekSessions } from '../../domain/training';
import { brand, fonts, useTheme } from '../../theme';

export default function Hoy() {
  const t = useTheme();
  const profile = useStore((s) => s.profile);
  const program = useStore((s) => s.program);
  const sessions = useStore((s) => s.sessions);
  const state = getState();
  const next = nextPlannedSession(state);
  const days = trainedDays(state);
  const open = sessions.find((s) => !s.finishedAt);
  const weekStart = startOfWeek();
  const doneThisWeek = sessions.filter((s) => s.finishedAt && s.startedAt >= weekStart).length;
  const target = profile?.daysPerWeek ?? weekSessions(program).length;
  const last = [...sessions].filter((s) => s.finishedAt).sort((a, b) => b.startedAt - a.startedAt)[0];

  const start = (plannedId: string | null) => {
    const s = getState();
    const planned = weekSessions(s.program).find((x) => x.id === plannedId) ?? null;
    const ls = newLoggedSession(s, planned);
    setState((st) => ({ sessions: [...st.sessions, ls] }));
    router.push(`/sesion/${ls.id}`);
  };

  const [now] = useState(() => Date.now());
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const dayStart = weekStart + i * 86400000;
    const trained = sessions.some((s) => s.finishedAt && s.startedAt >= dayStart && s.startedAt < dayStart + 86400000);
    const isToday = now >= dayStart && now < dayStart + 86400000;
    return { label: ['L', 'M', 'M', 'J', 'V', 'S', 'D'][i], trained, isToday };
  });

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row>
          <RachaMark size={30} />
          <Text style={{ fontFamily: fonts.display, fontSize: 16, letterSpacing: 2.5, color: t.text }}>RACHA</Text>
        </Row>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>Día {days + 1}</Text>
      </Row>

      <H1>Hola{profile?.name ? `, ${profile.name}` : ''}.</H1>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Esta semana</Label>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>{doneThisWeek} de {target} sesiones</Text>
        </Row>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {weekDays.map((d, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <View style={{ width: '100%', height: 30, borderRadius: 8, backgroundColor: d.trained ? (d.isToday ? brand.orange : brand.aqua) : t.line, borderWidth: d.isToday && !d.trained ? 2 : 0, borderColor: brand.orange }} />
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: t.muted }}>{d.label}</Text>
            </View>
          ))}
        </View>
      </Card>

      {open ? (
        <Card style={{ borderColor: brand.aqua, borderWidth: 2 }}>
          <Label>Sesión en curso</Label>
          <H2>{open.name}</H2>
          <Body muted>Empezaste {fmtDay(open.startedAt)}. Puedes seguir donde quedaste.</Body>
          <Button title="Continuar sesión" onPress={() => router.push(`/sesion/${open.id}`)} />
        </Card>
      ) : next ? (
        <Card>
          <Label>Hoy toca</Label>
          <H2>{next.name}</H2>
          <View style={{ gap: 4 }}>
            {next.exercises.map((pe) => {
              const ex = findExercise(state, pe.exerciseId);
              const work = pe.sets.filter((x) => x.type === 'efectiva');
              const f = work[0];
              return (
                <Row key={pe.id} style={{ justifyContent: 'space-between' }}>
                  <Body style={{ flex: 1 }}>{ex?.name ?? pe.exerciseId}</Body>
                  <Body muted style={{ fontSize: 13 }}>{work.length} × {f ? `${f.repsMin}–${f.repsMax}` : '—'}</Body>
                </Row>
              );
            })}
          </View>
          <Button title="Empezar sesión" onPress={() => start(next.id)} style={{ marginTop: 6 }} />
        </Card>
      ) : (
        <Card>
          <H2>Sin rutina todavía</H2>
          <Body muted>Arma tu rutina en la pestaña Rutina.</Body>
          <Button title="Ir a Rutina" kind="secondary" onPress={() => router.push('/rutina')} />
        </Card>
      )}

      {weekSessions(program).length > 1 && !open ? (
        <View style={{ gap: 8 }}>
          <Label>Otra sesión</Label>
          <Row style={{ flexWrap: 'wrap' }}>
            {weekSessions(program).filter((x) => x.id !== next?.id).map((x) => (
              <Button key={x.id} title={x.name} kind="secondary" onPress={() => start(x.id)} style={{ minHeight: 44 }} />
            ))}
            <Button title="Sesión libre" kind="ghost" onPress={() => start(null)} />
          </Row>
        </View>
      ) : null}

      {last ? (
        <Card onPress={() => router.push(`/resumen/${last.id}`)} accessibilityLabel="Ver última sesión">
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>Última sesión</Label>
            <Pill label={fmtDay(last.startedAt)} tone="muted" />
          </Row>
          <Body>{last.name}</Body>
        </Card>
      ) : null}
    </Screen>
  );
}

import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { RachaMark } from '../../components/RachaMark';
import { Body, Button, Card, H1, H2, Label, Pill, Row, Screen, fmtDay } from '../../components/ui';
import { getState, setState, uid, useStore } from '../../data/store';
import { dayNames } from '../../components/WeekCalendar';
import { findExercise, newLoggedSession, nextPlannedSession, programPosition, startOfWeek, trainedDays, weekSessions } from '../../domain/training';
import { brand, fonts, useTheme } from '../../theme';

export default function Hoy() {
  const t = useTheme();
  const profile = useStore((s) => s.profile);
  const program = useStore((s) => s.program);
  const sessions = useStore((s) => s.sessions);
  const state = getState();
  const next = nextPlannedSession(state);
  const pos = programPosition(state);
  const days = trainedDays(state);
  const open = sessions.find((s) => !s.finishedAt);
  const cardioLog = useStore((s) => s.cardioLog);
  const todayIdx = (new Date().getDay() + 6) % 7;
  const todayStr = new Date().toDateString();
  const cardioToday = (program?.cardio ?? []).filter((c) => c.day === todayIdx);
  const cardioDone = (id: string) => cardioLog.some((l) => l.id.startsWith(id + '@') && new Date(l.date).toDateString() === todayStr);
  const nextLabel = next && next.day !== null && next.day !== todayIdx ? `Próxima · ${dayNames[next.day].toLowerCase()}` : 'Hoy toca';
  const restToday = !!next && next.day !== null && next.day !== todayIdx;
  const weekStart = startOfWeek();
  const doneThisWeek = sessions.filter((s) => s.finishedAt && s.startedAt >= weekStart).length;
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
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>{doneThisWeek} {doneThisWeek === 1 ? 'entrenamiento' : 'entrenamientos'}</Text>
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

      {restToday && !open ? (
        <Body muted>Hoy es día de descanso en tu rutina. Si quieres igual puedes entrenar.</Body>
      ) : null}

      {cardioToday.map((c) => (
        <Card key={c.id} style={{ borderColor: brand.orange, borderStyle: 'dashed', borderWidth: 1.5 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View>
              <Label>Cardio de hoy</Label>
              <H2>{c.type} · {c.minutes} min</H2>
            </View>
            {cardioDone(c.id) ? (
              <Pill label="Hecho" tone="orange" />
            ) : (
              <Button title="Hecho" kind="secondary" onPress={() => setState((s) => ({ cardioLog: [...s.cardioLog, { id: `${c.id}@${uid('cl')}`, date: Date.now(), type: c.type, minutes: c.minutes }] }))} />
            )}
          </Row>
        </Card>
      ))}

      {open ? (
        <Card style={{ borderColor: brand.aqua, borderWidth: 2 }}>
          <Label>Entrenamiento en curso</Label>
          <H2>{open.name}</H2>
          <Body muted>Empezaste {fmtDay(open.startedAt)}. Puedes seguir donde quedaste.</Body>
          <Button title="Continuar" onPress={() => router.push(`/sesion/${open.id}`)} />
        </Card>
      ) : next ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>{nextLabel}</Label>
            {pos ? (
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>
                Microciclo {pos.micro} de {pos.total} · sesión {pos.inMicro + 1} de {pos.perMicro}
              </Text>
            ) : null}
          </Row>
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
          {pos?.finished ? <Body muted style={{ fontSize: 13 }}>Terminaste el mesociclo. Puedes seguir con esta rutina o crear el siguiente.</Body> : null}
        </Card>
      ) : (
        <View style={{ gap: 12 }}>
          <Card onPress={() => start(null)} accessibilityLabel="Empezar entrenamiento" style={{ backgroundColor: brand.aqua, borderColor: brand.aqua }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 24, color: brand.ink }}>Empezar entrenamiento</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 14, color: brand.ink }}>Anota ejercicios y series sobre la marcha. Al terminar puedes guardarlo como rutina.</Text>
          </Card>
          <Card onPress={() => router.push('/crear-rutina')} accessibilityLabel="Crear rutina">
            <H2>Crear rutina</H2>
            <Body muted>Define tu microciclo (días, músculos prioritarios, objetivo) y tu mesociclo.</Body>
          </Card>
        </View>
      )}

      {next && !open ? (
        <View style={{ gap: 8 }}>
          <Label>Otra opción</Label>
          <Row style={{ flexWrap: 'wrap' }}>
            {weekSessions(program).filter((x) => x.id !== next.id).map((x) => (
              <Button key={x.id} title={x.name} kind="secondary" onPress={() => start(x.id)} style={{ minHeight: 44 }} />
            ))}
            <Button title="Entrenamiento libre" kind="ghost" onPress={() => start(null)} />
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

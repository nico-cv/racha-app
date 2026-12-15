import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { FoodToday } from '../../components/FoodToday';
import { RachaMark } from '../../components/RachaMark';
import { Body, Button, Card, H1, H2, Label, Pill, Row, Screen, fmtDay, fmtKg } from '../../components/ui';
import { updatePlannedSession } from '../../data/program';
import { getState, setState, uid, useStore } from '../../data/store';
import type { PlannedSession } from '../../data/types';
import { effectiveDay, findExercise, lastMarks, newLoggedSession, nextPlannedSession, programPosition, startOfWeek, trainedDays, weekSessions } from '../../domain/training';
import { brand, fonts, useTheme } from '../../theme';
import { fmtWeight, useUnit } from '../../domain/units';

const shortDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export default function Hoy() {
  const t = useTheme();
  const profile = useStore((s) => s.profile);
  const program = useStore((s) => s.program);
  const sessions = useStore((s) => s.sessions);
  const cardioLog = useStore((s) => s.cardioLog);
  const reschedules = useStore((s) => s.reschedules);
  const [now] = useState(() => Date.now());
  const [moving, setMoving] = useState(false);
  const unit = useUnit();
  void reschedules;
  const state = getState();
  const next = nextPlannedSession(state);
  const pos = programPosition(state);
  const days = trainedDays(state);
  const open = sessions.find((s) => !s.finishedAt);
  const weekStart = startOfWeek();
  const last = [...sessions].filter((s) => s.finishedAt && !s.skipped).sort((a, b) => b.startedAt - a.startedAt)[0];
  const todayIdx = (new Date(now).getDay() + 6) % 7;
  const todayStr = new Date(now).toDateString();
  const trainedToday = sessions.some((x) => x.finishedAt && !x.skipped && new Date(x.startedAt).toDateString() === todayStr);
  const cardioToday = (program?.cardio ?? []).filter((c) => c.day === todayIdx);
  const nextDay = next ? effectiveDay(state, next) : null;
  const isToday = !!next && (nextDay === null || nextDay === todayIdx);
  // Si hoy no toca nada, no se muestra la próxima: se pregunta si quiere entrenar igual.
  const others = weekSessions(program).filter((x) => !(isToday && x.id === next?.id));

  const start = (plannedId: string | null) => {
    const s = getState();
    const planned = weekSessions(s.program).find((x) => x.id === plannedId) ?? null;
    const ls = newLoggedSession(s, planned);
    setState((st) => ({ sessions: [...st.sessions, ls] }));
    router.push(`/sesion/${ls.id}`);
  };

  const skip = (ps: PlannedSession) =>
    setState((st) => ({
      sessions: [...st.sessions, { id: uid('ls'), plannedSessionId: ps.id, name: ps.name, startedAt: Date.now(), finishedAt: Date.now(), skipped: true, rating: null, note: '', exercises: [] }],
    }));

  const moveTo = (ps: PlannedSession, day: number) => {
    setState((st) => ({ reschedules: [...st.reschedules.filter((r) => !(r.plannedId === ps.id && r.weekStart === weekStart)), { plannedId: ps.id, weekStart, day }] }));
    setMoving(false);
  };

  // Estado de cada día de la semana: un segmento por entrenamiento (planificado o hecho).
  type Seg = 'done' | 'today' | 'planned' | 'missed' | 'skipped';
  const plan = weekSessions(program);
  const weekLogs = sessions.filter((x) => x.finishedAt && x.startedAt >= weekStart && x.startedAt < weekStart + 7 * 86400000);
  const dayOfTs = (ts: number) => Math.floor((ts - weekStart) / 86400000);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const segs: Seg[] = [];
    const used = new Set<string>();
    for (const ps of plan.filter((x) => effectiveDay(state, x) === i)) {
      const done = weekLogs.find((l) => !l.skipped && l.plannedSessionId === ps.id && dayOfTs(l.startedAt) === i);
      const skipped = weekLogs.some((l) => l.skipped && l.plannedSessionId === ps.id);
      if (done) used.add(done.id);
      segs.push(done ? 'done' : skipped ? 'skipped' : i < todayIdx ? 'missed' : i === todayIdx ? 'today' : 'planned');
    }
    for (const l of weekLogs) if (!l.skipped && !used.has(l.id) && dayOfTs(l.startedAt) === i) segs.push('done');
    const dayCardio = (program?.cardio ?? []).filter((c) => c.day === i);
    const cardioDone = cardioLog.some((l) => dayOfTs(l.date) === i);
    return { label: ['L', 'M', 'M', 'J', 'V', 'S', 'D'][i], date: new Date(weekStart + i * 86400000 + 43200000).getDate(), segs, isToday: i === todayIdx, cardio: cardioDone ? 'done' : dayCardio.length ? 'planned' : null };
  });
  const weekDone = weekDays.reduce((n, d) => n + d.segs.filter((x) => x === 'done').length, 0);
  const weekTotal = Math.max(plan.length, weekDone);
  const segStyle = (x: Seg) =>
    x === 'done'
      ? { backgroundColor: brand.aqua }
      : x === 'today'
        ? { borderWidth: 2, borderColor: brand.orange }
        : x === 'planned'
          ? { borderWidth: 1.5, borderColor: brand.aqua }
          : x === 'skipped'
            ? { backgroundColor: 'rgba(255,74,28,0.28)', borderWidth: 1, borderColor: brand.orange }
            : { borderWidth: 1.5, borderColor: brand.orange, borderStyle: 'dashed' as const };
  const legend: { label: string; seg: Seg | 'rest' }[] = [
    { label: 'Hecho', seg: 'done' },
    { label: 'Hoy', seg: 'today' },
    { label: 'Planificado', seg: 'planned' },
    { label: 'No realizado', seg: 'skipped' },
    { label: 'Pasó sin hacer', seg: 'missed' },
    { label: 'Descanso', seg: 'rest' },
  ];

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

      <Card style={{ gap: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Esta semana</Label>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>
            {weekDone} de {weekTotal} {weekTotal === 1 ? 'entrenamiento' : 'entrenamientos'}
          </Text>
        </Row>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {weekDays.map((d, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
              <View style={{ width: '100%', height: 30, gap: 2 }}>
                {d.segs.length ? (
                  d.segs.map((x, k) => <View key={k} style={[{ flex: 1, borderRadius: 7 }, segStyle(x)]} />)
                ) : (
                  <View style={{ flex: 1, borderRadius: 7, backgroundColor: t.line, opacity: 0.45 }} />
                )}
              </View>
              <View style={{ height: 5, alignItems: 'center', justifyContent: 'center' }}>
                {d.cardio ? (
                  <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: d.cardio === 'done' ? brand.orange : 'transparent', borderWidth: 1, borderColor: brand.orange }} />
                ) : null}
              </View>
              <Text style={{ fontFamily: d.isToday ? fonts.bodyBold : fonts.bodySemi, fontSize: 11, color: d.isToday ? brand.orange : t.muted }}>
                {d.label} {d.date}
              </Text>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 4 }}>
          {legend.map((l) => (
            <View key={l.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={[{ width: 12, height: 9, borderRadius: 3 }, l.seg === 'rest' ? { backgroundColor: t.line, opacity: 0.6 } : segStyle(l.seg)]} />
              <Text style={{ fontFamily: fonts.body, fontSize: 10, color: t.muted }}>{l.label}</Text>
            </View>
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: brand.orange }} />
            <Text style={{ fontFamily: fonts.body, fontSize: 10, color: t.muted }}>Cardio</Text>
          </View>
        </View>
      </Card>

      {open ? (
        <Card style={{ borderColor: brand.aqua, borderWidth: 2 }}>
          <Label>Entrenamiento en curso</Label>
          <H2>{open.name}</H2>
          <Body muted>Empezaste {fmtDay(open.startedAt)}. Puedes seguir donde quedaste.</Body>
          <Button title="Continuar" onPress={() => router.push(`/sesion/${open.id}`)} />
        </Card>
      ) : next && isToday ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>Hoy toca</Label>
            {pos ? <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>Semana {pos.micro} de {pos.total}</Text> : null}
          </Row>

          <Row style={{ gap: 8 }}>
            <TextInput
              value={next.name}
              onChangeText={(name) => updatePlannedSession(next.id, (s) => ({ ...s, name }))}
              accessibilityLabel="Nombre del entrenamiento"
              style={{ flex: 1, fontFamily: fonts.display, fontSize: 24, color: t.text, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: t.line }}
            />
            <Feather name="edit-2" size={16} color={t.muted} />
          </Row>

          <View style={{ gap: 6 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: t.muted }}>EJERCICIO</Text>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: t.muted }}>ÚLTIMA MARCA</Text>
            </Row>
            {next.exercises.map((pe) => {
              const ex = findExercise(state, pe.exerciseId);
              const m = lastMarks(state, pe.exerciseId);
              const delta = m && m.dKg !== null ? (m.dKg !== 0 ? `${m.dKg > 0 ? '+' : '−'}${fmtWeight(Math.abs(m.dKg), unit)} ${unit}` : m.dReps ? `${m.dReps > 0 ? '+' : ''}${m.dReps} rep` : '=') : null;
              const up = m && ((m.dKg ?? 0) > 0 || ((m.dKg ?? 0) === 0 && (m.dReps ?? 0) > 0));
              const down = m && ((m.dKg ?? 0) < 0 || ((m.dKg ?? 0) === 0 && (m.dReps ?? 0) < 0));
              return (
                <Row key={pe.id} style={{ justifyContent: 'space-between' }}>
                  <Body style={{ flex: 1 }}>{ex?.name ?? pe.exerciseId}</Body>
                  {m ? (
                    <Row style={{ gap: 6 }}>
                      <Text style={{ fontFamily: fonts.displayBold, fontSize: 14, color: t.text }}>{fmtWeight(m.kg, unit)}×{m.reps}</Text>
                      {delta ? (
                        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: up ? brand.aquaStrong : down ? brand.orange : t.muted, minWidth: 44, textAlign: 'right' }}>{delta}</Text>
                      ) : null}
                    </Row>
                  ) : (
                    <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.pending }}>primera vez</Text>
                  )}
                </Row>
              );
            })}
            {!next.exercises.length ? <Body muted>Sin ejercicios todavía.</Body> : null}
          </View>

          <Button title="Empezar sesión" onPress={() => start(next.id)} style={{ marginTop: 6 }} />
          <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Link label="Editar ejercicios" onPress={() => router.push(`/editar-sesion/${next.id}`)} />
            <Link label="Cambiar de día" onPress={() => setMoving(!moving)} />
            <Link label="No realizado" onPress={() => skip(next)} />
          </Row>
          {moving ? (
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>Mover solo esta semana a:</Text>
              <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                {shortDays.map((d, i) =>
                  i === nextDay ? null : (
                    <Pressable key={d} accessibilityRole="button" onPress={() => moveTo(next, i)} style={{ paddingHorizontal: 12, height: 36, borderRadius: 18, borderWidth: 1, borderColor: t.line, justifyContent: 'center', opacity: i < todayIdx ? 0.4 : 1 }}>
                      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>{d}</Text>
                    </Pressable>
                  ),
                )}
              </Row>
            </View>
          ) : null}
        </Card>
      ) : next ? null : (
        <Card onPress={() => router.push('/crear-rutina')} accessibilityLabel="Crear rutina">
          <H2>Crear rutina</H2>
          <Body muted>Arma tu semana en un calendario: entrenamientos, cardio y deportes.</Body>
        </Card>
      )}

      {!open ? (
        <View style={{ gap: 10 }}>
          {others.length ? (
            <>
              <Label>{isToday ? '¿Prefieres otro entrenamiento hoy?' : '¿Quieres entrenar hoy?'}</Label>
              {!isToday ? <Body muted style={{ fontSize: 13 }}>{trainedToday ? 'Ya entrenaste hoy. Si quieres, puedes hacer otro.' : 'Hoy es descanso en tu rutina. Si quieres, elige uno.'}</Body> : null}
              {others.map((x) => (
                <Card key={x.id} onPress={() => start(x.id)} accessibilityLabel={`Empezar ${x.name}`} style={{ paddingVertical: 12 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: t.text }}>{x.name}</Text>
                      <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }} numberOfLines={1}>
                        {x.exercises.map((pe) => findExercise(state, pe.exerciseId)?.name).filter(Boolean).join(' · ') || 'Sin ejercicios'}
                      </Text>
                    </View>
                    <Feather name="play" size={18} color={t.text} />
                  </Row>
                </Card>
              ))}
            </>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => start(null)}
            style={({ pressed }) => ({ alignSelf: 'center', flexDirection: 'row', gap: 8, height: 44, paddingHorizontal: 20, borderRadius: 22, borderWidth: 1.5, borderColor: brand.orange, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
          >
            <Feather name="plus" size={16} color={brand.orange} />
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text }}>Entrenamiento personalizado</Text>
          </Pressable>
        </View>
      ) : null}

      {cardioToday.length ? <Label>Cardio de hoy</Label> : null}
      {cardioToday.map((c) => {
        const done = cardioLog.filter((l) => (l.plannedId === c.id || l.id.startsWith(c.id + '@')) && new Date(l.date).toDateString() === todayStr).pop();
        return (
          <Card key={c.id} style={{ borderColor: brand.orange, borderStyle: 'dashed', borderWidth: 1.5, gap: 8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <H2>{c.type} · {c.minutes} min</H2>
              {done ? <Pill label="Hecho" tone="orange" /> : null}
            </Row>
            {done ? (
              <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/cardio/registro', params: { id: done.id } })}>
                <Body muted style={{ fontSize: 13 }}>
                  {[`${done.minutes} min`, done.km ? `${fmtKg(done.km)} km` : null, done.kcal ? `${done.kcal} kcal` : null, done.result || null].filter(Boolean).join(' · ')}
                  {done.note ? ` · "${done.note}"` : ''} · editar
                </Body>
              </Pressable>
            ) : (
              <Row style={{ gap: 8 }}>
                <Button title="Empezar" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/cardio/hacer', params: { type: c.type, plannedId: c.id, minutes: String(c.minutes) } })} />
                <Button title="Anotar" kind="secondary" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/cardio/registro', params: { type: c.type, plannedId: c.id, minutes: String(c.minutes) } })} />
              </Row>
            )}
          </Card>
        );
      })}
      <Row style={{ justifyContent: 'center', gap: 20 }}>
        <Pressable accessibilityRole="button" onPress={() => router.push('/cardio')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 6 }}>
          <Feather name="activity" size={15} color={t.muted} />
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, textDecorationLine: 'underline' }}>{cardioToday.length ? 'Otro cardio' : 'Hacer cardio'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/cronometro')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 6 }}>
          <Feather name="clock" size={15} color={t.muted} />
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, textDecorationLine: 'underline' }}>Cronómetro</Text>
        </Pressable>
      </Row>

      <FoodToday />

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

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={6} style={{ paddingVertical: 6 }}>
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, textDecorationLine: 'underline' }}>{label}</Text>
    </Pressable>
  );
}

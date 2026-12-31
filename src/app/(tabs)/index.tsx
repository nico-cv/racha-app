import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { DayCard } from '../../components/DayCard';
import { FoodToday } from '../../components/FoodToday';
import { RachaMark } from '../../components/RachaMark';
import { Body, Button, Card, H1, H2, Label, Pill, Row, Screen, fmtDay, fmtKg } from '../../components/ui';
import { updatePlannedSession } from '../../data/program';
import { getState, setState, useStore } from '../../data/store';
import type { PlannedSession } from '../../data/types';
import { effectiveDay, findExercise, lastMarks, nextPlannedSession, programPosition, startOfWeek, trainedDays, weekSessions } from '../../domain/training';
import { brand, fonts, useTheme } from '../../theme';
import { fmtWeight, useUnit } from '../../domain/units';
import { skipSession, startSession } from '../../domain/actions';
import { lastReviewNote } from '../../domain/coach';
import { weekView, type SessionStatus } from '../../domain/week';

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
  const [openDay, setOpenDay] = useState<number | null>(null);
  const unit = useUnit();
  void reschedules;
  const state = getState();
  const next = nextPlannedSession(state);
  const coachNote = lastReviewNote(state);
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

  const start = (plannedId: string | null) => startSession(plannedId);
  const skip = (ps: PlannedSession) => skipSession(ps);

  const moveTo = (ps: PlannedSession, day: number) => {
    setState((st) => ({ reschedules: [...st.reschedules.filter((r) => !(r.plannedId === ps.id && r.weekStart === weekStart)), { plannedId: ps.id, weekStart, day }] }));
    setMoving(false);
  };

  // Semana: lo planificado queda en su día; lo hecho fuera del plan se suma aparte.
  const week = weekView(state, weekStart, todayIdx);
  const segStyle = (x: SessionStatus) =>
    x === 'done'
      ? { backgroundColor: brand.aqua }
      : x === 'today'
        ? { borderWidth: 2, borderColor: brand.aqua, backgroundColor: 'rgba(133,206,209,0.18)' }
        : x === 'planned'
          ? { borderWidth: 1.5, borderColor: brand.aqua }
          : x === 'skipped'
            ? { backgroundColor: t.line }
            : { borderWidth: 1.5, borderColor: brand.orange, borderStyle: 'dashed' as const };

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

      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Esta semana</Label>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>
            {week.done} de {week.total} {week.total === 1 ? 'entrenamiento' : 'entrenamientos'}
          </Text>
        </Row>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {week.days.map((d) => {
            const segs: SessionStatus[] = [...d.planned.map((x) => x.status), ...d.extra.map(() => 'done' as const)];
            const isT = d.idx === todayIdx;
            const cardioDone = d.cardio.some((c) => c.status === 'done');
            return (
              <Pressable
                key={d.idx}
                accessibilityRole="button"
                accessibilityLabel={`Ver ${shortDays[d.idx]} ${new Date(d.date).getDate()}`}
                onPress={() => setOpenDay(d.idx)}
                style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 5, paddingVertical: 6, paddingHorizontal: 3, borderRadius: 12, backgroundColor: isT ? 'rgba(255,74,28,0.10)' : 'transparent', borderWidth: isT ? 1.5 : 0, borderColor: brand.orange, opacity: pressed ? 0.6 : 1 })}
              >
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: isT ? brand.orange : t.text }}>{['L', 'M', 'M', 'J', 'V', 'S', 'D'][d.idx]}</Text>
                <Text style={{ fontFamily: fonts.display, fontSize: 15, color: isT ? brand.orange : t.text }}>{new Date(d.date).getDate()}</Text>
                <View style={{ width: '100%', height: 24, gap: 2 }}>
                  {segs.length ? segs.map((x, k) => <View key={k} style={[{ flex: 1, borderRadius: 6 }, segStyle(x)]} />) : <View style={{ flex: 1 }} />}
                </View>
                <View style={{ width: '100%', height: 4, borderRadius: 2, backgroundColor: d.cardio.length && cardioDone ? brand.orange : 'transparent', borderWidth: d.cardio.length && !cardioDone ? 1 : 0, borderColor: brand.orange }} />
              </Pressable>
            );
          })}
        </View>
        <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>Toca un día para ver o registrar.</Text>
      </Card>
      <DayCard day={openDay === null ? null : (week.days[openDay] ?? null)} todayIdx={todayIdx} onClose={() => setOpenDay(null)} />

      {coachNote ? (
        <Card style={{ borderColor: t.currentBorder }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>Nota de tu coach</Label>
            <Pill label={fmtDay(coachNote.at)} tone="muted" />
          </Row>
          <Body>{coachNote.note}</Body>
        </Card>
      ) : null}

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

import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, Text, TextInput, View } from 'react-native';
import { updatePlannedSession } from '../../data/program';
import { setCoach, setState, uid, useStore } from '../../data/store';
import type { PlannedSession, PrescribedExercise } from '../../data/types';
import { startSession } from '../../domain/actions';
import { logFor, reviewExercise, weekShift, withLoad, copyProgram, type Compliance } from '../../domain/coach';
import { findExercise, startOfWeek, weekSessions } from '../../domain/training';
import { fmtWeight, useUnit } from '../../domain/units';
import { brand, fonts, useTheme } from '../../theme';
import { RenameModal } from '../RenameModal';
import { Body, Button, Card, H2, Label, Pill, Row, fmtDay } from '../ui';
import { TextLink } from './bits';

const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const statusLabel: Record<Compliance, string> = { cumplido: 'Cumplido', sobre: 'Sobre el plan', bajo: 'Bajo el plan', 'sin hacer': 'Sin hacer' };

// Semana del alumno: lo planificado contra lo que hizo, y el ajuste para la próxima vez.
export function AthleteWeek({ self }: { self: boolean }) {
  const t = useTheme();
  const s = useStore((x) => x);
  const [week, setWeek] = useState(() => startOfWeek());
  const [naming, setNaming] = useState(false);
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const thisWeek = startOfWeek();
  const current = week === thisWeek;
  const review = s.reviews.find((r) => r.weekStart === thisWeek);
  const open = s.sessions.find((x) => !x.finishedAt);
  const list = [...weekSessions(s.program)].sort((a, b) => (a.day ?? 9) - (b.day ?? 9) || (a.block ?? 1) - (b.block ?? 1));
  const draft = note ?? review?.note ?? '';

  if (!s.program || !list.length) {
    return (
      <Card>
        <H2>Todavía no hay rutina</H2>
        <Body muted>Ármala en el calendario o parte de una de tus plantillas.</Body>
        <Button title="Crear rutina" onPress={() => router.push('/crear-rutina?volver=1')} />
        <Button title="Usar una plantilla" kind="secondary" onPress={() => router.push('/alumno/plantillas?usar=1')} />
      </Card>
    );
  }

  const program = s.program;
  const finishReview = () => {
    setState((st) => ({ reviews: [...st.reviews.filter((r) => r.weekStart !== thisWeek), { id: review?.id ?? uid('rev'), at: Date.now(), weekStart: thisWeek, note: draft.trim() }] }));
    setNote(null);
  };

  return (
    <>
      <Row style={{ justifyContent: 'space-between' }}>
        <TextLink label="‹ Anterior" onPress={() => setWeek((w) => weekShift(w, -1))} />
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text }}>{current ? 'Esta semana' : `Semana del ${fmtDay(week)}`}</Text>
        <Pressable accessibilityRole="button" disabled={current} hitSlop={8} onPress={() => setWeek((w) => weekShift(w, 1))} style={{ paddingVertical: 6, opacity: current ? 0.3 : 1 }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, textDecorationLine: 'underline' }}>Siguiente ›</Text>
        </Pressable>
      </Row>

      {open ? (
        <Card style={{ borderColor: brand.aqua, borderWidth: 2 }}>
          <Label>Sesión en curso</Label>
          <H2>{open.name}</H2>
          <Button title="Continuar" onPress={() => router.push(`/sesion/${open.id}`)} />
        </Card>
      ) : null}

      {list.map((ps) => <SessionReview key={ps.id} ps={ps} week={week} canStart={current && !open} self={self} />)}

      <Card>
        <Label>Rutina</Label>
        <Button title="Abrir calendario" kind="secondary" onPress={() => router.push('/alumno/rutina')} />
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <TextLink label={saved ? 'Plantilla guardada ✓' : 'Guardar como plantilla'} onPress={() => !saved && setNaming(true)} />
          <TextLink label="Usar una plantilla" onPress={() => router.push('/alumno/plantillas?usar=1')} />
        </Row>
      </Card>

      <Card style={{ borderColor: review ? brand.aqua : t.line }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>{self ? 'Nota para ti' : `Nota para ${s.profile?.name || 'el alumno'}`}</Label>
          {review ? <Pill label={`Revisada ${fmtDay(review.at)}`} /> : null}
        </Row>
        <TextInput
          value={draft}
          onChangeText={setNote}
          placeholder="Qué cambia esta semana y en qué fijarse"
          placeholderTextColor={t.pending}
          multiline
          accessibilityLabel="Nota de la semana"
          style={{ fontFamily: fonts.body, fontSize: 15, color: t.text, minHeight: 80, textAlignVertical: 'top', borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 12 }}
        />
        <Button title={review ? 'Actualizar revisión' : 'Marcar semana revisada'} disabled={!!review && draft.trim() === review.note} onPress={finishReview} />
        <Body muted style={{ fontSize: 12 }}>{self ? 'La nota te aparece en Hoy.' : 'La nota queda en su historial.'} Los cambios de rutina y cargas se guardan al instante.</Body>
      </Card>

      <RenameModal
        visible={naming}
        title="Nombre de la plantilla"
        initial={program.name}
        cancelLabel="Cancelar"
        onClose={() => setNaming(false)}
        onSave={(name) => {
          setCoach((c) => ({ templates: [...c.templates, { id: uid('tpl'), name, createdAt: Date.now(), program: copyProgram(program) }] }));
          setNaming(false);
          setSaved(true);
        }}
      />
    </>
  );
}

function SessionReview({ ps, week, canStart, self }: { ps: PlannedSession; week: number; canStart: boolean; self: boolean }) {
  const t = useTheme();
  const s = useStore((x) => x);
  const log = logFor(s, ps, week);
  // Solo se sugiere sobre la última vez que hizo la sesión; una semana antigua es para mirar.
  const newer = !!log && s.sessions.some((l) => l.finishedAt && !l.skipped && l.plannedSessionId === ps.id && l.startedAt > log.startedAt);
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <H2>{ps.name}</H2>
          <Body muted style={{ fontSize: 13 }}>
            {log ? `Hecha ${fmtDay(log.startedAt)}${log.rating ? ` · se sintió ${log.rating} de 5` : ''}` : `${ps.day === null ? 'Sin día fijo' : dayNames[ps.day]} · ${week === startOfWeek() ? 'pendiente' : 'sin hacer'}`}
          </Body>
        </View>
        <TextLink label="Editar" onPress={() => router.push(`/editar-sesion/${ps.id}`)} />
      </Row>
      {log?.note ? <Body style={{ fontSize: 13 }}>“{log.note}”</Body> : null}
      {ps.exercises.map((pe) => <ExerciseRow key={pe.id} psId={ps.id} pe={pe} review={reviewExercise(findExercise(s, pe.exerciseId), pe, log)} done={!!log} suggest={!newer} loggedAt={log?.startedAt ?? 0} />)}
      {!ps.exercises.length ? <Body muted style={{ fontSize: 13 }}>Sin ejercicios.</Body> : null}
      {log ? (
        <TextLink label={log.coachComment ? 'Ver sesión y tu comentario' : 'Ver sesión y comentar'} onPress={() => router.push(`/resumen/${log.id}?coach=1`)} />
      ) : canStart ? (
        <Button title={self ? 'Empezar sesión' : 'Registrar sesión ahora'} kind="secondary" style={{ borderColor: t.line }} onPress={() => startSession(ps.id)} />
      ) : null}
    </Card>
  );
}

function ExerciseRow({ psId, pe, review, done, suggest, loggedAt }: { psId: string; pe: PrescribedExercise; review: ReturnType<typeof reviewExercise>; done: boolean; suggest: boolean; loggedAt: number }) {
  const t = useTheme();
  const s = useStore((x) => x);
  const unit = useUnit();
  const ex = findExercise(s, pe.exerciseId);
  const work = pe.sets.filter((x) => x.type === 'efectiva');
  const w = work[0];
  const top = Math.max(0, ...review.sets.map((x) => x.kg));
  // Carga ya fijada para la próxima vez (después de esta sesión).
  const nextKg = pe.loadSetAt && pe.loadSetAt > loggedAt ? (w?.kg ?? null) : null;
  const color = review.status === 'bajo' ? brand.orange : review.status === 'sin hacer' ? t.muted : brand.aquaStrong;
  const setLoad = (kg: number) => updatePlannedSession(psId, (p) => ({ ...p, exercises: p.exercises.map((x) => (x.id === pe.id ? withLoad(x, kg) : x)) }));

  return (
    <View style={{ gap: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: t.line }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ flex: 1, fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>{ex?.name ?? pe.exerciseId}</Text>
        {done ? <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color }}>{statusLabel[review.status]}</Text> : null}
      </Row>
      <Body muted style={{ fontSize: 13 }}>Plan: {w ? `${work.length} × ${w.repsMin}–${w.repsMax} · RIR ${w.rir}` : 'sin series efectivas'}</Body>
      {review.sets.length ? <Body style={{ fontSize: 13 }}>Hizo: {review.sets.map((x) => `${fmtWeight(x.kg, unit)}×${x.reps}`).join(' · ')} {unit}</Body> : null}
      {nextKg !== null ? (
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: brand.aquaStrong }}>Próxima vez: {fmtWeight(nextKg, unit)} {unit} ✓</Text>
      ) : suggest && review.suggestKg !== null ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setLoad(review.suggestKg!)}
          style={({ pressed }) => ({ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 12, borderRadius: 12, backgroundColor: t.current, borderWidth: 1, borderColor: t.currentBorder, opacity: pressed ? 0.7 : 1 })}
        >
          <Text style={{ flex: 1, fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>
            {review.suggestKg > top ? 'Subir' : 'Bajar'} a {fmtWeight(review.suggestKg, unit)} {unit}
          </Text>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: t.text }}>Aplicar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

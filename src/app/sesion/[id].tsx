import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AthleteTag } from '../../components/AthleteTag';
import { ExercisePicker } from '../../components/ExercisePicker';
import { RachaMark } from '../../components/RachaMark';
import { RenameModal } from '../../components/RenameModal';
import { SortableList } from '../../components/SortableList';
import { Body, Button, fmtClock, fmtDay } from '../../components/ui';
import type { Exercise } from '../../catalog/exercises';
import { getState, setState, useStore } from '../../data/store';
import type { LoggedExercise, LoggedSession, LoggedSet } from '../../data/types';
import { bestE1rm, copyExerciseToLibrary, defaultSets, e1rm, factorsFor, findExercise, lastSetsFor, latestBodyWeight, tonnageKg, renameExercise, trainedDays, weekSessions } from '../../domain/training';
import { fmtNum, fmtWeight, fromUnit, round1, stepFor, toUnit, useUnit } from '../../domain/units';
import { Theme, brand, fonts, useTheme } from '../../theme';
import { confirmAction } from '../../components/confirm';

// Un descanso de más de 15 minutos no se guarda: seguramente se olvidó la sesión abierta.
const MAX_REST_SEC = 15 * 60;
const ROW_H = 64;

type Rest = { at: number; ex: number; set: number };

// Nombre a mostrar: si el mismo ejercicio está repetido en la sesión, el segundo queda «Nombre (2)».
function labelAt(exercises: LoggedExercise[], i: number) {
  const id = exercises[i].exerciseId;
  const name = findExercise(getState(), id)?.name ?? id;
  const n = exercises.slice(0, i + 1).filter((e) => e.exerciseId === id).length;
  return n > 1 ? `${name} (${n})` : name;
}

export default function SesionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const program = useStore((s) => s.program);
  const t = useTheme();
  const st = useMemo(() => styles(t), [t]);
  const insets = useSafeAreaInsets();

  // null = vista de la rutina completa; un número = ese ejercicio abierto.
  const [exIndex, setExIndex] = useState<number | null>(null);
  const unit = useUnit();
  const [rest, setRest] = useState<Rest | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [picker, setPicker] = useState<'add' | 'swap' | null>(null);
  const [dragging, setDragging] = useState(false);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [day] = useState(() => trainedDays(getState()) + 1);

  useEffect(() => {
    const h = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(h);
  }, []);

  // El botón atrás de Android vuelve del ejercicio a la rutina, en vez de cerrar la sesión.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (exIndex === null) return false;
      setExIndex(null);
      return true;
    });
    return () => sub.remove();
  }, [exIndex]);

  const planned = useMemo(() => weekSessions(program).find((x) => x.id === session?.plannedSessionId), [program, session?.plannedSessionId]);

  if (!session) {
    return (
      <View style={[st.root, { padding: 24, paddingTop: insets.top + 24, gap: 12 }]}>
        <Body>No encontramos esta sesión.</Body>
        <Button title="Volver" onPress={() => router.back()} />
      </View>
    );
  }

  const exercises = session.exercises;

  const patchSession = (fn: (s: LoggedSession) => LoggedSession) =>
    setState((s) => ({ sessions: s.sessions.map((x) => (x.id === session.id ? fn(x) : x)) }));

  const patchExercise = (i: number, fn: (e: LoggedExercise) => LoggedExercise) =>
    patchSession((s) => ({ ...s, exercises: s.exercises.map((e, ei) => (ei === i ? fn(e) : e)) }));

  const logExercise = (ex: Exercise): LoggedExercise => {
    const s = getState();
    const last = lastSetsFor(s, ex.id, session.id);
    const work = last?.sets.filter((x) => x.type === 'efectiva') ?? [];
    return {
      exerciseId: ex.id,
      prescribedId: null,
      factors: factorsFor(s, ex),
      sets: defaultSets(ex).map((ps, i) => ({
        type: ps.type,
        kg: work[Math.min(i, work.length - 1)]?.kg ?? 0,
        reps: work[Math.min(i, work.length - 1)]?.reps ?? ps.repsMax,
        rir: ps.rir,
        doneAt: null,
      })),
    };
  };

  const onPick = (ex: Exercise) => {
    if (picker === 'add') {
      patchSession((s) => ({ ...s, exercises: [...s.exercises, logExercise(ex)] }));
    } else if (picker === 'swap' && exIndex !== null) {
      const old = exercises[exIndex];
      const fresh = logExercise(ex);
      patchExercise(exIndex, () => ({ ...fresh, prescribedId: old.prescribedId, sets: fresh.sets.length === old.sets.length ? fresh.sets : old.sets.map((x, i) => fresh.sets[i] ?? { ...x, doneAt: null }) }));
    }
    setPicker(null);
  };

  // Reordenar ejercicios: el descanso en curso sigue apuntando a su ejercicio.
  const moveExercise = (from: number, to: number) => {
    patchSession((s) => {
      const list = [...s.exercises];
      const [it] = list.splice(from, 1);
      list.splice(to, 0, it);
      return { ...s, exercises: list };
    });
    if (rest) {
      const order = exercises.map((_, i) => i);
      const [it] = order.splice(from, 1);
      order.splice(to, 0, it);
      setRest({ ...rest, ex: order.indexOf(rest.ex) });
    }
  };

  const finish = () => {
    const any = exercises.some((e) => e.sets.some((x) => x.doneAt));
    if (!any) {
      confirmAction('¿Descartar la sesión?', 'No marcaste ninguna serie como hecha.', [
        { text: 'Seguir entrenando', style: 'cancel' },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => {
            setState((s) => ({ sessions: s.sessions.filter((x) => x.id !== session.id) }));
            router.back();
          },
        },
      ]);
      return;
    }
    // Una sesión registrada para un día anterior queda con una hora de duración aproximada.
    patchSession((s) => ({ ...s, finishedAt: s.backdated ? s.startedAt + 3_600_000 : Date.now() }));
    router.replace({ pathname: '/resumen/[id]', params: { id: session.id, fin: '1' } });
  };

  const askFinish = () => {
    const pending = exercises.some((e) => e.sets.some((x) => !x.doneAt));
    if (!pending) return finish();
    confirmAction('¿Terminar la sesión?', 'Quedan series sin marcar como hechas. No se cuentan.', [
      { text: 'Seguir entrenando', style: 'cancel' },
      { text: 'Terminar', onPress: finish },
    ]);
  };

  const restSecs = rest ? Math.floor((now - rest.at) / 1000) : 0;

  const header = (
    <View style={st.top}>
      <RachaMark size={30} />
      <View style={{ flex: 1 }}>
        <Text style={st.muted13} numberOfLines={1}>
          {session.name}
          {exercises.length
            ? exIndex === null
              ? ` · ${exercises.length} ejercicio${exercises.length === 1 ? '' : 's'}`
              : ` · ejercicio ${Math.min(exIndex, exercises.length - 1) + 1} de ${exercises.length}`
            : ''}
        </Text>
        <Text style={st.brandLine}>RACHA · DÍA {day}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={st.muted12}>Sesión</Text>
        <Text style={st.clock}>{session.backdated ? fmtDay(session.startedAt) : fmtClock(Math.floor((now - session.startedAt) / 1000))}</Text>
      </View>
    </View>
  );

  const pickerModal = (
    <ExercisePicker
      visible={!!picker}
      title={picker === 'swap' ? 'Cambiar por…' : 'Agregar ejercicio'}
      suggestedIds={picker === 'swap' && exIndex !== null && exercises[exIndex] ? findExercise(getState(), exercises[exIndex].exerciseId)?.substitutes : undefined}
      onClose={() => setPicker(null)}
      onPick={onPick}
    />
  );

  const restTargetFor = (i: number) => {
    const e = exercises[i];
    if (!e) return 90;
    const p = planned?.exercises.find((x) => x.id === e.prescribedId);
    return p?.sets[0]?.restSec ?? (findExercise(getState(), e.exerciseId)?.kind === 'compuesto' ? 150 : 90);
  };

  // ——— Rutina completa: se elige el ejercicio y se reordena arrastrando ———
  if (exIndex === null || !exercises.length) {
    const allDone = exercises.length > 0 && exercises.every((e) => e.sets.every((x) => x.doneAt));
    return (
      <View style={[st.root, { paddingTop: insets.top }]}>
        {header}
        <ScrollView contentContainerStyle={[st.body, { paddingBottom: insets.bottom + 24 }]} scrollEnabled={!dragging}>
          <AthleteTag />
          <Text style={st.h1}>{session.name}</Text>
          {exercises.length ? (
            <Body muted style={{ fontSize: 13 }}>Toca un ejercicio para empezarlo. Arrastra desde ≡ para cambiar el orden.</Body>
          ) : (
            <Body muted>Agrega el primer ejercicio y anota tus series. Al terminar puedes guardarlo como rutina.</Body>
          )}
          {rest ? <RestBanner t={t} secs={restSecs} target={restTargetFor(rest.ex)} label={labelAt(exercises, rest.ex)} /> : null}
          <SortableList
            items={exercises}
            keyOf={(e, i) => `${e.exerciseId}-${e.prescribedId ?? ''}-${i}`}
            rowHeight={ROW_H}
            onMove={moveExercise}
            onDragChange={setDragging}
            renderRow={(e, i, handle, lifted) => {
              const done = e.sets.filter((x) => x.doneAt).length;
              const complete = done === e.sets.length;
              return (
                <View style={[st.exRow, complete && st.rowDone, lifted && { borderColor: t.currentBorder }]}>
                  <View {...handle} accessibilityRole="adjustable" accessibilityLabel={`Arrastrar ${labelAt(exercises, i)}`} style={[st.handle, handle.style]}>
                    <Feather name="menu" size={18} color={t.muted} />
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Abrir ${labelAt(exercises, i)}`} onPress={() => setExIndex(i)} style={({ pressed }) => [st.exRowMain, pressed && { opacity: 0.7 }]}>
                    <Text style={st.exNum}>{i + 1}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={st.exName} numberOfLines={1}>{labelAt(exercises, i)}</Text>
                      <Text style={st.muted12}>{done} de {e.sets.length} series</Text>
                    </View>
                    {complete ? <Feather name="check-circle" size={20} color={brand.aquaStrong} /> : <Feather name="chevron-right" size={20} color={t.muted} />}
                  </Pressable>
                </View>
              );
            }}
          />
          <Button title="+ Ejercicio" kind="secondary" onPress={() => setPicker('add')} />
          <Button title="Terminar sesión" kind={allDone ? 'primary' : 'ghost'} onPress={exercises.length ? askFinish : finish} />
        </ScrollView>
        {pickerModal}
      </View>
    );
  }

  // ——— Un ejercicio ———
  const idx = Math.min(exIndex, exercises.length - 1);
  const log = exercises[idx];
  const ex = findExercise(getState(), log.exerciseId);
  const pe = planned?.exercises.find((x) => x.id === log.prescribedId);
  const workPlan = pe?.sets.filter((x) => x.type === 'efectiva') ?? [];
  const restSec = restTargetFor(idx);
  const next = log.sets.findIndex((x) => !x.doneAt);
  const best = bestE1rm(getState(), log.exerciseId, session.id);
  const last = lastSetsFor(getState(), log.exerciseId, session.id);
  const bw = latestBodyWeight(getState());
  const isLast = idx === exercises.length - 1;
  const step = stepFor(ex?.stepKg || 1, unit);
  const kgLabel = `${unit}${ex?.bilateralDumbbells ? ' c/u' : ex?.loadType === 'asistida' ? ' asist.' : ex?.loadType === 'peso corporal + lastre' ? ' lastre' : ''}`;
  const title = labelAt(exercises, idx);

  const updateSet = (i: number, patch: Partial<LoggedSet>) =>
    patchExercise(idx, (e) => ({ ...e, sets: e.sets.map((x, si) => (si === i ? { ...x, ...patch } : x)) }));

  // Un solo toque: la serie queda hecha y empieza el descanso. El descanso anterior se guarda solo.
  const markDone = (i: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const at = Date.now();
    if (rest) {
      const secs = Math.round((at - rest.at) / 1000);
      if (secs <= MAX_REST_SEC) patchExercise(rest.ex, (e) => ({ ...e, sets: e.sets.map((x, si) => (si === rest.set ? { ...x, restSec: secs } : x)) }));
    }
    updateSet(i, { doneAt: at });
    setRest({ at, ex: idx, set: i });
  };
  // Mantener presionada una serie hecha la vuelve a dejar pendiente.
  const undoDone = (i: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateSet(i, { doneAt: null, restSec: null });
    if (rest?.ex === idx && rest.set === i) setRest(null);
  };

  const addSet = () => {
    const base = log.sets[log.sets.length - 1] ?? { type: 'efectiva' as const, kg: 0, reps: 10, rir: 2, doneAt: null };
    patchExercise(idx, (e) => ({ ...e, sets: [...e.sets, { ...base, type: 'efectiva', doneAt: null, restSec: null }] }));
  };
  const removeSet = (i: number) => {
    if (log.sets.length <= 1) return;
    patchExercise(idx, (e) => ({ ...e, sets: e.sets.filter((_, si) => si !== i) }));
    if (rest?.ex === idx) {
      if (rest.set === i) setRest(null);
      else if (rest.set > i) setRest({ ...rest, set: rest.set - 1 });
    }
  };
  const toggleType = (i: number) => updateSet(i, { type: log.sets[i].type === 'aprox' ? 'efectiva' : 'aprox' });

  const removeExercise = () =>
    confirmAction(`¿Borrar ${title}?`, 'Se quita de este entrenamiento con sus series anotadas.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          patchSession((s) => ({ ...s, exercises: s.exercises.filter((_, i) => i !== idx) }));
          if (rest?.ex === idx) setRest(null);
          else if (rest && rest.ex > idx) setRest({ ...rest, ex: rest.ex - 1 });
          setExIndex(exercises.length > 1 ? Math.max(0, idx - 1) : null);
        },
      },
    ]);

  // Copia el ejercicio a la biblioteca como «Nombre (2)», lo agrega justo debajo con las mismas cargas
  // y abre el editor del nombre.
  const copyExercise = () => {
    if (!ex) return;
    const lib = copyExerciseToLibrary(ex);
    const copy: LoggedExercise = { ...log, exerciseId: lib.id, prescribedId: null, sets: log.sets.map((x) => ({ ...x, doneAt: null, restSec: null })) };
    patchSession((s) => ({ ...s, exercises: [...s.exercises.slice(0, idx + 1), copy, ...s.exercises.slice(idx + 1)] }));
    if (rest && rest.ex > idx) setRest({ ...rest, ex: rest.ex + 1 });
    setExIndex(idx + 1);
    setRenaming({ id: lib.id, name: lib.name });
  };

  const goExercise = (i: number) => setExIndex(i);

  const loadFixed = !!last && !!pe?.loadSetAt && !!workPlan[0]?.kg && pe.loadSetAt > last.date && pe.loadSetAt <= session.startedAt;
  const planText = workPlan.length
    ? `${workPlan.length} × ${workPlan[0].repsMin}–${workPlan[0].repsMax} · RIR ${workPlan[0].rir} · ${restSec} s`
    : `${restSec} s descanso`;

  const exTonnage = log.sets.filter((x) => x.doneAt && x.type === 'efectiva').reduce((n, x) => n + tonnageKg(ex, x.kg, x.reps, bw), 0);
  let workN = 0;

  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      {header}

      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
        <View style={st.toolbar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Ver rutina completa" onPress={() => setExIndex(null)} hitSlop={6} style={st.toolBack}>
            <Feather name="list" size={18} color={t.text} />
            <Text style={st.toolBackText}>Rutina</Text>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <IconBtn t={t} icon="repeat" label="Cambiar ejercicio" onPress={() => setPicker('swap')} />
            <IconBtn t={t} icon="copy" label="Copiar ejercicio" onPress={copyExercise} />
            <IconBtn t={t} icon="trash-2" label="Borrar ejercicio" onPress={removeExercise} danger />
          </View>
        </View>

        <View style={{ gap: 4 }}>
          <View style={st.titleRow}>
            <IconBtn t={t} icon="chevron-left" label="Ejercicio anterior" onPress={() => goExercise(idx - 1)} disabled={idx === 0} />
            <Pressable style={{ flex: 1 }} accessibilityRole="link" onPress={() => router.push(`/ejercicio/${log.exerciseId}`)}>
              <Text style={[st.h1, { textAlign: 'center' }]} numberOfLines={2}>{title}</Text>
            </Pressable>
            <IconBtn t={t} icon="chevron-right" label="Ejercicio siguiente" onPress={() => goExercise(idx + 1)} disabled={isLast} />
          </View>
          <Text style={[st.planText, { textAlign: 'center', maxWidth: undefined }]}>{planText}</Text>
        </View>

        {pe?.notes ? (
          <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderRadius: 12, backgroundColor: t.current, borderWidth: 1, borderColor: t.currentBorder }}>
            <Feather name="message-circle" size={16} color={t.text} style={{ marginTop: 2 }} />
            <Text style={{ flex: 1, fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: t.text }}>{pe.notes}</Text>
          </View>
        ) : null}

        {rest && rest.ex !== idx ? <RestBanner t={t} secs={restSecs} target={restTargetFor(rest.ex)} label={labelAt(exercises, rest.ex)} /> : null}

        <View style={{ gap: 6 }}>
          <View style={[st.setRow, { minHeight: 18 }]}>
            <Text style={[st.head, { width: 30, flex: 0 }]}>Serie</Text>
            <Text style={[st.head, { flex: 1.3 }]}>{kgLabel}</Text>
            <Text style={st.head}>Reps</Text>
            <Text style={st.head}>RIR</Text>
            <Text style={[st.head, { width: 54, flex: 0 }]}>Ton. {unit}</Text>
            <View style={{ width: 30 }} />
          </View>
          {log.sets.map((x, i) => {
            const isNext = i === next;
            const aprox = x.type === 'aprox';
            if (!aprox) workN++;
            const pr = !aprox && !!x.doneAt && best > 0 && e1rm(x.kg, x.reps) > best + 0.05;
            const ton = tonnageKg(ex, x.kg, x.reps, bw);
            const resting = rest && rest.ex === idx && rest.set === i ? restSecs : null;
            return (
              <View key={i} style={{ gap: 4 }}>
                <Pressable
                  onLongPress={x.doneAt ? () => undoDone(i) : undefined}
                  accessibilityHint={x.doneAt ? 'Mantén presionado para dejarla pendiente' : undefined}
                  style={[st.setRow, isNext ? st.rowNext : x.doneAt ? st.rowDone : st.rowPending]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={aprox ? 'Aproximación: tocar para marcar como efectiva' : `Serie ${workN}: tocar para marcar como aproximación`}
                    onPress={() => toggleType(i)}
                    style={{ width: 30, alignItems: 'center', gap: 2 }}
                  >
                    <Text style={st.cellN}>{x.doneAt ? '✓' : aprox ? 'A' : workN}</Text>
                    {x.doneAt ? <Text style={st.cellSub}>{aprox ? 'A' : workN}</Text> : null}
                    {pr ? <Text style={st.prPill}>PR</Text> : null}
                  </Pressable>
                  <NumCell
                    t={t}
                    flex={1.3}
                    label={`${kgLabel} serie ${i + 1}`}
                    text={fmtWeight(x.kg, unit)}
                    decimal
                    dim={!x.doneAt}
                    onCommit={(v) => updateSet(i, { kg: Math.max(0, fromUnit(v, unit)) })}
                    onStep={(d) => updateSet(i, { kg: Math.max(0, fromUnit(round1(toUnit(x.kg, unit) + d * step), unit)) })}
                  />
                  <NumCell t={t} label={`Repeticiones serie ${i + 1}`} text={String(x.reps)} dim={!x.doneAt} onCommit={(v) => updateSet(i, { reps: Math.max(0, Math.round(v)) })} onStep={(d) => updateSet(i, { reps: Math.max(0, x.reps + d) })} />
                  <NumCell t={t} label={`RIR serie ${i + 1}`} text={String(x.rir)} dim={!x.doneAt} onCommit={(v) => updateSet(i, { rir: Math.max(0, Math.round(v)) })} onStep={(d) => updateSet(i, { rir: Math.max(0, x.rir + d) })} />
                  <Text style={[st.ton, (aprox || !x.doneAt) && { color: t.pending }]}>{aprox ? '—' : fmtWeight(ton, unit)}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Borrar serie ${i + 1}`}
                    disabled={log.sets.length <= 1}
                    onPress={() => removeSet(i)}
                    hitSlop={6}
                    style={[st.delSet, log.sets.length <= 1 && { opacity: 0.3 }]}
                  >
                    <Feather name="trash-2" size={15} color={t.muted} />
                  </Pressable>
                </Pressable>
                {!x.doneAt && i === next ? (
                  <Pressable accessibilityRole="button" onPress={() => markDone(i)} style={({ pressed }) => [st.doneBtn, pressed && { opacity: 0.8 }]}>
                    <Text style={st.doneBtnText}>{aprox ? 'Aproximación hecha' : `Serie ${workN} hecha`} · descansar</Text>
                  </Pressable>
                ) : null}
                {x.doneAt ? <RestRow t={t} target={restSec} running={resting} taken={x.restSec ?? null} nextPending={i < log.sets.length - 1 && !log.sets[i + 1].doneAt} /> : null}
                {x.doneAt && next < 0 && i === log.sets.length - 1 ? (
                  isLast ? (
                    <Pressable accessibilityRole="button" onPress={finish} style={({ pressed }) => [st.doneBtn, pressed && { opacity: 0.8 }]}>
                      <Text style={st.doneBtnText}>Terminar sesión</Text>
                    </Pressable>
                  ) : (
                    <Pressable accessibilityRole="button" onPress={() => goExercise(idx + 1)} style={({ pressed }) => [st.nextBtn, pressed && { opacity: 0.8 }]}>
                      <Text style={st.nextBtnText} numberOfLines={1}>Siguiente: {labelAt(exercises, idx + 1)} ›</Text>
                    </Pressable>
                  )
                ) : null}
              </View>
            );
          })}
          <Pressable accessibilityRole="button" accessibilityLabel="Agregar serie" onPress={addSet} style={({ pressed }) => [st.addSet, pressed && { opacity: 0.7 }]}>
            <Feather name="plus" size={20} color={t.text} />
          </Pressable>
          <View style={st.rowBetween}>
            <Text style={st.muted12}>Tonelaje del ejercicio</Text>
            <Text style={st.tonTotal}>{fmtNum(toUnit(exTonnage, unit))} {unit}</Text>
          </View>
          <Text style={st.note}>
            {last
              ? `${loadFixed ? 'Gris = carga fijada en tu rutina para esta sesión' : `Gris = precargado de la última vez (${fmtDay(last.date)})`}. Toca un número para escribirlo o usa las flechas. Toca el número de serie para marcarla como aproximación ("A", no suma volumen). Mantén presionada una serie hecha para dejarla pendiente.`
              : 'Primera vez con este ejercicio: escribe la carga de partida. Toca el número de serie para marcarla como aproximación. Mantén presionada una serie hecha para dejarla pendiente.'}
          </Text>
        </View>

        <Pressable accessibilityRole="button" onPress={askFinish} style={{ alignSelf: 'center', padding: 10, marginBottom: insets.bottom }}>
          <Text style={[st.link, { color: t.muted }]}>Terminar sesión</Text>
        </Pressable>
      </ScrollView>

      {pickerModal}
      <RenameModal
        visible={!!renaming}
        title="Nombre de la copia"
        initial={renaming?.name ?? ''}
        onClose={() => setRenaming(null)}
        onSave={(name) => {
          if (renaming) renameExercise(renaming.id, name);
          setRenaming(null);
        }}
      />
    </View>
  );
}

function IconBtn({ t, icon, label, onPress, disabled, danger }: { t: Theme; icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : pressed ? 0.7 : 1 })}
    >
      <Feather name={icon} size={18} color={danger ? brand.orange : t.text} />
    </Pressable>
  );
}

// Descanso que corre en otro ejercicio (por ejemplo, al pasar al siguiente).
function RestBanner({ t, secs, target, label }: { t: Theme; secs: number; target: number; label: string }) {
  const st = styles(t);
  const over = secs >= target;
  return (
    <View style={[st.restLine, { backgroundColor: t.surface, borderRadius: 12, paddingVertical: 8 }]} accessibilityLabel={`Descanso ${fmtClock(secs)} de ${fmtClock(target)}`}>
      <View style={st.rowBetween}>
        <Text style={[st.restText, over && { color: brand.aquaStrong }]}>{over ? 'Descanso cumplido' : 'Descansando'} {fmtClock(secs)} / {fmtClock(target)}</Text>
        <Text style={st.muted12} numberOfLines={1}>tras {label}</Text>
      </View>
      <View style={st.bar}>
        <View style={[st.barFill, { width: `${Math.min(1, secs / target) * 100}%` }]} />
      </View>
    </View>
  );
}

// El descanso empieza solo al marcar la serie y se guarda solo al marcar la siguiente.
function RestRow({ t, target, running, taken, nextPending }: { t: Theme; target: number; running: number | null; taken: number | null; nextPending: boolean }) {
  const st = styles(t);
  if (running !== null) {
    const over = running >= target;
    return (
      <View style={st.restLine} accessibilityLabel={`Descanso ${fmtClock(running)} de ${fmtClock(target)}`}>
        <View style={st.rowBetween}>
          <Text style={[st.restText, over && { color: brand.aquaStrong }]}>{over ? 'Descanso cumplido' : 'Descansando'} {fmtClock(running)} / {fmtClock(target)}</Text>
          {over && nextPending ? <Text style={st.goText}>¡Inicia tu serie!</Text> : null}
        </View>
        <View style={st.bar}>
          <View style={[st.barFill, { width: `${Math.min(1, running / target) * 100}%` }]} />
        </View>
      </View>
    );
  }
  if (taken !== null) {
    return (
      <View style={st.restLine}>
        <Text style={st.restText}>Descansaste {fmtClock(taken)}</Text>
      </View>
    );
  }
  return null;
}

// Número editable con teclado (acepta coma o punto) y flechas chicas arriba y abajo.
function NumCell({ t, text, label, onCommit, onStep, decimal, dim, flex = 1 }: { t: Theme; text: string; label: string; onCommit: (v: number) => void; onStep: (d: number) => void; decimal?: boolean; dim?: boolean; flex?: number }) {
  const st = styles(t);
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null) {
      const v = Number(draft.replace(',', '.'));
      if (draft.trim() !== '' && Number.isFinite(v)) onCommit(v);
    }
    setDraft(null);
  };
  return (
    <View style={{ flex, alignItems: 'center' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Subir ${label}`} onPress={() => onStep(1)} hitSlop={4} style={st.arrow}>
        <Text style={st.arrowText}>▲</Text>
      </Pressable>
      <TextInput
        value={draft ?? text}
        onFocus={() => setDraft(text)}
        onChangeText={setDraft}
        onBlur={commit}
        onSubmitEditing={commit}
        selectTextOnFocus
        keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
        inputMode={decimal ? 'decimal' : 'numeric'}
        returnKeyType="done"
        accessibilityLabel={label}
        style={[st.input, dim && { color: t.pending }]}
      />
      <Pressable accessibilityRole="button" accessibilityLabel={`Bajar ${label}`} onPress={() => onStep(-1)} hitSlop={4} style={st.arrow}>
        <Text style={st.arrowText}>▼</Text>
      </Pressable>
    </View>
  );
}

const styles = (t: Theme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: t.bg },
    top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: t.line },
    muted12: { fontFamily: fonts.body, fontSize: 12, color: t.muted },
    muted13: { fontFamily: fonts.body, fontSize: 13, color: t.muted },
    brandLine: { fontFamily: fonts.display, fontSize: 15, letterSpacing: 2, color: t.text },
    clock: { fontFamily: fonts.displayBold, fontSize: 18, color: t.text },
    restCard: { marginHorizontal: 20, marginTop: 16, padding: 16, borderRadius: 18, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, gap: 10 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    restBig: { fontFamily: fonts.display, fontSize: 34, color: t.text },
    restSmall: { fontFamily: fonts.bodySemi, fontSize: 16, color: t.muted },
    bar: { height: 3, borderRadius: 2, backgroundColor: t.line, overflow: 'hidden' },
    barFill: { height: '100%', borderRadius: 4, backgroundColor: brand.aqua },
    body: { padding: 20, gap: 16 },
    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    h1: { fontFamily: fonts.display, fontSize: 28, lineHeight: 31, color: t.text },
    planText: { fontFamily: fonts.body, fontSize: 13, color: t.muted, textAlign: 'right', maxWidth: 140 },
    setRow: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 54, borderRadius: 14, paddingHorizontal: 6, paddingVertical: 2 },
    input: { width: '100%', textAlign: 'center', fontFamily: fonts.displayBold, fontSize: 18, color: t.text, paddingVertical: 2, minHeight: 30 },
    arrow: { width: '100%', height: 18, alignItems: 'center', justifyContent: 'center' },
    arrowText: { fontSize: 9, color: t.muted },
    ton: { width: 54, textAlign: 'center', fontFamily: fonts.bodySemi, fontSize: 13, color: t.text },
    tonTotal: { fontFamily: fonts.displayBold, fontSize: 15, color: t.text },
    check: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: t.line, alignItems: 'center', justifyContent: 'center' },
    checkMark: { fontFamily: fonts.bodyBold, fontSize: 15, color: brand.ink },
    restLine: { paddingHorizontal: 12, paddingVertical: 2, gap: 4, minHeight: 26, justifyContent: 'center' },
    restText: { fontFamily: fonts.bodySemi, fontSize: 11, color: t.muted },
    restBtn: { paddingHorizontal: 10, height: 26, borderRadius: 13, borderWidth: 1, borderColor: brand.aqua, justifyContent: 'center' },
    restBtnText: { fontFamily: fonts.bodySemi, fontSize: 11, color: t.text },
    doneBtn: { height: 40, borderRadius: 12, backgroundColor: brand.aqua, alignItems: 'center', justifyContent: 'center', marginHorizontal: 4 },
    doneBtnText: { fontFamily: fonts.bodyBold, fontSize: 14, color: brand.ink },
    nextBtn: { height: 40, borderRadius: 12, borderWidth: 1.5, borderColor: brand.aqua, alignItems: 'center', justifyContent: 'center', marginHorizontal: 4, paddingHorizontal: 10 },
    nextBtnText: { fontFamily: fonts.bodySemi, fontSize: 14, color: t.text },
    goText: { fontFamily: fonts.bodyBold, fontSize: 12, color: brand.orange },
    head: { flex: 1, textAlign: 'center', fontFamily: fonts.body, fontSize: 12, color: t.muted },
    rowNext: { backgroundColor: t.current, borderWidth: 2, borderColor: t.currentBorder },
    rowDone: { backgroundColor: t.surface, borderWidth: 1, borderColor: t.line },
    rowPending: { borderWidth: 1, borderStyle: 'dashed', borderColor: t.line },
    cellN: { flex: 1, textAlign: 'center', fontFamily: fonts.bodySemi, fontSize: 15, color: t.muted },
    cell: { flex: 1, textAlign: 'center', fontFamily: fonts.displayBold, fontSize: 19, color: t.text },
    prPill: { overflow: 'hidden', paddingHorizontal: 4, paddingVertical: 1, borderRadius: 999, backgroundColor: brand.orange, color: brand.ink, fontFamily: fonts.bodyBold, fontSize: 9 },
    note: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: t.muted, paddingHorizontal: 4 },
    editCard: { borderRadius: 18, padding: 14, backgroundColor: t.current, gap: 10 },
    editTitle: { fontFamily: fonts.bodyBold, fontSize: 14, color: t.text },
    stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 14, overflow: 'hidden' },
    stepBtn: { width: 40, height: 52, alignItems: 'center', justifyContent: 'center' },
    stepSign: { fontFamily: fonts.bodySemi, fontSize: 22, color: t.text },
    stepVal: { flex: 1, textAlign: 'center', fontFamily: fonts.displayBold, fontSize: 18, color: t.text },
    exNav: { flexDirection: 'row', justifyContent: 'space-between' },
    exRow: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1, borderColor: t.line, backgroundColor: t.bg, overflow: 'hidden' },
    handle: { width: 44, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
    exRowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch', paddingRight: 14 },
    exNum: { width: 20, fontFamily: fonts.displayBold, fontSize: 16, color: t.muted },
    exName: { fontFamily: fonts.bodySemi, fontSize: 16, color: t.text },
    toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    toolBack: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingRight: 8 },
    toolBackText: { fontFamily: fonts.bodySemi, fontSize: 15, color: t.text },
    delSet: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
    addSet: { height: 44, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: brand.aqua, alignItems: 'center', justifyContent: 'center' },
    cellSub: { fontFamily: fonts.body, fontSize: 10, color: t.muted },
    navBtn: { paddingVertical: 10, paddingHorizontal: 4 },
    link: { fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, textDecorationLine: 'underline' },
    bottom: { paddingHorizontal: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: t.line, gap: 8, backgroundColor: t.bg },
    primary: { height: 60, borderRadius: 18, backgroundColor: brand.aqua, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
    primaryText: { fontFamily: fonts.bodyBold, fontSize: 16, color: brand.ink },
    secondary: { height: 60, borderRadius: 18, borderWidth: 2, borderColor: brand.aqua, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
    secondaryText: { fontFamily: fonts.bodyBold, fontSize: 16, color: t.text },
  });

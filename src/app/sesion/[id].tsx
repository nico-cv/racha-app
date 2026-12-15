import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExercisePicker } from '../../components/ExercisePicker';
import { RachaMark } from '../../components/RachaMark';
import { Body, Button, fmtClock, fmtDay } from '../../components/ui';
import type { Exercise } from '../../catalog/exercises';
import { getState, setState, useStore } from '../../data/store';
import type { LoggedExercise, LoggedSession, LoggedSet } from '../../data/types';
import { bestE1rm, defaultSets, e1rm, factorsFor, findExercise, lastSetsFor, latestBodyWeight, tonnageKg, trainedDays, weekSessions } from '../../domain/training';
import { fmtNum, fmtWeight, fromUnit, round1, stepFor, toUnit, useUnit } from '../../domain/units';
import { Theme, brand, fonts, useTheme } from '../../theme';
import { confirmAction } from '../../components/confirm';

export default function SesionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const program = useStore((s) => s.program);
  const t = useTheme();
  const st = useMemo(() => styles(t), [t]);
  const insets = useSafeAreaInsets();

  const [exIndex, setExIndex] = useState(0);
  const unit = useUnit();
  const [rest, setRest] = useState<{ at: number; ex: number; set: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [picker, setPicker] = useState<'add' | 'swap' | null>(null);
  const [day] = useState(() => trainedDays(getState()) + 1);

  useEffect(() => {
    const h = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(h);
  }, []);

  const planned = useMemo(() => weekSessions(program).find((x) => x.id === session?.plannedSessionId), [program, session?.plannedSessionId]);

  if (!session) {
    return (
      <View style={[st.root, { padding: 24, paddingTop: insets.top + 24, gap: 12 }]}>
        <Body>No encontramos esta sesión.</Body>
        <Button title="Volver" onPress={() => router.back()} />
      </View>
    );
  }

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
      setExIndex(session.exercises.length);
    } else if (picker === 'swap') {
      const old = session.exercises[exIndex];
      const fresh = logExercise(ex);
      patchExercise(exIndex, () => ({ ...fresh, prescribedId: old.prescribedId, sets: fresh.sets.length === old.sets.length ? fresh.sets : old.sets.map((x, i) => fresh.sets[i] ?? { ...x, doneAt: null }) }));
    }
    setPicker(null);
  };

  const finish = () => {
    const any = session.exercises.some((e) => e.sets.some((x) => x.doneAt));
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
    const pending = session.exercises.some((e) => e.sets.some((x) => !x.doneAt));
    if (!pending) return finish();
    confirmAction('¿Terminar la sesión?', 'Quedan series sin marcar como hechas. No se cuentan.', [
      { text: 'Seguir entrenando', style: 'cancel' },
      { text: 'Terminar', onPress: finish },
    ]);
  };

  const header = (
    <View style={st.top}>
      <RachaMark size={30} />
      <View style={{ flex: 1 }}>
        <Text style={st.muted13} numberOfLines={1}>
          {session.name}
          {session.exercises.length ? ` · ejercicio ${Math.min(exIndex, session.exercises.length - 1) + 1} de ${session.exercises.length}` : ''}
        </Text>
        <Text style={st.brandLine}>RACHA · DÍA {day}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={st.muted12}>Sesión</Text>
        <Text style={st.clock}>{session.backdated ? fmtDay(session.startedAt) : fmtClock(Math.floor((now - session.startedAt) / 1000))}</Text>
      </View>
    </View>
  );

  if (!session.exercises.length) {
    return (
      <View style={[st.root, { paddingTop: insets.top }]}>
        {header}
        <View style={{ padding: 20, gap: 12 }}>
          <Text style={st.h1}>Entrenamiento</Text>
          <Body muted>Agrega el primer ejercicio y anota tus series. Al terminar puedes guardarlo como rutina.</Body>
          <Button title="Agregar ejercicio" onPress={() => setPicker('add')} />
          <Button title="Terminar sesión" kind="ghost" onPress={finish} />
        </View>
        <ExercisePicker visible={!!picker} onClose={() => setPicker(null)} onPick={onPick} />
      </View>
    );
  }

  const idx = Math.min(exIndex, session.exercises.length - 1);
  const log = session.exercises[idx];
  const ex = findExercise(getState(), log.exerciseId);
  const pe = planned?.exercises.find((x) => x.id === log.prescribedId);
  const workPlan = pe?.sets.filter((x) => x.type === 'efectiva') ?? [];
  const restSec = pe?.sets[0]?.restSec ?? (ex?.kind === 'compuesto' ? 150 : 90);
  const next = log.sets.findIndex((x) => !x.doneAt);
  const best = bestE1rm(getState(), log.exerciseId, session.id);
  const last = lastSetsFor(getState(), log.exerciseId, session.id);
  const bw = latestBodyWeight(getState());
  const isLast = idx === session.exercises.length - 1;
  const step = stepFor(ex?.stepKg || 1, unit);
  const kgLabel = `${unit}${ex?.bilateralDumbbells ? ' c/u' : ex?.loadType === 'asistida' ? ' asist.' : ex?.loadType === 'peso corporal + lastre' ? ' lastre' : ''}`;

  const updateSet = (i: number, patch: Partial<LoggedSet>) =>
    patchExercise(idx, (e) => ({ ...e, sets: e.sets.map((x, si) => (si === i ? { ...x, ...patch } : x)) }));

  const markDone = (i: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    updateSet(i, { doneAt: Date.now() });
  };
  // Descanso en dos toques: "Comenzar descanso" inicia el reloj y "Parar descanso" lo guarda.
  const startRest = (i: number) => setRest({ at: Date.now(), ex: idx, set: i });
  const stopRest = () => {
    if (!rest) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const secs = Math.round((Date.now() - rest.at) / 1000);
    if (rest.ex === idx) updateSet(rest.set, { restSec: secs });
    else patchExercise(rest.ex, (e) => ({ ...e, sets: e.sets.map((x, si) => (si === rest.set ? { ...x, restSec: secs } : x)) }));
    setRest(null);
  };
  const toggleDone = (i: number) => {
    if (log.sets[i].doneAt) {
      updateSet(i, { doneAt: null });
      if (rest?.ex === idx && rest.set === i) setRest(null);
    } else markDone(i);
  };

  const addSet = () => {
    const base = log.sets[log.sets.length - 1] ?? { type: 'efectiva' as const, kg: 0, reps: 10, rir: 2, doneAt: null };
    patchExercise(idx, (e) => ({ ...e, sets: [...e.sets, { ...base, type: 'efectiva', doneAt: null }] }));
  };
  const removeLastSet = () => {
    if (log.sets.length <= 1) return;
    patchExercise(idx, (e) => ({ ...e, sets: e.sets.slice(0, -1) }));
    if (rest?.ex === idx && rest.set >= log.sets.length - 1) setRest(null);
  };
  const toggleType = (i: number) => updateSet(i, { type: log.sets[i].type === 'aprox' ? 'efectiva' : 'aprox' });

  const removeExercise = () =>
    confirmAction(`¿Quitar ${ex?.name ?? 'este ejercicio'}?`, 'Se quita de este entrenamiento con sus series anotadas.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: () => {
          patchSession((s) => ({ ...s, exercises: s.exercises.filter((_, i) => i !== idx) }));
          setExIndex(Math.max(0, idx - 1));
        },
      },
    ]);

  const goExercise = (i: number) => setExIndex(i);

  const planText = workPlan.length
    ? `${workPlan.length} × ${workPlan[0].repsMin}–${workPlan[0].repsMax} · RIR ${workPlan[0].rir} · ${restSec} s`
    : `${restSec} s descanso`;

  const exTonnage = log.sets.filter((x) => x.doneAt && x.type === 'efectiva').reduce((n, x) => n + tonnageKg(ex, x.kg, x.reps, bw), 0);
  let workN = 0;

  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      {header}

      <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
        <View style={st.titleRow}>
          <Pressable style={{ flex: 1 }} accessibilityRole="link" onPress={() => router.push(`/ejercicio/${log.exerciseId}`)}>
            <Text style={st.h1}>{ex?.name ?? log.exerciseId}</Text>
          </Pressable>
          <Text style={st.planText}>{planText}</Text>
        </View>

        <View style={{ gap: 6 }}>
          <View style={[st.setRow, { minHeight: 18 }]}>
            <Text style={[st.head, { width: 30, flex: 0 }]}>Serie</Text>
            <Text style={[st.head, { flex: 1.3 }]}>{kgLabel}</Text>
            <Text style={st.head}>Reps</Text>
            <Text style={st.head}>RIR</Text>
            <Text style={[st.head, { width: 54, flex: 0 }]}>Ton. {unit}</Text>
            <View style={{ width: 34 }} />
          </View>
          {log.sets.map((x, i) => {
            const isNext = i === next;
            const aprox = x.type === 'aprox';
            if (!aprox) workN++;
            const pr = !aprox && !!x.doneAt && best > 0 && e1rm(x.kg, x.reps) > best + 0.05;
            const ton = tonnageKg(ex, x.kg, x.reps, bw);
            const resting = rest && rest.ex === idx && rest.set === i ? Math.floor((now - rest.at) / 1000) : null;
            return (
              <View key={i} style={{ gap: 4 }}>
                <View style={[st.setRow, isNext ? st.rowNext : x.doneAt ? st.rowDone : st.rowPending]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={aprox ? 'Aproximación: tocar para marcar como efectiva' : `Serie ${workN}: tocar para marcar como aproximación`}
                    onPress={() => toggleType(i)}
                    style={{ width: 30, alignItems: 'center', gap: 2 }}
                  >
                    <Text style={st.cellN}>{aprox ? 'A' : workN}</Text>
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
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: !!x.doneAt }}
                    accessibilityLabel={x.doneAt ? 'Serie hecha, tocar para desmarcar' : 'Marcar serie como hecha'}
                    onPress={() => toggleDone(i)}
                    hitSlop={6}
                    style={[st.check, x.doneAt ? { backgroundColor: brand.aqua, borderColor: brand.aqua } : isNext && { borderColor: t.text }]}
                  >
                    {x.doneAt ? <Text style={st.checkMark}>✓</Text> : null}
                  </Pressable>
                </View>
                {/* Debajo de cada serie, en orden: serie hecha → comenzar descanso → parar descanso → ¡inicia tu serie! */}
                {!x.doneAt && i === next ? (
                  <Pressable accessibilityRole="button" onPress={() => markDone(i)} style={({ pressed }) => [st.doneBtn, pressed && { opacity: 0.8 }]}>
                    <Text style={st.doneBtnText}>{aprox ? 'Aproximación hecha' : `Serie ${workN} hecha`}</Text>
                  </Pressable>
                ) : x.doneAt && i < log.sets.length - 1 ? (
                  <RestRow
                    t={t}
                    target={restSec}
                    running={resting}
                    taken={x.restSec ?? null}
                    canStart={!log.sets[i + 1].doneAt && !rest}
                    nextPending={!log.sets[i + 1].doneAt}
                    onStart={() => startRest(i)}
                    onStop={stopRest}
                  />
                ) : x.doneAt && next < 0 && i === log.sets.length - 1 ? (
                  isLast ? (
                    <Pressable accessibilityRole="button" onPress={finish} style={({ pressed }) => [st.doneBtn, pressed && { opacity: 0.8 }]}>
                      <Text style={st.doneBtnText}>Terminar sesión</Text>
                    </Pressable>
                  ) : (
                    <Pressable accessibilityRole="button" onPress={() => goExercise(idx + 1)} style={({ pressed }) => [st.nextBtn, pressed && { opacity: 0.8 }]}>
                      <Text style={st.nextBtnText} numberOfLines={1}>Siguiente: {findExercise(getState(), session.exercises[idx + 1].exerciseId)?.name} ›</Text>
                    </Pressable>
                  )
                ) : null}
              </View>
            );
          })}
          <View style={st.rowBetween}>
            <Text style={st.muted12}>Tonelaje del ejercicio</Text>
            <Text style={st.tonTotal}>{fmtNum(toUnit(exTonnage, unit))} {unit}</Text>
          </View>
          <Text style={st.note}>
            {last
              ? `Gris = precargado de la última vez (${fmtDay(last.date)}). Toca un número para escribirlo o usa las flechas. Toca el número de serie para marcarla como aproximación ("A", no suma volumen).`
              : 'Primera vez con este ejercicio: escribe la carga de partida. Toca el número de serie para marcarla como aproximación.'}
          </Text>
        </View>

        <View style={st.exNav}>
          <Pressable accessibilityRole="button" disabled={idx === 0} onPress={() => goExercise(idx - 1)} style={st.navBtn}>
            <Text style={[st.link, idx === 0 && { opacity: 0.35 }]}>‹ Anterior</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={removeLastSet} disabled={log.sets.length <= 1} style={st.navBtn}>
            <Text style={[st.link, log.sets.length <= 1 && { opacity: 0.35 }]}>− Serie</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={addSet} style={st.navBtn}>
            <Text style={st.link}>+ Serie</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={isLast} onPress={() => goExercise(idx + 1)} style={st.navBtn}>
            <Text style={[st.link, isLast && { opacity: 0.35 }]}>Siguiente ›</Text>
          </Pressable>
        </View>
        <View style={st.exNav}>
          <Pressable accessibilityRole="button" onPress={() => setPicker('swap')} style={st.navBtn}>
            <Text style={st.link}>Cambiar ejercicio</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={removeExercise} style={st.navBtn}>
            <Text style={st.link}>Quitar ejercicio</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setPicker('add')} style={st.navBtn}>
            <Text style={st.link}>+ Ejercicio</Text>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" onPress={askFinish} style={{ alignSelf: 'center', padding: 10, marginBottom: insets.bottom }}>
          <Text style={[st.link, { color: t.muted }]}>Terminar sesión</Text>
        </Pressable>
      </ScrollView>

      <ExercisePicker
        visible={!!picker}
        title={picker === 'swap' ? 'Cambiar por…' : 'Agregar ejercicio'}
        suggestedIds={picker === 'swap' ? ex?.substitutes : undefined}
        onClose={() => setPicker(null)}
        onPick={onPick}
      />
    </View>
  );
}

function RestRow({ t, target, running, taken, canStart, nextPending, onStart, onStop }: { t: Theme; target: number; running: number | null; taken: number | null; canStart: boolean; nextPending: boolean; onStart: () => void; onStop: () => void }) {
  const st = styles(t);
  if (running !== null) {
    const over = running >= target;
    return (
      <View style={st.restLine} accessibilityLabel={`Descanso ${fmtClock(running)} de ${fmtClock(target)}`}>
        <View style={st.rowBetween}>
          <Text style={[st.restText, over && { color: brand.aquaStrong }]}>{over ? 'Descanso cumplido' : 'Descansando'} {fmtClock(running)} / {fmtClock(target)}</Text>
          <Pressable accessibilityRole="button" onPress={onStop} hitSlop={6} style={st.restBtn}>
            <Text style={st.restBtnText}>Parar descanso</Text>
          </Pressable>
        </View>
        <View style={st.bar}>
          <View style={[st.barFill, { width: `${Math.min(1, running / target) * 100}%` }]} />
        </View>
      </View>
    );
  }
  if (taken !== null) {
    return (
      <View style={[st.restLine, st.rowBetween]}>
        <Text style={st.restText}>Descansaste {fmtClock(taken)}</Text>
        {nextPending ? <Text style={st.goText}>¡Inicia tu serie!</Text> : null}
      </View>
    );
  }
  if (canStart) {
    return (
      <View style={[st.restLine, st.rowBetween]}>
        <Text style={st.restText}>Descanso · {fmtClock(target)}</Text>
        <Pressable accessibilityRole="button" onPress={onStart} hitSlop={6} style={st.restBtn}>
          <Text style={st.restBtnText}>Comenzar descanso</Text>
        </Pressable>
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
    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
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
    navBtn: { paddingVertical: 10, paddingHorizontal: 4 },
    link: { fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, textDecorationLine: 'underline' },
    bottom: { paddingHorizontal: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: t.line, gap: 8, backgroundColor: t.bg },
    primary: { height: 60, borderRadius: 18, backgroundColor: brand.aqua, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
    primaryText: { fontFamily: fonts.bodyBold, fontSize: 16, color: brand.ink },
    secondary: { height: 60, borderRadius: 18, borderWidth: 2, borderColor: brand.aqua, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
    secondaryText: { fontFamily: fonts.bodyBold, fontSize: 16, color: t.text },
  });

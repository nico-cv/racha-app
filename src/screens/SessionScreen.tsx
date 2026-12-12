import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RachaMark } from '../components/RachaMark';
import { PlannedSession } from '../data/plan';
import {
  LoggedSession,
  LoggedSet,
  bestE1rmFor,
  e1rm,
  lastSetsFor,
  saveSession,
  trainedDays,
} from '../data/storage';
import { Theme, brand, fonts, useTheme } from '../theme';

const fmtKg = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const fmtClock = (secs: number) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
const fmtDay = (t: number) =>
  new Date(t).toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' });

function initialSets(plan: PlannedSession, sessionId: string) {
  return plan.exercises.map((ex) => {
    const last = lastSetsFor(ex.id, sessionId);
    const sets: LoggedSet[] = Array.from({ length: ex.sets }, (_, i) => {
      const prev = last?.sets[Math.min(i, last.sets.length - 1)];
      return prev
        ? { kg: prev.kg, reps: prev.reps, rir: prev.rir, doneAt: null }
        : { kg: ex.startKg, reps: ex.repsMax, rir: ex.rir, doneAt: null };
    });
    return { exerciseId: ex.id, sets, lastDate: last?.date ?? null };
  });
}

export function SessionScreen({ plan, onFinish }: { plan: PlannedSession; onFinish: (s: LoggedSession) => void }) {
  const t = useTheme();
  const s = useMemo(() => styles(t), [t]);
  const insets = useSafeAreaInsets();

  const [sessionId] = useState(() => `s-${Date.now()}`);
  const [startedAt] = useState(() => Date.now());
  const [logs, setLogs] = useState(() => initialSets(plan, sessionId));
  const [exIndex, setExIndex] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const [restAt, setRestAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [day] = useState(() => trainedDays() + 1);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const ex = plan.exercises[exIndex];
  const log = logs[exIndex];
  const next = log.sets.findIndex((x) => !x.doneAt);
  const best = useMemo(() => bestE1rmFor(ex.id, sessionId), [ex.id, sessionId]);
  const restSecs = restAt ? Math.floor((now - restAt) / 1000) : 0;
  const restPct = restAt ? Math.min(1, restSecs / ex.restSec) : 0;

  const persist = (nextLogs: typeof logs, finished = false) => {
    const session: LoggedSession = {
      id: sessionId,
      plannedSessionId: plan.id,
      startedAt,
      finishedAt: finished ? Date.now() : null,
      exercises: nextLogs.map((l) => ({ exerciseId: l.exerciseId, sets: l.sets })),
    };
    saveSession(session);
    return session;
  };

  const updateSet = (i: number, patch: Partial<LoggedSet>) => {
    const nextLogs = logs.map((l, li) =>
      li !== exIndex ? l : { ...l, sets: l.sets.map((x, si) => (si === i ? { ...x, ...patch } : x)) },
    );
    setLogs(nextLogs);
    persist(nextLogs);
  };

  const markDone = () => {
    if (next < 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    updateSet(next, { doneAt: Date.now() });
    setEditing(next);
    setRestAt(Date.now());
  };

  const bump = (field: 'kg' | 'reps' | 'rir', d: number) => {
    const i = editing ?? (next >= 0 ? next : 0);
    const cur = log.sets[i][field];
    updateSet(i, { [field]: Math.max(0, Math.round((cur + d) * 10) / 10) });
  };

  const addSet = () => {
    const last = log.sets[log.sets.length - 1];
    const nextLogs = logs.map((l, li) =>
      li !== exIndex ? l : { ...l, sets: [...l.sets, { ...last, doneAt: null }] },
    );
    setLogs(nextLogs);
    persist(nextLogs);
  };

  const goExercise = (i: number) => {
    setExIndex(i);
    setEditing(null);
  };

  const finish = () => onFinish(persist(logs, true));

  const editIdx = editing ?? (next >= 0 ? next : log.sets.length - 1);
  const editSet = log.sets[editIdx];
  const isLastExercise = exIndex === plan.exercises.length - 1;

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <View style={s.top}>
        <RachaMark size={30} />
        <View style={{ flex: 1 }}>
          <Text style={s.muted13}>
            {plan.name} · ejercicio {exIndex + 1} de {plan.exercises.length}
          </Text>
          <Text style={s.brandLine}>RACHA · DÍA {day}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={s.muted12}>Sesión</Text>
          <Text style={s.clock}>{fmtClock(Math.floor((now - startedAt) / 1000))}</Text>
        </View>
      </View>

      <View style={s.restCard}>
        <View style={s.rowBetween}>
          <Text style={s.muted13}>
            {!restAt ? 'Descanso' : restSecs >= ex.restSec ? 'Descanso cumplido' : 'Descanso'}
          </Text>
          <Text style={s.restBig}>
            {fmtClock(restSecs)}
            <Text style={s.restSmall}> / {fmtClock(ex.restSec)}</Text>
          </Text>
        </View>
        <View style={s.bar}>
          <View style={[s.barFill, { width: `${restPct * 100}%` }]} />
        </View>
      </View>

      <ScrollView contentContainerStyle={s.body}>
        <View style={s.titleRow}>
          <Text style={s.h1}>{ex.name}</Text>
          <Text style={s.planText}>
            {ex.sets} × {ex.repsMin}–{ex.repsMax} · RIR {ex.rir} · {ex.restSec} s
          </Text>
        </View>

        <View style={{ gap: 6 }}>
          <View style={[s.setRow, { minHeight: 18 }]}>
            {['Serie', 'kg', 'Reps', 'RIR', ''].map((h, i) => (
              <Text key={i} style={[s.head, i === 4 && { width: 84 }]}>
                {h}
              </Text>
            ))}
          </View>
          {log.sets.map((x, i) => {
            const isNext = i === next;
            const pr = !!x.doneAt && best > 0 && e1rm(x.kg, x.reps) > best + 0.05;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={`Serie ${i + 1}: ${fmtKg(x.kg)} kilos, ${x.reps} repeticiones, RIR ${x.rir}`}
                onPress={() => setEditing(i)}
                style={[
                  s.setRow,
                  isNext ? s.rowNext : x.doneAt ? s.rowDone : s.rowPending,
                  editing === i && !isNext && { borderColor: t.currentBorder },
                ]}
              >
                <Text style={[s.cellN]}>{i + 1}</Text>
                <Text style={[s.cell, !x.doneAt && { color: t.pending }]}>{fmtKg(x.kg)}</Text>
                <Text style={[s.cell, !x.doneAt && { color: t.pending }]}>{x.reps}</Text>
                <Text style={[s.cell, !x.doneAt && { color: t.pending }]}>{x.rir}</Text>
                <View style={{ width: 84, alignItems: 'flex-end' }}>
                  {pr ? (
                    <Text style={s.prPill}>Récord</Text>
                  ) : (
                    <Text style={s.muted12}>{x.doneAt ? '✓ hecha' : isNext ? 'ahora' : ''}</Text>
                  )}
                </View>
              </Pressable>
            );
          })}
          <Text style={s.note}>
            {log.lastDate
              ? `Gris = precargado de la última vez (${fmtDay(log.lastDate)}). Solo corriges lo que cambió.`
              : 'Primera vez con este ejercicio: ajusta la carga de partida.'}
          </Text>
        </View>

        <View style={s.editCard}>
          <View style={s.rowBetween}>
            <Text style={s.editTitle}>Serie {editIdx + 1} · ¿cambió algo?</Text>
            <Text style={s.muted12}>{editSet.doneAt ? 'mientras descansas' : 'antes de hacerla'}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Stepper t={t} label="kg" value={fmtKg(editSet.kg)} onDown={() => bump('kg', -ex.stepKg)} onUp={() => bump('kg', ex.stepKg)} />
            <Stepper t={t} label="Reps" value={String(editSet.reps)} onDown={() => bump('reps', -1)} onUp={() => bump('reps', 1)} />
            <Stepper t={t} label="RIR" value={String(editSet.rir)} onDown={() => bump('rir', -1)} onUp={() => bump('rir', 1)} />
          </View>
        </View>

        <View style={s.exNav}>
          <Pressable accessibilityRole="button" disabled={exIndex === 0} onPress={() => goExercise(exIndex - 1)} style={s.navBtn}>
            <Text style={[s.link, exIndex === 0 && { opacity: 0.35 }]}>‹ Anterior</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={addSet} style={s.navBtn}>
            <Text style={s.link}>+ Serie</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={isLastExercise} onPress={() => goExercise(exIndex + 1)} style={s.navBtn}>
            <Text style={[s.link, isLastExercise && { opacity: 0.35 }]}>Siguiente ›</Text>
          </Pressable>
        </View>
      </ScrollView>

      <View style={[s.bottom, { paddingBottom: 16 + insets.bottom }]}>
        {next >= 0 ? (
          <Pressable accessibilityRole="button" onPress={markDone} style={({ pressed }) => [s.primary, pressed && { opacity: 0.85 }]}>
            <Text style={s.primaryText}>Serie {next + 1} hecha · iniciar descanso</Text>
          </Pressable>
        ) : isLastExercise ? (
          <Pressable accessibilityRole="button" onPress={finish} style={({ pressed }) => [s.primary, pressed && { opacity: 0.85 }]}>
            <Text style={s.primaryText}>Terminar sesión</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => goExercise(exIndex + 1)} style={s.secondary}>
            <Text style={s.secondaryText}>Siguiente: {plan.exercises[exIndex + 1].name} ›</Text>
          </Pressable>
        )}
        {next >= 0 || !isLastExercise ? (
          <Pressable accessibilityRole="button" onPress={finish} style={{ alignSelf: 'center', padding: 6 }}>
            <Text style={s.link}>Terminar sesión</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function Stepper({ t, label, value, onDown, onUp }: { t: Theme; label: string; value: string; onDown: () => void; onUp: () => void }) {
  const s = styles(t);
  return (
    <View style={{ flex: 1 }}>
      <Text style={[s.muted12, { marginBottom: 4 }]}>{label}</Text>
      <View style={s.stepper}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Menos ${label}`} onPress={onDown} style={s.stepBtn}>
          <Text style={s.stepSign}>−</Text>
        </Pressable>
        <Text style={s.stepVal}>{value}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Más ${label}`} onPress={onUp} style={s.stepBtn}>
          <Text style={s.stepSign}>+</Text>
        </Pressable>
      </View>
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
    bar: { height: 8, borderRadius: 4, backgroundColor: t.line, overflow: 'hidden' },
    barFill: { height: '100%', borderRadius: 4, backgroundColor: brand.aqua },
    body: { padding: 20, gap: 16 },
    titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 },
    h1: { flex: 1, fontFamily: fonts.display, fontSize: 28, lineHeight: 31, color: t.text },
    planText: { fontFamily: fonts.body, fontSize: 13, color: t.muted, textAlign: 'right' },
    setRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 54, borderRadius: 14, paddingHorizontal: 10 },
    head: { flex: 1, textAlign: 'center', fontFamily: fonts.body, fontSize: 12, color: t.muted },
    rowNext: { backgroundColor: t.current, borderWidth: 2, borderColor: t.currentBorder },
    rowDone: { backgroundColor: t.surface, borderWidth: 1, borderColor: t.line },
    rowPending: { borderWidth: 1, borderStyle: 'dashed', borderColor: t.line },
    cellN: { flex: 1, textAlign: 'center', fontFamily: fonts.bodySemi, fontSize: 15, color: t.muted },
    cell: { flex: 1, textAlign: 'center', fontFamily: fonts.displayBold, fontSize: 19, color: t.text },
    prPill: { overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: brand.orange, color: brand.ink, fontFamily: fonts.bodyBold, fontSize: 11 },
    note: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: t.muted, paddingHorizontal: 4 },
    editCard: { borderRadius: 18, padding: 14, backgroundColor: t.current, gap: 10 },
    editTitle: { fontFamily: fonts.bodyBold, fontSize: 14, color: t.text },
    stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 14, overflow: 'hidden' },
    stepBtn: { width: 46, height: 52, alignItems: 'center', justifyContent: 'center' },
    stepSign: { fontFamily: fonts.bodySemi, fontSize: 22, color: t.text },
    stepVal: { flex: 1, textAlign: 'center', fontFamily: fonts.displayBold, fontSize: 19, color: t.text },
    exNav: { flexDirection: 'row', justifyContent: 'space-between' },
    navBtn: { paddingVertical: 10, paddingHorizontal: 4 },
    link: { fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, textDecorationLine: 'underline' },
    bottom: { paddingHorizontal: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: t.line, gap: 8, backgroundColor: t.bg },
    primary: { height: 60, borderRadius: 18, backgroundColor: brand.aqua, alignItems: 'center', justifyContent: 'center' },
    primaryText: { fontFamily: fonts.bodyBold, fontSize: 17, color: brand.ink },
    secondary: { height: 60, borderRadius: 18, borderWidth: 2, borderColor: brand.aqua, alignItems: 'center', justifyContent: 'center' },
    secondaryText: { fontFamily: fonts.bodyBold, fontSize: 16, color: t.text },
  });

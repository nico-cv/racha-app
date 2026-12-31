import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AthleteTag } from '../../components/AthleteTag';
import { Body3D } from '../../components/Body3D';
import { Body, Button, Card, H1, H2, Label, Row, Screen, fmtKg } from '../../components/ui';
import { VolumeList } from '../../components/VolumeList';
import { WeekCalendar, CalItem, PaletteOption } from '../../components/WeekCalendar';
import { confirmAction } from '../../components/confirm';
import { muscleGroups, MuscleGroup } from '../../catalog/muscles';
import { updatePlannedSession, updateWeekSessions } from '../../data/program';
import { getState, setState, uid, useStore } from '../../data/store';
import type { CardioType, PlannedCardio, PlannedSession } from '../../data/types';
import { effectiveDay, plannedWeekVolume, programPosition, sessionForOption, sessionPalette, startOfWeek, weekSessions } from '../../domain/training';
import { LayoutToggle } from '../../components/LayoutToggle';
import { brand, fonts, useTheme } from '../../theme';

const setCardio = (fn: (l: PlannedCardio[]) => PlannedCardio[]) =>
  setState((s) => (s.program ? { program: { ...s.program, cardio: fn(s.program.cardio ?? []) } } : {}));

// Para priorizar un grupo conviene 10 a 20 series semanales, con al menos 4 donde sea el músculo principal.
function priorityTip(total: number, direct: number): { ok: boolean; text: string } {
  if (total < 10) return { ok: false, text: `suma ${Math.ceil(10 - total)} para priorizarlo (10–20)` };
  if (direct < 4) return { ok: false, text: 'agrega series donde sea el principal' };
  if (total > 20) return { ok: false, text: 'mucho volumen, cuida la recuperación' };
  return { ok: true, text: 'bien para priorizarlo' };
}

function SmallChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: selected ? brand.aqua : 'transparent', borderWidth: 1, borderColor: selected ? brand.aqua : t.line }}
    >
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: selected ? brand.ink : t.text }}>{label}</Text>
    </Pressable>
  );
}

export default function Rutina() {
  return <RoutineView />;
}

// La misma pantalla sirve para la rutina propia (pestaña) y para la de un alumno (desde su ficha).
export function RoutineView({ embedded }: { embedded?: boolean }) {
  const t = useTheme();
  const createRoutine = () => router.push(embedded ? '/crear-rutina?volver=1' : '/crear-rutina');
  const program = useStore((s) => s.program);
  const custom = useStore((s) => s.customExercises);
  const factors = useStore((s) => s.personalFactors);
  const [layout, setLayout] = useState<'columns' | 'rows'>('columns');
  const [dragging, setDragging] = useState(false);
  const [editPriority, setEditPriority] = useState(false);
  const logged = useStore((s) => s.sessions);
  const cardioLog = useStore((s) => s.cardioLog);
  useStore((s) => s.reschedules);
  const [weekStart] = useState(() => startOfWeek());
  void custom;
  void factors;

  const sessions = weekSessions(program);
  const volume = plannedWeekVolume(getState());
  const priority = program?.priorityGroups ?? [];
  const pos = programPosition(getState());
  const today = (new Date().getDay() + 6) % 7;

  const togglePriority = (g: MuscleGroup) =>
    setState((s) =>
      s.program
        ? { program: { ...s.program, priorityGroups: s.program.priorityGroups.includes(g) ? s.program.priorityGroups.filter((x) => x !== g) : s.program.priorityGroups.length >= 3 ? s.program.priorityGroups : [...s.program.priorityGroups, g] } }
        : {},
    );

  // Lo hecho esta semana aparece en el día y bloque en que se hizo, aunque fuese otro día del plan.
  const dayMs = 86_400_000;
  const dayOf = (ts: number) => Math.floor((ts - weekStart) / dayMs);
  const blockOfTs = (ts: number) => {
    const h = new Date(ts).getHours();
    return h < 12 ? 0 : h < 18 ? 1 : 2;
  };
  const weekLogs = logged.filter((l) => l.finishedAt && l.startedAt >= weekStart && l.startedAt < weekStart + 7 * dayMs);
  const weekCardio = cardioLog.filter((l) => l.date >= weekStart && l.date < weekStart + 7 * dayMs);
  // Lo hecho reemplaza a lo planificado ese día. Si se hizo otro día, lo planificado se queda en su lugar.
  // Lo hecho solo se mueve dentro del mismo día (bloque y orden) y se puede borrar.
  const doneLogs = weekLogs.filter((l) => !l.skipped);
  const coveredPlan = new Set(
    doneLogs.filter((l) => sessions.some((ps) => ps.id === l.plannedSessionId && effectiveDay(getState(), ps) === dayOf(l.startedAt))).map((l) => l.plannedSessionId),
  );
  const coveredCardio = new Set(
    weekCardio.filter((l) => (program?.cardio ?? []).some((c) => (l.plannedId === c.id || l.id.startsWith(c.id + '@')) && c.day === dayOf(l.date))).map((l) => l.plannedId ?? l.id.split('@')[0]),
  );
  const items: CalItem[] = [
    ...sessions
      .filter((ps) => !coveredPlan.has(ps.id))
      .map((ps) => {
        const skipped = weekLogs.some((l) => l.plannedSessionId === ps.id && l.skipped);
        return { id: ps.id, day: effectiveDay(getState(), ps), block: ps.block, order: ps.order, label: ps.name, sub: `${ps.exercises.length} ejercicios`, kind: 'session' as const, status: skipped ? ('skipped' as const) : undefined };
      }),
    ...doneLogs.map((l) => {
      const ps = sessions.find((x) => x.id === l.plannedSessionId);
      const onPlanDay = !!ps && coveredPlan.has(ps.id);
      return { id: `log:${l.id}`, day: dayOf(l.startedAt), block: l.calBlock ?? (onPlanDay ? ps!.block : undefined) ?? blockOfTs(l.startedAt), order: l.calOrder ?? (onPlanDay ? ps!.order : undefined), label: l.name, kind: 'session' as const, status: 'done' as const, locked: true };
    }),
    ...(program?.cardio ?? [])
      .filter((c) => !coveredCardio.has(c.id))
      .map((c) => ({ id: c.id, day: c.day, block: c.block, order: c.order, minutes: c.minutes, label: c.type, sub: `${c.minutes} min`, kind: 'cardio' as const })),
    ...weekCardio.map((l) => {
      const plan = (program?.cardio ?? []).find((c) => c.id === (l.plannedId ?? l.id.split('@')[0]) && c.day === dayOf(l.date));
      return { id: `clog:${l.id}`, day: dayOf(l.date), block: l.calBlock ?? plan?.block ?? blockOfTs(l.date), order: l.calOrder ?? plan?.order, minutes: l.minutes, label: l.type, sub: `${l.minutes} min`, kind: 'cardio' as const, status: 'done' as const, locked: true };
    }),
  ];

  const patchLog = (id: string, p: { calBlock?: number; calOrder?: number }) =>
    setState((s) => ({ sessions: s.sessions.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  const patchCardioLog = (id: string, p: { calBlock?: number; calOrder?: number }) =>
    setState((s) => ({ cardioLog: s.cardioLog.map((x) => (x.id === id ? { ...x, ...p } : x)) }));

  const onDropOption = (day: number, o: PaletteOption, block: number) => {
    if (o.kind === 'cardio') return setCardio((l) => [...l, { id: uid('cd'), day, block, type: o.key.slice(2) as CardioType, minutes: 30 }]);
    const base = sessionForOption(getState(), o.key);
    const taken = new Set(sessions.map((x) => x.name));
    let name = base.name;
    for (let n = 2; taken.has(name); n++) name = `${base.name} ${n}`;
    const ses: PlannedSession = { ...base, name, day, block };
    updateWeekSessions((l) => [...l, ses]);
    if (o.key === 'blank') router.push(`/editar-sesion/${ses.id}`);
  };
  const onMoveItem = (it: CalItem, day: number, block: number) => {
    if (it.id.startsWith('log:')) return patchLog(it.id.slice(4), { calBlock: block });
    if (it.id.startsWith('clog:')) return patchCardioLog(it.id.slice(5), { calBlock: block });
    if (it.kind === 'session') updatePlannedSession(it.id, (s) => ({ ...s, day, block }));
    else setCardio((l) => l.map((x) => (x.id === it.id ? { ...x, day, block } : x)));
  };
  const onReorder = (ids: string[]) => {
    const pos = (id: string) => ids.indexOf(id);
    updateWeekSessions((l) => l.map((x) => (pos(x.id) >= 0 ? { ...x, order: pos(x.id) } : x)));
    setCardio((l) => l.map((x) => (pos(x.id) >= 0 ? { ...x, order: pos(x.id) } : x)));
    ids.forEach((id, k) => {
      if (id.startsWith('log:')) patchLog(id.slice(4), { calOrder: k });
      if (id.startsWith('clog:')) patchCardioLog(id.slice(5), { calOrder: k });
    });
  };
  const onPressItem = (it: CalItem) => {
    if (it.id.startsWith('log:')) return router.push(`/resumen/${it.id.slice(4)}`);
    if (it.id.startsWith('clog:')) return router.push({ pathname: '/cardio/registro', params: { id: it.id.slice(5) } });
    if (it.kind === 'session') return router.push(`/editar-sesion/${it.id}`);
    const steps = [20, 30, 45, 60, 90];
    setCardio((l) => l.map((x) => (x.id === it.id ? { ...x, minutes: steps[(steps.indexOf(x.minutes) + 1) % steps.length] } : x)));
  };
  const onRemoveItem = (it: CalItem) => {
    if (it.id.startsWith('log:'))
      return confirmAction(`¿Borrar ${it.label} hecho?`, 'Se borra del historial con sus series. Si era de tu rutina, vuelve a quedar pendiente. No se puede deshacer.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Borrar', style: 'destructive', onPress: () => setState((s) => ({ sessions: s.sessions.filter((x) => x.id !== it.id.slice(4)) })) },
      ]);
    if (it.id.startsWith('clog:'))
      return confirmAction(`¿Borrar ${it.label} hecho?`, 'Se borra de la bitácora.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Borrar', style: 'destructive', onPress: () => setState((s) => ({ cardioLog: s.cardioLog.filter((x) => x.id !== it.id.slice(5)) })) },
      ]);
    if (it.kind === 'cardio') return setCardio((l) => l.filter((x) => x.id !== it.id));
    confirmAction(`¿Quitar ${it.label}?`, 'Se quita de la semana con sus ejercicios. Tu historial no se toca.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: () => updateWeekSessions((l) => l.filter((x) => x.id !== it.id)) },
    ]);
  };


  if (!program) {
    return (
      <Screen padTop={!embedded}>
        {embedded ? <AthleteTag /> : <H1>Rutina</H1>}
        <Card>
          <H2>{embedded ? 'Todavía no hay rutina' : 'Todavía no tienes rutina'}</H2>
          <Body muted>Créala armando tu semana en un calendario, o entrena libre y al terminar guárdalo como rutina.</Body>
          <Button title="Crear rutina" onPress={createRoutine} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen padTop={!embedded} scrollEnabled={!dragging}>
      {embedded ? <AthleteTag /> : null}
      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <H1>Rutina</H1>
        {pos ? (
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>
              {program.mesoGoal ? `${program.mesoGoal[0].toUpperCase()}${program.mesoGoal.slice(1)} · ` : ''}semana {pos.micro} de {pos.total}
            </Text>
            <View style={{ flexDirection: 'row', gap: 3 }}>
              {Array.from({ length: pos.total }, (_, i) => (
                <View key={i} style={{ width: 14, height: 5, borderRadius: 3, backgroundColor: i < pos.micro - 1 || pos.finished ? brand.aqua : i === pos.micro - 1 ? brand.orange : t.line }} />
              ))}
            </View>
          </View>
        ) : null}
      </Row>

      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Body muted style={{ flex: 1, fontSize: 13 }}>Arrastra entrenamientos a tu calendario.</Body>
        <LayoutToggle value={layout} onChange={setLayout} />
      </Row>
      <WeekCalendar
        layout={layout}
        items={items}
        palette={sessionPalette(getState())}
        paletteBelow
        weekStart={weekStart}
        today={today}
        onDropOption={onDropOption}
        onMoveItem={onMoveItem}
        onReorder={onReorder}
        onPressItem={onPressItem}
        onRemoveItem={onRemoveItem}
        onDragging={setDragging}
      />
      <Body muted style={{ fontSize: 12 }}>Toca un entrenamiento para ver y editar sus ejercicios. Arrástralo para cambiarlo de día o de bloque. Toca un cardio para cambiar sus minutos.</Body>

      <Card>
        <Label>Tu cuerpo en este microciclo</Label>
        <Body3D volume={volume} />
        <View style={{ gap: 6, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 10 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>PRIORIDAD (máx. 3)</Text>
            <Pressable accessibilityRole="button" onPress={() => setEditPriority((v) => !v)} hitSlop={8}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.text, textDecorationLine: 'underline' }}>{editPriority ? 'Listo' : priority.length ? 'Cambiar' : 'Elegir'}</Text>
            </Pressable>
          </Row>
          {editPriority ? (
            <Row style={{ flexWrap: 'wrap', gap: 6 }}>
              {muscleGroups.map((g) => (
                <SmallChip key={g} label={g} selected={priority.includes(g)} onPress={() => togglePriority(g)} />
              ))}
            </Row>
          ) : null}
          {priority.length === 0 && !editPriority ? (
            <Body muted style={{ fontSize: 12 }}>Sin músculos prioritarios.</Body>
          ) : null}
          {priority.map((g) => {
            const v = volume.find((x) => x.group === g);
            const tip = priorityTip(v?.total ?? 0, v?.direct ?? 0);
            return (
              <Row key={g} style={{ gap: 6 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: tip.ok ? brand.aqua : brand.orange }} />
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>{g}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted, flex: 1 }}>
                  {fmtKg(v?.total ?? 0)} series · {tip.text}
                </Text>
              </Row>
            );
          })}
        </View>
      </Card>

      <Card>
        <Label>Series por grupo muscular en la semana</Label>
        <Body muted style={{ fontSize: 13 }}>Series efectivas por grupo. Los secundarios suman según su factor; las de aproximación no cuentan.</Body>
        <VolumeList data={volume} priority={priority} />
      </Card>

      <View style={{ alignItems: 'center' }}>
        <Pressable accessibilityRole="button" onPress={createRoutine} style={{ padding: 8 }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.muted, textDecorationLine: 'underline' }}>Crear rutina nueva</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

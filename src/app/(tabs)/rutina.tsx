import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Body3D } from '../../components/Body3D';
import { Body, Button, Card, Chip, H1, H2, Label, Row, Screen, fmtKg } from '../../components/ui';
import { VolumeList } from '../../components/VolumeList';
import { WeekCalendar, CalItem, PaletteOption } from '../../components/WeekCalendar';
import { confirmAction } from '../../components/confirm';
import { muscleGroups, MuscleGroup } from '../../catalog/muscles';
import { updatePlannedSession, updateWeekSessions } from '../../data/program';
import { getState, setState, uid, useStore } from '../../data/store';
import type { CardioType, PlannedCardio, PlannedSession } from '../../data/types';
import { plannedWeekVolume, programPosition, sessionForOption, sessionPalette, weekSessions } from '../../domain/training';
import { LayoutToggle } from '../../components/LayoutToggle';
import { brand, fonts, useTheme } from '../../theme';

const setCardio = (fn: (l: PlannedCardio[]) => PlannedCardio[]) =>
  setState((s) => (s.program ? { program: { ...s.program, cardio: fn(s.program.cardio ?? []) } } : {}));

export default function Rutina() {
  const t = useTheme();
  const program = useStore((s) => s.program);
  const custom = useStore((s) => s.customExercises);
  const factors = useStore((s) => s.personalFactors);
  const [layout, setLayout] = useState<'columns' | 'rows'>('columns');
  const [dragging, setDragging] = useState(false);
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

  const items: CalItem[] = [
    ...sessions.map((ps) => ({ id: ps.id, day: ps.day, label: ps.name, sub: `${ps.exercises.length} ejercicios`, kind: 'session' as const })),
    ...(program?.cardio ?? []).map((c) => ({ id: c.id, day: c.day, label: c.type, sub: `${c.minutes} min`, kind: 'cardio' as const })),
  ];

  const onDropOption = (day: number, o: PaletteOption) => {
    if (o.kind === 'cardio') return setCardio((l) => [...l, { id: uid('cd'), day, type: o.key.slice(2) as CardioType, minutes: 30 }]);
    const base = sessionForOption(getState(), o.key);
    const taken = new Set(sessions.map((x) => x.name));
    let name = base.name;
    for (let n = 2; taken.has(name); n++) name = `${base.name} ${n}`;
    const ses: PlannedSession = { ...base, name, day };
    updateWeekSessions((l) => [...l, ses]);
    if (o.key === 'blank') router.push(`/editar-sesion/${ses.id}`);
  };
  const onMoveItem = (it: CalItem, day: number) => {
    if (it.kind === 'session') updatePlannedSession(it.id, (s) => ({ ...s, day }));
    else setCardio((l) => l.map((x) => (x.id === it.id ? { ...x, day } : x)));
  };
  const onPressItem = (it: CalItem) => {
    if (it.kind === 'session') return router.push(`/editar-sesion/${it.id}`);
    const steps = [20, 30, 45, 60];
    setCardio((l) => l.map((x) => (x.id === it.id ? { ...x, minutes: steps[(steps.indexOf(x.minutes) + 1) % steps.length] } : x)));
  };
  const onRemoveItem = (it: CalItem) => {
    if (it.kind === 'cardio') return setCardio((l) => l.filter((x) => x.id !== it.id));
    confirmAction(`¿Quitar ${it.label}?`, 'Se quita de la semana con sus ejercicios. Tu historial no se toca.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Quitar', style: 'destructive', onPress: () => updateWeekSessions((l) => l.filter((x) => x.id !== it.id)) },
    ]);
  };

  const lows = volume.filter((g) => priority.includes(g.group) && g.total < 8);

  if (!program) {
    return (
      <Screen>
        <H1>Rutina</H1>
        <Card>
          <H2>Todavía no tienes rutina</H2>
          <Body muted>Créala armando tu semana en un calendario, o entrena libre y al terminar guárdalo como rutina.</Body>
          <Button title="Crear rutina" onPress={() => router.push('/crear-rutina')} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scrollEnabled={!dragging}>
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
        today={today}
        onDropOption={onDropOption}
        onMoveItem={onMoveItem}
        onPressItem={onPressItem}
        onRemoveItem={onRemoveItem}
        onDragging={setDragging}
      />
      <Body muted style={{ fontSize: 12 }}>Toca un entrenamiento para ver y editar sus ejercicios. Arrástralo para cambiarlo de día. Toca un cardio para cambiar sus minutos.</Body>

      <Card>
        <Label>Tu cuerpo en este microciclo</Label>
        <Body3D volume={volume} />
      </Card>

      <Card>
        <Label>Músculos prioritarios</Label>
        <Body muted style={{ fontSize: 13 }}>Hasta 3 grupos que quieres desarrollar más. Te avisamos si les falta volumen.</Body>
        <Row style={{ flexWrap: 'wrap' }}>
          {muscleGroups.map((g) => <Chip key={g} label={g} selected={priority.includes(g)} onPress={() => togglePriority(g)} />)}
        </Row>
        {lows.length ? (
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>
            Prioridad con poco volumen: {lows.map((g) => `${g.group} (${fmtKg(g.total)})`).join(', ')}. Para crecer conviene 8 o más series por semana.
          </Text>
        ) : null}
      </Card>

      <Card>
        <Label>Series por grupo muscular en la semana</Label>
        <Body muted style={{ fontSize: 13 }}>Series efectivas por grupo. Los secundarios suman según su factor; las de aproximación no cuentan.</Body>
        <VolumeList data={volume} priority={priority} />
      </Card>

      <View style={{ alignItems: 'center' }}>
        <Pressable accessibilityRole="button" onPress={() => router.push('/crear-rutina')} style={{ padding: 8 }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.muted, textDecorationLine: 'underline' }}>Crear rutina nueva</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

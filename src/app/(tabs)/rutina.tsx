import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Body3D } from '../../components/Body3D';
import { Body, Button, Card, Chip, H1, H2, Label, Pill, Row, Screen, fmtKg } from '../../components/ui';
import { VolumeList } from '../../components/VolumeList';
import { WeekCalendar, CalItem, PaletteOption } from '../../components/WeekCalendar';
import { confirmAction } from '../../components/confirm';
import { muscleGroups, MuscleGroup } from '../../catalog/muscles';
import { templates } from '../../catalog/templates';
import { updatePlannedSession, updateWeekSessions } from '../../data/program';
import { getState, setState, uid, useStore } from '../../data/store';
import type { CardioType, PlannedCardio, PlannedSession } from '../../data/types';
import { cardioTypes, plannedWeekVolume, programPosition, sessionFromTemplate, weekSessions } from '../../domain/training';
import { brand, fonts, useTheme } from '../../theme';

const palette: PaletteOption[] = [
  { key: 'blank', label: 'En blanco', kind: 'session' },
  ...templates.map((tp) => ({ key: `t:${tp.id}`, label: tp.name, kind: 'session' as const })),
  ...cardioTypes.map((c) => ({ key: `c:${c}`, label: c, kind: 'cardio' as const })),
];

const setCardio = (fn: (l: PlannedCardio[]) => PlannedCardio[]) =>
  setState((s) => (s.program ? { program: { ...s.program, cardio: fn(s.program.cardio ?? []) } } : {}));

export default function Rutina() {
  const t = useTheme();
  const program = useStore((s) => s.program);
  const custom = useStore((s) => s.customExercises);
  const factors = useStore((s) => s.personalFactors);
  const [adding, setAdding] = useState(false);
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
    const ses: PlannedSession =
      o.key === 'blank' ? { id: uid('ps'), name: `Sesión ${sessions.length + 1}`, day, exercises: [] } : { ...sessionFromTemplate(getState(), o.key.slice(2)), day };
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
      <H1>Rutina</H1>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Mesociclo{program.mesoGoal ? ` · ${program.mesoGoal}` : ''}</Label>
          {pos ? <Pill label={`Semana ${pos.micro} de ${pos.total}`} tone="aqua" /> : null}
        </Row>
        <Body>
          {new Set(sessions.filter((x) => x.day !== null).map((x) => x.day)).size} días de rutina{program.microGoal ? ` · ${program.microGoal}` : ''}
          {program.cardio?.length ? ` · ${program.cardio.length} de cardio` : ''}
        </Body>
        {pos ? (
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {Array.from({ length: pos.total }, (_, i) => (
              <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i < pos.micro - 1 || pos.finished ? brand.aqua : i === pos.micro - 1 ? brand.orange : t.line }} />
            ))}
          </View>
        ) : null}
      </Card>

      <Row style={{ justifyContent: 'space-between' }}>
        <Label>Microciclo</Label>
        <Pressable accessibilityRole="button" onPress={() => setAdding(!adding)} hitSlop={8}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, textDecorationLine: 'underline' }}>{adding ? 'Listo' : '+ Agregar a la semana'}</Text>
        </Pressable>
      </Row>
      <WeekCalendar
        items={items}
        palette={adding ? palette : undefined}
        today={today}
        onDropOption={onDropOption}
        onMoveItem={onMoveItem}
        onPressItem={onPressItem}
        onRemoveItem={adding ? onRemoveItem : undefined}
        onDragging={setDragging}
      />
      <Body muted style={{ fontSize: 12 }}>Toca un entrenamiento para ver y editar sus ejercicios. Arrástralo para cambiarlo de día.</Body>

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

import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AthleteTag } from '../components/AthleteTag';
import { Body3D } from '../components/Body3D';
import { confirmAction } from '../components/confirm';
import { Body, Button, Chip, H1, Label, Row } from '../components/ui';
import { LayoutToggle } from '../components/LayoutToggle';
import { WeekCalendar, CalItem, PaletteOption } from '../components/WeekCalendar';
import { templates } from '../catalog/templates';

import { goals } from '../catalog/goals';
import { muscleGroups, MuscleGroup } from '../catalog/muscles';
import { getState, setState, uid, useStore } from '../data/store';
import type { BlockType, CardioType, Goal, PlannedCardio } from '../data/types';
import { createProgramFromPlan, plannedWeekVolume, sessionPalette, suggestSlots } from '../domain/training';
import { brand, fonts, useTheme } from '../theme';

const labelForTemplate = (id: string) => templates.find((x) => x.id === id)?.name ?? id;

const phases: { id: BlockType; hint: string }[] = [
  { id: 'acumulación', hint: 'Más volumen, cargas moderadas. Construir base.' },
  { id: 'intensificación', hint: 'Menos series, más carga. Acercarse al máximo.' },
  { id: 'realización', hint: 'Demostrar fuerza o pico de forma.' },
  { id: 'descarga', hint: 'Bajar el volumen para recuperar.' },
];

type Slot = { id: string; day: number; block?: number; order?: number; templateId: string };

export default function CrearRutina() {
  const { volver } = useLocalSearchParams<{ volver?: string }>(); // abierta desde la ficha de un alumno
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const profileGoal = useStore((s) => s.profile?.goal ?? 'Hipertrofia');
  const hasProgram = useStore((s) => !!s.program);
  const [step, setStep] = useState(0);
  const [priority, setPriority] = useState<MuscleGroup[]>([]);
  const [microGoal, setMicroGoal] = useState<Goal>(profileGoal);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [cardio, setCardio] = useState<PlannedCardio[]>([]);
  const [microcycles, setMicrocycles] = useState(4);
  const [mesoGoal, setMesoGoal] = useState<BlockType>('acumulación');
  const [dragging, setDragging] = useState(false);
  const [layout, setLayout] = useState<'columns' | 'rows'>('columns');
  const [palette] = useState<PaletteOption[]>(() => sessionPalette(getState()));

  const togglePriority = (g: MuscleGroup) => setPriority((p) => (p.includes(g) ? p.filter((x) => x !== g) : p.length >= 3 ? p : [...p, g]));

  const plan = { slots, cardio, priorityGroups: priority, microGoal, microcycles, mesoGoal };
  const preview = useMemo(() => {
    const s = getState();
    return plannedWeekVolume({ ...s, program: createProgramFromPlan(s, plan) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots, priority]);

  const items: CalItem[] = [
    ...slots.map((sl) => ({ id: sl.id, day: sl.day, block: sl.block, order: sl.order, label: palette.find((p) => p.key === sl.templateId || p.key === `t:${sl.templateId}`)?.label ?? labelForTemplate(sl.templateId), kind: 'session' as const })),
    ...cardio.map((c) => ({ id: c.id, day: c.day, block: c.block, order: c.order, minutes: c.minutes, label: c.type, sub: `${c.minutes} min`, kind: 'cardio' as const })),
  ];

  const onDropOption = (day: number, o: PaletteOption, block: number) => {
    if (o.kind === 'session') setSlots((l) => [...l, { id: uid('sl'), day, block, templateId: o.key }]);
    else setCardio((l) => [...l, { id: uid('cd'), day, block, type: o.key.slice(2) as CardioType, minutes: 30 }]);
  };
  const onMoveItem = (it: CalItem, day: number, block: number) => {
    if (it.kind === 'session') setSlots((l) => l.map((x) => (x.id === it.id ? { ...x, day, block } : x)));
    else setCardio((l) => l.map((x) => (x.id === it.id ? { ...x, day, block } : x)));
  };
  const onReorder = (ids: string[]) => {
    const pos = (id: string) => ids.indexOf(id);
    setSlots((l) => l.map((x) => (pos(x.id) >= 0 ? { ...x, order: pos(x.id) } : x)));
    setCardio((l) => l.map((x) => (pos(x.id) >= 0 ? { ...x, order: pos(x.id) } : x)));
  };
  const onRemoveItem = (it: CalItem) => {
    if (it.kind === 'session') setSlots((l) => l.filter((x) => x.id !== it.id));
    else setCardio((l) => l.filter((x) => x.id !== it.id));
  };
  // Tocar un cardio cambia sus minutos: 20 → 30 → 45 → 60 → 90 → 20
  const onPressItem = (it: CalItem) => {
    if (it.kind !== 'cardio') return;
    const steps = [20, 30, 45, 60, 90];
    setCardio((l) => l.map((x) => (x.id === it.id ? { ...x, minutes: steps[(steps.indexOf(x.minutes) + 1) % steps.length] } : x)));
  };

  const create = () => {
    const go = () => {
      setState({ program: createProgramFromPlan(getState(), plan) });
      if (volver) router.back();
      else router.replace('/rutina');
    };
    if (!hasProgram) return go();
    confirmAction('¿Reemplazar la rutina?', 'La rutina actual se cambia por esta. El historial no se toca.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Reemplazar', style: 'destructive', onPress: go },
    ]);
  };

  const trainingDays = new Set(slots.map((s) => s.day)).size;

  return (
    <ScrollView scrollEnabled={!dragging} style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 + insets.bottom, gap: 14 }}>
      <AthleteTag />
      <Row style={{ gap: 6 }}>
        {[0, 1, 2].map((i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= step ? brand.aqua : t.line }} />)}
      </Row>

      {step === 0 ? (
        <>
          <H1>Microciclo</H1>
          <Body muted>Tu semana de entrenamiento tipo, de lunes a domingo. Primero el objetivo y los músculos que quieres priorizar.</Body>
          <Label>Objetivo del microciclo</Label>
          <Row style={{ flexWrap: 'wrap' }}>{goals.map((g) => <Chip key={g} label={g} selected={microGoal === g} onPress={() => setMicroGoal(g)} />)}</Row>
          <Label>Músculos prioritarios (hasta 3)</Label>
          <Row style={{ flexWrap: 'wrap' }}>{muscleGroups.map((g) => <Chip key={g} label={g} selected={priority.includes(g)} onPress={() => togglePriority(g)} />)}</Row>
          <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }}>
            {priority.length ? `Elegidos: ${priority.join(', ')}. Les sumamos ejercicios hasta unas 10 series directas por semana.` : 'Opcional.'}
          </Text>
          <Button title="Siguiente: armar la semana" onPress={() => setStep(1)} style={{ marginTop: 8 }} />
        </>
      ) : step === 1 ? (
        <>
          <H1>Tu semana</H1>
          <Body muted>Arrastra entrenamientos a tu calendario. Cada día tiene mañana, tarde y noche: puedes poner dos el mismo día en bloques distintos (mejor mañana y noche). Cardio y deportes van en cualquier día, también en los de descanso.</Body>
          <Row style={{ flexWrap: 'wrap' }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted, width: '100%' }}>Atajo: partir de una semana sugerida</Text>
            {[2, 3, 4, 5, 6].map((d) => (
              <Chip key={d} label={`${d} días`} onPress={() => setSlots(suggestSlots(d).map((x) => ({ ...x, id: uid('sl') })))} />
            ))}
          </Row>
          <LayoutToggle value={layout} onChange={setLayout} />
          <WeekCalendar layout={layout} items={items} palette={palette} onDropOption={onDropOption} onMoveItem={onMoveItem} onReorder={onReorder} onRemoveItem={onRemoveItem} onPressItem={onPressItem} onDragging={setDragging} />
          <Body muted style={{ fontSize: 13 }}>
            {trainingDays} {trainingDays === 1 ? 'día' : 'días'} de rutina · {slots.length} {slots.length === 1 ? 'sesión' : 'sesiones'}
            {cardio.length ? ` · ${cardio.length} de cardio (no cuentan como día de rutina; toca para cambiar los minutos)` : ''}
          </Body>
          {slots.length ? (
            <>
              <Label>Así queda tu cuerpo esta semana</Label>
              <Body3D volume={preview} height={320} />
            </>
          ) : null}
          <View style={{ gap: 6, marginTop: 8 }}>
            <Button title="Siguiente: mesociclo" disabled={!slots.length} onPress={() => setStep(2)} />
            <Button title="Atrás" kind="ghost" onPress={() => setStep(0)} />
          </View>
        </>
      ) : (
        <>
          <H1>Mesociclo</H1>
          <Body muted>Cuántas semanas repites este microciclo y con qué objetivo. Al terminarlo, creas el siguiente.</Body>
          <Label>¿Cuántos microciclos?</Label>
          <Row style={{ flexWrap: 'wrap' }}>{[2, 3, 4, 5, 6, 8].map((n) => <Chip key={n} label={String(n)} selected={microcycles === n} onPress={() => setMicrocycles(n)} />)}</Row>
          <Body muted style={{ fontSize: 13 }}>{microcycles} semanas · {microcycles * slots.length} sesiones de rutina en total.</Body>
          <Label>Objetivo del mesociclo</Label>
          <View style={{ gap: 8 }}>
            {phases.map((p) => (
              <Text
                key={p.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: mesoGoal === p.id }}
                onPress={() => setMesoGoal(p.id)}
                style={{ padding: 14, borderRadius: 14, borderWidth: mesoGoal === p.id ? 2 : 1, borderColor: mesoGoal === p.id ? t.currentBorder : t.line, backgroundColor: mesoGoal === p.id ? t.current : t.surface, fontFamily: fonts.bodySemi, fontSize: 16, color: t.text }}
              >
                {p.id[0].toUpperCase() + p.id.slice(1)}
                {'\n'}
                <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }}>{p.hint}</Text>
              </Text>
            ))}
          </View>
          <View style={{ gap: 6, marginTop: 8 }}>
            <Button title="Crear rutina" onPress={create} />
            <Button title="Atrás" kind="ghost" onPress={() => setStep(1)} />
          </View>
          <Body muted style={{ fontSize: 12, textAlign: 'center' }}>Después puedes entrar a cada día del calendario y cambiar sus ejercicios.</Body>
        </>
      )}
    </ScrollView>
  );
}

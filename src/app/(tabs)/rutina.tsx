import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Body, Button, Card, Chip, H1, H2, Label, Pill, Row, Screen, fmtKg } from '../../components/ui';
import { VolumeList } from '../../components/VolumeList';
import { muscleGroups, MuscleGroup } from '../../catalog/muscles';
import { templates } from '../../catalog/templates';
import { getState, setState, uid, useStore } from '../../data/store';
import type { PlannedSession } from '../../data/types';
import { updateWeekSessions } from '../../data/program';
import { createProgram, findExercise, plannedWeekVolume, programPosition, sessionFromTemplate, weekSessions } from '../../domain/training';
import { brand, fonts, useTheme } from '../../theme';

const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export default function Rutina() {
  const t = useTheme();
  const program = useStore((s) => s.program);
  const custom = useStore((s) => s.customExercises);
  const factors = useStore((s) => s.personalFactors);
  const [showTemplates, setShowTemplates] = useState(false);
  void custom;
  void factors;

  const sessions = weekSessions(program);
  const volume = plannedWeekVolume(getState());
  const priority = program?.priorityGroups ?? [];
  const pos = programPosition(getState());

  const togglePriority = (g: MuscleGroup) =>
    setState((s) =>
      s.program
        ? { program: { ...s.program, priorityGroups: s.program.priorityGroups.includes(g) ? s.program.priorityGroups.filter((x) => x !== g) : s.program.priorityGroups.length >= 3 ? s.program.priorityGroups : [...s.program.priorityGroups, g] } }
        : {},
    );

  const addFromTemplate = (tid: string | null) => {
    const ses: PlannedSession = tid ? sessionFromTemplate(getState(), tid) : { id: uid('ps'), name: `Sesión ${sessions.length + 1}`, day: null, exercises: [] };
    if (!program) {
      setState((s) => ({ program: { ...createProgram(s, 2), blocks: [{ id: uid('blk'), type: 'acumulación', weeks: [{ id: uid('wk'), number: 1, deload: false, sessions: [ses] }] }] } }));
    } else updateWeekSessions((l) => [...l, ses]);
    setShowTemplates(false);
    router.push(`/editar-sesion/${ses.id}`);
  };

  const sorted = [...sessions].sort((a, b) => (a.day ?? 9) - (b.day ?? 9));
  const lows = volume.filter((g) => priority.includes(g.group) && g.total < 8);

  return (
    <Screen>
      <H1>Rutina</H1>
      {!program ? (
        <Card>
          <H2>Todavía no tienes rutina</H2>
          <Body muted>Créala definiendo tu microciclo y mesociclo, o entrena libre y al terminar guárdalo como rutina.</Body>
          <Button title="Crear rutina" onPress={() => router.push('/crear-rutina')} />
        </Card>
      ) : (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>Mesociclo{program.mesoGoal ? ` · ${program.mesoGoal}` : ''}</Label>
            {pos ? <Pill label={`Micro ${pos.micro} de ${pos.total}`} tone="aqua" /> : null}
          </Row>
          <Body>
            Microciclo de {sessions.length} {sessions.length === 1 ? 'sesión' : 'sesiones'}
            {program.microGoal ? ` · ${program.microGoal}` : ''}
          </Body>
          {pos ? (
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {Array.from({ length: pos.total }, (_, i) => (
                <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i < pos.micro - 1 || pos.finished ? brand.aqua : i === pos.micro - 1 ? brand.orange : t.line }} />
              ))}
            </View>
          ) : null}
        </Card>
      )}

      {sorted.map((ses) => {
        const sets = ses.exercises.reduce((n, pe) => n + pe.sets.filter((x) => x.type === 'efectiva').length, 0);
        return (
          <Card key={ses.id} onPress={() => router.push(`/editar-sesion/${ses.id}`)} accessibilityLabel={`Editar ${ses.name}`}>
            <Row style={{ justifyContent: 'space-between' }}>
              <H2>{ses.name}</H2>
              <Pill label={ses.day !== null ? dayNames[ses.day] : 'Sin día'} tone={ses.day !== null ? 'aqua' : 'muted'} />
            </Row>
            <Body muted style={{ fontSize: 13 }} >
              {ses.exercises.map((pe) => findExercise(getState(), pe.exerciseId)?.name).filter(Boolean).join(' · ') || 'Sin ejercicios todavía'}
            </Body>
            <Body muted style={{ fontSize: 12 }}>{ses.exercises.length} ejercicios · {sets} series efectivas</Body>
          </Card>
        );
      })}

      {showTemplates ? (
        <Card>
          <Label>Nueva sesión desde plantilla</Label>
          <Body muted style={{ fontSize: 13 }}>La plantilla se copia: puedes cambiarla sin afectar las demás.</Body>
          <Row style={{ flexWrap: 'wrap' }}>
            {templates.map((tp) => <Chip key={tp.id} label={tp.name} onPress={() => addFromTemplate(tp.id)} />)}
            <Chip label="En blanco" onPress={() => addFromTemplate(null)} />
          </Row>
          <Button title="Cancelar" kind="ghost" onPress={() => setShowTemplates(false)} />
        </Card>
      ) : (
        <Button title="+ Agregar sesión" kind="secondary" onPress={() => setShowTemplates(true)} />
      )}

      {program ? (
      <>
      <Card>
        <Label>Músculos prioritarios</Label>
        <Body muted style={{ fontSize: 13 }}>Hasta 3 grupos que quieres desarrollar más. Te avisamos si les falta volumen.</Body>
        <Row style={{ flexWrap: 'wrap' }}>
          {muscleGroups.map((g) => <Chip key={g} label={g} selected={priority.includes(g)} onPress={() => togglePriority(g)} />)}
        </Row>
        {lows.length ? (
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>
            Prioridad con poco volumen: {lows.map((g) => `${g.group} (${fmtKg(g.total)})`).join(', ')}. Para crecer conviene 8 o más series por microciclo.
          </Text>
        ) : null}
      </Card>

      <Card>
        <Label>Volumen planificado por microciclo</Label>
        <Body muted style={{ fontSize: 13 }}>Series efectivas por grupo. Los secundarios suman según su factor; las de aproximación no cuentan.</Body>
        <VolumeList data={volume} priority={priority} />
      </Card>
      </>
      ) : null}

      <View style={{ alignItems: 'center' }}>
        <Pressable accessibilityRole="button" onPress={() => router.push('/crear-rutina')} style={{ padding: 8 }}>
          <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.muted, textDecorationLine: 'underline' }}>Crear rutina nueva (microciclo y mesociclo)</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

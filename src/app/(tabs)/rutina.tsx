import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Body, Button, Card, Chip, H1, H2, Label, Pill, Row, Screen, fmtKg } from '../../components/ui';
import { VolumeList } from '../../components/VolumeList';
import { muscleGroups, MuscleGroup } from '../../catalog/muscles';
import { splitByDays, templates } from '../../catalog/templates';
import { getState, setState, uid, useStore } from '../../data/store';
import type { PlannedSession } from '../../data/types';
import { updateWeekSessions } from '../../data/program';
import { createProgram, findExercise, plannedWeekVolume, sessionFromTemplate, weekSessions } from '../../domain/training';
import { fonts, useTheme } from '../../theme';

const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export default function Rutina() {
  const t = useTheme();
  const program = useStore((s) => s.program);
  const custom = useStore((s) => s.customExercises);
  const factors = useStore((s) => s.personalFactors);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showSplits, setShowSplits] = useState(false);
  void custom;
  void factors;

  const sessions = weekSessions(program);
  const volume = plannedWeekVolume(getState());
  const priority = program?.priorityGroups ?? [];

  const togglePriority = (g: MuscleGroup) =>
    setState((s) =>
      s.program
        ? { program: { ...s.program, priorityGroups: s.program.priorityGroups.includes(g) ? s.program.priorityGroups.filter((x) => x !== g) : [...s.program.priorityGroups, g] } }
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

  const remake = (days: number) =>
    Alert.alert('¿Rehacer la rutina?', `Se reemplazan tus sesiones por el split "${splitByDays[days].label}". Tu historial no se toca.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Rehacer',
        style: 'destructive',
        onPress: () => {
          setState((s) => ({ program: { ...createProgram(s, days), priorityGroups: s.program?.priorityGroups ?? [] } }));
          setShowSplits(false);
        },
      },
    ]);

  const sorted = [...sessions].sort((a, b) => (a.day ?? 9) - (b.day ?? 9));
  const lows = volume.filter((g) => priority.includes(g.group) && g.total < 8);

  return (
    <Screen>
      <H1>Rutina</H1>
      <Body muted>{program ? program.name : 'Sin rutina'} · {sessions.length} sesiones por semana</Body>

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

      <Card>
        <Label>Músculos prioritarios</Label>
        <Body muted style={{ fontSize: 13 }}>Marca los grupos que quieres desarrollar más. Te avisamos si les falta volumen.</Body>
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
        <Label>Volumen planificado por semana</Label>
        <Body muted style={{ fontSize: 13 }}>Series efectivas por grupo. Los secundarios suman según su factor; las de aproximación no cuentan.</Body>
        <VolumeList data={volume} priority={priority} />
      </Card>

      {showSplits ? (
        <Card>
          <Label>Rehacer con split sugerido</Label>
          {[2, 3, 4, 5, 6].map((d) => (
            <Pressable key={d} accessibilityRole="button" onPress={() => remake(d)} style={{ paddingVertical: 8 }}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>{d} días · {splitByDays[d].label}</Text>
            </Pressable>
          ))}
          <Button title="Cancelar" kind="ghost" onPress={() => setShowSplits(false)} />
        </Card>
      ) : (
        <View style={{ alignItems: 'center' }}>
          <Pressable accessibilityRole="button" onPress={() => setShowSplits(true)} style={{ padding: 8 }}>
            <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.muted, textDecorationLine: 'underline' }}>Rehacer rutina con un split sugerido</Text>
          </Pressable>
        </View>
      )}
    </Screen>
  );
}

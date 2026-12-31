import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AthleteTag } from '../../components/AthleteTag';
import { ExercisePicker } from '../../components/ExercisePicker';
import { Body, Button, Card, Chip, Label, Row, Screen, Stepper, fmtKg } from '../../components/ui';
import { VolumeList } from '../../components/VolumeList';
import { blockNames } from '../../components/WeekCalendar';
import type { Exercise } from '../../catalog/exercises';
import { updatePlannedSession, updateWeekSessions } from '../../data/program';
import { getState, useStore } from '../../data/store';
import type { PrescribedExercise, PrescribedSet } from '../../data/types';
import { findExercise, plannedSessionVolume, prescribe, weekSessions } from '../../domain/training';
import { fonts, useTheme } from '../../theme';
import { confirmAction } from '../../components/confirm';

const dayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export default function EditarSesion() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const program = useStore((s) => s.program);
  const ses = weekSessions(program).find((x) => x.id === id);
  const [open, setOpen] = useState<string | null>(null);
  const [picker, setPicker] = useState<{ mode: 'add' } | { mode: 'swap'; peId: string } | null>(null);

  if (!ses) {
    return (
      <Screen padTop={false}>
        <Body>Esta sesión ya no existe.</Body>
      </Screen>
    );
  }

  const patch = (fn: Parameters<typeof updatePlannedSession>[1]) => updatePlannedSession(ses.id, fn);
  const patchPe = (peId: string, fn: (pe: PrescribedExercise) => PrescribedExercise) =>
    patch((s) => ({ ...s, exercises: s.exercises.map((pe) => (pe.id === peId ? fn(pe) : pe)) }));

  const move = (i: number, d: number) =>
    patch((s) => {
      const list = [...s.exercises];
      const j = i + d;
      if (j < 0 || j >= list.length) return s;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...s, exercises: list };
    });

  const onPick = (ex: Exercise) => {
    if (picker?.mode === 'add') {
      const pe = prescribe(ex);
      patch((s) => ({ ...s, exercises: [...s.exercises, pe] }));
      setOpen(pe.id);
    } else if (picker?.mode === 'swap') {
      patchPe(picker.peId, (pe) => (pe.exerciseId === ex.id ? pe : { ...pe, exerciseId: ex.id, loadSetAt: undefined, sets: pe.sets.map((x) => ({ ...x, kg: null })) }));
    }
    setPicker(null);
  };

  const remove = () =>
    confirmAction(`¿Borrar ${ses.name}?`, 'Se quita de la rutina. Las sesiones ya anotadas se mantienen.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          updateWeekSessions((l) => l.filter((x) => x.id !== ses.id));
          router.back();
        },
      },
    ]);

  const volume = plannedSessionVolume(getState(), ses);
  const swapEx = picker?.mode === 'swap' ? findExercise(getState(), ses.exercises.find((x) => x.id === picker.peId)?.exerciseId ?? '') : undefined;

  return (
    <Screen padTop={false}>
      <AthleteTag />
      <Label>Nombre</Label>
      <TextInput
        value={ses.name}
        onChangeText={(name) => patch((s) => ({ ...s, name }))}
        accessibilityLabel="Nombre de la sesión"
        style={{ fontFamily: fonts.display, fontSize: 24, color: t.text, borderBottomWidth: 1, borderBottomColor: t.line, paddingVertical: 6 }}
      />
      <Label>Día de la semana</Label>
      <Row style={{ flexWrap: 'wrap' }}>
        {dayNames.map((d, i) => <Chip key={d} label={d} selected={ses.day === i} onPress={() => patch((s) => ({ ...s, day: s.day === i ? null : i }))} />)}
      </Row>
      {ses.day !== null ? (
        <Row style={{ flexWrap: 'wrap' }}>
          {blockNames.map((bn, b) => {
            const taken = weekSessions(getState().program).some((x) => x.id !== ses.id && x.day === ses.day && x.block === b);
            return <Chip key={bn} label={taken ? `${bn} (ocupado)` : bn} selected={(ses.block ?? 1) === b} onPress={() => (taken ? undefined : patch((s) => ({ ...s, block: b })))} />;
          })}
        </Row>
      ) : null}

      <Label>Ejercicios</Label>
      {ses.exercises.map((pe, i) => {
        const ex = findExercise(getState(), pe.exerciseId);
        const aprox = pe.sets.filter((x) => x.type === 'aprox').length;
        const work = pe.sets.filter((x) => x.type === 'efectiva');
        const w = work[0];
        const isOpen = open === pe.id;
        return (
          <Card key={pe.id} onPress={isOpen ? undefined : () => setOpen(pe.id)} accessibilityLabel={`Editar ${ex?.name}`}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 16, color: t.text }}>
                {i + 1}. {ex?.name ?? pe.exerciseId}
              </Text>
              {isOpen ? (
                <Pressable accessibilityRole="button" onPress={() => setOpen(null)} hitSlop={10}>
                  <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted, textDecorationLine: 'underline' }}>Listo</Text>
                </Pressable>
              ) : null}
            </Row>
            <Body muted style={{ fontSize: 13 }}>
              {aprox ? `${aprox} aprox + ` : ''}
              {work.length} × {w ? `${w.repsMin}–${w.repsMax}` : '—'} · RIR {w?.rir ?? '—'} · {w?.restSec ?? 0} s{w?.kg ? ` · ${fmtKg(w.kg)} kg` : ''}
            </Body>
            {isOpen ? <PrescriptionEditor pe={pe} stepKg={ex?.stepKg || 1} onChange={(sets) => patchPe(pe.id, (x) => ({ ...x, sets, loadSetAt: workKg(sets) !== workKg(x.sets) ? Date.now() : x.loadSetAt }))} /> : null}
            {isOpen ? (
              <>
                <TextInput
                  value={pe.notes ?? ''}
                  onChangeText={(notes) => patchPe(pe.id, (x) => ({ ...x, notes }))}
                  placeholder="Nota técnica (opcional)"
                  placeholderTextColor={t.pending}
                  accessibilityLabel="Nota técnica"
                  style={{ fontFamily: fonts.body, fontSize: 14, color: t.text, borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 10 }}
                />
                <Row style={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
                  <LinkBtn label="↑ Subir" onPress={() => move(i, -1)} disabled={i === 0} />
                  <LinkBtn label="↓ Bajar" onPress={() => move(i, 1)} disabled={i === ses.exercises.length - 1} />
                  <LinkBtn label="Cambiar" onPress={() => setPicker({ mode: 'swap', peId: pe.id })} />
                  <LinkBtn label="Quitar" onPress={() => patch((s) => ({ ...s, exercises: s.exercises.filter((x) => x.id !== pe.id) }))} />
                </Row>
              </>
            ) : null}
          </Card>
        );
      })}
      <Button title="+ Agregar ejercicio" kind="secondary" onPress={() => setPicker({ mode: 'add' })} />

      {volume.some((g) => g.total > 0) ? (
        <Card>
          <Label>Lo que suma esta sesión</Label>
          <VolumeList data={volume.filter((g) => g.total > 0)} priority={program?.priorityGroups} compact={false} />
        </Card>
      ) : null}

      <Button title="Borrar sesión" kind="danger" onPress={remove} />

      <ExercisePicker
        visible={!!picker}
        title={picker?.mode === 'swap' ? 'Cambiar por…' : 'Agregar ejercicio'}
        suggestedIds={swapEx?.substitutes}
        onClose={() => setPicker(null)}
        onPick={onPick}
      />
    </Screen>
  );
}

const workKg = (sets: PrescribedSet[]) => sets.find((x) => x.type === 'efectiva')?.kg ?? null;

function LinkBtn({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} style={{ paddingVertical: 8, paddingHorizontal: 2 }}>
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, textDecorationLine: 'underline', opacity: disabled ? 0.35 : 1 }}>{label}</Text>
    </Pressable>
  );
}

// Edita todas las series efectivas a la vez (lo más común) y la cantidad de aproximaciones.
function PrescriptionEditor({ pe, stepKg, onChange }: { pe: PrescribedExercise; stepKg: number; onChange: (sets: PrescribedSet[]) => void }) {
  const work = pe.sets.filter((x) => x.type === 'efectiva');
  const aprox = pe.sets.filter((x) => x.type === 'aprox');
  const base: PrescribedSet = work[0] ?? { type: 'efectiva', repsMin: 8, repsMax: 12, kg: null, rir: 2, restSec: 90 };

  const rebuild = (nWork: number, nAprox: number, b: PrescribedSet) => {
    const a: PrescribedSet = { ...b, type: 'aprox', repsMin: 5, repsMax: 8, rir: 4, restSec: 60, kg: b.kg ? Math.round(b.kg * 0.6) : null };
    onChange([...Array.from({ length: nAprox }, () => ({ ...a })), ...Array.from({ length: nWork }, () => ({ ...b, type: 'efectiva' as const }))]);
  };
  const set = (p: Partial<PrescribedSet>) => {
    const b = { ...base, ...p };
    if (b.repsMin > b.repsMax) b.repsMax = b.repsMin;
    rebuild(work.length, aprox.length, b);
  };

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stepper label="Series efectivas" value={String(work.length)} onDown={() => rebuild(Math.max(1, work.length - 1), aprox.length, base)} onUp={() => rebuild(work.length + 1, aprox.length, base)} />
        <Stepper label="Aproximación" value={String(aprox.length)} onDown={() => rebuild(work.length, Math.max(0, aprox.length - 1), base)} onUp={() => rebuild(work.length, aprox.length + 1, base)} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stepper label="Reps mín." value={String(base.repsMin)} onDown={() => set({ repsMin: Math.max(1, base.repsMin - 1) })} onUp={() => set({ repsMin: base.repsMin + 1 })} />
        <Stepper label="Reps máx." value={String(base.repsMax)} onDown={() => set({ repsMax: Math.max(base.repsMin, base.repsMax - 1) })} onUp={() => set({ repsMax: base.repsMax + 1 })} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stepper label="RIR" value={String(base.rir)} onDown={() => set({ rir: Math.max(0, base.rir - 1) })} onUp={() => set({ rir: Math.min(5, base.rir + 1) })} />
        <Stepper label="Descanso (s)" value={String(base.restSec)} onDown={() => set({ restSec: Math.max(30, base.restSec - 15) })} onUp={() => set({ restSec: base.restSec + 15 })} onSet={(n) => n !== null && set({ restSec: n })} min={0} max={900} decimals={false} />
      </View>
      <Stepper label="Carga para la próxima sesión (kg, opcional)" value={base.kg ? fmtKg(base.kg) : '—'} onDown={() => set({ kg: base.kg && base.kg - stepKg > 0 ? base.kg - stepKg : null })} onUp={() => set({ kg: (base.kg ?? 0) + stepKg })} onSet={(n) => set({ kg: n || null })} min={0} />
    </View>
  );
}

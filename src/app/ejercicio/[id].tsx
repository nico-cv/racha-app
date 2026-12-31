import { AthleteTag } from '../../components/AthleteTag';
import { Pressable, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Body, Button, Card, H1, Label, Pill, Row, Screen, fmtDay, fmtKg } from '../../components/ui';
import { mainGroup } from '../../components/ExercisePicker';
import { muscleById } from '../../catalog/muscles';
import { exerciseById } from '../../catalog/exercises';
import { setState, useStore } from '../../data/store';
import { historyFor } from '../../domain/catalogView';
import { copyExerciseToLibrary } from '../../domain/training';
import { brand, fonts, useTheme } from '../../theme';
import { confirmAction } from '../../components/confirm';

export default function EjercicioDetalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const custom = useStore((s) => s.customExercises);
  const personal = useStore((s) => s.personalFactors[id]);
  const sessions = useStore((s) => s.sessions);
  const injuries = useStore((s) => s.profile?.injuries);
  const ex = exerciseById[id] ?? custom.find((e) => e.id === id);

  if (!ex) {
    return (
      <Screen padTop={false}>
        <Body>No encontramos este ejercicio.</Body>
      </Screen>
    );
  }

  const history = historyFor(sessions, ex.id);
  const best = history.reduce((m, h) => Math.max(m, h.e1rm), 0);
  const warn = (ex.contraindications ?? []).filter((z) => injuries?.includes(z));

  const setFactor = (muscle: string, value: number | null) =>
    setState((s) => {
      const cur = { ...(s.personalFactors[ex.id] ?? {}) };
      if (value === null) delete cur[muscle];
      else cur[muscle] = value;
      return { personalFactors: { ...s.personalFactors, [ex.id]: cur } };
    });

  const removeCustom = () =>
    confirmAction('¿Borrar este ejercicio?', 'Se quita del catálogo. Las sesiones ya anotadas se mantienen.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          setState((s) => ({ customExercises: s.customExercises.filter((e) => e.id !== ex.id) }));
          router.back();
        },
      },
    ]);

  const chart = [...history].reverse().slice(-12);
  const maxE = Math.max(1, ...chart.map((h) => h.e1rm));

  return (
    <Screen padTop={false}>
      <AthleteTag />
      <Stack.Screen options={{ title: '' }} />
      <H1>{ex.name}</H1>
      <Row style={{ flexWrap: 'wrap' }}>
        <Pill label={mainGroup(ex) ?? ''} />
        <Pill label={ex.equipment} tone="muted" />
        <Pill label={ex.kind} tone="muted" />
        {ex.loadType !== 'externa' ? <Pill label={ex.loadType} tone="muted" /> : null}
        {ex.custom ? <Pill label="propio" tone="orange" /> : null}
      </Row>
      <Row>
        <Button
          title="Copiar"
          kind="secondary"
          style={{ flex: 1, minHeight: 46 }}
          onPress={() => {
            const copy = copyExerciseToLibrary(ex);
            router.push(`/ejercicio/editar/${copy.id}?copia=1`);
          }}
        />
        {ex.custom ? <Button title="Editar" kind="secondary" style={{ flex: 1, minHeight: 46 }} onPress={() => router.push(`/ejercicio/editar/${ex.id}`)} /> : null}
      </Row>
      {!ex.custom ? <Body muted style={{ fontSize: 12 }}>Los del catálogo no se editan: cópialo y cambia la copia como quieras.</Body> : null}
      {ex.bilateralDumbbells ? <Body muted style={{ fontSize: 13 }}>Anota el peso de una mancuerna. El tonelaje lo cuenta por dos.</Body> : null}
      {warn.length ? (
        <Card style={{ borderColor: brand.orange, borderWidth: 2 }}>
          <Body>Ojo: marcaste molestias en {warn.join(', ')}. Este ejercicio puede cargar esa zona.</Body>
        </Card>
      ) : null}

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Músculos y cuánto cuenta cada serie</Label>
        </Row>
        <Body muted style={{ fontSize: 13 }}>
          El principal cuenta siempre 100 %. Si sientes que un secundario trabaja más o menos, ajústalo: cambia tu volumen semanal desde hoy en adelante.
        </Body>
        {ex.muscles.map((m) => {
          const mine = personal?.[m.muscle];
          const value = m.role === 'principal' ? 100 : (mine ?? m.factor);
          return (
            <View key={m.muscle} style={{ gap: 6, paddingVertical: 6, borderTopWidth: 1, borderTopColor: t.line }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>{muscleById[m.muscle]?.name ?? m.muscle}</Text>
                  <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>
                    {m.role === 'principal' ? 'Principal' : mine !== undefined ? `Tu ajuste · sugerido ${m.factor} %` : 'Sugerido'}
                  </Text>
                </View>
                {m.role === 'secundario' ? (
                  <Row>
                    <StepBtn label="−" onPress={() => setFactor(m.muscle, Math.max(0, value - 10))} />
                    <Text style={{ fontFamily: fonts.displayBold, fontSize: 17, color: t.text, width: 56, textAlign: 'center' }}>{value} %</Text>
                    <StepBtn label="+" onPress={() => setFactor(m.muscle, Math.min(90, value + 10))} />
                  </Row>
                ) : (
                  <Text style={{ fontFamily: fonts.displayBold, fontSize: 17, color: t.text }}>100 %</Text>
                )}
              </Row>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: t.line, overflow: 'hidden' }}>
                <View style={{ width: `${value}%`, height: '100%', backgroundColor: m.role === 'principal' ? brand.aqua : t.currentBorder, opacity: m.role === 'principal' ? 1 : 0.6 }} />
              </View>
              {mine !== undefined ? (
                <Pressable accessibilityRole="button" onPress={() => setFactor(m.muscle, null)}>
                  <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted, textDecorationLine: 'underline' }}>Volver al sugerido</Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Tu progreso</Label>
          {best > 0 ? <Pill label={`1RM est. ${fmtKg(best)} kg`} tone="orange" /> : null}
        </Row>
        {history.length ? (
          <>
            {chart.filter((h) => h.e1rm > 0).length > 1 ? (
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 90 }} accessibilityLabel="1RM estimado por sesión">
                {chart.map((h) => (
                  <View key={h.sessionId} style={{ flex: 1, maxWidth: 28, height: `${Math.max(4, (h.e1rm / maxE) * 100)}%`, borderRadius: 4, backgroundColor: h.e1rm === best ? brand.orange : brand.aqua }} />
                ))}
              </View>
            ) : null}
            {history.slice(0, 8).map((h) => (
              <Row key={h.sessionId} style={{ justifyContent: 'space-between' }}>
                <Body muted style={{ fontSize: 13, width: 110 }}>{fmtDay(h.date)}</Body>
                <Body style={{ flex: 1, fontSize: 14 }}>{h.sets.map((x) => `${fmtKg(x.kg)}×${x.reps}`).join('  ')}</Body>
              </Row>
            ))}
            <Body muted style={{ fontSize: 12 }}>1RM estimado con Epley, solo con series de hasta 10 repeticiones.</Body>
          </>
        ) : (
          <Body muted>Todavía no lo anotas. Tu historial y récords aparecen aquí.</Body>
        )}
      </Card>

      {ex.substitutes?.length ? (
        <Card>
          <Label>Puedes cambiarlo por</Label>
          {ex.substitutes.map((sid) => (
            <Pressable key={sid} accessibilityRole="link" onPress={() => router.push(`/ejercicio/${sid}`)}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text, textDecorationLine: 'underline', paddingVertical: 4 }}>{exerciseById[sid]?.name ?? sid}</Text>
            </Pressable>
          ))}
        </Card>
      ) : null}

      {ex.custom ? <Button title="Borrar ejercicio" kind="danger" onPress={removeCustom} /> : null}
    </Screen>
  );
}

function StepBtn({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label === '+' ? 'Subir factor' : 'Bajar factor'} onPress={onPress} style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
      <Text style={{ fontFamily: fonts.bodySemi, fontSize: 20, color: t.text }}>{label}</Text>
    </Pressable>
  );
}

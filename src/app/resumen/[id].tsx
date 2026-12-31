import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AthleteTag } from '../../components/AthleteTag';
import { RachaMark } from '../../components/RachaMark';
import { Body, Button, Card, H1, Label, Pill, Row, Screen, fmtDay, fmtKg } from '../../components/ui';
import { SELF, getActiveId, getState, setState, useStore } from '../../data/store';
import { createProgram, findExercise, latestBodyWeight, plannedFromLogged, sessionMuscleTonnage, sessionStats, sessionVolume, tonnageKg, trainedDays } from '../../domain/training';
import { fmtNum, fmtWeight, toUnit, useUnit } from '../../domain/units';
import { updateWeekSessions } from '../../data/program';
import { brand, fonts, useTheme } from '../../theme';

export default function Resumen() {
  const { id, fin, coach } = useLocalSearchParams<{ id: string; fin?: string; coach?: string }>();
  const t = useTheme();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));
  const [register, setRegister] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [routineName, setRoutineName] = useState('');
  const unit = useUnit();

  if (!session) {
    return (
      <Screen>
        <Body>No encontramos esta sesión.</Body>
        <Button title="Volver" onPress={() => router.back()} />
      </Screen>
    );
  }

  const s = getState();
  const stats = sessionStats(s, session);
  const vol = sessionVolume(s, session).filter((g) => g.total > 0).sort((a, b) => b.total - a.total);
  const day = trainedDays(s);
  const muscleTon = sessionMuscleTonnage(s, session);
  const maxTon = Math.max(1, ...muscleTon.map((m) => m.kg));
  const tonU = toUnit(stats.tonnage, unit);
  const patch = (p: { rating?: number; note?: string; coachComment?: string }) =>
    setState((st) => ({ sessions: st.sessions.map((x) => (x.id === session.id ? { ...x, ...p } : x)) }));

  const big = { fontFamily: fonts.display, fontSize: 30, color: t.text };

  const done = () => {
    if (register && !session.plannedSessionId) {
      const day = repeat ? (new Date(session.startedAt).getDay() + 6) % 7 : null;
      const ps = plannedFromLogged(session, routineName.trim() || session.name, day);
      if (!getState().program) {
        setState((st) => {
          const base = createProgram(st, 1);
          return { program: { ...base, name: 'Mi rutina', microcycles: 4, mesoGoal: 'acumulación', microGoal: st.profile?.goal ?? 'Hipertrofia', blocks: [{ ...base.blocks[0], weeks: [{ ...base.blocks[0].weeks[0], sessions: [ps] }] }] } };
        });
      } else updateWeekSessions((l) => [...l, ps]);
      setState((st) => ({ sessions: st.sessions.map((x) => (x.id === session.id ? { ...x, plannedSessionId: ps.id, name: ps.name } : x)) }));
    }
    // La sesión de un alumno se abrió desde su ficha: se vuelve ahí.
    if (getActiveId() !== SELF && router.canGoBack()) router.back();
    else if (router.canDismiss()) router.dismissAll();
    else router.replace('/');
  };

  // Si se terminó por error, se puede volver a la sesión y seguir anotando.
  const back = () => {
    if (fin) {
      setState((st) => ({ sessions: st.sessions.map((x) => (x.id === session.id ? { ...x, finishedAt: null } : x)) }));
      router.replace(`/sesion/${session.id}`);
    } else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Screen>
      <Pressable accessibilityRole="button" onPress={back} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingVertical: 4 }}>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>‹ {fin ? 'Volver a la sesión' : 'Volver'}</Text>
      </Pressable>
      <AthleteTag />
      <Row style={{ justifyContent: 'space-between' }}>
        <RachaMark size={40} />
        <Pill label={fmtDay(session.startedAt)} tone="muted" />
      </Row>
      <Text style={{ fontFamily: fonts.display, fontSize: 14, letterSpacing: 2.5, color: brand.orange }}>DÍA {day} DE TU RACHA</Text>
      <H1>{fin ? `${session.name}, hecha.` : session.name}</H1>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[
          { v: String(stats.sets), l: stats.sets === 1 ? 'serie efectiva' : 'series efectivas' },
          { v: `${stats.minutes}`, l: stats.minutes === 1 ? 'minuto' : 'minutos' },
          { v: unit === 'kg' && tonU >= 1000 ? `${fmtKg(tonU / 1000)} t` : `${Math.round(tonU)}`, l: unit === 'kg' && tonU >= 1000 ? 'tonelaje' : `${unit} movidos` },
        ].map((k) => (
          <Card key={k.l} style={{ flex: 1, gap: 2 }}>
            <Text style={big}>{k.v}</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{k.l}</Text>
          </Card>
        ))}
      </View>

      {stats.records.length ? (
        <Card style={{ borderColor: brand.orange, borderWidth: 2 }}>
          <Label>{fin ? 'Récords de hoy' : 'Récords'}</Label>
          {stats.records.map((r) => (
            <Row key={r.exerciseId} style={{ justifyContent: 'space-between' }}>
              <Body style={{ flex: 1 }}>{findExercise(s, r.exerciseId)?.name}</Body>
              <Body muted style={{ fontSize: 13 }}>
                {fmtWeight(r.kg, unit)} × {r.reps} · 1RM ≈ {fmtWeight(r.e1rm, unit)} {unit}
              </Body>
            </Row>
          ))}
        </Card>
      ) : null}

      <Card>
        <Label>Detalle</Label>
        {session.exercises.map((e, ei) => {
          const ex = findExercise(s, e.exerciseId);
          const bw = latestBodyWeight(s);
          const kgLabel = `${unit}${ex?.bilateralDumbbells ? ' c/u' : ex?.loadType === 'asistida' ? ' asist.' : ex?.loadType === 'peso corporal + lastre' ? ' lastre' : ''}`;
          const done = e.sets.filter((x) => x.doneAt);
          const exTon = done.filter((x) => x.type === 'efectiva').reduce((n, x) => n + tonnageKg(ex, x.kg, x.reps, bw), 0);
          let n = 0;
          const cell = { flex: 1, textAlign: 'center' as const, fontFamily: fonts.bodySemi, fontSize: 14, color: t.text };
          const head = { flex: 1, textAlign: 'center' as const, fontFamily: fonts.body, fontSize: 11, color: t.muted };
          return (
            <View key={ei} style={{ gap: 4, paddingTop: 10, borderTopWidth: ei ? 1 : 0, borderTopColor: t.line }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Pressable style={{ flex: 1 }} accessibilityRole="link" onPress={() => router.push(`/ejercicio/${e.exerciseId}`)}>
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: t.text }}>{ex?.name ?? e.exerciseId}</Text>
                </Pressable>
                <Text style={{ fontFamily: fonts.displayBold, fontSize: 14, color: t.text }}>{fmtNum(toUnit(exTon, unit))} {unit}</Text>
              </Row>
              {done.length ? (
                <>
                  <View style={{ flexDirection: 'row' }}>
                    <Text style={[head, { flex: 0, width: 36 }]}>Serie</Text>
                    <Text style={head}>{kgLabel}</Text>
                    <Text style={head}>Reps</Text>
                    <Text style={head}>RIR</Text>
                    <Text style={head}>Ton. {unit}</Text>
                  </View>
                  {e.sets.map((x, si) => {
                    if (!x.doneAt) return null;
                    const aprox = x.type === 'aprox';
                    if (!aprox) n++;
                    return (
                      <View key={si} style={{ flexDirection: 'row', paddingVertical: 2 }}>
                        <Text style={[cell, { flex: 0, width: 36, color: t.muted }]}>{aprox ? 'A' : n}</Text>
                        <Text style={cell}>{fmtWeight(x.kg, unit)}</Text>
                        <Text style={cell}>{x.reps}</Text>
                        <Text style={cell}>{x.rir}</Text>
                        <Text style={[cell, aprox && { color: t.muted }]}>{aprox ? '—' : fmtWeight(tonnageKg(ex, x.kg, x.reps, bw), unit)}</Text>
                      </View>
                    );
                  })}
                </>
              ) : (
                <Body muted style={{ fontSize: 13 }}>Sin series hechas.</Body>
              )}
            </View>
          );
        })}
      </Card>

      {muscleTon.length ? (
        <Card>
          <Label>Tonelaje por músculo</Label>
          <Body muted style={{ fontSize: 12 }}>Según la distribución del estímulo: cada ejercicio reparte su tonelaje según el factor de cada músculo (principal 100 %). Las aproximaciones no cuentan.</Body>
          {muscleTon.map((m) => {
            const v = vol.find((g) => g.group === m.group);
            return (
              <View key={m.group} style={{ gap: 4 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text, flex: 1 }}>{m.group}</Text>
                  <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>
                    {fmtWeight(m.kg, unit)} {unit}
                    {v ? ` · ${fmtKg(v.total)} ${v.total === 1 ? 'serie' : 'series'}` : ''}
                  </Text>
                </Row>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: t.line, overflow: 'hidden' }}>
                  <View style={{ width: `${(m.kg / maxTon) * 100}%`, height: '100%', backgroundColor: brand.aqua }} />
                </View>
              </View>
            );
          })}
        </Card>
      ) : null}

      {coach ? (
        <Card style={{ borderColor: t.currentBorder }}>
          <Label>Tu comentario como coach</Label>
          <TextInput
            value={session.coachComment ?? ''}
            onChangeText={(coachComment) => patch({ coachComment })}
            placeholder="Qué estuvo bien, qué corregir, qué cambia la próxima vez…"
            placeholderTextColor={t.pending}
            multiline
            accessibilityLabel="Comentario del coach"
            style={{ fontFamily: fonts.body, fontSize: 15, color: t.text, minHeight: 70, textAlignVertical: 'top', borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 12 }}
          />
          <Body muted style={{ fontSize: 12 }}>Se guarda al escribir y aparece en el resumen de esta sesión.</Body>
        </Card>
      ) : session.coachComment?.trim() ? (
        <Card style={{ borderColor: t.currentBorder }}>
          <Label>Comentario del coach</Label>
          <Body>{session.coachComment}</Body>
        </Card>
      ) : null}

      {!fin ? (
        session.rating || session.note ? (
          <Card>
            <Label>Cómo te sentiste</Label>
            {session.rating ? <Body>{session.rating} de 5</Body> : null}
            {session.note ? <Body muted>{session.note}</Body> : null}
          </Card>
        ) : null
      ) : (
      <Card>
        <Label>¿Cómo te sentiste?</Label>
        <Row style={{ justifyContent: 'space-between' }}>
          {[1, 2, 3, 4, 5].map((n) => {
            const on = (session.rating ?? 0) >= n;
            return (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={`${n} de 5`}
                onPress={() => patch({ rating: n })}
                style={{ flex: 1, height: 48, marginHorizontal: 3, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? brand.aqua : t.bg, borderWidth: 1, borderColor: on ? brand.aqua : t.line }}
              >
                <Text style={{ fontFamily: fonts.displayBold, fontSize: 17, color: on ? brand.ink : t.muted }}>{n}</Text>
              </Pressable>
            );
          })}
        </Row>
        <TextInput
          value={session.note}
          onChangeText={(note) => patch({ note })}
          placeholder="Nota (opcional): sueño, energía, molestias…"
          placeholderTextColor={t.pending}
          multiline
          accessibilityLabel="Nota de la sesión"
          style={{ fontFamily: fonts.body, fontSize: 15, color: t.text, minHeight: 70, textAlignVertical: 'top', borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 12 }}
        />
      </Card>
      )}

      {fin && !session.plannedSessionId ? (
        <Card>
          <Label>¿Lo guardas como rutina?</Label>
          <Check label="Registrar rutina" hint="Queda como sesión en tu rutina, con estos ejercicios y series." checked={register} onPress={() => { setRegister(!register); if (register) setRepeat(false); }} />
          <Check label="Repetir cada semana" hint={`Te la propone cada ${weekdayName(session.startedAt)}.`} checked={repeat} onPress={() => { setRepeat(!repeat); if (!repeat) setRegister(true); }} />
          {register ? (
            <TextInput
              value={routineName}
              onChangeText={setRoutineName}
              placeholder="Nombre (ej: Torso, Pierna, Empuje)"
              placeholderTextColor={t.pending}
              accessibilityLabel="Nombre de la rutina"
              style={{ fontFamily: fonts.bodyMedium, fontSize: 16, color: t.text, borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 12, height: 48 }}
            />
          ) : null}
        </Card>
      ) : null}

      {fin ? <Button title="Listo" onPress={done} /> : null}
    </Screen>
  );
}

const weekdayName = (t: number) => ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][new Date(t).getDay()];

function Check({ label, hint, checked, onPress }: { label: string; hint: string; checked: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={onPress} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 6 }}>
      <View style={{ width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: checked ? brand.aqua : t.pending, backgroundColor: checked ? brand.aqua : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {checked ? <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: brand.ink }}>✓</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 15, color: t.text }}>{label}</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{hint}</Text>
      </View>
    </Pressable>
  );
}

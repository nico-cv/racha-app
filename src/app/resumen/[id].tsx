import { Pressable, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { RachaMark } from '../../components/RachaMark';
import { Body, Button, Card, H1, Label, Pill, Row, Screen, fmtDay, fmtKg } from '../../components/ui';
import { getState, setState, useStore } from '../../data/store';
import { findExercise, sessionStats, sessionVolume, trainedDays } from '../../domain/training';
import { brand, fonts, useTheme } from '../../theme';

export default function Resumen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const session = useStore((s) => s.sessions.find((x) => x.id === id));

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
  const patch = (p: { rating?: number; note?: string }) =>
    setState((st) => ({ sessions: st.sessions.map((x) => (x.id === session.id ? { ...x, ...p } : x)) }));

  const big = { fontFamily: fonts.display, fontSize: 30, color: t.text };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <RachaMark size={40} />
        <Pill label={fmtDay(session.startedAt)} tone="muted" />
      </Row>
      <Text style={{ fontFamily: fonts.display, fontSize: 14, letterSpacing: 2.5, color: brand.orange }}>DÍA {day} DE TU RACHA</Text>
      <H1>{session.name}, hecha.</H1>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[
          { v: String(stats.sets), l: stats.sets === 1 ? 'serie efectiva' : 'series efectivas' },
          { v: `${stats.minutes}`, l: stats.minutes === 1 ? 'minuto' : 'minutos' },
          { v: stats.tonnage >= 1000 ? `${fmtKg(stats.tonnage / 1000)} t` : `${Math.round(stats.tonnage)}`, l: stats.tonnage >= 1000 ? 'tonelaje' : 'kg movidos' },
        ].map((k) => (
          <Card key={k.l} style={{ flex: 1, gap: 2 }}>
            <Text style={big}>{k.v}</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{k.l}</Text>
          </Card>
        ))}
      </View>

      {stats.records.length ? (
        <Card style={{ borderColor: brand.orange, borderWidth: 2 }}>
          <Label>Récords de hoy</Label>
          {stats.records.map((r) => (
            <Row key={r.exerciseId} style={{ justifyContent: 'space-between' }}>
              <Body style={{ flex: 1 }}>{findExercise(s, r.exerciseId)?.name}</Body>
              <Body muted style={{ fontSize: 13 }}>
                {fmtKg(r.kg)} × {r.reps} · 1RM ≈ {fmtKg(r.e1rm)} kg
              </Body>
            </Row>
          ))}
        </Card>
      ) : null}

      {vol.length ? (
        <Card>
          <Label>Series por grupo muscular</Label>
          {vol.map((g) => (
            <Row key={g.group} style={{ justifyContent: 'space-between' }}>
              <Body style={{ flex: 1 }}>{g.group}</Body>
              <Body muted style={{ fontSize: 13 }}>
                {fmtKg(g.total)}
                {g.indirect > 0 && g.direct > 0 ? ` (${g.direct} directas)` : g.direct === 0 ? ' indirectas' : ''}
              </Body>
            </Row>
          ))}
        </Card>
      ) : null}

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

      <Button title="Listo" onPress={() => (router.canDismiss() ? router.dismissAll() : router.replace('/'))} />
    </Screen>
  );
}

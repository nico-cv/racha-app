import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Body, Card, Label, Row, fmtDay, fmtKg } from './ui';
import { useStore } from '../data/store';
import { cardioPace, startOfWeek } from '../domain/training';
import { fonts, useTheme } from '../theme';

// Bitácora de cardio y deportes: resumen de la semana y cada registro con sus datos y comentarios.
export function CardioLogList() {
  const t = useTheme();
  const log = useStore((s) => s.cardioLog);
  const [weekStart] = useState(() => startOfWeek());
  const sorted = [...log].sort((a, b) => b.date - a.date);
  const week = log.filter((l) => l.date >= weekStart);
  const weekMin = week.reduce((n, l) => n + l.minutes, 0);
  const weekKm = week.reduce((n, l) => n + (l.km ?? 0), 0);
  const weekKcal = week.reduce((n, l) => n + (l.kcal ?? 0), 0);
  return (
    <View style={{ gap: 12 }}>
      <Card>
        <Label>Cardio esta semana</Label>
        <View style={{ flexDirection: 'row' }}>
          {[
            { v: String(weekMin), l: 'minutos' },
            { v: fmtKg(weekKm), l: 'km' },
            { v: String(Math.round(weekKcal)), l: 'kcal' },
          ].map((k) => (
            <View key={k.l} style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 26, color: t.text }}>{k.v}</Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{k.l}</Text>
            </View>
          ))}
        </View>
      </Card>

      {!sorted.length ? <Body muted>Todavía no anotas cardio. Al terminar uno, quedará aquí con tus datos y comentarios.</Body> : null}
      {sorted.map((l) => {
        const p = cardioPace(l.minutes, l.seconds, l.km);
        const bits = [
          l.seconds ? `${Math.floor(l.seconds / 60)}:${String(l.seconds % 60).padStart(2, '0')}` : `${l.minutes} min`,
          l.km ? `${fmtKg(l.km)} km` : null,
          p ? `${fmtKg(p.kmh)} km/h · ${p.pace} /km` : null,
          l.kcal ? `${l.kcal} kcal` : null,
          l.avgHr ? `${l.avgHr} lpm` : null,
        ].filter(Boolean);
        return (
          <Card key={l.id} onPress={() => router.push({ pathname: '/cardio/registro', params: { id: l.id } })} accessibilityLabel={`Editar ${l.type} del ${fmtDay(l.date)}`} style={{ gap: 4, paddingVertical: 12 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: t.text }}>{l.type}</Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{fmtDay(l.date)}</Text>
            </Row>
            <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.text }}>{bits.join(' · ')}</Text>
            {l.result ? <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>Resultado: {l.result}</Text> : null}
            {l.note ? <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }}>{l.note}</Text> : null}
          </Card>
        );
      })}
    </View>
  );
}

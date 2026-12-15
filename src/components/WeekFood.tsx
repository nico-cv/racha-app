import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Body, Card, Label, Row } from './ui';
import { getState, useStore } from '../data/store';
import { weekNutrition } from '../domain/nutrition';
import { startOfWeek } from '../domain/training';
import { brand, fonts, useTheme } from '../theme';

const letters = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

// Calorías de la semana día a día contra la meta, con el promedio y el cambio de peso al lado.
export function WeekFood({ weekStart = startOfWeek() }: { weekStart?: number }) {
  const t = useTheme();
  useStore((s) => s.foodLog);
  const measurements = useStore((s) => s.measurements);
  const [today] = useState(() => Date.now());
  const s = getState();
  const w = weekNutrition(s, weekStart);
  if (!s.foodLog.length) return null;
  const max = Math.max(...w.days.map((d) => Math.max(d.kcal, d.target)), 1);
  const avgTarget = Math.round(w.days.reduce((a, d) => a + d.target, 0) / 7);
  const inWeek = measurements.filter((m) => m.date >= weekStart - 7 * 86400000).sort((a, b) => a.date - b.date);
  const delta = inWeek.length > 1 ? inWeek[inWeek.length - 1].weightKg - inWeek[0].weightKg : null;

  return (
    <Card onPress={() => router.push('/comida')} accessibilityLabel="Ver comida">
      <Row style={{ justifyContent: 'space-between' }}>
        <Label>Comida esta semana</Label>
        <Text style={{ fontFamily: fonts.bodySemi, fontSize: 12, color: t.muted }}>{w.loggedDays} de 7 días anotados</Text>
      </Row>
      <Row style={{ gap: 18, alignItems: 'flex-end' }}>
        <View>
          <Text style={{ fontFamily: fonts.display, fontSize: 26, color: t.text }}>{w.avgKcal || '–'}</Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>kcal promedio · meta {avgTarget}</Text>
        </View>
        <View>
          <Text style={{ fontFamily: fonts.display, fontSize: 26, color: t.text }}>{w.avgProtein || '–'} g</Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>proteína promedio</Text>
        </View>
      </Row>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 80, gap: 6, marginTop: 4 }}>
        {w.days.map((d, i) => {
          const over = d.kcal > d.target * 1.05;
          const future = d.dayStart > today;
          return (
            <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
              <View style={{ width: '100%', flex: 1, justifyContent: 'flex-end' }}>
                {/* línea de la meta del día */}
                <View style={{ position: 'absolute', left: 0, right: 0, bottom: `${(d.target / max) * 100}%`, height: 2, backgroundColor: t.muted, opacity: 0.5 }} />
                <View style={{ height: `${(d.kcal / max) * 100}%`, borderRadius: 4, backgroundColor: over ? brand.orange : brand.aqua, opacity: future ? 0.3 : 1 }} />
              </View>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 11, color: t.muted }}>{letters[i]}</Text>
            </View>
          );
        })}
      </View>
      {delta !== null ? (
        <Body muted style={{ fontSize: 13 }}>
          Peso: {delta >= 0 ? '+' : '−'}{String(Math.abs(Math.round(delta * 10) / 10)).replace('.', ',')} kg en tus últimas mediciones.
        </Body>
      ) : null}
    </Card>
  );
}

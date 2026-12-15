import { Text, View } from 'react-native';
import type { Macros, Micros } from '../data/types';
import type { MicroGoal, Target } from '../domain/nutrition';
import { brand, fonts, useTheme } from '../theme';
import { KcalRing } from './NutritionSummary';
import { Label, Row } from './ui';

const fmt = (n: number) => (n >= 100 ? String(Math.round(n)) : String(Math.round(n * 10) / 10).replace('.', ','));

function Bar({ pct, color }: { pct: number; color: string }) {
  const t = useTheme();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: t.line, overflow: 'hidden' }}>
      <View style={{ width: `${Math.min(1, pct) * 100}%`, height: '100%', borderRadius: 4, backgroundColor: color }} />
    </View>
  );
}

// 1. Calorías ingeridas contra la meta.
export function CaloriesBlock({ eaten, target }: { eaten: number; target: Target }) {
  const t = useTheme();
  return (
    <Row style={{ gap: 18 }}>
      <KcalRing eaten={eaten} target={target.kcal} size={110} />
      <View style={{ flex: 1, gap: 8 }}>
        <View>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>Ingeridas</Text>
          <Text style={{ fontFamily: fonts.display, fontSize: 26, color: t.text }}>
            {Math.round(eaten)} <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>kcal</Text>
          </Text>
        </View>
        <View>
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>Objetivo</Text>
          <Text style={{ fontFamily: fonts.display, fontSize: 26, color: brand.aquaStrong }}>
            {target.kcal} <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.muted }}>kcal</Text>
          </Text>
        </View>
      </View>
    </Row>
  );
}

// 2. Macros: gramos contra la meta, % logrado y qué parte de las calorías aporta cada uno.
export function MacrosBlock({ eaten, target }: { eaten: Macros; target: Target }) {
  const t = useTheme();
  const kcalOf = { protein: 4, carbs: 4, fat: 9 } as const;
  const rows = [
    { key: 'protein' as const, label: 'Proteína', color: brand.orange },
    { key: 'carbs' as const, label: 'Carbohidratos', color: brand.aqua },
    { key: 'fat' as const, label: 'Grasas', color: t.mode === 'dark' ? '#F5F5F2' : '#5E5E5A' },
  ];
  const eatenKcal = Math.max(1, eaten.protein * 4 + eaten.carbs * 4 + eaten.fat * 9);
  return (
    <View style={{ gap: 12 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Label>Macronutrientes</Label>
        <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>% de calorías: tuyo / meta</Text>
      </Row>
      {rows.map((r) => {
        const goalPct = Math.round(((target[r.key] * kcalOf[r.key]) / Math.max(1, target.kcal)) * 100);
        const nowPct = eaten.kcal > 0 ? Math.round(((eaten[r.key] * kcalOf[r.key]) / eatenKcal) * 100) : 0;
        const done = target[r.key] > 0 ? eaten[r.key] / target[r.key] : 0;
        return (
          <View key={r.key} style={{ gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Row style={{ gap: 6 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: r.color }} />
                <Text style={{ fontFamily: fonts.bodySemi, fontSize: 14, color: t.text }}>{r.label}</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>{nowPct}% / {goalPct}%</Text>
              </Row>
              <Text style={{ fontFamily: fonts.body, fontSize: 13, color: t.muted }}>
                <Text style={{ fontFamily: fonts.displayBold, color: t.text }}>{Math.round(eaten[r.key])}</Text> / {target[r.key]} g · {Math.round(done * 100)}%
              </Text>
            </Row>
            <Bar pct={done} color={r.color} />
          </View>
        );
      })}
    </View>
  );
}

// 3. Micronutrientes: metas mínimas en aqua; límites máximos que se ponen naranjos si te pasas.
export function MicrosBlock({ eaten, goals, missing }: { eaten: Micros; goals: MicroGoal[]; missing: number }) {
  const t = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <Label>Micronutrientes</Label>
      {goals.map((g) => {
        const v = eaten[g.key];
        const pct = g.amount > 0 ? v / g.amount : 0;
        const over = g.limit && pct > 1;
        return (
          <View key={g.key} style={{ gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.bodySemi, fontSize: 13, color: t.text }}>
                {g.label}
                {g.limit ? <Text style={{ fontFamily: fonts.body, fontSize: 11, color: t.muted }}>  máximo</Text> : null}
              </Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 12, color: over ? brand.orange : t.muted }}>
                <Text style={{ fontFamily: fonts.displayBold, color: over ? brand.orange : t.text }}>{fmt(v)}</Text> / {g.amount} {g.unit} · {Math.round(pct * 100)}%
              </Text>
            </Row>
            <Bar pct={pct} color={over ? brand.orange : g.limit ? t.muted : brand.aquaStrong} />
          </View>
        );
      })}
      {missing ? (
        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: t.muted }}>
          {missing === 1 ? '1 alimento anotado no trae' : `${missing} alimentos anotados no traen`} micronutrientes, así que no suman aquí.
        </Text>
      ) : null}
    </View>
  );
}
